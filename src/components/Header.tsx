'use client';

import { Search, RefreshCw, Command, Sparkles, Activity } from 'lucide-react';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import NotificationPopover from './notification/NotificationPopover';
import { ThemeToggle } from './theme/ThemeToggle';

/**
 * Isolated so the 1s tick re-renders this <span> and nothing else. Living in Header meant every
 * second re-rendered the whole header subtree — search, theme toggle, notifications popover — on
 * every dashboard page, forever.
 */
function LiveClock() {
  const [timeString, setTimeString] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      setTimeString(
        new Date().toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  return <span>{timeString || '00:00:00'}</span>;
}

export default function Header() {
  const [refreshing, setRefreshing] = useState(false);
  const pathname = usePathname();
  const queryClient = useQueryClient();

  // Refetch the data on screen instead of reloading the document. The old version waited 800ms
  // doing nothing and then threw away the whole app — JS bundles, React tree and all — to get
  // fresh JSON.
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await queryClient.refetchQueries({ type: 'active' });
    } finally {
      setRefreshing(false);
    }
  };

  // Determine dynamic title and subtitle based on route
  let title = "Early Warning Dashboard";
  let subtitle = "Agricultural Extension Intervention Needs — Season 2026A";

  if (pathname.includes('/dashboard/alerts')) {
    title = "Alert Management";
    subtitle = "Review and assign real-time intervention alerts";
  } else if (pathname.includes('/dashboard/map')) {
    title = "Risk Mapping";
    subtitle = "Geospatial view of active agricultural risks across monitored zones";
  } else if (pathname.includes('/dashboard/reports')) {
    title = "Reports & Analytics";
    subtitle = "Performance metrics, intervention logs, and seasonal trends";
  } else if (pathname.includes('/dashboard/crop-health')) {
    title = "Crop Health Monitoring";
    subtitle = "Real-time Sentinel-2 NDVI analysis, pest pressure, and ML yields";
  } else if (pathname.includes('/dashboard/farmers')) {
    title = "Farmer Directory";
    subtitle = "Manage registered farmer profiles and vulnerability scores";
  } else if (pathname.includes('/dashboard/settings')) {
    title = "System Settings";
    subtitle = "Configure risk thresholds, notifications, and organization policies";
  } else if (pathname.includes('/dashboard/tenants')) {
    title = "Tenant & Organization Management";
    subtitle = "Manage multi-tenant organization instances, domains, and access states";
  } else if (pathname.includes('/dashboard/users')) {
    title = "User Management";
    subtitle = "Manage RBAC roles, access privileges, and user sessions";
  }

  return (
    <header className="sticky top-0 z-20 bg-surface/85 backdrop-blur-xl border-b border-line px-4 sm:px-6 py-3 transition-all">
      <div className="flex items-center justify-between gap-4">
        {/* Left Title Area */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-bold text-content tracking-tight truncate">
              {title}
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-soft text-primary-strong border border-primary/20">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              Live Telemetry
            </span>
          </div>

          {subtitle && (
            <p className="text-xs text-muted truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        {/* Right Actions Area */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Global Search Bar */}
          <div className="hidden md:flex items-center relative">
            <Search className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search farmers, alerts..."
              className="pl-8 pr-12 py-1.5 text-xs bg-subtle/70 hover:bg-subtle border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary focus:bg-surface text-content placeholder:text-faint w-44 lg:w-64 transition-all"
            />
            <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold font-mono text-faint bg-surface border border-line rounded pointer-events-none">
              <Command className="w-2.5 h-2.5" />K
            </kbd>
          </div>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2 hover:bg-subtle border border-transparent hover:border-line rounded-xl transition text-muted hover:text-content active:scale-95 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
          </button>

          {/* Notifications Popover */}
          <NotificationPopover />

          {/* Live Server Clock */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-subtle/80 border border-line rounded-xl text-xs text-muted font-mono">
            <Activity className="w-3 h-3 text-primary" />
            <LiveClock />
          </div>
        </div>
      </div>
    </header>
  );
}