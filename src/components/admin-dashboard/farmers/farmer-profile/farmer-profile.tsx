
'use client';

import { useEffect, useState } from 'react';
import {
  Calendar, Ruler, Clock
} from 'lucide-react';
import { Farmer } from '@/types';
import { advisories, InfoRow, StatusPill } from '../farmers';

const detailTabs = ['Overview', 'Farm Info', 'Activity'];

export function FarmerProfile({ farmer }: { farmer: Farmer }) {
  const [tab, setTab] = useState('Overview');

  useEffect(() => {
    setTab('Overview');
  }, [farmer.id]);

  const renderTabContent = () => {
    switch (tab) {
      case 'Overview':
        return (
          <div className="space-y-4">
            <InfoRow icon={Calendar} label="Registration Date" value="Jan 15, 2024" />
            <InfoRow icon={Ruler} label="Farm Size" value={farmer.farmSize} />
            <InfoRow icon={Clock} label="Last Contact" value="May 30, 2025" />
          </div>
        );

      case 'Farm Info':
        return (
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-stone-500 mb-2">Primary Crops</p>
              <div className="flex flex-wrap gap-1.5">
                {farmer.crops.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-stone-500 mb-1">Location</p>
              <p className="font-medium text-stone-800">
                {farmer.lga}, {farmer.state}
              </p>
            </div>
          </div>
        );

      case 'Activity':
        return (
          <div className="text-sm text-stone-500">
            No recent activity recorded.
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">

      {/* LEFT MAIN */}
      <div className="space-y-6">

        {/* SINGLE HEADER */}
        <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <img
                src={farmer.profilePicture}
                alt={`${farmer.firstName} ${farmer.lastName}`}
                className="h-14 w-14 rounded-full object-cover"
              />

              <div>
                <p className="text-lg font-semibold text-stone-900">
                  {farmer.firstName} {farmer.lastName}
                </p>
                <p className="text-xs text-stone-500">{farmer.phone}</p>
                <p className="text-xs text-stone-500">
                  {farmer.lga}, {farmer.state}
                </p>
              </div>
            </div>

            <StatusPill status={farmer.status} />
          </div>

          {/* TABS */}
          <div className="mt-5 flex gap-5 border-b border-stone-100 text-sm">
            {detailTabs.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 pb-2.5 font-medium transition ${tab === t
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-stone-400 hover:text-stone-600'
                  }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-4">{renderTabContent()}</div>
        </div>

        {/* ADVISORIES */}
        <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
          <h3 className="font-semibold text-stone-900 mb-4">
            Recent Advisories
          </h3>

          <div className="space-y-3">
            {advisories.map(({ title, date, tag, icon: Icon }) => (
              <div
                key={title}
                className="flex items-center justify-between rounded-xl bg-stone-50 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                    <Icon className="h-4 w-4 text-emerald-600" />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-stone-900">{title}</p>
                    <p className="text-xs text-stone-400">{date}</p>
                  </div>
                </div>

                <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">
                  {tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT SIDEBAR  */}
      <div className="space-y-4 lg:sticky lg:top-6 h-fit">

        {/* STATUS SUMMARY ONLY */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Profile Summary
          </p>

          <div className="flex items-center justify-between">
            <span className="text-stone-500">Status</span>
            <StatusPill status={farmer.status} />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-stone-500">Farm Size</span>
            <span className="font-medium text-stone-800">
              {farmer.farmSize}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-stone-500">Age</span>
            <span className="font-medium text-stone-800">
              {farmer.age}
            </span>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Quick Actions
          </p>

          <button className="w-full rounded-lg bg-emerald-600 text-white py-2 text-sm font-medium hover:bg-emerald-700">
            Send Advisory
          </button>

          <button className="w-full mt-2 rounded-lg border border-stone-200 py-2 text-sm text-stone-600 hover:bg-stone-50">
            Contact Farmer
          </button>
        </div>

        {/* FARM OVERVIEW */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Farm Overview
          </p>

          <div className="flex justify-between text-sm">
            <span className="text-stone-500">Crops</span>
            <span className="font-medium">{farmer.crops.length}</span>
          </div>

          <div className="mt-2 flex justify-between text-sm">
            <span className="text-stone-500">Location</span>
            <span className="font-medium">{farmer.state}</span>
          </div>
        </div>

      </div>
    </div>
  );
}