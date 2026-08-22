'use client';

import React, { useState } from 'react';
import { Check, Loader2, Pencil, Plus, Search, Sprout, Trash2, X } from 'lucide-react';
import { enqueueSnackbar } from 'notistack';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { Pagination } from '@/components/ui/Pagination';
import { ResultCount } from '@/components/ui/ResultCount';
import {
  useCreateCropMutation,
  useCropsPageQuery,
  useDeleteCropMutation,
  useRenameCropMutation,
} from '@/lib/queries/crops/crops';

/**
 * The crops reference list.
 *
 * **This list is shared by every tenant** — `crops` has no tenant column, exactly like specialties and
 * regions. Adding a crop here makes it selectable for everyone; removing one removes it everywhere.
 * The banner says so, because "manage crops" reads like a per-organisation setting and is not one.
 *
 * Crops are what farms point at by id, so renaming one re-labels every farm that references it — no
 * data moves. Deleting one that is referenced is refused by the server with a count; that message is
 * shown verbatim, because the count is the part that tells the admin how much work reassigning is.
 */
export function CropsTab() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data: paged, isLoading, isFetching } = useCropsPageQuery(search, page, limit);
  const createCrop = useCreateCropMutation();
  const renameCrop = useRenameCropMutation();
  const deleteCrop = useDeleteCropMutation();

  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  /**
   * Paged and searched on the SERVER, so this screen never loads the whole catalogue — it is the read
   * that grows without bound as crops are added.
   *
   * (`useCropsQuery` still fetches everything, but only where that is unavoidable: turning a farm's
   * stored crop ids back into names. That one is bounded by the catalogue, not by usage.)
   *
   * `safePage` is clamped rather than stored: deleting the last row on the last page would otherwise
   * leave the user staring at an empty page with no way back.
   */
  const crops = paged?.data ?? [];
  const total = paged?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const visibleCrops = crops;

  const fail = (e: unknown, fallback: string) =>
    enqueueSnackbar((e as Error)?.message || fallback, { variant: 'error' });

  const add = async () => {
    const name = newName.trim();
    // Validate on click rather than disabling the button. A greyed-out control with no explanation
    // leaves the user guessing what it wants — and a disabled button is not focusable, so a screen
    // reader never announces it at all. This matches the wizard, whose Next button behaves the same.
    if (!name) {
      setAddError('Type a crop name first.');
      return;
    }
    setAddError(null);
    try {
      await createCrop.mutateAsync(name);
      setNewName('');
      setAddError(null);
      enqueueSnackbar(`"${name}" is now available to every farmer registration.`, { variant: 'success' });
    } catch (e) {
      fail(e, 'Could not add that crop.');
    }
  };

  const saveRename = async (id: string) => {
    const name = editingName.trim();
    // Same reasoning as `add`: a Save button that silently does nothing is indistinguishable from
    // one that is broken.
    if (!name) {
      enqueueSnackbar('A crop needs a name.', { variant: 'error' });
      return;
    }
    try {
      await renameCrop.mutateAsync({ id, name });
      setEditingId(null);
      enqueueSnackbar('Crop renamed.', { variant: 'success' });
    } catch (e) {
      fail(e, 'Could not rename that crop.');
    }
  };

  const remove = async (id: string, name: string) => {
    try {
      await deleteCrop.mutateAsync(id);
      enqueueSnackbar(`"${name}" removed.`, { variant: 'success' });
    } catch (e) {
      // The server's 409 names how many farms/crop-health rows still use it. Keep that wording.
      fail(e, 'Could not delete that crop.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-warning/30 bg-warning-soft/40 px-5 py-4">
        <p className="text-sm text-content">
          <span className="font-semibold">This list is shared across every organisation.</span>{' '}
          A crop added here appears in every farmer registration, and one removed disappears from all
          of them. Farms reference crops by id, so renaming one re-labels it everywhere without moving
          any data.
        </p>
      </div>

      <PermissionGuard resource="crops" action="manage">
        <div className="flex flex-wrap gap-3">
          <input
            value={newName}
            onChange={(e) => { setNewName(e.target.value); if (addError) setAddError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') add(); }}
            placeholder="Add a crop, e.g. Sorghum"
            aria-label="New crop name"
            aria-invalid={!!addError}
            className="flex-1 min-w-[220px] rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-content placeholder:text-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          />
          <button
            type="button"
            onClick={add}
            disabled={createCrop.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createCrop.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add crop
          </button>
          {addError && (
            <p role="alert" className="w-full text-xs font-medium text-rose-500">{addError}</p>
          )}
        </div>
      </PermissionGuard>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search crops"
          aria-label="Search crops"
          className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-sm text-content placeholder:text-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        />
      </div>

      <ResultCount page={safePage} limit={limit} total={total} noun="crops" isFetching={isFetching && !isLoading} />

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted" />
          </div>
        ) : crops.length === 0 ? (
          <p className="p-12 text-center text-sm text-muted">
            {search ? `No crop matches “${search}”.` : 'No crops configured yet. Add one above and it becomes selectable during registration.'}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {visibleCrops.map((crop) => (
              <li key={crop.id} className="flex items-center gap-3 px-5 py-3.5">
                <Sprout className="h-4 w-4 shrink-0 text-primary" />

                {editingId === crop.id ? (
                  <>
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveRename(crop.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      aria-label={`Rename ${crop.name}`}
                      className="flex-1 rounded-lg border border-line bg-subtle px-3 py-1.5 text-sm text-content focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    />
                    <button type="button" onClick={() => saveRename(crop.id)} aria-label="Save" className="rounded-lg p-2 text-primary hover:bg-primary-soft">
                      <Check className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setEditingId(null)} aria-label="Cancel" className="rounded-lg p-2 text-muted hover:bg-subtle">
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-medium text-content">{crop.name}</span>
                    <PermissionGuard resource="crops" action="manage">
                      <button
                        type="button"
                        onClick={() => { setEditingId(crop.id); setEditingName(crop.name); }}
                        aria-label={`Rename ${crop.name}`}
                        className="rounded-lg p-2 text-muted transition-colors hover:bg-subtle hover:text-content"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(crop.id, crop.name)}
                        disabled={deleteCrop.isPending}
                        aria-label={`Delete ${crop.name}`}
                        className="rounded-lg p-2 text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </PermissionGuard>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Pagination
        page={safePage}
        limit={limit}
        total={total}
        totalPages={totalPages}
        hasNextPage={safePage < totalPages}
        hasPreviousPage={safePage > 1}
        onPageChange={setPage}
        dataLength={visibleCrops.length}
      />
    </div>
  );
}
