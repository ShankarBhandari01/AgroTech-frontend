'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FarmDraft, FarmErrors } from '@/components/admin-dashboard/farmers/shared/farmer-form.model';
import { createFarmDraft, farmToDraft, isMeaningfulFarm, normaliseFarmDraft, toFarmPayload, validateFarm } from '@/components/admin-dashboard/farmers/shared/farmer-form.logic';
import { useCropLookup } from '@/lib/queries/crops/crops';
import { useCreatableRoles } from '@/lib/core/useRBAC';

/**
 * State machine for the unified role-aware user wizard — the User Management counterpart of
 * the old useAddFarmerForm (since deleted). Holds identity + residential + roles + one profile
 * section per role, exposes
 * a step list that ADAPTS to the selected roles (so the wizard is the same shell as farmer creation
 * but only shows the steps that apply), validates per step, hydrates from an existing user for edit,
 * and builds the single merged `userProfile` blob the backend expects.
 */

export interface PersonState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  profilePicture: string;
}
export interface ResidentialState {
  address: string;
  state: string;
  lga: string;
}
export interface FarmerState {
  gender: string;
  educationLevel: string;
  nin: string;
  dateOfBirth: string;
  householdSize: string;
  dependents: string;
  incomeBand: string;
  supportReceived: string;
  marketAccess: string;
  farms: FarmDraft[];
}
export interface ExtensionState {
  regionId: string;
  activeCases: string;
  specialtyIds: string[];
}
export interface OfficeState {
  employeeCode: string;
  jobTitle: string;
  department: string;
  designation: string;
}

export type StepKey = 'Personal' | 'Residential' | 'Roles' | 'Farmer' | 'Extension' | 'Office' | 'Review';

/** Role → the profile step it contributes, in display order. */
const ROLE_STEP: Array<{ role: string; step: StepKey }> = [
  { role: 'FARMER', step: 'Farmer' },
  { role: 'EXTENSION_WORKER', step: 'Extension' },
  { role: 'OFFICE_USER', step: 'Office' },
];

const emptyPerson = (): PersonState => ({ firstName: '', lastName: '', email: '', phone: '', password: '', profilePicture: '' });
const emptyResidential = (): ResidentialState => ({ address: '', state: '', lga: '' });
const emptyFarmer = (): FarmerState => ({
  gender: '', educationLevel: '', nin: '', dateOfBirth: '', householdSize: '', dependents: '',
  incomeBand: '', supportReceived: '', marketAccess: '', farms: [createFarmDraft()],
});
const emptyExtension = (): ExtensionState => ({ regionId: '', activeCases: '', specialtyIds: [] });
const emptyOffice = (): OfficeState => ({ employeeCode: '', jobTitle: '', department: '', designation: '' });

const roleNamesOf = (user: any): string[] =>
  (user?.roles || []).map((r: any) => (typeof r === 'string' ? r : r.role?.name || r.name)).filter(Boolean).map((s: string) => s.toUpperCase());

const clean = (v: string) => (v.trim() ? v.trim() : undefined);
const toInt = (v: string) => (v.trim() ? parseInt(v, 10) : undefined);

/**
 * A resumed draft: exactly the state this hook last held, as saved by the autosave. Not the create
 * payload — that one is trimmed and normalised, and resuming from it would quietly discard the
 * half-typed fields the person stopped in the middle of.
 */
export interface DraftSnapshot {
  person?: PersonState;
  residential?: ResidentialState;
  roles?: string[];
  farmer?: FarmerState;
  extension?: ExtensionState;
  office?: OfficeState;
}

export function useUserComposer(
  editingUser?: any | null,
  initialRoles?: string[],
  draft?: DraftSnapshot | null,
) {
  const isEdit = !!editingUser;

  // Roles this actor may create (permission-derived). When they can create exactly one type we skip
  // the role-picker and preselect it; when they can create several we show only those. See useCreatableRoles.
  const creatableRoles = useCreatableRoles();
  // A fresh create has a real "which type?" choice only when no preset was passed AND more than one
  // role is creatable. Otherwise the role is predetermined and the Roles step is omitted entirely.
  const hasRoleChoice = !editingUser && !(initialRoles && initialRoles.length) && creatableRoles.length > 1;

  const [person, setPerson] = useState<PersonState>(() => {
    if (draft?.person) return { ...emptyPerson(), ...draft.person };
    if (!editingUser) return emptyPerson();
    return { firstName: editingUser.firstName || '', lastName: editingUser.lastName || '', email: editingUser.email || '', phone: editingUser.phone || '', password: '', profilePicture: editingUser.profilePicture || '' };
  });

  const farmerObj = editingUser?.farmer || editingUser?.profile || {};
  const extObj = editingUser?.extensionWorker || editingUser?.profile || {};
  const officeObj = editingUser?.officeProfile || editingUser?.office_profile || editingUser?.officeUserProfile || editingUser?.profile || {};

  // The form holds crop NAMES; the backend takes crop IDS. This lookup is the only place the two
  // meet, which is what keeps the picker, the validation and every saved draft in names.
  const { idByName, nameById } = useCropLookup();

  const [residential, setResidential] = useState<ResidentialState>(() =>
    draft?.residential ? { ...emptyResidential(), ...draft.residential } :
    editingUser
      ? { address: editingUser.address || '', state: editingUser.state || farmerObj.state || '', lga: editingUser.lga || farmerObj.lga || '' }
      : emptyResidential());

  // Edit → the user's existing roles; create → a preset (e.g. "Register Farmer"/"Add Extension Worker")
  // if given; else auto-select when only one role is creatable, otherwise empty (the picker will show).
  const [roles, setRoles] = useState<string[]>(() => {
    if (draft?.roles?.length) return draft.roles;
    if (editingUser) return roleNamesOf(editingUser);
    if (initialRoles && initialRoles.length) return initialRoles;
    if (creatableRoles.length === 1) return [creatableRoles[0]];
    return [];
  });

  /**
   * Refill crop names once the reference list loads.
   *
   * The farm drafts below are built in a useState initialiser, which runs before the crops query has
   * necessarily resolved. On a cold cache that would hydrate an edit with an empty crops box and
   * then save it — losing what the farmer actually grows, silently. Only farms that came back empty
   * are touched, so anything the user has already changed is left alone.
   */
  const [farmer, setFarmer] = useState<FarmerState>(() => {
    if (draft?.farmer) {
      // Through the normaliser: a draft saved before fish and livestock existed has none of those
      // fields, and drafts last 30 days.
      const farms = draft.farmer.farms?.length
        ? draft.farmer.farms.map(normaliseFarmDraft)
        : [createFarmDraft()];
      return { ...emptyFarmer(), ...draft.farmer, farms };
    }
    if (!editingUser) return emptyFarmer();
    const existing = (farmerObj.farms || editingUser.farms || []).map((f: any) => farmToDraft(f, nameById));
    return {
      gender: farmerObj.gender || '', educationLevel: farmerObj.educationLevel || '', nin: farmerObj.nin || '',
      dateOfBirth: farmerObj.dateOfBirth ? new Date(farmerObj.dateOfBirth).toISOString().split('T')[0] : '',
      householdSize: farmerObj.householdSize?.toString() || '', dependents: farmerObj.dependents?.toString() || '',
      incomeBand: farmerObj.incomeBand || '', supportReceived: farmerObj.supportReceived || '', marketAccess: farmerObj.marketAccess || '',
      farms: existing.length ? existing : [createFarmDraft()],
    };
  });

  useEffect(() => {
    if (!editingUser || nameById.size === 0) return;
    const serverFarms: any[] = farmerObj.farms || editingUser.farms || [];
    if (serverFarms.length === 0) return;

    // Syncing loaded reference data into state that was initialised before it arrived: the crops
    // list is fetched, the farm drafts are built in a useState initialiser, and on a cold cache the
    // initialiser wins the race. Deriving the names at render instead would mean the form no longer
    // owns what the user has edited. Guarded to run once per user and to touch only farms that
    // hydrated empty, so it cannot cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFarmer((prev) => ({
      ...prev,
      farms: prev.farms.map((farm, i) => {
        // Only farms that hydrated with nothing — anything the user has since picked stays.
        if (farm.crops.length > 0) return farm;
        const source = serverFarms.find((s) => s?.id && s.id === farm.id) ?? serverFarms[i];
        if (!source) return farm;
        const crops = farmToDraft(source, nameById).crops;
        return crops.length > 0 ? { ...farm, crops } : farm;
      }),
    }));
    // farmerObj is derived from editingUser on every render, so keying on editingUser is what makes
    // this run once per user rather than on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nameById, editingUser]);

  const [extension, setExtension] = useState<ExtensionState>(() => {
    if (draft?.extension) return { ...emptyExtension(), ...draft.extension };
    if (!editingUser) return emptyExtension();
    const regionId = extObj.regionId || extObj.region_id || (typeof extObj.region === 'object' ? extObj.region?.id : '') || '';
    // The detail endpoint returns `specialtyIds` directly; fall back to a nested `specialties` list.
    const specialtyIds = Array.isArray(extObj.specialtyIds)
      ? extObj.specialtyIds
      : (extObj.specialties || []).map((s: any) => s.specialtyId || s.specialty?.id || s.id || (typeof s === 'string' ? s : '')).filter(Boolean);
    return { regionId, activeCases: extObj.activeCases?.toString() || '', specialtyIds };
  });

  const [office, setOffice] = useState<OfficeState>(() =>
    draft?.office ? { ...emptyOffice(), ...draft.office } :
    editingUser
      ? { employeeCode: officeObj.employeeCode || '', jobTitle: officeObj.jobTitle || officeObj.job_title || '', department: officeObj.department || '', designation: officeObj.designation || '' }
      : emptyOffice());

  // Resuming lands on the step they left. Without this, "continue" means "start again and scroll",
  // which is most of the reason a half-finished form gets abandoned twice.
  const [step, setStep] = useState(0);
  const [personErrors, setPersonErrors] = useState<Partial<Record<keyof PersonState, string>>>({});
  const [rolesError, setRolesError] = useState<string | undefined>();
  const [extensionError, setExtensionError] = useState<string | undefined>();
  const [farmerError, setFarmerError] = useState<{ nin?: string }>({});
  /** Per-plot errors, keyed by the plot's client uid — FarmListEditor routes them to the right card. */
  const [farmErrors, setFarmErrors] = useState<Record<string, FarmErrors>>({});
  const [residentialError, setResidentialError] = useState<{ state?: string; lga?: string }>({});

  // Step list adapts to the chosen roles: base steps, then one step per role that has a profile, then
  // Review. The 'Roles' step is shown only when there's an actual choice to make (editing, or a create
  // where >1 role is creatable) — a single-type creator (e.g. an extension worker who can only make
  // farmers) skips it entirely and goes straight to the profile.
  const steps: StepKey[] = useMemo(() => {
    const roleSteps = ROLE_STEP.filter((r) => roles.includes(r.role)).map((r) => r.step);
    const showRoles = isEdit || hasRoleChoice;
    // Residential (home address) is always captured: a farmer can LIVE in a different LGA/state than
    // where their farm is, so it is not redundant with farm location. The 'Roles' step is the only
    // one conditionally shown (see hasRoleChoice).
    return ['Personal', 'Residential', ...(showRoles ? (['Roles'] as StepKey[]) : []), ...roleSteps, 'Review'];
  }, [roles, isEdit, hasRoleChoice]);

  const currentStep: StepKey = steps[Math.min(step, steps.length - 1)];
  const isLastStep = step >= steps.length - 1;

  // Farmers are created pending review and get no invite, so a password still has to be set for
  // them. Everyone else is invited and chooses their own.
  const isFarmerOnly = roles.length === 1 && roles[0] === 'FARMER';

  const validateStep = useCallback((key: StepKey): boolean => {
    if (key === 'Personal') {
      const e: Partial<Record<keyof PersonState, string>> = {};
      if (!person.firstName.trim()) e.firstName = 'First name is required';
      if (!person.lastName.trim()) e.lastName = 'Last name is required';
      if (!person.email.trim()) e.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email.trim())) e.email = 'Enter a valid email';
      if (!person.phone.trim()) e.phone = 'Phone is required';
      // Optional for farmers, absent for staff — so the only rule left is that a password TYPED
      // here must be usable. A too-short one would be rejected by the backend after the account
      // was already created.
      if (!isEdit && person.password.trim() && person.password.trim().length < 8) {
        e.password = 'Password must be at least 8 characters';
      }
      setPersonErrors(e);
      return Object.keys(e).length === 0;
    }
    if (key === 'Residential') {
      // Home state + LGA are mandatory (home location can differ from a farmer's farm location).
      const e: { state?: string; lga?: string } = {};
      if (!residential.state.trim()) e.state = 'Home state is required';
      if (!residential.lga.trim()) e.lga = 'Home LGA is required';
      setResidentialError(e);
      return Object.keys(e).length === 0;
    }
    if (key === 'Roles') {
      const ok = roles.length > 0;
      setRolesError(ok ? undefined : 'Select at least one role');
      return ok;
    }
    if (key === 'Farmer') {
      // NIN (Nigeria's National Identification Number) is mandatory and always exactly 11 digits.
      const nin = farmer.nin.trim();
      const e: { nin?: string } = {};
      if (!nin) e.nin = 'NIN is required';
      else if (!/^\d{11}$/.test(nin)) e.nin = 'NIN must be exactly 11 digits';
      setFarmerError(e);
      // Every plot the user actually started has to be complete — above all mapped corner by corner,
      // since the boundary is what the risk model and the size are read from. Untouched placeholder
      // rows are skipped (see isMeaningfulFarm), so a farmer with no plot yet is still saveable.
      const byUid: Record<string, FarmErrors> = {};
      farmer.farms.filter(isMeaningfulFarm).forEach((fm) => {
        const fe = validateFarm(fm);
        if (Object.keys(fe).length > 0) byUid[fm.uid] = fe;
      });
      setFarmErrors(byUid);
      return Object.keys(e).length === 0 && Object.keys(byUid).length === 0;
    }
    if (key === 'Extension') {
      const ok = !!extension.regionId;
      setExtensionError(ok ? undefined : 'Assigned region is required for an extension worker');
      return ok;
    }
    return true;
  }, [person, residential, roles, extension, farmer, isEdit]);

  const next = useCallback(() => setStep((s) => (validateStep(steps[s]) ? Math.min(s + 1, steps.length - 1) : s)), [validateStep, steps]);
  const back = useCallback(() => setStep((s) => Math.max(s - 1, 0)), []);
  // Free navigation to any step when editing (all data is already loaded & valid); create flow only
  // allows jumping back to a completed step.
  const goToStep = useCallback(
    (target: number) => setStep((s) => (isEdit ? target : (target < s ? target : s))),
    [isEdit],
  );

  const validateAll = useCallback((): boolean => {
    // Validate every step that's currently in the flow; jump to the first failing one.
    for (let i = 0; i < steps.length; i++) {
      if (!validateStep(steps[i])) { setStep(i); return false; }
    }
    return true;
  }, [steps, validateStep]);

  const toggleRole = useCallback((role: string) => {
    // Only ONE role is selectable (create and edit): picking a role replaces the selection; clicking
    // the selected one clears it. Still stored/sent as an array, e.g. ['FARMER'].
    setRoles((prev) => (prev.length === 1 && prev[0] === role ? [] : [role]));
    setRolesError(undefined);
  }, []);

  /** The merged role-specific profile blob (undefined when no role contributes fields). */
  const buildProfile = useCallback((): Record<string, any> | undefined => {
    const p: Record<string, any> = {};
    if (roles.includes('FARMER')) {
      // Drop blank placeholder plots so an edit that didn't hydrate existing farms doesn't persist an
      // empty junk farm; a real (or user-added) plot has an id, a location, crops, or map points.
      const meaningfulFarms = farmer.farms.filter(isMeaningfulFarm);
      Object.assign(p, {
        gender: clean(farmer.gender), educationLevel: clean(farmer.educationLevel), nin: clean(farmer.nin),
        dateOfBirth: farmer.dateOfBirth || undefined, householdSize: toInt(farmer.householdSize), dependents: toInt(farmer.dependents),
        incomeBand: clean(farmer.incomeBand), supportReceived: clean(farmer.supportReceived), marketAccess: clean(farmer.marketAccess),
        farms: meaningfulFarms.map((f) => toFarmPayload(f, idByName)),
      });
    }
    if (roles.includes('EXTENSION_WORKER')) {
      p.regionId = clean(extension.regionId);
      p.activeCases = toInt(extension.activeCases);
      p.specialtyIds = extension.specialtyIds;
    }
    if (roles.includes('OFFICE_USER')) {
      p.employeeCode = clean(office.employeeCode);
      p.jobTitle = clean(office.jobTitle);
      p.department = clean(office.department);
      p.designation = clean(office.designation);
    }
    return Object.keys(p).length ? p : undefined;
  }, [roles, farmer, extension, office, idByName]);

  /**
   * What the autosave persists: this hook's own state, verbatim.
   *
   * NOT buildCreatePayload() — that trims, drops blanks and coerces numbers, so a resumed draft
   * would come back with the half-typed fields silently cleaned away. A draft is incomplete by
   * definition; the point is to restore what was actually on screen.
   */
  const snapshot = useMemo(
    // The password is deliberately stripped. `registration_drafts.payload` is plaintext jsonb kept
    // for 30 days, so persisting a typed credential would leave it readable at rest — and in every
    // database dump taken while the draft lived. It is never restored either: a resumed
    // registration leaves the password blank, which the backend already reads as "invite them".
    () => ({ person: { ...person, password: '' }, residential, roles, farmer, extension, office }),
    [person, residential, roles, farmer, extension, office],
  );

  /**
   * Has anyone typed anything yet? An untouched dialog must not create a draft — otherwise every
   * opened-and-closed composer leaves a row, and the drafts list becomes a graveyard nobody trusts.
   * A preselected role does not count as input; it was chosen for them.
   */
  const isDirty = useMemo(() => {
    /**
     * Does this value carry anything a user actually entered?
     *
     * Recurses, because a farm plot now holds two nested objects (`fish`, `livestock`) that are
     * always present and empty until the relevant type is chosen. Treating a mere object as input —
     * which a bare `v != null` does — made every freshly opened composer dirty on mount, and saved a
     * draft before anyone had typed a character.
     */
    const touchedValue = (v: any): boolean => {
      if (v == null) return false;
      if (typeof v === 'string') return v.trim() !== '';
      if (Array.isArray(v)) return v.some(touchedValue);
      if (typeof v === 'object') return Object.entries(v).some(([k, inner]) => k !== 'uid' && touchedValue(inner));
      // Numbers and booleans only appear once something has been set.
      return true;
    };
    const touched = (o: Record<string, any>) =>
      Object.values(o).some((v) => (typeof v === 'string' ? v.trim() !== '' : Array.isArray(v) ? v.length > 0 : false));

    if (touched(person) || touched(residential) || touched(office) || touched(extension)) return true;
    const { farms, ...farmerFields } = farmer;
    if (touched(farmerFields)) return true;

    return farms.some((plot: any) =>
      Object.entries(plot).some(([k, v]) => {
        if (k === 'uid') return false;
        // The type defaults to CROP on every new plot, so it is only input once it is something else.
        if (k === 'productionType') return !!v && v !== 'CROP';
        return touchedValue(v);
      }));
  }, [person, residential, farmer, extension, office]);

  const buildCreatePayload = useCallback(() => ({
    firstName: person.firstName.trim(),
    lastName: person.lastName.trim(),
    email: person.email.trim(),
    phone: person.phone.trim(),
    // Omitted when blank rather than sent empty: the backend reads an ABSENT password as "invite
    // them" and sets an unguessable one, whereas an empty string fails its @Size(min = 8).
    ...(person.password.trim() ? { password: person.password } : {}),
    address: clean(residential.address),
    state: clean(residential.state),
    lga: clean(residential.lga),
    profilePicture: clean(person.profilePicture),
    roles,
    status: roles.includes('FARMER') ? 'disabled' : 'active',
    userProfile: buildProfile(),
  }), [person, residential, roles, buildProfile]);

  const buildUpdatePayload = useCallback(() => ({
    firstName: person.firstName.trim(),
    lastName: person.lastName.trim(),
    email: person.email.trim(),
    phone: person.phone.trim(),
    address: clean(residential.address),
    state: clean(residential.state),
    lga: clean(residential.lga),
    profilePicture: clean(person.profilePicture),
    roles,
    userProfile: buildProfile(),
  }), [person, residential, roles, buildProfile]);

  return {
    isEdit, steps, step, currentStep, isLastStep,
    person, residential, roles, farmer, extension, office,
    personErrors, rolesError, extensionError, farmerError, farmErrors, residentialError,
    setPerson, setResidential, setFarmer, setExtension, setOffice, toggleRole,
    next, back, goToStep, validateAll, buildCreatePayload, buildUpdatePayload,
    snapshot, isDirty, setStep,
    /** True when this composer was opened by resuming a saved draft. */
    isResumed: !!draft,
  };
}
