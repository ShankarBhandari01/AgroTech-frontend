'use client';

import React from 'react';
import { useSnackbar } from 'notistack';
import { ClipboardList, Loader2, Trash2, ArrowRight, Clock } from 'lucide-react';
import SlideOverPanel from '@/components/ui/SlideOverPanel';
import { getRegistrationDraftsApiService } from '@/lib/services';
import { useDiscardDraftMutation, useRegistrationDraftsQuery } from '@/lib/queries/drafts/registration-drafts';
import { useConfirm } from '@/components/dialog-box/ConfirmDialogProvider';
import type { DraftSnapshot } from './useUserComposer';

function daysLeft(expiresAt: string): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86_400_000));
}

function lastEdited(updatedAt: string): string {
  const minutes = Math.round((Date.now() - new Date(updatedAt).getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onResume: (draft: { id: string; version: number; snapshot: DraftSnapshot; currentStep: number }) => void;
}

/**
 * The way back into an unfinished registration.
 *
 * Without this the autosave is pointless: the work is on the server and nobody can reach it. The
 * expiry is shown for the same reason — a draft that will be deleted in three days should say so
 * while there is still time to finish it.
 */
export function DraftsPanel({ open, onClose, onResume }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const { confirm } = useConfirm();
  const { data: drafts = [], isLoading } = useRegistrationDraftsQuery({ enabled: open });
  const discard = useDiscardDraftMutation();
  const [resumingId, setResumingId] = React.useState<string | null>(null);

  if (!open) return null;

  const handleResume = async (id: string) => {
    setResumingId(id);
    try {
      const full = await getRegistrationDraftsApiService().get(id);
      let snapshot: DraftSnapshot;
      try {
        snapshot = JSON.parse(full.payload);
      } catch {
        // A payload we cannot parse is not resumable. Say so plainly instead of opening an empty
        // form that looks like the work was lost silently.
        enqueueSnackbar('This draft could not be read. Nothing was changed.', { variant: 'error' });
        return;
      }
      onResume({ id: full.id, version: full.version, snapshot, currentStep: full.currentStep });
      onClose();
    } catch (err: any) {
      enqueueSnackbar(err?.message || 'Could not open that draft.', { variant: 'error' });
    } finally {
      setResumingId(null);
    }
  };

  const handleDiscard = async (id: string, label: string) => {
    // Deliberate confirm: discarding is the one irreversible action here, and the button sits next
    // to Resume. The app's own dialog, not window.confirm — a system alert is unstyled, blocks the
    // whole browser, and looks like it came from somewhere other than this product.
    const ok = await confirm({
      title: 'Discard draft',
      description: `"${label}" and anything typed into it will be deleted. This cannot be undone.`,
      confirmText: 'Discard',
      cancelText: 'Keep it',
      danger: true,
    });
    if (!ok) return;
    try {
      await discard.mutateAsync(id);
      // Names what went, not that "an operation succeeded" — the row vanishing already said that.
      enqueueSnackbar(`Draft for ${label} discarded.`, { variant: 'success' });
    } catch (err: any) {
      enqueueSnackbar(err?.message || 'Could not discard that draft.', { variant: 'error' });
    }
  };

  return (
    <SlideOverPanel
      isOpen
      onClose={onClose}
      width="md"
      icon={<ClipboardList className="w-5 h-5 text-primary" />}
      title="Unfinished registrations"
      subtitle="Saved automatically. Pick one up where you left it."
    >
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted py-8 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading drafts…
        </div>
      ) : drafts.length === 0 ? (
        <div className="text-center py-12">
          <ClipboardList className="h-8 w-8 mx-auto text-faint mb-3" />
          <p className="text-sm font-bold text-content">No unfinished registrations</p>
          <p className="text-xs text-muted mt-1">
            Start adding someone and this is where it will wait if you get interrupted.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {drafts.map((d) => {
            const remaining = daysLeft(d.expiresAt);
            return (
              <li
                key={d.id}
                className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 hover:bg-subtle transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-content truncate">{d.label}</p>
                  <p className="text-xs text-muted flex items-center gap-1.5 mt-0.5">
                    <Clock className="h-3 w-3" />
                    Edited {lastEdited(d.updatedAt)}
                    <span className={remaining <= 3 ? 'text-amber-700 font-bold' : 'text-faint'}>
                      · expires in {remaining} {remaining === 1 ? 'day' : 'days'}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDiscard(d.id, d.label)}
                  aria-label={`Discard draft for ${d.label}`}
                  className="p-2 rounded-lg text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleResume(d.id)}
                  disabled={resumingId === d.id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-primary rounded-lg hover:bg-primary-strong disabled:opacity-50 transition-colors"
                >
                  {resumingId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  Resume
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </SlideOverPanel>
  );
}
