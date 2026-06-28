'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Bell,
  Map,
  FileBarChart2,
  Settings,
  Sprout,
  Activity,
  Users,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/alerts', label: 'Alerts', icon: Bell },
  { href: '/map', label: 'Risk Map', icon: Map },
  { href: '/reports', label: 'Reports', icon: FileBarChart2 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Mobile menu button */}
      <button
        className="md:hidden fixed bottom-6 right-6 z-50 bg-forest-600 text-white p-3 rounded-full shadow-lg hover:bg-forest-700"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`${
        isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      } w-64 flex-shrink-0 bg-forest-900 flex flex-col h-full fixed md:relative z-40 transition-transform duration-300 md:transition-none overflow-y-auto`}>
        {/* Logo */}
        <div className="p-5 border-b border-forest-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-harvest-400 rounded-lg flex items-center justify-center flex-shrink-0">
              <Sprout className="w-5 h-5 text-forest-900" />
            </div>
            <div className="min-w-0">
              <div className="text-white font-bold text-sm leading-tight font-display truncate">FarmerXential</div>
              <div className="text-forest-300 text-xs truncate">Extension Warning System</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setIsOpen(false)}
                className={`nav-link ${active ? 'nav-link-active' : 'nav-link-inactive'}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{label}</span>
                {label === 'Alerts' && (
                  <span className="ml-auto bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full font-mono flex-shrink-0">
                    3
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* System Status */}
        <div className="p-4 border-t border-forest-700">
          <div className="bg-forest-800 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-green-400 flex-shrink-0" />
              <span className="text-green-400 text-xs font-semibold uppercase tracking-wide truncate">System Online</span>
            </div>
            <div className="text-forest-300 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="truncate">Sensors Active</span>
                <span className="text-white flex-shrink-0">342/360</span>
              </div>
              <div className="flex justify-between">
                <span className="truncate">Last Sync</span>
                <span className="text-white flex-shrink-0">2 min ago</span>
              </div>
              <div className="flex justify-between">
                <span className="truncate">Data Coverage</span>
                <span className="text-white flex-shrink-0">94.2%</span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 bg-forest-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Users className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-white text-xs font-medium truncate">Dr. Shankar Bhandari</div>
              <div className="text-forest-400 text-xs truncate">Data Scientist</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
