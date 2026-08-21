'use client';

import React from 'react';
import clsx from 'clsx';
import { Check, Loader2, AlertTriangle, CloudOff } from 'lucide-react';
import type { SaveState } from './useRegistrationDraftAutosave';

function relative(at: number): string {
  const seconds = Math.round((Date.now() - at) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.round(minutes / 60)}h ago`;
}

/**
 * Says whether the work is safe.
 *
 * The whole point of autosave is that nobody has to think about saving — but a person who cannot
 * see it happening does not believe it. They press Ctrl-S, they re-type, or they refuse to close
 * the tab. So the state is always on screen, including the two states that mean "not saved".
 */
export function DraftSaveIndicator({ state, onReload }: { state: SaveState; onReload?: () => void }) {
  // Re-render on a timer so "just now" becomes "2m ago" without a keystroke to trigger it.
  const [, tick] = React.useReducer((n: number) => n + 1, 0);
  React.useEffect(() => {
    if (state.status !== 'saved') return;
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [state.status]);

  if (state.status === 'idle') return null;

  const base = 'inline-flex items-center gap-1.5 text-xs font-medium';

  if (state.status === 'saving') {
    return (
      <span className={clsx(base, 'text-faint')} aria-live="polite">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…
      </span>
    );
  }

  if (state.status === 'saved') {
    return (
      <span className={clsx(base, 'text-muted')} aria-live="polite">
        <Check className="h-3.5 w-3.5 text-primary" /> Draft saved · {relative(state.at)}
      </span>
    );
  }

  if (state.status === 'conflict') {
    return (
      <span className={clsx(base, 'text-amber-700')} role="alert">
        <AlertTriangle className="h-3.5 w-3.5" />
        Opened in another tab — this copy is not being saved
        {onReload && (
          <button type="button" onClick={onReload} className="underline font-bold hover:no-underline">
            Load the newer one
          </button>
        )}
      </span>
    );
  }

  return (
    <span className={clsx(base, 'text-red-700')} role="alert">
      <CloudOff className="h-3.5 w-3.5" /> Not saved — {state.message}
    </span>
  );
}
