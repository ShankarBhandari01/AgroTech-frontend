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

// ---- Production types and their vocabularies ------------------------------------------------
//
// These mirror the CHECK constraints in V47 one for one. They are deliberately hardcoded rather than
// fetched, unlike crops and animal types: these are SCALES the vulnerability model reasons over
// (how a farmer feeds their stock, what stage the fish are at), not catalogues of things that exist
// in the world. An admin adding a fourth feed-affordability value would break the ordering the score
// depends on. Crops and animal types are fetched precisely because they are the opposite.

export const PRODUCTION_TYPES = [
  { value: 'CROP', label: 'Crop plot' },
  { value: 'FISH', label: 'Fish farming' },
  { value: 'LIVESTOCK', label: 'Livestock' },
] as const;

export const CULTURE_SYSTEMS = [
  { value: 'EARTHEN_POND', label: 'Earthen pond' },
  { value: 'CONCRETE_TANK', label: 'Concrete tank' },
  { value: 'TARPAULIN_TANK', label: 'Tarpaulin (plastic) tank' },
  { value: 'CAGE_OR_PEN', label: 'Cage or pen in creek/river' },
] as const;

export const FISH_SPECIES = [
  { value: 'CATFISH', label: 'African catfish' },
  { value: 'TILAPIA', label: 'Tilapia' },
  { value: 'HETEROCLARIAS', label: 'Heteroclarias' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const PRODUCTION_STAGES = [
  { value: 'FINGERLING', label: 'Fingerling' },
  { value: 'JUVENILE', label: 'Juvenile' },
  { value: 'GROW_OUT', label: 'Grow-out' },
  { value: 'READY_FOR_HARVEST', label: 'Ready for harvest' },
] as const;

export const WATER_SOURCES = [
  { value: 'BOREHOLE', label: 'Borehole' },
  { value: 'WELL', label: 'Well' },
  { value: 'RIVER_CREEK', label: 'River or creek' },
  { value: 'RAIN_FED', label: 'Rain-fed' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const FISH_FEED_TYPES = [
  { value: 'COMMERCIAL_FLOATING', label: 'Commercial floating pellets' },
  { value: 'COMMERCIAL_SINKING', label: 'Commercial sinking pellets' },
  { value: 'LOCALLY_FORMULATED', label: 'Locally formulated' },
  { value: 'FARM_MADE', label: 'Farm-made / substitutes' },
] as const;

/**
 * Ordered best → worst, and that order matters: the vulnerability score takes the WORST answer a
 * farmer gave across all their enterprises, because one collapsing enterprise is the distress signal
 * and averaging it against a healthy one hides exactly the farmer the system exists to find.
 */
export const FEED_AFFORDABILITY = [
  { value: 'AFFORD', label: 'Can afford & access it' },
  { value: 'STRUGGLING', label: 'Struggling to' },
  { value: 'CANNOT', label: 'Cannot' },
] as const;

export const ANIMAL_PURPOSES = [
  { value: 'MEAT', label: 'Meat' },
  { value: 'EGGS', label: 'Eggs' },
  { value: 'BREEDING', label: 'Breeding' },
  { value: 'DAIRY', label: 'Dairy' },
  { value: 'MIXED', label: 'Mixed' },
] as const;

export const HOUSING_SYSTEMS = [
  { value: 'FREE_RANGE', label: 'Free-range (scavenging)' },
  { value: 'SEMI_INTENSIVE', label: 'Semi-intensive' },
  { value: 'INTENSIVE', label: 'Intensive (housed)' },
] as const;

export const WATER_ACCESS = [
  { value: 'RELIABLE', label: 'Reliable' },
  { value: 'UNRELIABLE', label: 'Unreliable' },
] as const;

export const VETERINARY_ACCESS = [
  { value: 'VET_AND_VACCINES', label: 'Vet and vaccines' },
  { value: 'VACCINES_ONLY', label: 'Vaccines only' },
  { value: 'NONE', label: 'None' },
] as const;

export const LOSS_CAUSES = [
  { value: 'DISEASE', label: 'Disease' },
  { value: 'FLOOD', label: 'Flood' },
  { value: 'THEFT', label: 'Theft' },
  { value: 'UNKNOWN', label: 'Unknown' },
] as const;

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
/**
 * The fish half of a production unit (framework §3.2). Numbers are held as strings, the same as
 * latitude/longitude — a half-typed number is a valid intermediate state in a form and an invalid one
 * in a model.
 */
export interface FishDraft {
  cultureSystem: string;
  unitCount: string;
  unitSize: string;
  species: string[];
  speciesOther: string;
  stockingQuantity: string;
  productionStage: string;
  waterSource: string;
  feedType: string;
  feedAffordability: string;
}

/** One animal type kept, with its own count and feed answer (§4.3). */
export interface LivestockAnimalDraft {
  uid: string;
  /** An id from the animal-types catalogue — which carries the TLU weight the score uses. */
  animalTypeId: string;
  count: string;
  purpose: string;
  feedType: string;
  feedAffordability: string;
}

/** The livestock half (§4.1): holding-level answers, plus one row per animal type. */
export interface LivestockDraft {
  animals: LivestockAnimalDraft[];
  housingSystem: string;
  waterAccess: string;
  veterinaryAccess: string;
  recentLossCount: string;
  recentLossCause: string;
}

export interface FarmDraft {
  uid: string;
  id?: string;
  /** `CROP` | `FISH` | `LIVESTOCK`. Decides which of [fish]/[livestock]/[crops] is captured. */
  productionType: string;
  fish: FishDraft;
  livestock: LivestockDraft;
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
/**
 * Keyed by FarmDraft field, plus the few sub-field errors the type-specific sections raise. `fish`
 * and `livestock` are whole objects on the draft, so an error about one field inside them has no
 * key of its own without these.
 */
export type FarmErrors = Partial<Record<keyof FarmDraft, string>> & {
  fishFeedAffordability?: string;
  fishSpeciesOther?: string;
  animals?: string;
};
