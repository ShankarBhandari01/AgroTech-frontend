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
 * Hydrate an existing farm (from the API, already normalized so crops/farmCoordinates are arrays)
 * into an editable FarmDraft — used when editing a farmer outside the add-wizard. Keeps the server
 * `id` so the save upserts the same plot rather than duplicating it.
 */
export function farmToDraft(f: any): FarmDraft {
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
    crops: Array.isArray(f?.crops) ? f.crops : (f?.crops ? [f.crops] : []),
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

/** One FarmDraft → the backend FarmRequest shape (person-agnostic, reused by add & edit). */
export function toFarmPayload(f: FarmDraft) {
  return {
    id: f.id || undefined,
    state: f.state || undefined,
    lga: clean(f.lga),
    location: clean(f.location),
    latitude: toFloat(f.latitude),
    longitude: toFloat(f.longitude),
    farmCoordinates: f.farmCoordinates.length > 0 ? f.farmCoordinates : undefined,
    farmSize: clean(f.farmSize),
    crops: f.crops,
    landTenure: clean(f.landTenure),
    farmPhoto: clean(f.farmPhoto),
  };
}

/**
 * Assemble the create-farmer request posted to /admin-dashboard/users. Person fields stay flat under
 * `userProfile`; every plot goes in `userProfile.farms`. `address` mirrors the first plot's location
 * for the directory's address column.
 */
export function buildCreateFarmerPayload(person: PersonDraft, farms: FarmDraft[]) {
  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(person.firstName.trim())}&background=ecfdf5&color=047857`;
  return {
    firstName: person.firstName.trim(),
    lastName: person.lastName.trim(),
    email: person.email.trim(),
    password: person.password,
    phone: person.phone.trim(),
    address: clean(person.address),
    state: clean(person.state),
    lga: clean(person.lga),
    userProfile: {
      nin: clean(person.nin),
      gender: person.gender || undefined,
      dateOfBirth: person.dateOfBirth || undefined,
      educationLevel: person.educationLevel || undefined,
      status: person.status,
      householdSize: toInt(person.householdSize),
      dependents: toInt(person.dependents),
      incomeBand: clean(person.incomeBand),
      supportReceived: clean(person.supportReceived),
      marketAccess: clean(person.marketAccess),
      profilePicture: clean(person.profilePicture) ?? fallbackAvatar,
      farms: farms.map(toFarmPayload),
    },
  };
}
