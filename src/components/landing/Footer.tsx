import Link from 'next/link';
import { ShieldCheck, Activity, Globe, Lock, ArrowRight, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#0A2540] text-slate-300 font-sans border-t border-slate-800 antialiased">
      {/* TOP BRAND BANNER SECTION */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-12 border-b border-slate-800">
          {/* COLUMN 1: BRAND LOGO & OVERVIEW (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <Link href="/" className="inline-block group focus:outline-none">
              <img
                src="/logo-full.svg"
                alt="FarmerXential Logo"
                className="h-14 sm:h-16 w-auto max-w-[260px] object-contain transition-transform group-hover:scale-105 filter drop-shadow-md brightness-125"
              />
            </Link>

            <p className="text-sm text-slate-300 leading-relaxed max-w-md font-normal">
              FarmerXential is Africa's premier Agricultural Extension Intervention Needs Early Warning System, combining Sentinel-2 GIS satellite spectral indices and real-time microclimate intelligence.
            </p>

            <div className="flex items-center gap-3 pt-2 text-xs font-mono text-emerald-400 bg-slate-900/80 p-3 rounded-2xl border border-slate-800 max-w-sm">
              <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Telemetry Active Across 7 Primary Agricultural Zones</span>
            </div>
          </div>

          {/* COLUMN 2: GIS RADAR SUITE (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-200 border-b border-slate-800 pb-2">
              GIS Radar Suite
            </h4>
            <ul className="space-y-2.5 text-xs font-medium text-slate-400">
              <li>
                <Link href="/dashboard/weather" className="hover:text-emerald-400 transition">
                  Weather Analytics
                </Link>
              </li>
              <li>
                <Link href="/dashboard/crop-health" className="hover:text-emerald-400 transition">
                  Crop Vigor Hub
                </Link>
              </li>
              <li>
                <Link href="/dashboard/map" className="hover:text-emerald-400 transition">
                  Geospatial Risk Map
                </Link>
              </li>
              <li>
                <Link href="/dashboard/reports" className="hover:text-emerald-400 transition">
                  ML Prediction Audits
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 3: PLATFORM & ROLES (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-200 border-b border-slate-800 pb-2">
              Platform & Roles
            </h4>
            <ul className="space-y-2.5 text-xs font-medium text-slate-400">
              <li>
                <Link href="/login" className="hover:text-emerald-400 transition">
                  Admin Control Panel
                </Link>
              </li>
              <li>
                <Link href="/dashboard/farmers" className="hover:text-emerald-400 transition">
                  Extension Agent Portal
                </Link>
              </li>
              <li>
                <Link href="/dashboard/interventions" className="hover:text-emerald-400 transition">
                  Intervention Triage
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-emerald-400 transition">
                  Farmer Registration
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4: SECURITY & COMPLIANCE (3 cols) */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-200 border-b border-slate-800 pb-2">
              Enterprise Security
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed font-normal">
              Built with multi-tenant database isolation, Drizzle ORM audit trails, and strict role-based access control (RBAC).
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 pt-1">
              <ShieldCheck className="w-4 h-4" />
              <span>ISO-Grade Data Encryption</span>
            </div>
          </div>
        </div>

        {/* BOTTOM BANNER */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 font-medium">
          <div className="flex items-center gap-2">
            <span>© 2026 FarmerXential. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-400">
            <Link href="/privacy" className="hover:text-white transition">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition">
              Terms of Service
            </Link>
            <span className="text-emerald-400 font-mono font-bold">● System Nominal 99.9%</span>
          </div>
        </div>
      </div>
    </footer>
  );
}