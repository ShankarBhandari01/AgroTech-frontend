import { FarmerStatus } from '@/types';

/**
 * Form model for creating/editing a farmer. Kept framework-free (no React) so the shapes and the
 * option lists are a single source of truth shared by the add-wizard, the profile editor, and the
 * pure validation/payload logic in `farmer-form.logic.ts`.
 */

// ---- Option lists (single source of truth for every farmer form) -----------------------------

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
  'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi',
  'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo',
  'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'FCT',
] as const;

// CROP_OPTIONS was here. Crops are now reference data: the backend keys a farm's crops on
// `crops.id` so they can be joined to crop-health, and the list is fetched with `useCropLookup`
// (src/lib/queries/crops/crops.ts). A hardcoded copy would offer names that resolve to no id, and
// those crops would be dropped from the payload in silence. Seeded server-side by V48.

export const EDUCATION_LEVELS = ['None', 'Primary', 'Secondary', 'Tertiary'] as const;

export const LAND_TENURES = ['Owned', 'Leased', 'Family'] as const;

export const INCOME_BANDS = [
  { value: 'Low', label: 'Low (< 50,000 NGN)' },
  { value: 'Medium', label: 'Medium (50k – 200k NGN)' },
  { value: 'High', label: 'High (> 200k NGN)' },
] as const;

// ---- Draft shapes (form-local, all-strings for controlled inputs) ----------------------------

export interface LatLng {
  lat: number;
  lng: number;
}

/**
 * One land plot as edited in the form. `uid` is a client-only stable key (never sent) so React can
 * keep list identity across add/remove without re-mounting every row; `id` is the server id, present
 * only when editing an existing plot so the backend upserts rather than duplicating.
 */
export interface FarmDraft {
  uid: string;
  id?: string;
  state: string;
  lga: string;
  location: string;
  latitude: string;
  longitude: string;
  farmCoordinates: LatLng[];
  farmSize: string;
  crops: string[];
  landTenure: string;
  farmPhoto: string;
  /** Server-extracted EXIF GPS of the uploaded farm photo (drives live in-boundary verification). */
  photoCoords?: LatLng | null;
}

/** The person half of the form — everything that belongs to the farmer, not a specific plot. */
export interface PersonDraft {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  dateOfBirth: string;
  phone: string;
  nin: string;
  gender: string;
  educationLevel: string;
  status: FarmerStatus;
  householdSize: string;
  dependents: string;
  incomeBand: string;
  supportReceived: string;
  marketAccess: string;
  profilePicture: string;
  address: string;
  state: string;
  lga: string;
}

export type PersonErrors = Partial<Record<keyof PersonDraft, string>>;
export type FarmErrors = Partial<Record<keyof FarmDraft, string>>;
