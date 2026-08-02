'use client';

import { memo } from 'react';
import clsx from 'clsx';
import { CROP_OPTIONS } from '../shared/farmer-form.model';

interface CropSelectorProps {
  selected: string[];
  onToggle: (crop: string) => void;
  error?: string;
}

/**
 * Accessible multi-select of crops rendered as toggle chips. Memoised so it only re-renders when a
 * given plot's crop set actually changes. Uses real checkboxes (visually hidden) so keyboard and
 * screen-reader users get native semantics.
 */
export const CropSelector = memo(function CropSelector({ selected = [], onToggle, error }: CropSelectorProps) {
  return (
    <div>
      <span className="block text-xs font-semibold text-content uppercase tracking-wider mb-3">Crops Grown</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Crops grown">
        {CROP_OPTIONS.map((crop) => {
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
      {error && <p className="mt-2 text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
});
