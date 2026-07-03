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
  Menu,
  X,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, ChevronRight } from "lucide-react";
import { useCurrentUser, useLogoutMutation } from '@/lib/queries/login/auth';
import { useConfirm } from './dialog-box/ConfirmDialogProvider';


const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/alerts', label: 'Alerts', icon: Bell },
  { href: '/dashboard/map', label: 'Risk Map', icon: Map },
  { href: '/dashboard/reports', label: 'Reports', icon: FileBarChart2 },
  { href: '/dashboard/farmers', label: 'Farmers', icon: Users },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const router = useRouter()

  const userQuery = useCurrentUser();
  const user = userQuery.data;
  const logoutMutation = useLogoutMutation();

  const { confirm } = useConfirm();

  const handleLogout = async () => {
    const ok = await confirm({
      title: "Sign out?",
      description: "Are you sure you want to logout?",
      confirmText: "Sign out",
      cancelText: "Cancel",
      danger: true,
      onConfirm: async () => {
        await logoutMutation.mutateAsync();
        router.replace("/login");
      },
    });

    if (!ok) return;
  };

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
      <aside className={`${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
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
        <div className="mt-4 border-t border-forest-700 pt-4">
          <div className="rounded-xl bg-forest-800 p-3">

            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-harvest-400 text-forest-900 flex items-center justify-center font-bold text-sm">
                {user
                  ? `${user.firstName[0]}${user.lastName[0]}`
                  : "?"}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {user
                    ? `${user.firstName} ${user.lastName}`
                    : "Guest"}
                </p>

                <p className="truncate text-xs text-forest-300">
                  {user?.email}
                </p>

                <div className="mt-1 flex items-center gap-2">
                  <span className="rounded-full bg-green-500/20 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-green-300">
                    {user?.role.name}
                  </span>

                  <span className="text-[10px] text-forest-400 truncate">
                    {user?.tenant.name}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="mt-4 flex w-full items-center justify-between rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20"
            >
              <div className="flex items-center gap-2">
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </div>

              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
