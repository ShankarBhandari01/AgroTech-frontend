'use client';

import { Select } from './FormField';
import { getLgasForState } from '@/lib/data/nigeria-lgas';

interface LgaSelectProps {
  /** The selected state; its LGAs populate the dropdown. Empty → the control is disabled. */
  state?: string;
  value: string;
  onChange: (lga: string) => void;
  error?: boolean;
  variant?: 'default' | 'compact';
  className?: string;
  placeholder?: string;
}

/**
 * State-aware LGA dropdown: shows only the Local Government Areas of the chosen state (from the
 * bundled nigeria-lgas dataset). Disabled until a state is picked. If `value` was set by something
 * other than this list — e.g. the address geocoder auto-filled an LGA whose spelling differs from
 * the dataset — that value is preserved as a selectable option rather than silently dropped.
 */
export function LgaSelect({ state, value, onChange, error, variant, className, placeholder }: LgaSelectProps) {
  const lgas = getLgasForState(state);
  const hasValueOutsideList = !!value && !lgas.some((l) => l.toLowerCase() === value.toLowerCase());
  const options = hasValueOutsideList ? [value, ...lgas] : lgas;

  return (
    <Select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      variant={variant}
      className={className}
      disabled={!state}
    >
      <option value="">{state ? (placeholder ?? 'Select LGA...') : 'Select a state first'}</option>
      {options.map((lga) => (
        <option key={lga} value={lga}>{lga}</option>
      ))}
    </Select>
  );
}
