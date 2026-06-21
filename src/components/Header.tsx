'use client';

import { Bell, Search, RefreshCw } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export default function Header({ title, subtitle }: HeaderProps) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-stone-200 px-4 sm:px-6 py-3 sm:py-4">

      <div className="flex items-center justify-between gap-3">

        {/* LEFT */}
        <div className="min-w-0 flex-1">
          <h1 className="text-base sm:text-lg md:text-xl font-bold text-stone-800 truncate">
            {title}
          </h1>

          {subtitle && (
            <p className="text-xs sm:text-sm text-stone-500 truncate">
              {subtitle}
            </p>
          )}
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
          <button className="relative p-2 hover:bg-stone-100 rounded-lg transition text-stone-500">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
          </button>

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