'use client';

import { Plus, Sprout } from 'lucide-react';
import { FarmDraft, FarmErrors } from '../shared/farmer-form.model';
import { createFarmDraft } from '../shared/farmer-form.logic';
import { FarmDraftCard } from './FarmDraftCard';

interface FarmListEditorProps {
  value: FarmDraft[];
  onChange: (farms: FarmDraft[]) => void;
  /** Pass through to each plot card: side-by-side map layout on wide desktop panes. */
  wide?: boolean;
  /** Farmer's residential home address → enables the per-plot "Same as home address" shortcut. */
  homeAddress?: { address?: string; state?: string; lga?: string };
  /** Validation errors keyed by plot uid, from the owning form's step validation. */
  errors?: Record<string, FarmErrors>;
}

/** Stable identity for "no errors" — a fresh {} per render would break FarmDraftCard's memo. */
const EMPTY_ERRORS: FarmErrors = {};

/**
 * Multi-plot farm editor decoupled from the add-farmer wizard, so any farmer form (e.g. the unified
 * User Management composer) can manage farms with the same mapper/geocoder/LGA behaviour. Owns the
 * plot-list mutations and reports the whole array up via `onChange`; each row is the shared
 * FarmDraftCard, so the plot boundary map, address auto-verify, and dependent LGA dropdown all come
 * for free and stay consistent with the wizard.
 */
export function FarmListEditor({ value, onChange, wide, homeAddress, errors = {} }: FarmListEditorProps) {
  const farms = value.length > 0 ? value : [createFarmDraft()];

  const updateFarm = (uid: string, patch: Partial<FarmDraft>) =>
    onChange(farms.map((f) => (f.uid === uid ? { ...f, ...patch } : f)));

  const toggleCrop = (uid: string, crop: string) =>
    onChange(farms.map((f) => {
      if (f.uid !== uid) return f;
      const crops = f.crops.includes(crop) ? f.crops.filter((c) => c !== crop) : [...f.crops, crop];
      return { ...f, crops };
    }));

  const addFarm = () => onChange([...farms, createFarmDraft()]);
  const removeFarm = (uid: string) => onChange(farms.filter((f) => f.uid !== uid));

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted flex items-center gap-1.5">
        <Sprout className="w-3.5 h-3.5 text-primary" />
        Add every plot this farmer cultivates — each is mapped and sized independently.
      </p>
      {farms.map((farm, index) => (
        <FarmDraftCard
          key={farm.uid}
          farm={farm}
          index={index}
          canRemove={farms.length > 1}
          errors={errors[farm.uid] ?? EMPTY_ERRORS}
          onChange={updateFarm}
          onToggleCrop={toggleCrop}
          onRemove={removeFarm}
          wide={wide}
          homeAddress={homeAddress}
        />
      ))}
      <button
        type="button"
        onClick={addFarm}
        className="w-full inline-flex items-center justify-center gap-2 text-sm font-bold text-primary-strong bg-primary-soft hover:bg-primary/15 px-4 py-3 rounded-xl border border-dashed border-primary/40 transition-colors"
      >
        <Plus className="w-4 h-4" /> Add Another Farm
      </button>
    </div>
  );
}
