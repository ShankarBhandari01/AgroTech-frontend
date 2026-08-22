'use client';

import React, { useState } from 'react';
import { Beef, Check, Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { enqueueSnackbar } from 'notistack';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { Pagination } from '@/components/ui/Pagination';
import { ResultCount } from '@/components/ui/ResultCount';
import {
  useAnimalTypesPageQuery,
  useCreateAnimalTypeMutation,
  useDeleteAnimalTypeMutation,
  useUpdateAnimalTypeMutation,
} from '@/lib/queries/animal-types/animal-types';

/**
 * The animal-type catalogue, and the weight each type is scored by.
 *
 * The TLU factor is the reason this screen exists rather than a hardcoded list. A vulnerability score
 * cannot add 40 chickens to 3 cattle, so a mixed herd is converted to Tropical Livestock Units — one
 * TLU being a 250 kg animal. Adding a type therefore means stating its weight; a type without one
 * would contribute nothing to a farmer's livestock units and under-score them silently.
 *
 * Shared across every organisation, like crops.
 */
export function AnimalTypesTab() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;
  const { data: paged, isLoading, isFetching } = useAnimalTypesPageQuery(search, page, limit);
  const createType = useCreateAnimalTypeMutation();
  const updateType = useUpdateAnimalTypeMutation();
  const deleteType = useDeleteAnimalTypeMutation();

  const [newName, setNewName] = useState('');
  const [newFactor, setNewFactor] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingFactor, setEditingFactor] = useState('');

  /**
   * Paged and searched on the SERVER, so this screen never loads the whole catalogue. (The picker's
   * `useAnimalTypesQuery` still fetches all of them, but only to resolve a herd's stored type ids
   * into names — bounded by the catalogue rather than by usage.)
   *
   * `safePage` is clamped rather than stored, so deleting the last row on the last page cannot strand
   * the user on an empty one.
   */
  const types = paged?.data ?? [];
  const total = paged?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const visibleTypes = types;

  const fail = (e: unknown, fallback: string) =>
    enqueueSnackbar((e as Error)?.message || fallback, { variant: 'error' });

  const add = async () => {
    const name = newName.trim();
    const tluFactor = Number(newFactor);
    // Validated on click, with a message naming the missing half. This form needs TWO things, and a
    // button that greys out until both are present tells the user nothing about which one is wrong —
    // typing only a name left it stubbornly disabled with no explanation.
    if (!name) {
      setAddError('Give the animal type a name.');
      return;
    }
    if (!newFactor.trim()) {
      setAddError('A TLU factor is required — it is what the score weighs the herd by. Goats are 0.1, poultry 0.01.');
      return;
    }
    if (!Number.isFinite(tluFactor) || tluFactor <= 0) {
      setAddError('The TLU factor must be a number greater than 0.');
      return;
    }
    setAddError(null);
    try {
      await createType.mutateAsync({ name, tluFactor });
      setNewName('');
      setNewFactor('');
      setAddError(null);
      enqueueSnackbar(`"${name}" can now be recorded on a livestock holding.`, { variant: 'success' });
    } catch (e) {
      fail(e, 'Could not add that animal type.');
    }
  };

  const saveEdit = async (id: string) => {
    const name = editingName.trim();
    const tluFactor = Number(editingFactor);
    if (!name) {
      enqueueSnackbar('An animal type needs a name.', { variant: 'error' });
      return;
    }
    if (!Number.isFinite(tluFactor) || tluFactor <= 0) {
      enqueueSnackbar('The TLU factor must be a number greater than 0.', { variant: 'error' });
      return;
    }
    try {
      await updateType.mutateAsync({ id, name, tluFactor });
      setEditingId(null);
      enqueueSnackbar('Animal type updated. New scores will use the new weight.', { variant: 'success' });
    } catch (e) {
      fail(e, 'Could not update that animal type.');
    }
  };

  const remove = async (id: string, name: string) => {
    try {
      await deleteType.mutateAsync(id);
      enqueueSnackbar(`"${name}" removed.`, { variant: 'success' });
    } catch (e) {
      // The server's 409 names how many herds still use it — that count is the useful part.
      fail(e, 'Could not delete that animal type.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-warning/30 bg-warning-soft/40 px-5 py-4 space-y-2">
        <p className="text-sm text-content">
          <span className="font-semibold">This list is shared across every organisation</span>, and
          each type carries the weight the vulnerability score uses.
        </p>
        <p className="text-sm text-muted">
          <span className="font-semibold text-content">TLU factor</span> — tropical livestock units per
          head. One TLU is a 250 kg animal, so cattle are <code>0.7</code>, goats <code>0.1</code> and
          poultry <code>0.01</code>. It is what lets a farmer with 3 cattle and 40 chickens be compared
          to one with 12 goats. The seeded values are FAO figures and are meant to be tuned against
          your own field data — a local scavenging bird is smaller than the reference animal.
        </p>
      </div>

      <PermissionGuard resource="crops" action="manage">
        <div className="flex flex-wrap gap-3">
          <input
            value={newName}
            onChange={(e) => { setNewName(e.target.value); if (addError) setAddError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') add(); }}
            placeholder="Animal type, e.g. Ducks"
            aria-label="New animal type name"
            className="flex-1 min-w-[200px] rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-content placeholder:text-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          />
          <input
            value={newFactor}
            onChange={(e) => { setNewFactor(e.target.value); if (addError) setAddError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') add(); }}
            type="number"
            step="0.001"
            min="0.001"
            placeholder="TLU factor, e.g. 0.02"
            aria-label="TLU factor"
            aria-invalid={!!addError}
            className="w-48 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-content placeholder:text-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          />
          <button
            type="button"
            onClick={add}
            disabled={createType.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createType.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add type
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
          placeholder="Search animal types"
          aria-label="Search animal types"
          className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-sm text-content placeholder:text-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        />
      </div>

      <ResultCount page={safePage} limit={limit} total={total} noun="animal types" isFetching={isFetching && !isLoading} />

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted" />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {visibleTypes.map((type) => (
              <li key={type.id} className="flex items-center gap-3 px-5 py-3.5">
                <Beef className="h-4 w-4 shrink-0 text-primary" />

                {editingId === type.id ? (
                  <>
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      aria-label={`Rename ${type.name}`}
                      className="flex-1 rounded-lg border border-line bg-subtle px-3 py-1.5 text-sm text-content focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    />
                    <input
                      value={editingFactor}
                      onChange={(e) => setEditingFactor(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(type.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      type="number"
                      step="0.001"
                      min="0.001"
                      aria-label={`TLU factor for ${type.name}`}
                      className="w-32 rounded-lg border border-line bg-subtle px-3 py-1.5 text-sm text-content focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    />
                    <button type="button" onClick={() => saveEdit(type.id)} aria-label="Save" className="rounded-lg p-2 text-primary hover:bg-primary-soft">
                      <Check className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setEditingId(null)} aria-label="Cancel" className="rounded-lg p-2 text-muted hover:bg-subtle">
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-medium text-content">{type.name}</span>
                    <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-semibold text-muted" title="Tropical livestock units per head">
                      {type.tluFactor} TLU
                    </span>
                    <PermissionGuard resource="crops" action="manage">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(type.id);
                          setEditingName(type.name);
                          setEditingFactor(String(type.tluFactor));
                        }}
                        aria-label={`Edit ${type.name}`}
                        className="rounded-lg p-2 text-muted transition-colors hover:bg-subtle hover:text-content"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(type.id, type.name)}
                        disabled={deleteType.isPending}
                        aria-label={`Delete ${type.name}`}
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
        dataLength={visibleTypes.length}
      />
    </div>
  );
}
