import { FarmDraft, FarmErrors, FishDraft, LivestockAnimalDraft, LivestockDraft, PersonDraft, PersonErrors, NIGERIAN_STATES } from './farmer-form.model';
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
    productionType: 'CROP',
    fish: emptyFishDraft(),
    livestock: emptyLivestockDraft(),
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
 * One line describing what a unit holds, for the Review step.
 *
 * Type-aware because the alternative was wrong rather than merely thin: the review row printed the
 * crop list unconditionally, so a fish pond read "no crops" and a herd of forty goats read "no crops"
 * — on the last screen before the record is created.
 *
 * [animalNameById] comes from the animal-types catalogue; a herd stores type ids, not names.
 */
export function summariseFarmDraft(f: FarmDraft, animalNameById?: Map<string, string>): string {
  if (f.productionType === 'FISH') {
    const parts = [
      f.fish.unitCount ? `${f.fish.unitCount} unit(s)` : null,
      f.fish.species.length ? f.fish.species.map((s) => s.toLowerCase()).join(', ') : null,
      f.fish.stockingQuantity ? `${f.fish.stockingQuantity} stocked` : null,
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'nothing recorded yet';
  }

  if (f.productionType === 'LIVESTOCK') {
    const animals = f.livestock.animals.filter((a) => a.animalTypeId);
    if (animals.length === 0) return 'no animals added';
    return animals
      .map((a) => `${a.count || 0} ${animalNameById?.get(a.animalTypeId)?.toLowerCase() ?? 'animals'}`)
      .join(', ');
  }

  return f.crops.join(', ') || 'no crops';
}

/**
 * The worst feed answer this unit carries, or undefined for a crop plot.
 *
 * Worst, not average — the same rule the vulnerability score itself applies, because one collapsing
 * enterprise is the distress signal and averaging it against a healthy one hides it.
 */
export function worstFeedAffordability(f: FarmDraft): string | undefined {
  if (f.productionType === 'FISH') return f.fish.feedAffordability || undefined;
  if (f.productionType === 'LIVESTOCK') {
    return ['CANNOT', 'STRUGGLING', 'AFFORD']
      .find((level) => f.livestock.animals.some((a) => a.feedAffordability === level));
  }
  return undefined;
}

export function emptyFishDraft(): FishDraft {
  return {
    cultureSystem: '', unitCount: '', unitSize: '', species: [], speciesOther: '',
    stockingQuantity: '', productionStage: '', waterSource: '', feedType: '', feedAffordability: '',
  };
}

export function emptyLivestockDraft(): LivestockDraft {
  return {
    animals: [], housingSystem: '', waterAccess: '', veterinaryAccess: '',
    recentLossCount: '', recentLossCause: '',
  };
}

/**
 * Fill in whatever a stored draft predates.
 *
 * A registration draft is the form state saved verbatim, and drafts live for 30 days — so one saved
 * before fish and livestock existed has no `productionType`, no `fish` and no `livestock` at all.
 * Resuming it would reach straight into `undefined` the moment anything touched those. This is what
 * makes an old draft open as the crop plot it was.
 */
export function normaliseFarmDraft(f: Partial<FarmDraft> & { uid?: string }): FarmDraft {
  return {
    ...createFarmDraft(),
    ...f,
    uid: f.uid || uid(),
    productionType: f.productionType || 'CROP',
    fish: { ...emptyFishDraft(), ...(f.fish ?? {}) },
    livestock: {
      ...emptyLivestockDraft(),
      ...(f.livestock ?? {}),
      // Animal rows need a client key of their own; one saved before these existed has none.
      animals: (f.livestock?.animals ?? []).map((a) => ({ ...createAnimalDraft(), ...a, uid: a.uid || uid() })),
    },
    crops: f.crops ?? [],
    farmCoordinates: f.farmCoordinates ?? [],
  };
}

export function createAnimalDraft(): LivestockAnimalDraft {
  return { uid: uid(), animalTypeId: '', count: '', purpose: '', feedType: '', feedAffordability: '' };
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
    productionType: f?.productionType || 'CROP',
    fish: f?.fish
      ? {
          cultureSystem: f.fish.cultureSystem ?? '',
          unitCount: f.fish.unitCount != null ? String(f.fish.unitCount) : '',
          unitSize: f.fish.unitSize ?? '',
          species: Array.isArray(f.fish.species) ? f.fish.species : [],
          speciesOther: f.fish.speciesOther ?? '',
          stockingQuantity: f.fish.stockingQuantity != null ? String(f.fish.stockingQuantity) : '',
          productionStage: f.fish.productionStage ?? '',
          waterSource: f.fish.waterSource ?? '',
          feedType: f.fish.feedType ?? '',
          feedAffordability: f.fish.feedAffordability ?? '',
        }
      : emptyFishDraft(),
    livestock: f?.livestock
      ? {
          animals: (f.livestock.animals ?? []).map((a: any) => ({
            uid: uid(),
            animalTypeId: a.animalTypeId ?? '',
            count: a.count != null ? String(a.count) : '',
            purpose: a.purpose ?? '',
            feedType: a.feedType ?? '',
            feedAffordability: a.feedAffordability ?? '',
          })),
          housingSystem: f.livestock.housingSystem ?? '',
          waterAccess: f.livestock.waterAccess ?? '',
          veterinaryAccess: f.livestock.veterinaryAccess ?? '',
          recentLossCount: f.livestock.recentLosses?.count != null ? String(f.livestock.recentLosses.count) : '',
          recentLossCause: f.livestock.recentLosses?.cause ?? '',
        }
      : emptyLivestockDraft(),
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

  // The mapped boundary is demanded of crop plots only. farmSize is CALCULATED from those pins, so
  // for a plot the pins are the size. A pond or a paddock has no drawn area to speak of — §3.2 asks
  // for the site to be GPS-located, which is a point, not a polygon — and demanding four corners of
  // a herd would simply block registering one.
  if (f.productionType === 'CROP') {
    const corners = f.farmCoordinates?.length ?? 0;
    if (corners < MIN_PLOT_CORNERS) {
      errors.farmCoordinates = `Drop a pin on each corner of the plot — ${MIN_PLOT_CORNERS} minimum (${corners} so far)`;
    } else if (!isPlotMapped(f.farmCoordinates)) {
      errors.farmCoordinates = 'These pins enclose no area — check that each one sits on a different corner';
    }
    if (f.crops.length === 0) errors.crops = 'Select at least one crop';
  }

  // Feed is the framework's strongest early distress signal (§3.4, §4.3), which is why it is the one
  // mandatory answer on both types — and why the backend column is NOT NULL. A pond or a herd
  // recorded without it is a registration nobody can score.
  if (f.productionType === 'FISH') {
    if (!f.fish.feedAffordability) errors.fishFeedAffordability = 'Say whether they can afford feed';
    if (f.fish.species.includes('OTHER') && !f.fish.speciesOther.trim()) {
      errors.fishSpeciesOther = 'Name the other species';
    }
  }

  if (f.productionType === 'LIVESTOCK') {
    const animals = f.livestock.animals.filter((a) => a.animalTypeId);
    if (animals.length === 0) {
      errors.animals = 'Add at least one animal type';
    } else if (animals.some((a) => !a.feedAffordability)) {
      errors.animals = 'Say whether they can afford feed for each animal';
    } else if (new Set(animals.map((a) => a.animalTypeId)).size !== animals.length) {
      // The backend has UNIQUE (farm_id, animal_type_id): two "Goats" rows would double that herd in
      // every roll-up, so it is refused there. Catching it here names the problem instead.
      errors.animals = 'Each animal type can only be listed once — merge the duplicates';
    }
  }

  return errors;
}

/**
 * Is this plot worth saving/validating at all? A pristine placeholder row (the form always renders
 * one) is not — demanding four corners of a plot nobody started would block every farmer who has no
 * farm recorded yet. Shared by validation and payload building so the two can't disagree about what
 * counts as a real plot.
 */
export const isMeaningfulFarm = (f: FarmDraft): boolean =>
  !!(f.id || f.state || f.lga || f.location.trim() || f.farmSize.trim() || f.crops.length > 0 ||
     f.farmCoordinates.length > 0 ||
     // A unit whose type was switched away from CROP is meant, even if nothing else is filled in yet.
     f.productionType !== 'CROP' ||
     f.fish.feedAffordability || f.fish.cultureSystem || f.fish.species.length > 0 ||
     f.livestock.animals.some((a) => a.animalTypeId));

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
    productionType: f.productionType || 'CROP',
    // Exactly one of these three is sent. The backend refuses a unit carrying another type's payload
    // — a CROP row with a pond would otherwise write nothing and look like a successful registration
    // of an empty plot — so the form must not send the halves the user did not fill in.
    cropIds: f.productionType === 'CROP'
      ? (f.crops.map((name) => idByName?.get(name.trim().toLowerCase())).filter(Boolean) as string[])
      : undefined,
    fish: f.productionType === 'FISH' ? toFishPayload(f.fish) : undefined,
    livestock: f.productionType === 'LIVESTOCK' ? toLivestockPayload(f.livestock) : undefined,
    landTenure: clean(f.landTenure),
    farmPhoto: clean(f.farmPhoto),
  };
}

function toFishPayload(fish: FishDraft) {
  return {
    cultureSystem: fish.cultureSystem || undefined,
    unitCount: toInt(fish.unitCount),
    unitSize: clean(fish.unitSize),
    species: fish.species,
    // Only meaningful alongside OTHER; sending it otherwise stores a note against a named species.
    speciesOther: fish.species.includes('OTHER') ? clean(fish.speciesOther) : undefined,
    stockingQuantity: toInt(fish.stockingQuantity),
    productionStage: fish.productionStage || undefined,
    waterSource: fish.waterSource || undefined,
    feedType: fish.feedType || undefined,
    // Not optional, and not defaulted: the backend column is NOT NULL and validation above has
    // already refused an empty one, so a default here would only mask that.
    feedAffordability: fish.feedAffordability,
  };
}

function toLivestockPayload(livestock: LivestockDraft) {
  return {
    // Rows the user added but never chose a type for are dropped rather than sent as blanks.
    animals: livestock.animals
      .filter((a) => a.animalTypeId)
      .map((a) => ({
        animalTypeId: a.animalTypeId,
        count: toInt(a.count) ?? 0,
        purpose: a.purpose || undefined,
        feedType: clean(a.feedType),
        feedAffordability: a.feedAffordability,
      })),
    housingSystem: livestock.housingSystem || undefined,
    waterAccess: livestock.waterAccess || undefined,
    veterinaryAccess: livestock.veterinaryAccess || undefined,
    // The pair travels together or not at all: a cause with no count is not a loss anybody recorded.
    recentLosses: livestock.recentLossCount.trim()
      ? { count: toInt(livestock.recentLossCount) ?? 0, cause: livestock.recentLossCause || 'UNKNOWN' }
      : undefined,
  };
}

// buildCreateFarmerPayload was here. It assembled the whole create-farmer request and had exactly
// one caller, useAddFarmerForm, which nothing rendered: /dashboard/farmers has redirected into the
// users directory since that page was consolidated. UserComposer is the live create-a-farmer flow
// and builds its own body; toFarmPayload above is the part that was genuinely shared.
