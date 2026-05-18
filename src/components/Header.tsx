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
    <header className="bg-white border-b border-stone-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
      <div>
        <h1 className="text-xl font-bold text-stone-800 font-display">{title}</h1>
        {subtitle && <p className="text-sm text-stone-500 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search regions, alerts..."
            className="pl-9 pr-4 py-1.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500 w-52"
          />
        </div>

        <button
          onClick={handleRefresh}
          className="p-2 hover:bg-stone-100 rounded-lg transition-colors text-stone-500"
          title="Refresh data"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>

        <div className="relative">
          <button className="p-2 hover:bg-stone-100 rounded-lg transition-colors text-stone-500">
            <Bell className="w-4 h-4" />
          </button>
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </div>

        <div className="h-6 w-px bg-stone-200" />

        <div className="text-xs text-stone-400 font-mono">
          {new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} EAT
        </div>
      </div>
    </header>
  );
}
