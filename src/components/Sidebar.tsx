'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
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
  LogOut,
  Building2,
  Shield,
  ChevronUp,
  User
} from 'lucide-react';

import { useCurrentUser, useLogoutMutation } from '@/lib/queries/login/auth';
import { useConfirm } from './dialog-box/ConfirmDialogProvider';
import { motion } from 'framer-motion';

import { useRBAC } from '@/lib/core/useRBAC';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }, // Base dashboard available to all
  { href: '/dashboard/alerts', label: 'Alerts', icon: Bell, badge: 3, resource: 'alerts', action: 'read' },
  { href: '/dashboard/map', label: 'Risk Map', icon: Map, resource: 'map', action: 'read' },
  { href: '/dashboard/reports', label: 'Reports', icon: FileBarChart2, resource: 'reports', action: 'read' },
  { href: '/dashboard/crop-health', label: 'Crop Health', icon: Sprout, resource: 'crops', action: 'read' },
  { href: '/dashboard/farmers', label: 'Farmers', icon: Users, resource: 'farmers', action: 'read' },
  { href: '/dashboard/tenants', label: 'Tenants', icon: Building2, superAdminOnly: true },
  { href: '/dashboard/users', label: 'User Management', icon: Users, resource: 'users', action: 'read' },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings, resource: 'settings', action: 'read' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);

  const userQuery = useCurrentUser();
  const user = userQuery.data;

  const logoutMutation = useLogoutMutation();
  const { confirm } = useConfirm();
  
  const { hasPermission, hasRole } = useRBAC();
  const isSuperAdmin = hasRole('SUPER_ADMIN') || hasRole('OWNER');

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`
    : '?';

  async function handleLogout() {
    const ok = await confirm({
      title: 'Sign out?',
      description: 'Are you sure you want to logout?',
      confirmText: 'Sign out',
      cancelText: 'Cancel',
      danger: true,
      onConfirm: async () => {
        try {
          await logoutMutation.mutateAsync();
        } catch (err) {
          // If the backend logout call fails (e.g., token already invalid), we still want to log out locally
        }
        window.location.href = '/login?clear=1';
      },
    });

    if (!ok) return;
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setAccountOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const dynamicNavItems = navItems.filter((item: any) => {
    if (item.superAdminOnly) return isSuperAdmin;
    if (!item.resource || !item.action) return true; // Always visible (like Dashboard home)
    return hasPermission(item.resource, item.action);
  });

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="fixed top-4 left-4 z-50 rounded-xl bg-forest-700 p-3 text-white shadow-xl md:hidden"
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <Menu className="h-6 w-6" />
        )}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          flex w-72 max-w-[85vw] flex-col
          bg-forest-900 border-r border-forest-800
          transition-transform duration-300

          ${isOpen
            ? 'translate-x-0'
            : '-translate-x-full md:translate-x-0'
          }

          md:relative md:w-64
        `}
      >
        {/* Logo */}
        <div className="border-b border-forest-700 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-harvest-400">
              <Sprout className="h-6 w-6 text-forest-900" />
            </div>

            <div>
              <h1 className="font-display text-lg font-bold text-white">
                FarmerXential
              </h1>

              <p className="text-xs text-forest-300">
                Extension Warning System
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 overflow-y-auto overflow-x-hidden px-3 py-5">
          {dynamicNavItems.map(({ href, label, icon: Icon, badge }) => {
            const active = pathname === href || pathname.startsWith(href + '/');

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setIsOpen(false)}
                className={`
                  relative flex items-center gap-3 rounded-xl px-4 py-3 z-10
                  transition-colors

                  ${active
                    ? 'text-white'
                    : 'text-forest-200 hover:text-white hover:bg-forest-800/50'
                  }
                `}
              >
                {active && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute inset-0 bg-forest-700 rounded-xl border-l-4 border-harvest-400 shadow -z-10"
                    initial={false}
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                
                <Icon className="h-5 w-5 shrink-0" />

                <span className="flex-1">{label}</span>

                {badge && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Account */}
        <div className="border-t border-forest-700 p-4" ref={accountRef}>
          <div className="relative">

            {/* Trigger */}
            <button
              onClick={() => setAccountOpen((v) => !v)}
              className="flex w-full items-center gap-3 rounded-xl p-2 transition hover:bg-forest-800"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-harvest-400 font-bold text-forest-900">
                {initials}
              </div>

              <div className="min-w-0 flex-1 text-left">
                <p className="truncate font-semibold text-white">
                  {user
                    ? `${user.firstName} ${user.lastName}`
                    : "Guest"}
                </p>

                <p className="truncate text-xs text-forest-300">
                  {user?.roles?.[0]?.role.name ?? "User"}
                </p>
              </div>

              <ChevronUp
                className={`h-4 w-4 text-forest-300 transition duration-200 ${accountOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            {/* Dropdown */}
            {accountOpen && (
              <div className="absolute bottom-full mb-3 left-0 right-0 z-50 overflow-hidden rounded-2xl border border-forest-700 bg-forest-800 shadow-2xl">

                <div className="border-b border-forest-700 p-4">

                  <p className="truncate text-sm font-semibold text-white">
                    {user?.firstName} {user?.lastName}
                  </p>

                  <p className="truncate text-xs text-forest-300">
                    {user?.email}
                  </p>

                </div>

                <div className="p-2">

                  <Link
                    href="/dashboard/profile"
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-forest-100 transition hover:bg-forest-700"
                    onClick={() => setAccountOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    My Profile
                  </Link>

                  {hasPermission('settings', 'read') && (
                    <Link
                      href="/dashboard/settings"
                      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-forest-100 transition hover:bg-forest-700"
                      onClick={() => setAccountOpen(false)}
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                  )}

                  <div className="mx-3 my-2 border-t border-forest-700" />

                  <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-forest-200">
                    <Building2 className="h-4 w-4" />
                    <span className="truncate">{user?.tenant?.name}</span>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg px-3 py-2">
                    <Shield className="mt-0.5 h-4 w-4 text-forest-200" />

                    <div className="flex flex-wrap gap-1">
                      {user?.roles?.map((r) => (
                        <span
                          key={r.role.id}
                          className="rounded-full bg-green-500/20 px-2 py-0.5 text-[10px] uppercase tracking-wide text-green-300"
                        >
                          {r.role.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mx-3 my-2 border-t border-forest-700" />

                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-300 transition hover:bg-red-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>

                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}