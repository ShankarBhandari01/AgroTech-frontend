'use client';

import { memo } from 'react';
import dynamic from 'next/dynamic';
import { Sprout } from 'lucide-react';
import { Farm } from '@/types';
import { useCropLookup } from '@/lib/queries/crops/crops';
import { cropNames } from '../shared/farmer-form.logic';

const FarmMapper = dynamic(() => import('../farm-mapper/FarmMapper').then((m) => m.FarmMapper), { ssr: false });

interface FarmSummaryCardProps {
  farm: Farm;
  index: number;
}

/**
 * Read-only summary of one land plot for the profile "Farms" tab: the mapped boundary, crops, size,
 * and location. The map is shown purely for the boundary visual (FarmMapper has no display-only mode
 * yet, so its change callbacks are intentional no-ops). Memoised so a farmer with many plots doesn't
 * re-render every card on unrelated parent state changes.
 */
export const FarmSummaryCard = memo(function FarmSummaryCard({ farm, index }: FarmSummaryCardProps) {
  const coords = Array.isArray(farm.farmCoordinates) ? farm.farmCoordinates : [];
  // The server sends cropIds now; cropNames resolves them, and still reads a legacy `crops` array
  // so an older cached response or a pre-change draft renders rather than showing nothing.
  const { nameById } = useCropLookup();
  const crops = cropNames(farm, nameById);
  const sizeHa = String(farm.farmSize || '0').replace(/ha|hectares?/gi, '').trim() || '0';

  return (
    <div className="bg-surface border border-line rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-sm font-bold text-primary-strong bg-primary-soft px-3 py-1.5 rounded-lg border border-primary/20">
          <Sprout className="w-4 h-4" />
          Farm {index + 1}
        </span>
        <span className="text-xs font-semibold text-muted">{sizeHa} ha</span>
      </div>

      {coords.length > 0 && (
        <div className="rounded-xl overflow-hidden border border-line">
          <FarmMapper
            initialCoordinates={coords}
            onCoordinatesChange={() => { /* read-only display */ }}
            onAreaCalculated={() => { /* read-only display */ }}
            farmPhotoUrl={farm.farmPhoto}
            readOnly={true}
          />
        </div>
      )}

      <div>
        <p className="text-xs text-muted mb-2">Crops</p>
        <div className="flex flex-wrap gap-1.5">
          {crops.length > 0
            ? crops.map((c) => (
                <span key={c} className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary-strong">{c}</span>
              ))
            : <span className="text-xs text-faint">N/A</span>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <Detail label="Location" value={[farm.lga, farm.state].filter(Boolean).join(', ') || 'N/A'} />
        <Detail label="Land Tenure" value={farm.landTenure || 'N/A'} />
        <Detail label="Address" value={farm.location || 'N/A'} />
        <Detail
          label="Coordinates"
          value={
            farm.latitude != null && farm.longitude != null
              ? `${Number(farm.latitude).toFixed(4)}, ${Number(farm.longitude).toFixed(4)}`
              : `${coords.length} boundary point${coords.length === 1 ? '' : 's'}`
          }
        />
      </div>
    </div>
  );
});

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted mb-1">{label}</p>
      <p className="font-medium text-content break-words">{value}</p>
    </div>
  );
}
