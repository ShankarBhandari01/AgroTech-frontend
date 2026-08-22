'use client';

import React, { useState } from 'react';
import { Fish, Loader2, MapPin, Search, Sprout, Trash2, Beef, ShieldCheck, ShieldAlert } from 'lucide-react';
import { enqueueSnackbar } from 'notistack';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { Pagination } from '@/components/ui/Pagination';
import { ResultCount } from '@/components/ui/ResultCount';
import {
  ProductionType,
  ProductionUnitRow,
  useDeleteProductionUnitMutation,
  useProductionUnitsQuery,
} from '@/lib/queries/production/production-units';
import { ProductionUnitDetail } from './ProductionUnitDetail';

interface ProductionUnitsTabProps {
  /** Fixed for the Crops/Fish/Livestock tabs; undefined on the "All units" tab. */
  type?: ProductionType;
}

const TYPE_ICON: Record<ProductionType, typeof Sprout> = {
  CROP: Sprout,
  FISH: Fish,
  LIVESTOCK: Beef,
};

const TYPE_LABEL: Record<ProductionType, string> = {
  CROP: 'Crop plot',
  FISH: 'Fish',
  LIVESTOCK: 'Livestock',
};

/**
 * Every production unit in the tenant, or one type of them.
 *
 * One component serves all four tabs: the type is a fixed prop rather than three near-identical
 * screens, because a pond and a paddock differ only in the summary the server already built.
 *
 * There is no "add" button, and that is not an omission. `farms.farmer_profile_id` is NOT NULL, so a
 * unit without a farmer is not a state the database can hold — new ones are added by registering or
 * editing their farmer, which is where the whole form already lives.
 */
export function ProductionUnitsTab({ type }: ProductionUnitsTabProps) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ProductionUnitRow | null>(null);
  const limit = 20;

  const { data, isLoading, isFetching } = useProductionUnitsQuery({
    type,
    search: search.trim() || undefined,
    page,
    limit,
  });
  const deleteUnit = useDeleteProductionUnitMutation();

  const rows = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const remove = async (unit: ProductionUnitRow) => {
    try {
      await deleteUnit.mutateAsync(unit.id);
      if (selected?.id === unit.id) setSelected(null);
      enqueueSnackbar('Production unit deleted.', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar((e as Error)?.message || 'Could not delete that unit.', { variant: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by farmer, location or LGA"
          aria-label="Search production units"
          className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-sm text-content placeholder:text-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        />
      </div>

      <ResultCount
        page={page}
        limit={limit}
        total={total}
        noun={type ? `${TYPE_LABEL[type].toLowerCase()} units` : 'production units'}
        isFetching={isFetching && !isLoading}
      />

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted" />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-12 text-center text-sm text-muted">
            {search
              ? 'No production units match that search.'
              : 'No production units yet. They are created when a farmer is registered.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line bg-subtle text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Type</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Farmer</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Holds</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Location</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Photo</th>
                  <th scope="col" className="px-5 py-3" aria-label="Actions" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((unit) => {
                  const Icon = TYPE_ICON[unit.productionType] ?? Sprout;
                  return (
                    <tr
                      key={unit.id}
                      onClick={() => setSelected(unit)}
                      className="cursor-pointer transition-colors hover:bg-subtle"
                    >
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-2 font-medium text-content">
                          <Icon className="h-4 w-4 text-primary" />
                          {TYPE_LABEL[unit.productionType] ?? unit.productionType}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-content">{unit.farmerName || '—'}</td>
                      <td className="max-w-[240px] truncate px-5 py-3.5 text-muted" title={unit.summary ?? ''}>
                        {unit.summary || <span className="text-faint">Nothing recorded</span>}
                      </td>
                      <td className="px-5 py-3.5 text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-faint" />
                          {[unit.lga, unit.state].filter(Boolean).join(', ') || '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {/* null is "unknown" — no GPS in the photo, or no boundary drawn — and is
                            deliberately not shown as a failure. */}
                        {unit.photoVerified === true && (
                          <ShieldCheck className="h-4 w-4 text-primary" aria-label="Photo location verified" />
                        )}
                        {unit.photoVerified === false && (
                          <ShieldAlert className="h-4 w-4 text-warning" aria-label="Photo outside the mapped boundary" />
                        )}
                        {unit.photoVerified == null && <span className="text-faint">—</span>}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <PermissionGuard resource="farmers" action="delete">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); remove(unit); }}
                            disabled={deleteUnit.isPending}
                            aria-label="Delete this production unit"
                            className="rounded-lg p-2 text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </PermissionGuard>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        hasNextPage={page < totalPages}
        hasPreviousPage={page > 1}
        onPageChange={setPage}
        dataLength={rows.length}
      />

      {selected && (
        <ProductionUnitDetail unitId={selected.id} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
