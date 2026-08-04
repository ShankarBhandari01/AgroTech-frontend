import { ArrowRight, Shield, BarChart3, MapPin, Users, Zap, AlertTriangle, Leaf, Cloud, TrendingUp, CheckCircle, Eye, Activity, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function HeroSection() {
  return (
    <section className="relative bg-[#0A2540] text-white py-20 lg:py-28 overflow-hidden">
      {/* Background Accent Glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Column Text & CTAs */}
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Official AgriTech Early Warning Platform
            </div>

            {/* BRAND LOGO DISPLAY */}
            <div className="inline-block">
              <img
                src="/logo-full.svg"
                alt="FarmerXential Brand Logo"
                className="h-20 sm:h-24 lg:h-28 w-auto object-contain filter drop-shadow-xl brightness-125 contrast-105"
              />
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white">
              Agricultural Extension & Early Warning Radar
            </h1>

            <p className="text-base sm:text-lg text-slate-300 font-normal leading-relaxed max-w-xl">
              Real-time Sentinel-2 GIS satellite spectral imagery, microclimate risk alerts, and rapid intervention triage for agricultural extension services across Africa.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <Link
                href="/login"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-8 py-4 rounded-2xl font-bold text-sm shadow-xl transition active:scale-95 flex items-center justify-center gap-2"
              >
                Access Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/register"
                className="border border-slate-700 hover:border-slate-500 text-white bg-slate-900/80 px-8 py-4 rounded-2xl font-bold text-sm transition active:scale-95 text-center"
              >
                Create Free Account
              </Link>
            </div>
          </div>

          {/* Right Column Interactive Live Metrics Showcase */}
          <div className="bg-slate-900/80 rounded-3xl backdrop-blur-xl border border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-sm text-white">Live Telemetry Baseline</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-500/30 font-bold uppercase">
                Active Monitoring
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-400 block mb-1">48,200+</span>
                <span className="text-xs text-slate-400 font-medium">Farmers Monitored</span>
              </div>

              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <span className="text-2xl sm:text-3xl font-black font-mono text-sky-400 block mb-1">125,000</span>
                <span className="text-xs text-slate-400 font-medium">Hectares Covered</span>
              </div>

              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <span className="text-2xl sm:text-3xl font-black font-mono text-amber-400 block mb-1">7 Zones</span>
                <span className="text-xs text-slate-400 font-medium">Monitored Regions</span>
              </div>

              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <span className="text-2xl sm:text-3xl font-black font-mono text-rose-400 block mb-1">2.4 Hours</span>
                <span className="text-xs text-slate-400 font-medium">Triage Response</span>
              </div>
            </div>

            <div className="p-4 bg-emerald-950/40 border border-emerald-800/60 rounded-2xl text-xs text-emerald-200 font-medium flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>Sentinel-2 STAC optical band imagery and Open-Meteo microclimate models active 24/7.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}