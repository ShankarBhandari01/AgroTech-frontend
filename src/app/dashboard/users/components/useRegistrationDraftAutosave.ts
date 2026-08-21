'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getRegistrationDraftsApiService, } from '@/lib/services';
import { DraftConflictError } from '@/lib/services/registration-drafts-api.service';
import { registrationDraftKeys } from '@/lib/queries/drafts/registration-drafts';

export type SaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved'; at: number }
  | { status: 'conflict'; message: string }
  | { status: 'error'; message: string };

/** 2 seconds of stillness. Not cosmetic — see the rate-limit note in `schedule`. */
const DEBOUNCE_MS = 2000;

interface Options {
  /** Null while the form is untouched: an empty draft per opened-and-abandoned dialog is litter. */
  snapshot: unknown | null;
  currentStep: number;
  /** Resuming an existing draft — its id and the version that came with it. */
  existingId?: string | null;
  existingVersion?: number | null;
  /** Off for the edit flow: editing a real user is not a draft. */
  enabled: boolean;
}

/**
 * Saves an in-progress registration without anyone asking it to.
 *
 * The interruptions worth designing for — a closed lid, a dead battery, a crashed tab — are exactly
 * the ones that never reach a Save button, so the save cannot be a button. What the person gets
 * instead is a visible state (see SaveState), because an autosave nobody can see is one nobody
 * trusts, and they will keep pressing Ctrl-S or re-typing what they already typed.
 */
export function useRegistrationDraftAutosave({
  snapshot,
  currentStep,
  existingId,
  existingVersion,
  enabled,
}: Options) {
  const queryClient = useQueryClient();
  const [draftId, setDraftId] = useState<string | null>(existingId ?? null);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });

  // Refs, not state: these are read inside a timer and must never re-arm it. `version` in
  // particular changes on every save, and a state dependency would restart the debounce each time.
  const versionRef = useRef<number>(existingVersion ?? 1);
  const draftIdRef = useRef<string | null>(existingId ?? null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRef = useRef<{ snapshot: unknown; currentStep: number } | null>(null);
  const inFlightRef = useRef(false);
  /** Serialised form of the last thing actually persisted, so an idle form stops writing. */
  const lastSavedRef = useRef<string | null>(null);

  const flush = useCallback(async () => {
    if (!enabled) return;
    const pending = latestRef.current;
    if (!pending || pending.snapshot == null) return;

    const serialised = JSON.stringify(pending.snapshot);
    // Nothing changed since the last successful save. Re-sending it would burn rate-limit budget
    // and rewrite `updatedAt`, pushing the expiry out for a draft nobody is touching.
    if (serialised === lastSavedRef.current) return;
    // One write at a time. Two overlapping saves race on `version`: the second carries a version the
    // first is about to invalidate, and the person sees a conflict with themselves.
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    setSaveState({ status: 'saving' });
    const api = getRegistrationDraftsApiService();

    try {
      const saved = draftIdRef.current
        ? await api.save(draftIdRef.current, pending.snapshot, pending.currentStep, versionRef.current)
        : await api.create(pending.snapshot, pending.currentStep);

      draftIdRef.current = saved.id;
      versionRef.current = saved.version;
      lastSavedRef.current = serialised;
      setDraftId(saved.id);
      setSaveState({ status: 'saved', at: Date.now() });
      queryClient.invalidateQueries({ queryKey: registrationDraftKeys.all });
    } catch (err: any) {
      if (err instanceof DraftConflictError) {
        // Deliberately NOT retried and NOT overwritten. Someone else's copy is newer; retrying with
        // a bumped version would be this tab quietly winning, which is the data loss this whole
        // mechanism exists to prevent.
        setSaveState({ status: 'conflict', message: err.message });
      } else {
        setSaveState({ status: 'error', message: err?.message || 'Could not save draft' });
      }
    } finally {
      inFlightRef.current = false;
    }
  }, [enabled, queryClient]);

  // Debounced write on every change.
  useEffect(() => {
    if (!enabled || snapshot == null) return;
    latestRef.current = { snapshot, currentStep };

    if (timerRef.current) clearTimeout(timerRef.current);
    // 2s, not per-keystroke. The API allows 100 requests / 60s per user; an undebounced save would
    // spend that budget on this one form and start 429-ing the rest of the dashboard.
    timerRef.current = setTimeout(() => { void flush(); }, DEBOUNCE_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [snapshot, currentStep, enabled, flush]);

  // The debounce is the normal path; these are the ones that matter when it never gets to fire.
  useEffect(() => {
    if (!enabled) return;

    const onHidden = () => {
      // Backgrounding a tab is the last reliable moment before a phone sleeps or a laptop lid
      // closes. `visibilitychange` fires there; `beforeunload` does not, on mobile Safari.
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onHidden);

    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', onHidden);
    };
  }, [enabled, flush]);

  /** Step changes are a deliberate checkpoint: save now rather than waiting out the debounce. */
  const flushNow = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    return flush();
  }, [flush]);

  /**
   * The draft has been submitted (the server deleted it in the same transaction) or discarded.
   * Forget it, so a trailing debounce cannot resurrect a row for a farmer who now exists.
   */
  const forget = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    latestRef.current = null;
    draftIdRef.current = null;
    lastSavedRef.current = null;
    setDraftId(null);
    setSaveState({ status: 'idle' });
  }, []);

  return { draftId, saveState, flushNow, forget };
}
