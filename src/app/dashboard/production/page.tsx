'use client';

import React, { Suspense, useState } from 'react';
import { Beef, Fish, Loader2, Sprout, Layers } from 'lucide-react';
import clsx from 'clsx';
import { useSearchParams } from 'next/navigation';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { ProductionType } from '@/lib/queries/production/production-units';
import { AnimalTypesTab } from './components/AnimalTypesTab';
import { CropsTab } from './components/CropsTab';
import { ProductionUnitsTab } from './components/ProductionUnitsTab';

const TABS = [
  { key: 'all', label: 'All units', icon: Layers },
  { key: 'crops', label: 'Crop plots', icon: Sprout },
  { key: 'fish', label: 'Fish', icon: Fish },
  { key: 'livestock', label: 'Livestock', icon: Beef },
  { key: 'reference', label: 'Crop list', icon: Sprout },
  { key: 'animalTypes', label: 'Animal types', icon: Beef },
] as const;

type TabKey = typeof TABS[number]['key'];

/** Which type each list tab is fixed to. `all` is unfiltered; `reference` is not a list of units. */
const TAB_TYPE: Partial<Record<TabKey, ProductionType>> = {
  crops: 'CROP',
  fish: 'FISH',
  livestock: 'LIVESTOCK',
};

function ProductionContent() {
  const searchParams = useSearchParams();
  const requested = searchParams.get('tab') as TabKey | null;
  const initial: TabKey = TABS.some((t) => t.key === requested) ? requested! : 'all';
  const [activeTab, setActiveTab] = useState<TabKey>(initial);

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold text-content">Production</h1>
        <p className="mt-1 text-sm text-muted">
          Every crop plot, fish pond and livestock holding registered in this organisation, and the
          crop list they are recorded against.
        </p>
      </header>

      <nav className="flex flex-wrap gap-2" role="tablist" aria-label="Production sections">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={activeTab === key}
            onClick={() => setActiveTab(key)}
            className={clsx(
              'inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
              activeTab === key
                ? 'border-primary bg-primary-soft text-primary-strong'
                : 'border-line bg-surface text-muted hover:bg-subtle hover:border-line-strong',
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </nav>

      {activeTab === 'animalTypes' ? (
        <PermissionGuard
          resource="crops"
          action="read"
          fallback={<p className="text-sm text-muted">You do not have access to the animal types list.</p>}
        >
          <AnimalTypesTab />
        </PermissionGuard>
      ) : activeTab === 'reference' ? (
        <PermissionGuard
          resource="crops"
          action="read"
          fallback={<p className="text-sm text-muted">You do not have access to the crop list.</p>}
        >
          <CropsTab />
        </PermissionGuard>
      ) : (
        <PermissionGuard
          resource="farmers"
          action="read"
          fallback={<p className="text-sm text-muted">You do not have access to production units.</p>}
        >
          {/* Keyed on the tab so switching type resets the page and search rather than carrying one
              tab's filters into another's results. */}
          <ProductionUnitsTab key={activeTab} type={TAB_TYPE[activeTab]} />
        </PermissionGuard>
      )}
    </div>
  );
}

export default function ProductionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center p-16">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <ProductionContent />
    </Suspense>
  );
}
