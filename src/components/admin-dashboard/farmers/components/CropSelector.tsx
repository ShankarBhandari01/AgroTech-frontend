'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useCropLookup } from '@/lib/queries/crops/crops';

interface CropSelectorProps {
  selected: string[];
  onToggle: (crop: string) => void;
  error?: string;
}

/**
 * Multi-select of crops, as a searchable dropdown.
 *
 * It used to render every crop as a toggle chip, which was fine for the thirteen the frontend
 * hardcoded and unusable once the reference table held fifty — a wall of chips that has to be read
 * end to end to find "Sorghum". A dropdown with a filter box scales with the list; the chips stayed,
 * but only for what is actually selected, so the current answer is still visible without opening it.
 *
 * The options come from the backend's `crops` table (see useCropLookup), and the form works in crop
 * NAMES — ids are resolved once, at the payload boundary.
 *
 * Deliberately renders no options when the list cannot load: an offline fallback would offer names
 * that resolve to no id and be dropped from the payload in silence.
 */
export const CropSelector = memo(function CropSelector({ selected = [], onToggle, error }: CropSelectorProps) {
  const { cropNames, isLoading, isError } = useCropLookup();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  /**
   * Which way the panel opens.
   *
   * The crops field sits near the bottom of a long, scrolling form panel, so a panel that always
   * dropped downward opened off-screen and forced the user to scroll away from the control they were
   * using. Measured on open rather than guessed: whether there is room depends on where the panel has
   * been scrolled to, which changes between one opening and the next.
   */
  const [dropUp, setDropUp] = useState(false);

  /**
   * Matches, and how many of them are actually rendered.
   *
   * Capped because every option is a real DOM node: an unfiltered catalogue of a few thousand crops
   * would build a few thousand buttons on every open, which is the kind of thing that locks a tab.
   * The cap is invisible in practice — searching narrows below it immediately — but the count is
   * shown so nobody concludes a crop is missing when it is merely past the cut.
   */
  const RENDER_CAP = 50;
  const { matches, shown } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = q ? cropNames.filter((c) => c.toLowerCase().includes(q)) : cropNames;
    return { matches: all, shown: all.slice(0, RENDER_CAP) };
  }, [cropNames, query]);

  // Close on an outside click or Escape — a dropdown that traps the page is worse than no dropdown.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      // Roughly the panel's height: a 240px list plus the search row and padding.
      const PANEL = 300;
      const below = window.innerHeight - rect.bottom;
      // Only flip when there is genuinely more room above — flipping into an equally tight space
      // just moves the problem.
      setDropUp(below < PANEL && rect.top > below);
    }
    searchRef.current?.focus();
    // Bring the whole control into view: on a short viewport neither direction fits entirely, and
    // this is what stops the list opening half off-screen.
    containerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [open]);

  const summary = isLoading
    ? 'Loading crops…'
    : selected.length === 0
      ? 'Select the crops grown here'
      : `${selected.length} crop${selected.length === 1 ? '' : 's'} selected`;

  return (
    <div ref={containerRef}>
      <span className="block text-xs font-semibold text-content uppercase tracking-wider mb-3">
        Crops Grown
      </span>

      {/* Selected crops stay visible as removable chips, so the answer can be read and corrected
          without opening the list. */}
      {selected.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {selected.map((crop) => (
            <span
              key={crop}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-primary-soft px-3 py-1.5 text-sm font-bold text-primary-strong"
            >
              {crop}
              <button
                type="button"
                onClick={() => onToggle(crop)}
                aria-label={`Remove ${crop}`}
                className="rounded-md p-0.5 transition-colors hover:bg-primary/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={isLoading || cropNames.length === 0}
          className={clsx(
            'flex w-full items-center justify-between rounded-xl border bg-surface px-4 py-2.5 text-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-60',
            error ? 'border-rose-500' : 'border-line hover:border-line-strong',
            selected.length ? 'text-content font-medium' : 'text-faint',
          )}
        >
          {summary}
          <ChevronDown className={clsx('h-4 w-4 shrink-0 text-muted transition-transform', open && 'rotate-180')} />
        </button>

        {open && (
          <div
            className={clsx(
              'absolute z-30 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-lg',
              dropUp ? 'bottom-full mb-2' : 'mt-2',
            )}
          >
            <div className="relative border-b border-line">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  // Enter picks the only remaining match — the fast path when you know the name.
                  if (e.key === 'Enter' && matches.length > 0) {
                    e.preventDefault();
                    onToggle(matches[0]);
                    setQuery('');
                  }
                }}
                placeholder="Search crops"
                aria-label="Search crops"
                className="w-full bg-transparent py-2.5 pl-9 pr-3 text-sm text-content placeholder:text-faint focus:outline-none"
              />
            </div>

            <ul role="listbox" aria-multiselectable className="max-h-60 overflow-y-auto py-1">
              {matches.length === 0 ? (
                <li className="px-4 py-3 text-sm text-muted">No crop matches “{query}”.</li>
              ) : (
                shown.map((crop) => {
                  const active = selected.includes(crop);
                  return (
                    <li key={crop}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => onToggle(crop)}
                        className={clsx(
                          'flex w-full items-center justify-between px-4 py-2 text-left text-sm transition-colors',
                          active ? 'bg-primary-soft font-semibold text-primary-strong' : 'text-content hover:bg-subtle',
                        )}
                      >
                        {crop}
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    </li>
                  );
                })
              )}
              {matches.length > shown.length && (
                <li className="border-t border-line px-4 py-2 text-xs text-muted">
                  Showing {shown.length} of {matches.length} — keep typing to narrow the list.
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {!isLoading && cropNames.length === 0 && (
        <p className="mt-2 text-xs font-medium text-rose-500">
          {isError
            ? 'Could not load the crop list. Refresh to try again — crops cannot be recorded until it loads.'
            : 'No crops are configured yet. An administrator needs to add them before crops can be recorded.'}
        </p>
      )}

      {error && <p className="mt-2 text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
});
