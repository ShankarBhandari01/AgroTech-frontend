'use client';

import { Menu, X, ArrowRight, ShieldCheck, Sparkles, Activity } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const navItems = [
    { label: 'Features', href: '#features' },
    { label: 'GIS Radar', href: '#about' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <header className="sticky top-0 z-50 antialiased font-sans">
      {/* TOP ANNOUNCEMENT BANNER */}
      <div className="bg-[#0A2540] text-white py-2 px-4 text-xs border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-faint truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-medium text-[11px] sm:text-xs truncate">
              Sentinel-2 STAC GIS Telemetry & Microclimate Early Warnings Active Across 7 Monitored Regions
            </span>
          </div>

          <div className="hidden md:flex items-center gap-4 text-[11px] text-faint font-mono">
            <span>STAC API: ONLINE</span>
            <span className="text-emerald-400 font-bold">● 99.9% UPTIME</span>
          </div>
        </div>
      </div>

      {/* MAIN NAVIGATION BAR */}
      <nav className="bg-surface/95 backdrop-blur-xl border-b border-line/80 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between">
            {/* BRAND LOGO DISPLAY */}
            <Link href="/" className="flex items-center gap-2 group focus:outline-none py-1">
              <img
                src="/logo-full.svg"
                alt="FarmerXential Logo"
                className="h-12 sm:h-14 w-auto max-w-[240px] object-contain transition-transform group-hover:scale-105 filter drop-shadow-sm"
              />
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center gap-8">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-sm font-bold text-content hover:text-primary transition"
                >
                  {item.label}
                </a>
              ))}

              <div className="h-6 w-px bg-line" />

              <Link
                href="/login"
                className="text-sm font-bold text-content hover:text-primary transition px-3 py-2"
              >
                Sign In
              </Link>

              <Link
                href="/register"
                className="text-xs font-extrabold bg-[#0A2540] hover:bg-slate-800 text-white px-6 py-3 rounded-xl shadow-lg transition active:scale-95 flex items-center gap-2"
              >
                Get Started <ArrowRight className="w-4 h-4 text-emerald-400" />
              </Link>
            </div>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setOpen(!open)}
              className="md:hidden p-2.5 rounded-xl bg-subtle text-content hover:bg-line transition"
              aria-label="Toggle menu"
            >
              {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Mobile Dropdown Menu */}
          {open && (
            <div className="md:hidden py-4 border-t border-line space-y-3 bg-surface">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="block px-3 py-2 text-sm font-bold text-content hover:bg-subtle rounded-lg"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </a>
              ))}

              <div className="border-t border-line pt-3 flex flex-col gap-2.5 px-2">
                <Link
                  href="/login"
                  className="w-full text-center py-2.5 text-sm font-bold text-content hover:bg-subtle rounded-xl"
                  onClick={() => setOpen(false)}
                >
                  Sign In
                </Link>

                <Link
                  href="/register"
                  className="w-full text-center py-3 text-xs font-extrabold bg-[#0A2540] text-white rounded-xl shadow-md"
                  onClick={() => setOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}