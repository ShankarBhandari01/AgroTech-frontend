'use client';

import React from 'react';
import { Loader2, X } from 'lucide-react';
import { useProductionUnitQuery } from '@/lib/queries/production/production-units';
import { useCropLookup } from '@/lib/queries/crops/crops';
import { useAnimalTypeLookup } from '@/lib/queries/animal-types/animal-types';

interface ProductionUnitDetailProps {
  unitId: string;
  onClose: () => void;
}

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  if (value == null || value === '') return null;
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm font-medium text-content">{value}</dd>
    </div>
  );
}

/**
 * Everything captured about one production unit.
 *
 * Read-only. Editing runs through the farmer's own form (UserComposer), which already renders and
 * validates every field for all three types — a second editor here would be a second place for the
 * rules to drift, which is the thing the backend deliberately avoided by routing admin edits through
 * the same service registration uses.
 */
export function ProductionUnitDetail({ unitId, onClose }: ProductionUnitDetailProps) {
  const { data: unit, isLoading } = useProductionUnitQuery(unitId);
  const { nameById } = useCropLookup();
  const { nameById: animalNameById } = useAnimalTypeLookup();

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Production unit details"
        className="h-full w-full max-w-md overflow-y-auto bg-surface p-6 shadow-xl"
      >
        <header className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-content">
            {unit?.productionType === 'FISH' ? 'Fish unit'
              : unit?.productionType === 'LIVESTOCK' ? 'Livestock holding'
              : 'Crop plot'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-muted hover:bg-subtle">
            <X className="h-4 w-4" />
          </button>
        </header>

        {isLoading || !unit ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted" />
          </div>
        ) : (
          <dl className="divide-y divide-line">
            <Row label="State" value={unit.state} />
            <Row label="LGA" value={unit.lga} />
            <Row label="Location" value={unit.location} />
            <Row label="Size" value={unit.farmSize} />
            <Row label="Land tenure" value={unit.landTenure} />

            {unit.productionType === 'CROP' && (
              <Row
                label="Crops"
                // The unit carries crop ids; names come from the reference list, the same lookup the
                // registration picker uses.
                value={(unit.cropIds ?? [])
                  .map((id: string) => nameById.get(id))
                  .filter(Boolean)
                  .join(', ') || '—'}
              />
            )}

            {unit.productionType === 'FISH' && unit.fish && (
              <>
                <Row label="Culture system" value={unit.fish.cultureSystem} />
                <Row label="Units" value={unit.fish.unitCount} />
                <Row label="Unit size" value={unit.fish.unitSize} />
                <Row label="Species" value={(unit.fish.species ?? []).join(', ')} />
                <Row label="Other species" value={unit.fish.speciesOther} />
                <Row label="Stocked" value={unit.fish.stockingQuantity} />
                <Row label="Stage" value={unit.fish.productionStage} />
                <Row label="Water source" value={unit.fish.waterSource} />
                <Row label="Feed" value={unit.fish.feedType} />
                <Row label="Can afford feed" value={unit.fish.feedAffordability} />
              </>
            )}

            {unit.productionType === 'LIVESTOCK' && unit.livestock && (
              <>
                <Row label="Housing" value={unit.livestock.housingSystem} />
                <Row label="Water access" value={unit.livestock.waterAccess} />
                <Row label="Veterinary access" value={unit.livestock.veterinaryAccess} />
                {unit.livestock.recentLosses && (
                  <Row
                    label="Recent losses"
                    value={`${unit.livestock.recentLosses.count} (${unit.livestock.recentLosses.cause})`}
                  />
                )}
                {(unit.livestock.animals ?? []).map((a: any) => (
                  <Row
                    key={a.animalTypeId}
                    // Herds store the type id; the name comes from the animal-types catalogue, the
                    // same lookup the registration picker uses.
                    label={animalNameById.get(a.animalTypeId) ?? 'Unknown type'}
                    value={`${a.count}${a.purpose ? ` · ${a.purpose}` : ''} · feed: ${a.feedAffordability}`}
                  />
                ))}
              </>
            )}
          </dl>
        )}

        <p className="mt-6 text-xs text-faint">
          To change any of this, edit the farmer who owns it — the registration form validates every
          field for all three types in one place.
        </p>
      </aside>
    </div>
  );
}
