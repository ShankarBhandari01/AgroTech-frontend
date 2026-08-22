'use client';

import { Loader2, UserPlus, Mail, ArrowLeft, ArrowRight, Check, Sprout, Shield, ShieldCheck, User2, MapPin, Briefcase, Building2, Eye, Crown, ClipboardList } from 'lucide-react';
import React from 'react';
import { useSnackbar } from 'notistack';
import clsx from 'clsx';
import SlideOverPanel from '@/components/ui/SlideOverPanel';
import { Field, Input, Select } from '@/components/ui/FormField';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { ResidentialAddressFields } from '@/components/ui/ResidentialAddressFields';
import { FormStepper } from '@/components/admin-dashboard/farmers/components/FormStepper';
import { PhotoUploadField } from '@/components/ui/PhotoUploadField';
import { resolveMediaSrc } from '@/lib/services/dashboard-api.service';
import { FarmListEditor } from '@/components/admin-dashboard/farmers/components/FarmListEditor';
import { EDUCATION_LEVELS, INCOME_BANDS } from '@/components/admin-dashboard/farmers/shared/farmer-form.model';
import { formatPhone } from '@/components/admin-dashboard/farmers/shared/farmer-form.logic';
import { useCreatableRoles } from '@/lib/core/useRBAC';
import { useMediaQuery } from '@/lib/hooks/useMediaQuery';
import { useRegionsQuery, useSpecialtiesQuery, useCreateUserMutation, useUpdateUserMutation } from '@/lib/queries/dashboard/dashboard';
import nextDynamic from 'next/dynamic';
import { DraftSnapshot, StepKey, useUserComposer } from './useUserComposer';
import { useAnimalTypeLookup } from '@/lib/queries/animal-types/animal-types';
import { summariseFarmDraft, worstFeedAffordability } from '@/components/admin-dashboard/farmers/shared/farmer-form.logic';
import { PRODUCTION_TYPES } from '@/components/admin-dashboard/farmers/shared/farmer-form.model';
import { useRegistrationDraftAutosave } from './useRegistrationDraftAutosave';
import { DraftSaveIndicator } from './DraftSaveIndicator';

// ssr:false is required, not stylistic — Leaflet reaches for `window` at module scope.
const FarmReviewMap = nextDynamic(() => import('./FarmReviewMap'), {
  ssr: false,
  loading: () => <div className="h-64 w-full rounded-xl bg-subtle animate-pulse" />,
});

const ROLE_OPTIONS = [
  { name: 'FARMER', label: 'Farmer', desc: 'Farm plots & risk profile', icon: Sprout },
  { name: 'EXTENSION_WORKER', label: 'Extension Worker', desc: 'Region & specialties', icon: Briefcase },
  { name: 'OFFICE_USER', label: 'Office User', desc: 'Job & department', icon: Building2 },
  { name: 'ADMIN', label: 'Admin', desc: 'Tenant administration', icon: Shield },
  { name: 'SUPER_ADMIN', label: 'Super Admin', desc: 'Full platform control', icon: ShieldCheck },
  { name: 'OWNER', label: 'Owner', desc: 'Organization owner', icon: Crown },
  { name: 'GUEST', label: 'Guest', desc: 'Read-only access', icon: Eye },
];

// Section metadata for the desktop rail (icon + a per-section subtitle).
const SECTION_META: Record<StepKey, { icon: any; hint: string }> = {
  Personal: { icon: User2, hint: 'Name & contact' },
  Residential: { icon: MapPin, hint: 'Home address' },
  Roles: { icon: Shield, hint: 'Access & profiles' },
  Farmer: { icon: Sprout, hint: 'Demographics & plots' },
  Extension: { icon: Briefcase, hint: 'Region & specialties' },
  Office: { icon: Briefcase, hint: 'Job details' },
  Review: { icon: ClipboardList, hint: 'Confirm & save' },
};

interface UserComposerProps {
  open: boolean;
  onClose: () => void;
  editingUser?: any | null;
  /** Preset roles for a fresh create (e.g. the "Add Extension Worker" shortcut). Ignored on edit. */
  initialRoles?: string[];
  /** Resuming a saved draft: its id, version, the state it held, and the step it was left on. */
  resumeDraft?: {
    id: string;
    version: number;
    snapshot: DraftSnapshot;
    currentStep: number;
  } | null;
}

/**
 * Unified role-aware user editor. Adaptive by design — the shell follows the SCREEN, not the
 * operation:
 *  - Small screens → the stepped wizard (guided, linear, thumb-friendly).
 *  - Desktop (≥ lg) → a master-detail two-pane: a left section rail (jump anywhere) + a wide content
 *    pane that uses the horizontal space, so nobody is marched through a linear flow they can see all
 *    of. Both shells render the SAME section bodies from one `useUserComposer` state.
 *
 * Create used to be pinned to the wizard on every screen. It has the same five sections as edit, so
 * on a wide screen that just meant scrolling; jumping is safe because handleSubmit runs validateAll
 * and lands on the first section that fails rather than trusting the order they were visited in.
 */
export function UserComposer({ open, onClose, editingUser, initialRoles, resumeDraft }: UserComposerProps) {
  // Re-mount per open/user/draft so the hook re-initialises (fresh for create, hydrated for edit or
  // for a resumed draft — the key is what makes "resume a different draft" actually re-hydrate).
  if (!open) return null;
  return (
    <UserComposerInner
      key={editingUser?.id || resumeDraft?.id || 'new'}
      onClose={onClose}
      editingUser={editingUser}
      initialRoles={initialRoles}
      resumeDraft={resumeDraft}
    />
  );
}

function UserComposerInner({ onClose, editingUser, initialRoles, resumeDraft }: { onClose: () => void; editingUser?: any | null; initialRoles?: string[]; resumeDraft?: UserComposerProps['resumeDraft'] }) {
  const f = useUserComposer(editingUser, initialRoles, resumeDraft?.snapshot ?? null);
  const { enqueueSnackbar } = useSnackbar();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const createUser = useCreateUserMutation();
  const updateUser = useUpdateUserMutation();
  // Regions & specialties are ONLY needed for the Extension Worker profile section (admin-gated
  // endpoints). A farmer-only creator (e.g. an extension worker registering a farmer) must not fetch
  // them, or they'd 403. Only load once an EXTENSION_WORKER role is actually selected.
  const needsWorkerMeta = f.roles.includes('EXTENSION_WORKER');
  const { data: regions = [] } = useRegionsQuery({ enabled: needsWorkerMeta });
  const { data: specialties = [] } = useSpecialtiesQuery({ enabled: needsWorkerMeta });
  const pending = createUser.isPending || updateUser.isPending;

  // Drafts are for CREATE only: editing a user that already exists is not an unfinished
  // registration, and autosaving it would write a draft nobody would ever submit.
  const draftsEnabled = !f.isEdit;
  const { draftId, saveState, flushNow, forget } = useRegistrationDraftAutosave({
    // Null until something is typed — an untouched dialog must not leave a row behind.
    snapshot: draftsEnabled && (f.isDirty || !!resumeDraft) ? f.snapshot : null,
    currentStep: f.step,
    existingId: resumeDraft?.id ?? null,
    existingVersion: resumeDraft?.version ?? null,
    enabled: draftsEnabled,
  });

  // One key per registration ATTEMPT, not per render and not per keystroke: it is what tells the
  // server "this is the same intent as before" when a retry arrives. Regenerated only after a
  // successful create (see handleSubmit), so every retry of THIS attempt — the browser's own retry
  // interceptor included — carries the same one and can only ever produce one farmer.
  const idempotencyKeyRef = React.useRef<string>(crypto.randomUUID());
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  // The section rail is about screen width, not about which operation this is. Creating a user has
  // the same five sections as editing one, and on a wide screen marching through them linearly is
  // just scrolling — the rail was only ever gated on `isEdit` because edit shipped first.
  const twoPane = isDesktop;

  const handleSubmit = async () => {
    if (!f.validateAll()) return;
    setSubmitError(null);
    try {
      if (f.isEdit) {
        await updateUser.mutateAsync({ id: editingUser.id, data: f.buildUpdatePayload() as any });
      } else {
        await createUser.mutateAsync({
          data: f.buildCreatePayload(),
          draftId,
          idempotencyKey: idempotencyKeyRef.current,
        } as any);
        // The server deleted the draft inside the same transaction. Forget it here too, so a
        // trailing debounce cannot resurrect a row for a farmer who now exists.
        forget();
        idempotencyKeyRef.current = crypto.randomUUID();
      }
      enqueueSnackbar(f.isEdit ? 'User updated.' : (isFarmerOnly ? 'Farmer added.' : 'User created.'), { variant: 'success' });
      onClose();
    } catch (err: any) {
      // This used to be console.error alone: the server's reason — "Phone number is already in
      // use", say — went to a console nobody has open, the dialog just sat there, and the whole
      // thing read as the button doing nothing. Surfaced twice on purpose: a toast for the person
      // who is watching, and an inline banner beside the button that does not time out, because
      // the correction has to be made in this form.
      // "Already submitted" is not a failure the person caused, and it is not something they can
      // fix in this form: the farmer exists, their intent succeeded, and the only wrong move is to
      // leave them staring at a red banner beside a Save button they will press again.
      const alreadyDone = /already submitted|already used|already completed/i.test(err?.message || '');
      if (alreadyDone) {
        forget();
        enqueueSnackbar('That registration was already saved.', { variant: 'success' });
        onClose();
        return;
      }
      const message = err?.message || 'Could not save the user. Please try again.';
      setSubmitError(message);
      enqueueSnackbar(message, { variant: 'error' });
      // The dialog deliberately stays open — closing it would discard everything typed.
    }
  };

  // An extension worker registering a farmer is doing exactly that, not "creating a user" — the
  // generic wording made a routine task sound like an administrative one. Only when FARMER is the
  // sole role, since a multi-role create genuinely is a user.
  const isFarmerOnly = f.roles.length === 1 && f.roles[0] === 'FARMER';

  const content = { f, regions, specialties, isFarmerOnly };
  const createLabel = isFarmerOnly ? 'Add Farmer' : 'Create User';
  const createTitle = isFarmerOnly ? 'Add New Farmer' : 'Create New User';

  // Does not auto-dismiss, unlike the toast: the correction has to be made in this form, so the
  // reason needs to still be on screen while the user fixes it.
  const errorBanner = submitError ? (
    <div
      role="alert"
      className="flex-1 mr-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"
    >
      {submitError}
    </div>
  ) : null;

  const saveButton = (
    <button
      type="button"
      onClick={handleSubmit}
      disabled={pending}
      className="inline-flex items-center gap-2 px-8 py-2.5 text-sm font-bold text-white bg-primary rounded-xl hover:bg-primary-strong focus:ring-4 focus:ring-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm shadow-emerald-600/20"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
      {pending ? 'Saving...' : (f.isEdit ? 'Save Changes' : createLabel)}
    </button>
  );

  /**
   * Does this section currently hold validation errors?
   *
   * Reads the error state that `validateStep`/`validateAll` already wrote — it does NOT validate. A
   * section must never be marked wrong just because nobody has filled it in yet: on a fresh create
   * form every section is empty, so live validation would light the whole rail red before the user
   * had typed a character. Errors appear only once something has actually been checked — when a
   * section is left via Next, or when Create is pressed and validateAll runs over everything.
   */
  const sectionHasErrors = (section: StepKey): boolean => {
    switch (section) {
      case 'Personal': return Object.keys(f.personErrors).length > 0;
      case 'Residential': return Object.keys(f.residentialError).length > 0;
      case 'Roles': return !!f.rolesError;
      case 'Farmer':
        return !!f.farmerError || Object.values(f.farmErrors).some((e) => Object.keys(e || {}).length > 0);
      case 'Extension': return !!f.extensionError;
      default: return false;
    }
  };

  // ── Desktop edit: master-detail two-pane ────────────────────────────────────────────────────
  if (twoPane) {
    return (
      <SlideOverPanel
        isOpen
        onClose={onClose}
        width="full"
        icon={<UserPlus className="w-5 h-5 text-primary" />}
        title={f.isEdit ? 'Edit User' : createTitle}
        subtitle={
          f.isEdit
            ? `${f.person.firstName} ${f.person.lastName}`.trim() || 'Update this user'
            : 'Identity, residential address, roles & profiles — jump to any section'
        }
        footer={
          <div className="flex w-full items-center justify-end gap-3">
            {errorBanner}
            <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-bold text-muted bg-surface border border-line rounded-xl hover:bg-subtle hover:text-content transition-colors">Cancel</button>
            {saveButton}
          </div>
        }
      >
        <div className="flex gap-6 h-full">
          {/* Left rail — every section reachable instantly */}
          <nav className="w-60 shrink-0 space-y-1">
            {f.steps.map((section, i) => {
              const Icon = SECTION_META[section].icon;
              const active = i === f.step;
              const badge = section === 'Roles' ? f.roles.length : undefined;
              const incomplete = sectionHasErrors(section);
              return (
                <button
                  key={section}
                  type="button"
                  // setStep, not goToStep: the wizard's rule only lets a create flow move BACKWARDS,
                  // which is right for a linear stepper and wrong for a rail that shows every section
                  // at once. Nothing is skipped by jumping — handleSubmit runs validateAll and lands
                  // on the first section that fails.
                  onClick={() => f.setStep(i)}
                  aria-current={active ? 'step' : undefined}
                  className={clsx(
                    'w-full text-left flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                    active ? 'bg-primary-soft border border-primary/25' : 'border border-transparent hover:bg-subtle',
                  )}
                >
                  <span className={clsx(
                    'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                    incomplete ? 'bg-rose-500/10 text-rose-500' : active ? 'bg-primary text-white' : 'bg-subtle text-muted',
                  )}>
                    <Icon className="w-4 h-4" />
                    {incomplete && (
                      // A dot rather than only a colour: colour alone is not a signal for anyone who
                      // cannot distinguish it, and the section name carries the wording.
                      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-rose-500" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={clsx('flex items-center gap-2 text-sm font-bold', active ? 'text-primary-strong' : 'text-content')}>
                      {section}
                      {badge != null && <span className="rounded-full bg-primary-soft text-primary-strong text-[10px] font-bold px-1.5 py-0.5">{badge}</span>}
                    </span>
                    <span className={clsx('block text-xs truncate', incomplete ? 'text-rose-500 font-medium' : 'text-faint')}>
                      {incomplete ? 'Needs attention' : SECTION_META[section].hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Wide content pane, scrolls independently */}
          <div className="flex-1 min-w-0 overflow-y-auto pr-1">
            <div className="max-w-4xl">
              <SectionContent section={f.currentStep} {...content} wide />
            </div>
          </div>
        </div>
      </SlideOverPanel>
    );
  }

  // ── Wizard: create (any screen) or edit on small screens ────────────────────────────────────
  return (
    <SlideOverPanel
      isOpen
      onClose={onClose}
      width="full"
      icon={<UserPlus className="w-5 h-5 text-primary" />}
      title={f.isEdit ? 'Edit User' : createTitle}
      subtitle="Identity, residential address, roles & profiles — all in one place"
      footer={
        <div className="w-full max-w-2xl mx-auto">
          {errorBanner}
          <div className="flex items-center justify-between gap-3 mt-2">
          <button
            type="button"
            onClick={f.step === 0 ? onClose : f.back}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-muted bg-surface border border-line rounded-xl hover:bg-subtle hover:text-content transition-colors"
          >
            {f.step === 0 ? 'Cancel' : (<><ArrowLeft className="w-4 h-4" /> Back</>)}
          </button>
          {f.isLastStep ? saveButton : (
            <button
              type="button"
              onClick={() => { void flushNow(); f.next(); }}
              className="inline-flex items-center gap-2 px-8 py-2.5 text-sm font-bold text-white bg-primary rounded-xl hover:bg-primary-strong focus:ring-4 focus:ring-primary/20 transition-all shadow-sm shadow-emerald-600/20"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          )}
          </div>
        </div>
      }
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <FormStepper steps={f.steps} current={f.step} onStepClick={f.goToStep} allowAll={f.isEdit} />
          </div>
        </div>
        <div className="flex justify-end -mt-3">
          <DraftSaveIndicator state={saveState} />
        </div>
        <SectionContent section={f.currentStep} {...content} />
      </div>
    </SlideOverPanel>
  );
}

// ── Shared section bodies (rendered by both shells) ──────────────────────────────────────────────

interface SectionContentProps {
  section: StepKey;
  f: ReturnType<typeof useUserComposer>;
  regions: any[];
  specialties: any[];
  isFarmerOnly: boolean;
  /** Wide layout (desktop two-pane) → denser field grids that use the horizontal space. */
  wide?: boolean;
}

/**
 * One label/value pair in the review summary, rendering nothing when there is no value.
 * Module scope, not inside SectionContent: a component defined during render is a brand-new
 * component type on every pass, so React unmounts and remounts the whole subtree instead of
 * updating it — losing DOM state and doing far more work than a re-render.
 */
/** The feed answer as a colour-coded chip; nothing at all for a crop plot, which is not asked. */
function feedBadge(value?: string) {
  if (!value) return null;
  const tone = value === 'CANNOT'
    ? 'bg-rose-500/10 text-rose-500'
    : value === 'STRUGGLING' ? 'bg-warning-soft text-warning' : 'bg-primary-soft text-primary-strong';
  const label = value === 'CANNOT' ? 'no feed' : value === 'STRUGGLING' ? 'feed strain' : 'feed ok';
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{label}</span>;
}

function DL({ label, value }: { label: string; value?: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-faint">{label}</dt>
      <dd className="text-sm text-content">{value}</dd>
    </div>
  );
}

function SectionContent({ section, f, regions, specialties, isFarmerOnly, wide }: SectionContentProps) {
  // A herd stores animal-type ids; Review needs their names to say "12 goats" rather than a uuid.
  const { nameById: animalNameById } = useAnimalTypeLookup();
  // In the wide pane, pack fields 3-across to cut vertical height (and thus scrolling).
  const grid = wide ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5' : 'grid grid-cols-1 sm:grid-cols-2 gap-5';
  const card = 'bg-surface p-5 sm:p-6 rounded-2xl border border-line shadow-sm';
  // Roles the actor may actually create (permission-derived; mirrors the backend escalation guard).
  const creatableRoles = useCreatableRoles();

  if (section === 'Personal') {
    return (
      <section className={`${card} space-y-5`}>
        <div className="flex items-center gap-4">
          <PhotoUploadField
            kind="PROFILE_PICTURE"
            variant="avatar"
            value={f.person.profilePicture}
            onChange={(key) => f.setPerson({ ...f.person, profilePicture: key })}
          />
          <p className="text-xs text-muted">Add a profile photo (JPEG or PNG) — optional, and shown for every user type.</p>
        </div>
        <div className={grid}>
          <Field label="First Name" required error={f.personErrors.firstName}>
            <Input value={f.person.firstName} onChange={(e) => f.setPerson({ ...f.person, firstName: e.target.value })} placeholder="e.g. Jane" error={!!f.personErrors.firstName} />
          </Field>
          <Field label="Last Name" required error={f.personErrors.lastName}>
            <Input value={f.person.lastName} onChange={(e) => f.setPerson({ ...f.person, lastName: e.target.value })} placeholder="e.g. Doe" error={!!f.personErrors.lastName} />
          </Field>
          <Field label="Email Address" required error={f.personErrors.email}>
            <Input type="email" value={f.person.email} onChange={(e) => f.setPerson({ ...f.person, email: e.target.value })} placeholder="jane@example.com" error={!!f.personErrors.email} />
          </Field>
          <Field label="Phone Number" required error={f.personErrors.phone}>
            <Input value={f.person.phone} onChange={(e) => f.setPerson({ ...f.person, phone: formatPhone(e.target.value) })} placeholder="0803 123 4567" inputMode="numeric" error={!!f.personErrors.phone} />
          </Field>
        </div>
        {/* Staff no longer get a password set for them. They receive a single-use activation link
            and choose their own, so nobody here ever knows their credential — which is what makes
            their audit trail mean anything ("the admin could have signed in as me" was otherwise a
            complete defence). Farmers keep the field: they are created pending review and get no
            invite, so somebody has to set one. */}
        {/* Farmers keep an OPTIONAL password: a worker in the field may be sitting with the farmer
            and able to set one there and then, but should never be forced to invent a credential on
            their behalf. Left blank, the account is invited on approval instead. Staff have no field
            at all — they are always invited, so nobody but them ever knows their password. */}
        {/* Resuming a draft never offers the password box. A draft cannot carry one — it is stripped
            before saving, because the payload is plaintext and lives 30 days — and a registration
            being finished later is not one being completed in front of the farmer, so inviting them
            on approval is the right default rather than inventing a credential for them. */}
        {!f.isEdit && f.isResumed ? (
          <div className="bg-primary-soft/60 p-4 rounded-xl border border-primary/20 max-w-xl flex items-start gap-3">
            <Mail className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-xs text-content leading-relaxed">
              <span className="font-semibold">No password needed.</span> Passwords are never stored in
              a saved draft, so this one is completed by invitation — an activation link is emailed
              once the registration is approved and they choose their own.
            </p>
          </div>
        ) : !f.isEdit && (isFarmerOnly ? (
          <div className="bg-subtle/80 p-4 rounded-xl border border-line space-y-2 max-w-xl">
            <div className="flex items-baseline justify-between gap-3">
              <label className="block text-xs font-semibold text-content uppercase tracking-wider">Initial Password</label>
              <span className="text-[11px] font-medium text-muted">Optional</span>
            </div>
            <PasswordInput value={f.person.password} onChange={(v) => f.setPerson({ ...f.person, password: v })} error={!!f.personErrors.password} inputClassName="bg-surface" />
            {f.personErrors.password && <p className="text-xs text-rose-500 font-medium">{f.personErrors.password}</p>}
            <p className="text-[11px] text-muted leading-relaxed">
              Leave blank and an activation link is emailed to the farmer once their registration is
              approved, so they choose their own password.
            </p>
          </div>
        ) : (
          <div className="bg-primary-soft/60 p-4 rounded-xl border border-primary/20 max-w-xl flex items-start gap-3">
            <Mail className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-xs text-content leading-relaxed">
              <span className="font-semibold">No password needed.</span> An activation link is sent
              to their email address and they choose their own password. The link works once and
              expires in 72 hours — you can resend it from their profile at any time.
            </p>
          </div>
        ))}
      </section>
    );
  }

  if (section === 'Residential') {
    return (
      <section className={card}>
        <ResidentialAddressFields value={f.residential} onChange={(patch) => f.setResidential({ ...f.residential, ...patch })} errors={f.residentialError} />
      </section>
    );
  }

  if (section === 'Roles') {
    // Show only the roles this actor can create; the rest are hidden (the backend enforces the same,
    // but the UI never offers what would 403). When only one is creatable the step is skipped upstream.
    const roleOptions = ROLE_OPTIONS.filter((r) => creatableRoles.includes(r.name));
    return (
      <section className={`${card} space-y-4`}>
        <div>
          <h3 className="text-sm font-bold text-content flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" /> User type
          </h3>
          <p className="text-xs text-muted mt-0.5">Pick one or more — the form adapts to what you choose.</p>
        </div>
        <div className={wide ? 'grid grid-cols-2 xl:grid-cols-3 gap-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
          {roleOptions.map((r) => {
            const active = f.roles.includes(r.name);
            const Icon = r.icon;
            return (
              <button
                key={r.name}
                type="button"
                onClick={() => f.toggleRole(r.name)}
                aria-pressed={active}
                className={`group relative flex items-center gap-3 text-left rounded-xl border px-3.5 py-3 transition-all ${active ? 'border-primary bg-primary-soft ring-1 ring-primary/30' : 'border-line bg-surface hover:border-line-strong hover:bg-subtle/50'}`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${active ? 'bg-primary text-primary-fg' : 'bg-subtle text-muted group-hover:text-content'}`}>
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-bold truncate ${active ? 'text-primary-strong' : 'text-content'}`}>{r.label}</span>
                  <span className="block text-xs text-muted truncate">{r.desc}</span>
                </span>
                {active && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-fg">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {f.rolesError && <p className="text-xs text-rose-500 font-medium">{f.rolesError}</p>}
      </section>
    );
  }

  if (section === 'Farmer') {
    return (
      <div className="space-y-5">
        <section className={`${card} space-y-5`}>
          <h3 className="text-sm font-bold text-primary-strong uppercase tracking-widest flex items-center gap-2">
            <Sprout className="w-4 h-4" /> Farmer Details
          </h3>
          <div className={grid}>
            <Field label="Gender"><Input value={f.farmer.gender} onChange={(e) => f.setFarmer({ ...f.farmer, gender: e.target.value })} placeholder="e.g. Female" /></Field>
            <Field label="NIN" required error={f.farmerError?.nin} hint="11-digit National Identification Number">
              <Input
                value={f.farmer.nin}
                onChange={(e) => f.setFarmer({ ...f.farmer, nin: e.target.value.replace(/\D/g, '').slice(0, 11) })}
                error={!!f.farmerError?.nin}
                inputMode="numeric"
                maxLength={11}
                placeholder="e.g. 12345678901"
              />
            </Field>
            <Field label="Date of Birth"><Input type="date" value={f.farmer.dateOfBirth} onChange={(e) => f.setFarmer({ ...f.farmer, dateOfBirth: e.target.value })} /></Field>
            <Field label="Education Level">
              <Select value={f.farmer.educationLevel} onChange={(e) => f.setFarmer({ ...f.farmer, educationLevel: e.target.value })}>
                <option value="">Select...</option>
                {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
            </Field>
            <Field label="Household Size"><Input type="number" min={0} value={f.farmer.householdSize} onChange={(e) => f.setFarmer({ ...f.farmer, householdSize: e.target.value })} placeholder="e.g. 5" /></Field>
            <Field label="Dependents"><Input type="number" min={0} value={f.farmer.dependents} onChange={(e) => f.setFarmer({ ...f.farmer, dependents: e.target.value })} placeholder="e.g. 3" /></Field>
            <Field label="Income Band">
              <Select value={f.farmer.incomeBand} onChange={(e) => f.setFarmer({ ...f.farmer, incomeBand: e.target.value })}>
                <option value="">Select...</option>
                {INCOME_BANDS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
              </Select>
            </Field>
          </div>
        </section>
        <div>
          <h4 className="text-xs font-bold text-primary-strong uppercase tracking-wider mb-2">Farm Plots</h4>
          <FarmListEditor
            value={f.farmer.farms}
            onChange={(farms) => f.setFarmer({ ...f.farmer, farms })}
            errors={f.farmErrors}
            wide={wide}
            homeAddress={{ address: f.residential.address, state: f.residential.state, lga: f.residential.lga }}
          />
        </div>
      </div>
    );
  }

  if (section === 'Extension') {
    return (
      <section className={`${card} space-y-5`}>
        <h3 className="text-sm font-bold text-primary-strong uppercase tracking-widest">Extension Worker</h3>
        <div className={grid}>
          <Field label="Assigned Region" required error={f.extensionError}>
            <Select value={f.extension.regionId} onChange={(e) => f.setExtension({ ...f.extension, regionId: e.target.value })} error={!!f.extensionError}>
              <option value="">Select region...</option>
              {regions.map((r: any) => <option key={r.id} value={r.id}>{r.name}{r.district ? ` (${r.district})` : ''}</option>)}
            </Select>
          </Field>
          <Field label="Active Cases"><Input type="number" min={0} value={f.extension.activeCases} onChange={(e) => f.setExtension({ ...f.extension, activeCases: e.target.value })} placeholder="e.g. 0" /></Field>
        </div>
        <div>
          <label className="block text-xs font-semibold text-content uppercase tracking-wider mb-2">Specialties</label>
          <div className={wide ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-2'}>
            {specialties.map((sp: any) => {
              const active = f.extension.specialtyIds.includes(sp.id);
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => f.setExtension({ ...f.extension, specialtyIds: active ? f.extension.specialtyIds.filter((x) => x !== sp.id) : [...f.extension.specialtyIds, sp.id] })}
                  className={`text-left rounded-xl border px-3 py-2 transition-all ${active ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:border-line-strong'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-semibold ${active ? 'text-primary-strong' : 'text-content'}`}>{sp.name}</span>
                    {active && <Check className="w-3.5 h-3.5 text-primary" />}
                  </div>
                  {sp.description && <p className="text-xs text-muted mt-0.5">{sp.description}</p>}
                </button>
              );
            })}
            {specialties.length === 0 && <span className="text-xs text-faint">No specialties available.</span>}
          </div>
        </div>
      </section>
    );
  }

  if (section === 'Office') {
    return (
      <section className={`${card} space-y-5`}>
        <h3 className="text-sm font-bold text-primary-strong uppercase tracking-widest">Office Profile</h3>
        <div className={grid}>
          <Field label="Employee Code"><Input value={f.office.employeeCode} onChange={(e) => f.setOffice({ ...f.office, employeeCode: e.target.value })} placeholder="e.g. EMP-001" /></Field>
          <Field label="Job Title"><Input value={f.office.jobTitle} onChange={(e) => f.setOffice({ ...f.office, jobTitle: e.target.value })} placeholder="e.g. Data Analyst" /></Field>
          <Field label="Department"><Input value={f.office.department} onChange={(e) => f.setOffice({ ...f.office, department: e.target.value })} placeholder="e.g. Operations" /></Field>
          <Field label="Designation"><Input value={f.office.designation} onChange={(e) => f.setOffice({ ...f.office, designation: e.target.value })} placeholder="e.g. Senior" /></Field>
        </div>
      </section>
    );
  }

  const regionName = regions.find((r: any) => r.id === f.extension.regionId)?.name;
  const specialtyNames = f.extension.specialtyIds
    .map((id: string) => specialties.find((s: any) => s.id === id)?.name)
    .filter(Boolean);
  const avatarSrc = resolveMediaSrc(f.person.profilePicture);

  return (
    <div className="space-y-4">
      {/* Identity */}
      <section className={`${card} space-y-3`}>
        <div className="flex items-center gap-3">
          {avatarSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarSrc} alt="" className="h-12 w-12 rounded-full object-cover border border-line" />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary-strong">
              {(f.person.firstName?.[0] ?? '') + (f.person.lastName?.[0] ?? '') || '?'}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-content">{f.person.firstName} {f.person.lastName}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {f.roles.map((r) => <span key={r} className="rounded-full bg-primary-soft border border-primary/20 px-2.5 py-0.5 text-xs font-semibold text-primary-strong">{r}</span>)}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm text-muted">
          <span>📧 {f.person.email || '—'}</span>
          <span>📞 {f.person.phone || '—'}</span>
          {(f.residential.address || f.residential.lga || f.residential.state) && (
            <span className="sm:col-span-2">📍 {[f.residential.address, f.residential.lga, f.residential.state].filter(Boolean).join(', ')}</span>
          )}
        </div>
      </section>

      {/* Farmer profile detail */}
      {f.roles.includes('FARMER') && (
        <section className={`${card} space-y-3`}>
          <h3 className="text-xs font-bold text-faint uppercase tracking-widest flex items-center gap-1.5"><Sprout className="w-3.5 h-3.5 text-primary" /> Farmer Profile</h3>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
            <DL label="NIN" value={f.farmer.nin} />
            <DL label="Gender" value={f.farmer.gender} />
            <DL label="Date of Birth" value={f.farmer.dateOfBirth} />
            <DL label="Education" value={f.farmer.educationLevel} />
            <DL label="Household" value={f.farmer.householdSize} />
            <DL label="Dependents" value={f.farmer.dependents} />
            <DL label="Income Band" value={f.farmer.incomeBand} />
          </dl>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-faint mb-1.5">
              Production units ({f.farmer.farms.length})
            </p>

            {/* Plot boundaries drawn before saving. Checking the map here is the difference between
                catching a mis-tapped boundary now and discovering it on the directory later. */}
            <div className="mb-3">
              <FarmReviewMap
                farms={f.farmer.farms.map((farm, i) => ({
                  label: `${PRODUCTION_TYPES.find((t) => t.value === (farm.productionType || 'CROP'))?.label ?? 'Crop plot'} ${i + 1}${farm.lga ? ` — ${farm.lga}` : ''}`,
                  latitude: farm.latitude ? Number(farm.latitude) : null,
                  longitude: farm.longitude ? Number(farm.longitude) : null,
                  boundary: farm.farmCoordinates,
                  photoCoords: farm.photoCoords ?? null,
                }))}
              />
            </div>

            <ul className="space-y-1.5">
              {f.farmer.farms.map((farm, i) => {
                const photoSrc = resolveMediaSrc(farm.farmPhoto);
                return (
                  <li key={farm.uid} className="flex items-center gap-3 rounded-lg bg-subtle border border-line px-3 py-2">
                    {photoSrc && (
                      // Bigger than a row icon: on Review the photo is evidence to be looked at,
                      // not decoration.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoSrc} alt={`Farm ${i + 1} photo`} className="h-14 w-14 shrink-0 rounded-lg object-cover border border-line" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="rounded-md bg-surface border border-line px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                          {PRODUCTION_TYPES.find((t) => t.value === (farm.productionType || 'CROP'))?.label ?? 'Crop plot'}
                        </span>
                        <span className="truncate text-sm text-content">
                          {[farm.lga, farm.state].filter(Boolean).join(', ') || 'Unmapped'}
                        </span>
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {summariseFarmDraft(farm, animalNameById)}
                      </span>
                    </span>

                    {/* Feed distress is the framework's strongest early signal, so Review shows it
                        rather than leaving it two clicks away in the section it was typed in. */}
                    {feedBadge(worstFeedAffordability(farm))}

                    {farm.farmPhoto && (
                      <span className={`shrink-0 text-[11px] font-semibold ${farm.photoCoords ? 'text-success' : 'text-warning'}`}>
                        {farm.photoCoords ? '📍 GPS' : 'no GPS'}
                      </span>
                    )}
                    {/* Hectares only for a crop plot: the figure is CALCULATED from the drawn
                        boundary, so on a pond or a herd it would always read "0 ha" and mean nothing. */}
                    {(farm.productionType || 'CROP') === 'CROP' && (
                      <span className="shrink-0 text-xs font-semibold text-primary-strong">{String(farm.farmSize || '0').replace(/ha|hectares?/gi, '').trim() || '0'} ha</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* Extension worker detail */}
      {f.roles.includes('EXTENSION_WORKER') && (
        <section className={`${card} space-y-3`}>
          <h3 className="text-xs font-bold text-faint uppercase tracking-widest">Extension Worker</h3>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
            <DL label="Region" value={regionName} />
            <DL label="Active Cases" value={f.extension.activeCases} />
          </dl>
          {specialtyNames.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-faint mb-1.5">Specialties</p>
              <div className="flex flex-wrap gap-1.5">
                {specialtyNames.map((n: string) => <span key={n} className="rounded-full bg-subtle border border-line px-2.5 py-0.5 text-xs font-medium text-content">{n}</span>)}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Office user detail */}
      {f.roles.includes('OFFICE_USER') && (
        <section className={`${card} space-y-3`}>
          <h3 className="text-xs font-bold text-faint uppercase tracking-widest">Office Profile</h3>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
            <DL label="Employee Code" value={f.office.employeeCode} />
            <DL label="Job Title" value={f.office.jobTitle} />
            <DL label="Department" value={f.office.department} />
            <DL label="Designation" value={f.office.designation} />
          </dl>
        </section>
      )}

      <p className="text-center text-xs text-faint">Review the details, then {f.isEdit ? 'save changes' : 'create the user'}.</p>
    </div>
  );
}
