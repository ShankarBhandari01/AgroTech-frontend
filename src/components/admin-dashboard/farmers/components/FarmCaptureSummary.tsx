'use client';

import React from 'react';
import { useCropLookup } from '@/lib/queries/crops/crops';
import { useAnimalTypeLookup } from '@/lib/queries/animal-types/animal-types';
import { cropNames } from '../shared/farmer-form.logic';

function Heading({ compact, children }: { compact: boolean; children: React.ReactNode }) {
  return (
    <p className={compact
      ? 'mb-1.5 text-[11px] font-medium uppercase tracking-wider text-faint'
      : 'text-xs text-muted mb-2'}>
      {children}
    </p>
  );
}

/**
 * Feed is the framework's strongest early distress signal, so it is called out rather than listed
 * among the other fields — a farmer who cannot feed their stock is the headline, not a detail.
 */
function FeedBadge({ value }: { value?: string }) {
  if (!value) return null;
  const tone = value === 'CANNOT'
    ? 'bg-rose-500/10 text-rose-500'
    : value === 'STRUGGLING'
      ? 'bg-warning-soft text-warning'
      : 'bg-primary-soft text-primary-strong';
  const label = value === 'CANNOT'
    ? 'Cannot afford feed'
    : value === 'STRUGGLING' ? 'Struggling to afford feed' : 'Can afford feed';
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span>;
}

/**
 * What a production unit holds, rendered the same way everywhere it is read back — the review queue,
 * the profile preview and the farm cards.
 *
 * One component rather than three copies, because the alternative is what already happened once: a
 * "Crops" heading rendered unconditionally, so a fish pond showed an empty crop list and nothing
 * about the pond. A unit's type decides what is worth showing about it.
 */
export function FarmCaptureSummary({ farm, compact = false }: { farm: any; compact?: boolean }) {
  const { nameById: cropNameById } = useCropLookup();
  const { nameById: animalNameById } = useAnimalTypeLookup();

  const chip = compact
    ? 'rounded-full border border-line bg-subtle px-2 py-0.5 text-xs text-content'
    : 'rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary-strong';

  if (farm?.productionType === 'FISH') {
    const fish = farm.fish;
    if (!fish) return null;
    const species: string[] = fish.species ?? [];
    return (
      <div>
        <Heading compact={compact}>Fish</Heading>
        <div className="flex flex-wrap items-center gap-1.5">
          {fish.cultureSystem && <span className={chip}>{fish.cultureSystem.replace(/_/g, ' ').toLowerCase()}</span>}
          {fish.unitCount != null && <span className={chip}>{fish.unitCount} unit(s)</span>}
          {species.map((s) => <span key={s} className={chip}>{s.toLowerCase()}</span>)}
          {fish.speciesOther && <span className={chip}>{fish.speciesOther}</span>}
          {fish.stockingQuantity != null && <span className={chip}>{fish.stockingQuantity} stocked</span>}
          <FeedBadge value={fish.feedAffordability} />
        </div>
      </div>
    );
  }

  if (farm?.productionType === 'LIVESTOCK') {
    const livestock = farm.livestock;
    if (!livestock) return null;
    const animals = livestock.animals ?? [];
    // The worst answer across the herd, which is what the score itself takes — averaging it would
    // hide the one collapsing enterprise.
    const worstFeed = ['CANNOT', 'STRUGGLING', 'AFFORD']
      .find((level) => animals.some((a: any) => a.feedAffordability === level));
    return (
      <div>
        <Heading compact={compact}>Livestock</Heading>
        <div className="flex flex-wrap items-center gap-1.5">
          {animals.map((a: any) => (
            <span key={a.animalTypeId} className={chip}>
              {a.count} {animalNameById.get(a.animalTypeId)?.toLowerCase() ?? 'animals'}
            </span>
          ))}
          {livestock.veterinaryAccess === 'NONE' && (
            <span className="rounded-full bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-500">
              No vet access
            </span>
          )}
          {livestock.recentLosses?.count > 0 && (
            <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning">
              {livestock.recentLosses.count} lost ({(livestock.recentLosses.cause ?? 'UNKNOWN').toLowerCase()})
            </span>
          )}
          <FeedBadge value={worstFeed} />
        </div>
      </div>
    );
  }

  const crops = cropNames(farm, cropNameById);
  return (
    <div>
      <Heading compact={compact}>Crops</Heading>
      <div className="flex flex-wrap gap-1.5">
        {crops.length > 0
          ? crops.map((c) => <span key={c} className={chip}>{c}</span>)
          : <span className="text-xs text-faint">N/A</span>}
      </div>
    </div>
  );
}
