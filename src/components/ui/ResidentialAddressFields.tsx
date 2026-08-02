'use client';

import { useEffect, useRef } from 'react';
import { Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Field, Input, Select } from './FormField';
import { LgaSelect } from './LgaSelect';
import { NIGERIA_STATES, toStateOption } from '@/lib/data/nigeria-lgas';
import { useAddressVerification } from '@/components/admin-dashboard/farmers/shared/useAddressVerification';

export interface ResidentialAddress {
  address: string;
  state: string;
  lga: string;
}

interface ResidentialAddressFieldsProps {
  value: ResidentialAddress;
  onChange: (patch: Partial<ResidentialAddress>) => void;
  /** Validation errors for the mandatory home state / LGA. */
  errors?: { state?: string; lga?: string };
  variant?: 'default' | 'compact';
}

/**
 * Reusable Street + State + LGA block for a person's home address, shared by every user form (any
 * role). The street address is auto-verified against OpenStreetMap (debounced) and, on a match,
 * fills in the State and LGA — and the LGA dropdown only ever offers the chosen state's LGAs. It's a
 * soft check: an unverifiable address warns but never blocks saving. The parent owns the values and
 * receives partial patches, so it decides where they live (top-level user fields here).
 */
export function ResidentialAddressFields({ value, onChange, variant, errors }: ResidentialAddressFieldsProps) {
  const { status, result, error, verify } = useAddressVerification();
  const lastQuery = useRef('');

  useEffect(() => {
    const loc = value.address.trim();
    if (loc.length < 5) return;
    const key = `${loc}|${value.state}`;
    if (key === lastQuery.current) return;
    const timer = setTimeout(async () => {
      const match = await verify(value.address, { state: value.state });
      if (!match) return;
      const finalState = value.state || toStateOption(match.state) || value.state;
      lastQuery.current = `${loc}|${finalState}`;
      onChange({ state: finalState, lga: match.lga ?? value.lga });
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.address, value.state]);

  const normalize = (s: string) =>
    s.toLowerCase().replace(/\s*state$/, '').replace('federal capital territory', 'fct').trim();
  const stateMismatch =
    status === 'verified' && !!value.state && !!result?.state &&
    normalize(result.state) !== normalize(value.state);

  return (
    <div className="space-y-5">
      <Field label="Street Address" hint="We check the address against OpenStreetMap and fill in the State & LGA.">
        <div className="relative">
          <Input
            value={value.address}
            onChange={(e) => onChange({ address: e.target.value })}
            placeholder="e.g. 12 Ahmadu Bello Way"
            variant={variant}
          />
          {status === 'loading' && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 text-xs font-medium text-stone-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying…
            </span>
          )}
        </div>
        {status === 'verified' && result && (
          <div className={`mt-2 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${stateMismatch ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
            {stateMismatch ? <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> : <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
            <div className="min-w-0">
              <p className="font-semibold truncate">{result.displayName}</p>
              {stateMismatch && <p className="mt-0.5 font-medium">Resolved state differs from the selected “{value.state}”. Check the address or state.</p>}
            </div>
          </div>
        )}
        {status === 'not_found' && (
          <p className="mt-2 text-xs text-amber-600 font-medium">Couldn’t verify this address — check the spelling, or set the state and LGA manually.</p>
        )}
        {status === 'error' && (
          <p className="mt-2 text-xs text-rose-500 font-medium">Address check unavailable right now — {error}.</p>
        )}
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="State" required error={errors?.state}>
          {/* Changing state clears the LGA so it can't be left as an LGA from a different state. */}
          <Select value={value.state} onChange={(e) => onChange({ state: e.target.value, lga: '' })} variant={variant} error={!!errors?.state}>
            <option value="">Select state...</option>
            {NIGERIA_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </Field>
        <Field label="LGA" required error={errors?.lga}>
          <LgaSelect state={value.state} value={value.lga} onChange={(lga) => onChange({ lga })} variant={variant} error={!!errors?.lga} />
        </Field>
      </div>
    </div>
  );
}
