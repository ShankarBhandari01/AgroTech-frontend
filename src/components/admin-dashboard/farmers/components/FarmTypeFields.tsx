'use client';

import React from 'react';
import clsx from 'clsx';
import { Plus, Trash2 } from 'lucide-react';
import { Field, Input, Select } from '@/components/ui/FormField';
import { useAnimalTypesQuery } from '@/lib/queries/animal-types/animal-types';
import {
  ANIMAL_PURPOSES,
  CULTURE_SYSTEMS,
  FEED_AFFORDABILITY,
  FISH_FEED_TYPES,
  FISH_SPECIES,
  FarmErrors,
  FishDraft,
  HOUSING_SYSTEMS,
  LOSS_CAUSES,
  LivestockDraft,
  PRODUCTION_STAGES,
  VETERINARY_ACCESS,
  WATER_ACCESS,
  WATER_SOURCES,
} from '../shared/farmer-form.model';
import { createAnimalDraft } from '../shared/farmer-form.logic';

/** A `<select>` over one of the closed vocabularies, with a blank "not recorded yet" option. */
function OptionSelect({
  value, onChange, options, placeholder, error,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly { value: string; label: string }[];
  placeholder: string;
  error?: string;
}) {
  return (
    <Select value={value} error={!!error} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </Select>
  );
}

// ---- Fish (framework §3.2) ---------------------------------------------------------------------

export function FishFields({
  fish, errors, onChange,
}: {
  fish: FishDraft;
  errors: FarmErrors;
  onChange: (patch: Partial<FishDraft>) => void;
}) {
  const toggleSpecies = (species: string) =>
    onChange({
      species: fish.species.includes(species)
        ? fish.species.filter((s) => s !== species)
        : [...fish.species, species],
    });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Culture system">
          <OptionSelect
            value={fish.cultureSystem}
            onChange={(v) => onChange({ cultureSystem: v })}
            options={CULTURE_SYSTEMS}
            placeholder="Not recorded"
          />
        </Field>
        <Field label="Number of units" hint="How many ponds, tanks or cages">
          <Input
            type="number" min="0" inputMode="numeric"
            value={fish.unitCount}
            onChange={(e) => onChange({ unitCount: e.target.value })}
            placeholder="e.g. 3"
          />
        </Field>
      </div>

      <Field label="Size of units" hint="Approximate dimensions or volume of each">
        <Input
          value={fish.unitSize}
          onChange={(e) => onChange({ unitSize: e.target.value })}
          placeholder="e.g. 20m x 10m, or 3,000 litres"
        />
      </Field>

      <Field label="Species farmed" error={errors.fishSpeciesOther}>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Species farmed">
          {FISH_SPECIES.map((s) => {
            const active = fish.species.includes(s.value);
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => toggleSpecies(s.value)}
                aria-pressed={active}
                className={clsx(
                  'inline-flex items-center rounded-xl border px-4 py-2 text-sm font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  active
                    ? 'border-primary bg-primary-soft text-primary-strong'
                    : 'border-line bg-surface text-muted hover:bg-subtle hover:border-line-strong',
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        {/* Only asked when OTHER is chosen — the framework's own escape hatch for a species the
            closed list does not name (§3.1). */}
        {fish.species.includes('OTHER') && (
          <Input
            className="mt-3"
            value={fish.speciesOther}
            error={!!errors.fishSpeciesOther}
            onChange={(e) => onChange({ speciesOther: e.target.value })}
            placeholder="Which other species?"
          />
        )}
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Stocking quantity" hint="Approximate number of fish currently stocked">
          <Input
            type="number" min="0" inputMode="numeric"
            value={fish.stockingQuantity}
            onChange={(e) => onChange({ stockingQuantity: e.target.value })}
            placeholder="e.g. 4000"
          />
        </Field>
        <Field label="Production stage">
          <OptionSelect
            value={fish.productionStage}
            onChange={(v) => onChange({ productionStage: v })}
            options={PRODUCTION_STAGES}
            placeholder="Not recorded"
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Water source">
          <OptionSelect
            value={fish.waterSource}
            onChange={(v) => onChange({ waterSource: v })}
            options={WATER_SOURCES}
            placeholder="Not recorded"
          />
        </Field>
        <Field label="Feed type">
          <OptionSelect
            value={fish.feedType}
            onChange={(v) => onChange({ feedType: v })}
            options={FISH_FEED_TYPES}
            placeholder="Not recorded"
          />
        </Field>
      </div>

      {/* The one mandatory answer. Feed is 60-70% of the cost of fish farming and the strongest early
          sign of a farmer sliding into distress (§3.4) — a pond recorded without it cannot be scored. */}
      <Field
        label="Can they afford & access feed?"
        required
        error={errors.fishFeedAffordability}
        hint="The single strongest early sign of distress in fish farming."
      >
        <OptionSelect
          value={fish.feedAffordability}
          onChange={(v) => onChange({ feedAffordability: v })}
          options={FEED_AFFORDABILITY}
          placeholder="Select an answer"
          error={errors.fishFeedAffordability}
        />
      </Field>
    </div>
  );
}

// ---- Livestock (framework §4.1) -----------------------------------------------------------------

export function LivestockFields({
  livestock, errors, onChange,
}: {
  livestock: LivestockDraft;
  errors: FarmErrors;
  onChange: (patch: Partial<LivestockDraft>) => void;
}) {
  const { data: animalTypes = [], isLoading } = useAnimalTypesQuery();

  const patchAnimal = (uid: string, patch: Partial<LivestockDraft['animals'][number]>) =>
    onChange({ animals: livestock.animals.map((a) => (a.uid === uid ? { ...a, ...patch } : a)) });

  return (
    <div className="space-y-5">
      <Field
        label="Animals kept"
        required
        error={errors.animals}
        hint="Each type is counted and fed separately, so each gets its own row."
      >
        <div className="space-y-3">
          {livestock.animals.map((animal) => (
            <div key={animal.uid} className="rounded-xl border border-line bg-subtle/40 p-3 space-y-3">
              <div className="flex gap-3">
                <Select
                  className="flex-1"
                  value={animal.animalTypeId}
                  onChange={(e) => patchAnimal(animal.uid, { animalTypeId: e.target.value })}
                  aria-label="Animal type"
                >
                  <option value="">{isLoading ? 'Loading…' : 'Select an animal'}</option>
                  {animalTypes.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Select>
                <Input
                  className="w-28"
                  type="number" min="0" inputMode="numeric"
                  value={animal.count}
                  onChange={(e) => patchAnimal(animal.uid, { count: e.target.value })}
                  placeholder="How many"
                  aria-label="How many"
                />
                <button
                  type="button"
                  onClick={() => onChange({ animals: livestock.animals.filter((a) => a.uid !== animal.uid) })}
                  aria-label="Remove this animal"
                  className="rounded-lg p-2 text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <OptionSelect
                  value={animal.purpose}
                  onChange={(v) => patchAnimal(animal.uid, { purpose: v })}
                  options={ANIMAL_PURPOSES}
                  placeholder="Kept for…"
                />
                {/* Free text: the framework lists examples per animal ("layer mash", "kitchen
                    waste") rather than a closed set, and the phrasing varies by area. */}
                <Input
                  value={animal.feedType}
                  onChange={(e) => patchAnimal(animal.uid, { feedType: e.target.value })}
                  placeholder="What they are fed"
                  aria-label="What they are fed"
                />
                <OptionSelect
                  value={animal.feedAffordability}
                  onChange={(v) => patchAnimal(animal.uid, { feedAffordability: v })}
                  options={FEED_AFFORDABILITY}
                  placeholder="Can afford feed?"
                />
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => onChange({ animals: [...livestock.animals, createAnimalDraft()] })}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-bold text-muted transition-all hover:bg-subtle hover:border-line-strong"
          >
            <Plus className="h-4 w-4" />
            Add an animal
          </button>
        </div>
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Housing system">
          <OptionSelect
            value={livestock.housingSystem}
            onChange={(v) => onChange({ housingSystem: v })}
            options={HOUSING_SYSTEMS}
            placeholder="Not recorded"
          />
        </Field>
        <Field label="Water access">
          <OptionSelect
            value={livestock.waterAccess}
            onChange={(v) => onChange({ waterAccess: v })}
            options={WATER_ACCESS}
            placeholder="Not recorded"
          />
        </Field>
      </div>

      <Field
        label="Veterinary access"
        hint="No vaccines or treatment leaves a farmer exposed to losses that were preventable."
      >
        <OptionSelect
          value={livestock.veterinaryAccess}
          onChange={(v) => onChange({ veterinaryAccess: v })}
          options={VETERINARY_ACCESS}
          placeholder="Not recorded"
        />
      </Field>

      <Field label="Recent losses" hint="Any animals lost recently, and the cause if it is known.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            type="number" min="0" inputMode="numeric"
            value={livestock.recentLossCount}
            onChange={(e) => onChange({ recentLossCount: e.target.value })}
            placeholder="How many lost"
            aria-label="How many lost"
          />
          <OptionSelect
            value={livestock.recentLossCause}
            onChange={(v) => onChange({ recentLossCause: v })}
            options={LOSS_CAUSES}
            placeholder="Cause"
          />
        </div>
      </Field>
    </div>
  );
}
