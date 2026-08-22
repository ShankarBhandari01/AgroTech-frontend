import { FarmDraft, FarmErrors, PersonDraft, PersonErrors, NIGERIAN_STATES } from './farmer-form.model';
import { MIN_PLOT_CORNERS, isPlotMapped } from '@/lib/utils/geo-calculator';

/**
 * Pure, React-free form logic: draft factories, validation, and API payload building. Isolated here
 * so it can be unit-tested and reused by both the add-wizard and the profile editor without pulling
 * in component state.
 */

/** Map a geocoder state string ("Kaduna State", "Federal Capital Territory") to a dropdown option. */
export const toStateOption = (s?: string): string | undefined => {
  if (!s) return undefined;
  if (/federal capital territory|abuja/i.test(s)) return 'FCT';
  const stripped = s.replace(/\s*state$/i, '').trim().toLowerCase();
  return (NIGERIAN_STATES as readonly string[]).find((opt) => opt.toLowerCase() === stripped);
};

/** Collision-resistant client-only id for list keys (crypto when available, else random+time). */
export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createFarmDraft(): FarmDraft {
  return {
    uid: uid(),
    state: '',
    lga: '',
    location: '',
    latitude: '',
    longitude: '',
    farmCoordinates: [],
    farmSize: '',
    crops: [],
    landTenure: '',
    farmPhoto: '',
  };
}

/**
 * Hydrate an existing farm (from the API, already normalized so farmCoordinates is an array) into an
 * editable FarmDraft — used when editing a farmer outside the add-wizard. Keeps the server `id` so
 * the save upserts the same plot rather than duplicating it.
 *
 * The form holds crop NAMES, not ids: that keeps the picker, the validation and every draft payload
 * unchanged, and means a draft saved before crops became a foreign key still hydrates. [nameById]
 * turns what the server now sends (`cropIds`) back into those names; a farm from an older response
 * that still carries `crops` is read as-is.
 */
export function farmToDraft(f: any, nameById?: Map<string, string>): FarmDraft {
  return {
    uid: uid(),
    id: f?.id,
    state: f?.state ?? '',
    lga: f?.lga ?? '',
    location: f?.location ?? '',
    latitude: f?.latitude != null ? String(f.latitude) : '',
    longitude: f?.longitude != null ? String(f.longitude) : '',
    farmCoordinates: Array.isArray(f?.farmCoordinates) ? f.farmCoordinates : [],
    farmSize: f?.farmSize ?? '',
    crops: cropNames(f, nameById),
    landTenure: f?.landTenure ?? '',
    farmPhoto: f?.farmPhoto ?? '',
    photoCoords: f?.photoLat != null && f?.photoLng != null ? { lat: f.photoLat, lng: f.photoLng } : null,
  };
}

export function createPersonDraft(): PersonDraft {
  return {
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    dateOfBirth: '',
    phone: '',
    nin: '',
    gender: '',
    educationLevel: '',
    status: 'Active',
    householdSize: '',
    dependents: '',
    incomeBand: '',
    supportReceived: '',
    marketAccess: '',
    profilePicture: '',
    address: '',
    state: '',
    lga: '',
  };
}

/** Progressive 11-digit formatting: `0803 123 4567`. */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

// ---- Validation ------------------------------------------------------------------------------

export function validatePerson(p: PersonDraft): PersonErrors {
  const errors: PersonErrors = {};
  if (!p.firstName.trim()) errors.firstName = 'First name is required';
  if (!p.lastName.trim()) errors.lastName = 'Last name is required';
  if (!p.email.trim()) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())) {
    errors.email = 'Enter a valid email address';
  }
  if (!p.password.trim()) errors.password = 'Password is required';
  if (!p.phone.trim()) {
    errors.phone = 'Phone number is required';
  } else if (!/^0\d{10}$/.test(p.phone.replace(/\s+/g, ''))) {
    errors.phone = 'Use an 11-digit number starting with 0';
  }
  // NIN (National Identification Number) is mandatory and always exactly 11 digits.
  const nin = (p.nin || '').trim();
  if (!nin) {
    errors.nin = 'NIN is required';
  } else if (!/^\d{11}$/.test(nin)) {
    errors.nin = 'NIN must be exactly 11 digits';
  }
  return errors;
}

export function validateFarm(f: FarmDraft): FarmErrors {
  const errors: FarmErrors = {};
  if (!f.state) errors.state = 'Select a state';
  if (!f.lga.trim()) errors.lga = 'LGA is required';
  if (!f.location.trim()) errors.location = 'Location is required';
  // The boundary is the size: farmSize is calculated from the pins and can't be typed, so checking
  // the pins covers both. A count alone isn't enough — four pins in a line have no area, and would
  // otherwise sail through as a mapped plot with "0" hectares.
  const corners = f.farmCoordinates?.length ?? 0;
  if (corners < MIN_PLOT_CORNERS) {
    errors.farmCoordinates = `Drop a pin on each corner of the plot — ${MIN_PLOT_CORNERS} minimum (${corners} so far)`;
  } else if (!isPlotMapped(f.farmCoordinates)) {
    errors.farmCoordinates = 'These pins enclose no area — check that each one sits on a different corner';
  }
  if (f.crops.length === 0) errors.crops = 'Select at least one crop';
  return errors;
}

/**
 * Is this plot worth saving/validating at all? A pristine placeholder row (the form always renders
 * one) is not — demanding four corners of a plot nobody started would block every farmer who has no
 * farm recorded yet. Shared by validation and payload building so the two can't disagree about what
 * counts as a real plot.
 */
export const isMeaningfulFarm = (f: FarmDraft): boolean =>
  !!(f.id || f.state || f.lga || f.location.trim() || f.farmSize.trim() || f.crops.length > 0 || f.farmCoordinates.length > 0);

export const hasErrors = (errs: Record<string, unknown>): boolean => Object.keys(errs).length > 0;

// ---- Payload building ------------------------------------------------------------------------

/** Trim → undefined so we never send empty strings the backend would store as blank values. */
const clean = (v: string): string | undefined => {
  const t = v.trim();
  return t.length > 0 ? t : undefined;
};

const toInt = (v: string): number | undefined => (v.trim() ? parseInt(v, 10) : undefined);
const toFloat = (v: string): number | undefined => (v.trim() ? parseFloat(v) : undefined);

/**
 * The crop names to show for a farm, from whichever shape it arrived in.
 *
 * `cropIds` is what the backend sends now. `crops` is the older array of names, still present in
 * registration drafts saved before the change and in any cached response — resolving both is what
 * stops a 30-day-old draft resuming with an empty crops box.
 */
export function cropNames(f: any, nameById?: Map<string, string>): string[] {
  if (Array.isArray(f?.cropIds) && f.cropIds.length > 0) {
    // An id with no matching reference row is dropped rather than shown as a uuid: the picker only
    // offers real crops, so a stale id has nothing to select and nothing honest to display.
    return f.cropIds.map((id: string) => nameById?.get(id)).filter(Boolean) as string[];
  }
  if (Array.isArray(f?.crops)) return f.crops;
  return f?.crops ? [f.crops] : [];
}

/**
 * One FarmDraft → the backend FarmRequest shape (person-agnostic, reused by add & edit).
 *
 * [idByName] maps the form's crop names onto `cropIds`. Names that resolve to nothing are dropped:
 * the backend refuses an unknown id with a 400, and silently failing the whole registration because
 * one crop was renamed would be worse than saving the rest.
 */
export function toFarmPayload(f: FarmDraft, idByName?: Map<string, string>) {
  return {
    id: f.id || undefined,
    state: f.state || undefined,
    lga: clean(f.lga),
    location: clean(f.location),
    latitude: toFloat(f.latitude),
    longitude: toFloat(f.longitude),
    farmCoordinates: f.farmCoordinates.length > 0 ? f.farmCoordinates : undefined,
    farmSize: clean(f.farmSize),
    cropIds: f.crops
      .map((name) => idByName?.get(name.trim().toLowerCase()))
      .filter(Boolean) as string[],
    landTenure: clean(f.landTenure),
    farmPhoto: clean(f.farmPhoto),
  };
}

// buildCreateFarmerPayload was here. It assembled the whole create-farmer request and had exactly
// one caller, useAddFarmerForm, which nothing rendered: /dashboard/farmers has redirected into the
// users directory since that page was consolidated. UserComposer is the live create-a-farmer flow
// and builds its own body; toFarmPayload above is the part that was genuinely shared.
