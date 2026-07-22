'use client';

import { Bell, Search, RefreshCw, Menu } from 'lucide-react';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import NotificationPopover from './notification/NotificationPopover';

export default function Header() {
  const [refreshing, setRefreshing] = useState(false);
  const pathname = usePathname();

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  // Determine dynamic title and subtitle based on route
  let title = "Early Warning Dashboard";
  let subtitle = "Agricultural Extension Intervention Needs — Season 2026A";

  if (pathname.includes('/dashboard/alerts')) {
    title = "Alert Management";
    subtitle = "Review and assign intervention alerts";
  } else if (pathname.includes('/dashboard/map')) {
    title = "Risk Mapping";
    subtitle = "Geospatial view of active agricultural risks";
  } else if (pathname.includes('/dashboard/reports')) {
    title = "Reports & Analytics";
    subtitle = "Performance metrics and intervention logs";
  } else if (pathname.includes('/dashboard/crop-health')) {
    title = "Crop Health Monitoring";
    subtitle = "Real-time NDVI analysis, pest pressure, and yields";
  } else if (pathname.includes('/dashboard/farmers')) {
    title = "Farmer Directory";
    subtitle = "Manage and view farmer profiles";
  } else if (pathname.includes('/dashboard/settings')) {
    title = "System Settings";
    subtitle = "Configure thresholds, notifications, and access";
  } else if (pathname.includes('/dashboard/tenants')) {
    title = "Tenant & Organization Management";
    subtitle = "Manage multi-tenant organization instances, domains, and access states across the platform";
  } else if (pathname.includes('/dashboard/users')) {
    title = "User Management";
    subtitle = "Manage roles, access, and sessions across the platform";
  }

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-stone-200 px-4 sm:px-6 py-3 sm:py-4">

      <div className="flex items-center justify-between gap-3">
        {/* LEFT */}
        <div className="min-w-0 flex-1 flex items-center gap-3">
          {/* Mobile menu button (placeholder if needed later) */}
          <button className="md:hidden p-1 text-stone-500 hover:text-stone-700">
            <Menu className="w-5 h-5" />
          </button>
          
          <div>
            <h1 className="text-base sm:text-lg md:text-xl font-bold text-stone-800 truncate">
              {title}
            </h1>

          {subtitle && (
            <p className="text-xs sm:text-sm text-stone-500 truncate">
              {subtitle}
            </p>
          )}
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-1 sm:gap-2 md:gap-3 flex-shrink-0">

          {/* Search - only md+ */}
          <div className="hidden md:block relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search..."
              className="pl-9 pr-3 py-1.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 w-40 lg:w-56"
            />
          </div>

          {/* Refresh */}
          <button
            onClick={handleRefresh}
            className="p-2 hover:bg-stone-100 rounded-lg transition text-stone-500"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          {/* Notifications */}
          <NotificationPopover />

          {/* Time - only lg+ */}
          <div className="hidden lg:block text-xs text-stone-400 font-mono ml-2">
            {new Date().toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            EAT
          </div>
        </div>
      </div>
    </header>
  );
}