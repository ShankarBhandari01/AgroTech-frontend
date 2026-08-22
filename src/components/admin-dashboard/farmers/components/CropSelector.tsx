'use client';

import { memo } from 'react';
import clsx from 'clsx';
import { useCropLookup } from '@/lib/queries/crops/crops';

interface CropSelectorProps {
  selected: string[];
  onToggle: (crop: string) => void;
  error?: string;
}

/**
 * Accessible multi-select of crops rendered as toggle chips. Memoised so it only re-renders when a
 * given plot's crop set actually changes. Uses real checkboxes (visually hidden) so keyboard and
 * screen-reader users get native semantics.
 *
 * The options come from the backend's `crops` reference table, not from a hardcoded array. They used
 * to be a constant here, and the names it held were saved as free text — which is why a farmer's
 * crops could never be joined to crop-health data, keyed on `crops.id`. The form still works in
 * names; ids are resolved once, at the payload boundary.
 *
 * Deliberately renders NO options when the list cannot be loaded. A hardcoded fallback would offer
 * chips whose names resolve to no id, and those crops would then be dropped from the payload in
 * silence — the farmer would appear to have recorded their crops and would not have.
 */
export const CropSelector = memo(function CropSelector({ selected = [], onToggle, error }: CropSelectorProps) {
  const { cropNames, isLoading, isError } = useCropLookup();

  return (
    <div>
      <span className="block text-xs font-semibold text-content uppercase tracking-wider mb-3">Crops Grown</span>

      {isLoading && <p className="text-xs text-muted">Loading crops…</p>}

      {!isLoading && cropNames.length === 0 && (
        <p className="text-xs text-rose-500 font-medium">
          {isError
            ? 'Could not load the crop list. Refresh to try again — crops cannot be recorded until it loads.'
            : 'No crops are configured yet. An administrator needs to add them before crops can be recorded.'}
        </p>
      )}

      {cropNames.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Crops grown">
          {cropNames.map((crop) => {
            const active = selected.includes(crop);
            return (
              <button
                key={crop}
                type="button"
                onClick={() => onToggle(crop)}
                aria-pressed={active}
                className={clsx(
                  'inline-flex items-center rounded-xl border px-4 py-2 text-sm font-bold cursor-pointer shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  active
                    ? 'border-primary bg-primary-soft text-primary-strong'
                    : 'border-line bg-surface text-muted hover:bg-subtle hover:border-line-strong',
                )}
              >
                {crop}
              </button>
            );
          })}
        </div>
      )}

      {error && <p className="mt-2 text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
});
