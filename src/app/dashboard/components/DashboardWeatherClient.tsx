'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import WeatherWidget from '@/components/WeatherWidget';
import { CloudSun, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';

export default function DashboardWeatherClient({ weatherList }: { weatherList: any[] }) {
  const router = useRouter();
  const [selectedRegionId, setSelectedRegionId] = useState<string>('all');
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -340 : 340;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const navigateToDedicatedWindow = (wd: any) => {
    const targetName = wd.region_name || wd.region_id;
    const target = encodeURIComponent(targetName);
    router.push(`/dashboard/weather/${target}`);
  };

  const filteredList = selectedRegionId === 'all'
    ? weatherList
    : weatherList.filter(w => (w.region_id === selectedRegionId || w.region_name === selectedRegionId));

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] p-5 md:p-6 hover:shadow-[0_4px_16px_0_rgba(0,0,0,0.05)] transition-all space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-sky-50 border border-sky-200/60 rounded-xl text-sky-700 shadow-2xs">
              <CloudSun className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Regional Weather & Microclimate Matrix
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-50 text-sky-700 border border-sky-200/60">
                Live Open-Meteo
              </span>
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Click any weather card to open its dedicated full-page microclimate analytics window
          </p>
        </div>

        {/* Navigation Scroll Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => scroll('left')}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/80 text-slate-600 transition active:scale-95 shadow-2xs"
            title="Scroll Left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scroll('right')}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/80 text-slate-600 transition active:scale-95 shadow-2xs"
            title="Scroll Right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Region Filter Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar text-xs font-semibold">
        <button
          onClick={() => setSelectedRegionId('all')}
          className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all border ${
            selectedRegionId === 'all'
              ? 'bg-slate-900 text-white border-slate-900 shadow-xs font-bold'
              : 'bg-slate-100/80 text-slate-600 border-slate-200/80 hover:bg-slate-200/80'
          }`}
        >
          🌐 All Regions ({weatherList.length})
        </button>

        {weatherList.map((wd: any) => {
          const regionName = wd.region_name || wd.region_id;
          const isSelected = selectedRegionId === (wd.region_id || wd.region_name);

          return (
            <button
              key={wd.region_id || wd.region_name}
              onClick={() => setSelectedRegionId(wd.region_id || wd.region_name)}
              className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all border flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-sky-600 text-white border-sky-600 shadow-xs font-bold'
                  : 'bg-slate-100/80 text-slate-600 border-slate-200/80 hover:bg-slate-200/80'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>{regionName}</span>
            </button>
          );
        })}
      </div>

      {/* Horizontal Carousel Container for Weather Cards */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto py-1 px-0.5 custom-scrollbar scroll-smooth"
      >
        {filteredList.map((wd: any) => (
          <div
            key={wd.region_id || wd.region_name}
            className="w-[300px] sm:w-[320px] flex-shrink-0"
          >
            <WeatherWidget
              data={wd}
              regionNameOverride={wd.region_name}
              onClick={() => navigateToDedicatedWindow(wd)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
