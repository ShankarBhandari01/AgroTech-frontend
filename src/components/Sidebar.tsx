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
} from 'lucide-react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/alerts', label: 'Alerts', icon: Bell },
  { href: '/map', label: 'Risk Map', icon: Map },
  { href: '/reports', label: 'Reports', icon: FileBarChart2 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex-shrink-0 bg-forest-900 flex flex-col h-full">
      {/* Logo */}
      <div className="p-5 border-b border-forest-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-harvest-400 rounded-lg flex items-center justify-center">
            <Sprout className="w-5 h-5 text-forest-900" />
          </div>
          <div>
            <div className="text-white font-bold text-sm leading-tight font-display">FarmerXential</div>
            <div className="text-forest-300 text-xs">Extension Warning System</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`nav-link ${active ? 'nav-link-active' : 'nav-link-inactive'}`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
              {label === 'Alerts' && (
                <span className="ml-auto bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full font-mono">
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
            <Activity className="w-4 h-4 text-green-400" />
            <span className="text-green-400 text-xs font-semibold uppercase tracking-wide">System Online</span>
          </div>
          <div className="text-forest-300 text-xs space-y-1">
            <div className="flex justify-between">
              <span>Sensors Active</span>
              <span className="text-white">342/360</span>
            </div>
            <div className="flex justify-between">
              <span>Last Sync</span>
              <span className="text-white">2 min ago</span>
            </div>
            <div className="flex justify-between">
              <span>Data Coverage</span>
              <span className="text-white">94.2%</span>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <div className="w-7 h-7 bg-forest-600 rounded-full flex items-center justify-center">
            <Users className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <div className="text-white text-xs font-medium">Dr. Shankar Bhandari</div>
            <div className="text-forest-400 text-xs">Data Scientist</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
