'use client';

import { Leaf, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const navItems = [
    { label: 'Features', href: '#features' },
    { label: 'About', href: '#about' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-stone-200/60 bg-white/70 dark:bg-stone-950/70 backdrop-blur-xl dark:border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex h-16 items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-green-600 rounded-lg flex items-center justify-center shadow-sm">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-stone-900 dark:text-white">
              FarmerXential
            </span>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white transition"
              >
                {item.label}
              </a>
            ))}

            <div className="h-5 w-px bg-stone-300 dark:bg-stone-700" />

            <Link
              href="/login"
              className="text-sm font-medium text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white transition"
            >
              Sign In
            </Link>

            <Link
              href="/register"
              className="text-sm font-semibold bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition shadow-sm"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile Button */}
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 transition"
          >
            {open ? (
              <X className="w-5 h-5 text-stone-800 dark:text-white" />
            ) : (
              <Menu className="w-5 h-5 text-stone-800 dark:text-white" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {open && (
          <div className="md:hidden pb-4 space-y-3">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="block px-2 py-2 text-sm text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}

            <div className="border-t border-stone-200 dark:border-stone-800 pt-3 flex flex-col gap-2">
              <Link
                href="/login"
                className="px-2 py-2 text-sm text-stone-700 dark:text-stone-300"
                onClick={() => setOpen(false)}
              >
                Sign In
              </Link>

              <Link
                href="/register"
                className="px-3 py-2 text-sm font-semibold bg-green-600 text-white rounded-lg text-center"
                onClick={() => setOpen(false)}
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}