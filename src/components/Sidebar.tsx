'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useRef, useEffect, useSyncExternalStore } from 'react';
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
  ChevronDown,
  User,
  UserCheck,
  BarChart3,
  ShieldAlert,
  CloudSun,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  Globe,
  MapPin,
} from 'lucide-react';

import { useCurrentUser, useLogoutMutation } from '@/lib/queries/login/auth';
import { useConfirm } from './dialog-box/ConfirmDialogProvider';
import { motion, AnimatePresence } from 'framer-motion';

import { useRBAC } from '@/lib/core/useRBAC';
import { ReleaseBadge } from '@/components/ReleaseBadge';

/**
 * The desktop collapse preference, stored in localStorage and exposed as an external store so it
 * can be read during render without an effect. Same-tab writes notify subscribers directly (the
 * `storage` event only fires in *other* tabs), which also keeps two open tabs in sync for free.
 */
const COLLAPSE_KEY = 'agri_sidebar_collapsed';
const collapseListeners = new Set<() => void>();

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === 'true';
  } catch {
    return false; // storage unavailable (private mode)
  }
}

function writeCollapsed(next: boolean): void {
  try {
    localStorage.setItem(COLLAPSE_KEY, String(next));
  } catch {
    /* ignore */
  }
  collapseListeners.forEach((l) => l());
}

function subscribeCollapsed(onChange: () => void): () => void {
  collapseListeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    collapseListeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

interface NavItem {
  href: string;
  label: string;
  subtitle?: string;
  icon: any;
  badge?: number;
  resource?: string;
  action?: string;
  // Visible if the user holds ANY of these permissions. Used for hubs that aggregate several
  // permission-gated areas (e.g. User Management now hosts Farmers & Risk, Roles, Audit, Regions),
  // so an extension worker with only farmers:read can still reach it.
  anyOf?: { resource: string; action: string }[];
  superAdminOnly?: boolean;
  /**
   * Visible only to an admin of the PLATFORM tenant. Distinct from superAdminOnly, which is
   * satisfied by SUPER_ADMIN/OWNER in ANY tenant — and since every tenant seeds its own OWNER,
   * that let each organisation's owner see estate-wide screens meant for the operator.
   */
  platformOnly?: boolean;
  // Gate purely on role (no resource permission), e.g. the admin-only Dashboard Home overview.
  adminOnly?: boolean;
}

interface NavGroup {
  id: string;
  title: string;
  icon?: any;
  collapsible?: boolean;
  items: NavItem[];
}

// Categorized Navigation Groups with Clear Dedicated Windows
const navGroups: NavGroup[] = [
  {
    id: 'overview',
    title: 'Overview',
    items: [
      // Admin analytics overview — non-admins are redirected off it, so don't advertise it to them.
      { href: '/dashboard', label: 'Dashboard Home', icon: LayoutDashboard, adminOnly: true },
    ],
  },
  {
    id: 'intelligence-hub',
    title: 'Intelligence & Microclimate',
    icon: CloudSun,
    collapsible: false,
    items: [
      {
        href: '/dashboard/crop-health',
        label: 'Crop Health & GIS Hub',
        subtitle: 'Spectral Vigor & Satellite Radar',
        icon: Sprout,
        resource: 'crops',
        action: 'read'
      },
      {
        href: '/dashboard/globe',
        label: 'Sentinel Earth Globe',
        subtitle: 'Interactive 3D Satellite Imagery',
        icon: Globe,
        resource: 'sentinelearth',
        action: 'read'
      },
      {
        href: '/dashboard/weather',
        label: 'Dedicated Weather Window',
        subtitle: '168h Telemetry & AI Incubation',
        icon: CloudSun,
        resource: 'map',
        action: 'read'
      },
      {
        href: '/dashboard/alerts',
        label: 'Active Risk Alerts',
        subtitle: 'Early Warnings & Triage',
        icon: Bell,
        badge: 3,
        resource: 'alerts',
        action: 'read'
      },
      {
        href: '/dashboard/reports',
        label: 'Analytics & Reports',
        subtitle: 'Performance Metrics & Logs',
        icon: FileBarChart2,
        resource: 'reports',
        action: 'read'
      },
    ],
  },
  {
    id: 'people',
    title: 'People & Directory',
    icon: Users,
    collapsible: true,
    items: [
      {
        href: '/dashboard/users',
        label: 'User Management',
        // Farmers + ML risk scoring were consolidated into User Management (the "Farmers & Risk" tab).
        subtitle: 'Users, Farmers, Roles & ML Risk',
        icon: UserCheck,
        resource: 'users',
        action: 'read',
        // The hub aggregates several tabs — show it to anyone who can see ANY of them, so an extension
        // worker with only farmers:read reaches the Farmers & Risk workspace (the page auto-lands them there).
        anyOf: [
          { resource: 'users', action: 'read' },
          { resource: 'farmers', action: 'read' },
          { resource: 'roles', action: 'read' },
          { resource: 'audit', action: 'read' },
          { resource: 'settings', action: 'read' },
        ],
      },
      {
        href: '/dashboard/production',
        label: 'Production',
        subtitle: 'Crop plots, fish, livestock & the crop list',
        icon: Sprout,
        resource: 'farmers',
        action: 'read',
        // Shown to anyone who can see either half: the unit lists need farmers:read and the crop
        // reference list needs crops:read, and the page gates each section separately.
        anyOf: [
          { resource: 'farmers', action: 'read' },
          { resource: 'crops', action: 'read' },
        ],
      },
      {
        href: '/dashboard/shift',
        // Deliberately role-neutral: the same route is a personal start/stop control for a field
        // worker and the team management view for a manager, so a label naming either one would be
        // wrong for half the people who see it.
        label: 'Field Operations',
        subtitle: 'Shifts, live map & time on duty',
        icon: MapPin,
        // farmers:read is the closest existing proxy for "goes out to farms" — it is exactly what
        // EXTENSION_WORKER holds. The endpoints behind this page are self-service and need no
        // permission at all (the user id comes from the JWT), so this gate decides who is SHOWN
        // the page, not who may use it.
        resource: 'farmers',
        action: 'read',
      },
    ],
  },
  {
    id: 'administration',
    title: 'Platform Administration',
    icon: Shield,
    collapsible: true,
    items: [
      { href: '/dashboard/tenants', label: 'Tenants & Orgs', icon: Building2, platformOnly: true },
      { href: '/dashboard/settings', label: 'System Settings', icon: Settings, resource: 'settings', action: 'read' },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);

  // The stored preference IS the state — read straight from localStorage instead of copying it
  // into React state inside an effect, which rendered the sidebar expanded for one frame before
  // snapping shut. The server snapshot is `false`, so hydration matches the pre-JS markup.
  const isDesktopCollapsed = useSyncExternalStore(
    subscribeCollapsed,
    readCollapsed,
    () => false,
  );

  const toggleDesktopCollapse = () => writeCollapsed(!isDesktopCollapsed);

  // State to track expanded/collapsed section groups
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    people: false,
    administration: false,
  });

  const userQuery = useCurrentUser();
  const user = userQuery.data;

  const logoutMutation = useLogoutMutation();
  const { confirm } = useConfirm();

  const { hasPermission, hasRole, isPlatformOwner } = useRBAC();
  const isSuperAdmin = hasRole('SUPER_ADMIN') || hasRole('OWNER');

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`
    : '?';

  // Automatically expand group if user navigates into a route inside it
  useEffect(() => {
    navGroups.forEach((group) => {
      if (group.collapsible) {
        const hasActiveItem = group.items.some(
          (item) => pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'))
        );
        if (hasActiveItem) {
          setCollapsedGroups((prev) => ({ ...prev, [group.id]: false }));
        }
      }
    });
  }, [pathname]);

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  async function handleLogout() {
    const ok = await confirm({
      title: 'Sign out?',
      description: 'Are you sure you want to logout from your account?',
      confirmText: 'Sign out',
      cancelText: 'Cancel',
      danger: true,
      onConfirm: async () => {
        try {
          await logoutMutation.mutateAsync();
        } catch (err) { }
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

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      {/* Mobile Trigger Button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="fixed top-3.5 left-3.5 z-50 rounded-xl bg-slate-900 p-2.5 text-white shadow-xl md:hidden border border-slate-800 hover:bg-slate-800 transition-all active:scale-95"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Stripe-Styled Dark Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          flex flex-col
          bg-[#0A2540] border-r border-slate-800/80
          transition-all duration-300 ease-in-out
          shadow-2xl md:shadow-none
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          md:relative
          ${isDesktopCollapsed ? 'md:w-20' : 'md:w-64'}
          w-72 max-w-[85vw]
        `}
      >
        {/* Brand Header */}
        <div className="border-b border-slate-800/80 px-3.5 py-4 flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center min-w-0 overflow-hidden">
            {!isDesktopCollapsed ? (
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/logo-full.svg"
                  alt="FarmerXential Logo"
                  className="h-8 md:h-9 w-auto max-w-[130px] md:max-w-[135px] object-contain filter brightness-110 contrast-105 drop-shadow-md shrink min-w-0"
                />
                <ReleaseBadge />
              </div>
            ) : (
              <img src="/logo-icon.svg" alt="FarmerXential Icon" className="h-9 w-9 object-contain filter brightness-110 contrast-105 drop-shadow-md" />
            )}
          </div>

          {/* Desktop Collapse Toggle Button */}
          <button
            onClick={toggleDesktopCollapse}
            title={isDesktopCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            className="hidden md:flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0"
          >
            {isDesktopCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Grouped Navigation Items */}
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4 custom-scrollbar">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item: NavItem) => {
              // Checked before the isSuperAdmin catch-all below, which would otherwise let any
              // tenant's owner straight past it.
              if (item.platformOnly) return isPlatformOwner();
              if (item.superAdminOnly) return isSuperAdmin;
              if (isSuperAdmin) return true;
              if (item.adminOnly) return hasRole(['ADMIN', 'SUPER_ADMIN', 'OWNER']);
              if (item.anyOf) return item.anyOf.some((p) => hasPermission(p.resource, p.action));
              if (!item.resource || !item.action) return false;
              return hasPermission(item.resource, item.action);
            });


            if (visibleItems.length === 0) return null;

            const isGroupCollapsed = group.collapsible && collapsedGroups[group.id];

            return (
              <div key={group.id} className="space-y-1">
                {/* Section Group Header */}
                {!isDesktopCollapsed && (
                  <div
                    onClick={() => group.collapsible && toggleGroup(group.id)}
                    className={`
                      px-3 py-1 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider
                      ${group.collapsible ? 'cursor-pointer hover:text-slate-200 transition-colors select-none' : ''}
                    `}
                  >
                    <span className="flex items-center gap-1.5">{group.title}</span>
                    {group.collapsible && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isGroupCollapsed ? '-rotate-90' : 'rotate-0'
                          }`}
                      />
                    )}
                  </div>
                )}

                {/* Collapsible Group Body */}
                <AnimatePresence initial={false}>
                  {(!isGroupCollapsed || isDesktopCollapsed) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-1 overflow-hidden"
                    >
                      {visibleItems.map(({ href, label, subtitle, icon: Icon, badge }: NavItem) => {
                        const active =
                          pathname === href || (href !== '/dashboard' && pathname.startsWith(href + '/'));

                        return (
                          <Link
                            key={href}
                            href={href}
                            onClick={() => setIsOpen(false)}
                            title={isDesktopCollapsed ? label : undefined}
                            className={`
                              group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium z-10
                              transition-all duration-150
                              ${isDesktopCollapsed ? 'justify-center' : ''}
                              ${active
                                ? 'text-white font-semibold'
                                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                              }
                            `}
                          >
                            {active && (
                              <motion.div
                                layoutId="activeNavPill"
                                className="absolute inset-0 bg-gradient-to-r from-emerald-600/90 to-teal-600/90 rounded-xl border border-emerald-400/30 shadow-md shadow-emerald-950/40 -z-10"
                                initial={false}
                                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                              />
                            )}

                            <Icon
                              className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                                }`}
                            />

                            {!isDesktopCollapsed && (
                              <div className="flex-1 min-w-0">
                                <span className="truncate block">{label}</span>
                                {subtitle && (
                                  <span
                                    className={`text-[10px] truncate block ${active ? 'text-emerald-100/90' : 'text-slate-400 group-hover:text-slate-300'
                                      }`}
                                  >
                                    {subtitle}
                                  </span>
                                )}
                              </div>
                            )}

                            {badge && !isDesktopCollapsed && (
                              <span className="rounded-full bg-rose-500/90 border border-rose-400/40 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                                {badge > 99 ? '99+' : badge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="border-t border-slate-800/80 p-3" ref={accountRef}>
          <div className="relative">
            {/* Trigger Button */}
            <button
              onClick={() => setAccountOpen((v) => !v)}
              className={`flex w-full items-center gap-3 rounded-xl p-2 transition hover:bg-slate-800/80 border border-transparent hover:border-slate-700/60 group ${isDesktopCollapsed ? 'justify-center' : ''
                }`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 text-xs font-bold text-white shadow-sm ring-2 ring-emerald-500/30">
                {initials}
              </div>

              {!isDesktopCollapsed && (
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate text-xs font-semibold text-white group-hover:text-emerald-300 transition-colors">
                    {user ? `${user.firstName} ${user.lastName}` : 'Guest'}
                  </p>

                  <p className="truncate text-[11px] text-slate-400">
                    {user?.roles?.[0]?.name ?? 'User'}
                  </p>
                </div>
              )}

              {!isDesktopCollapsed && (
                <ChevronUp
                  className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${accountOpen ? 'rotate-180' : ''
                    }`}
                />
              )}
            </button>

            {/* Account Popover Menu */}
            {accountOpen && (
              <div className="absolute bottom-full mb-2 left-0 right-0 z-50 overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div className="border-b border-slate-800 p-3.5 bg-slate-950/40">
                  <p className="truncate text-xs font-bold text-white">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="truncate text-[11px] text-slate-400 mt-0.5">{user?.email}</p>
                </div>

                <div className="p-1.5 space-y-1">
                  <Link
                    href="/dashboard/profile"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
                    onClick={() => setAccountOpen(false)}
                  >
                    <User className="h-4 w-4 text-slate-400" />
                    My Profile
                  </Link>

                  {hasPermission('settings', 'read') && (
                    <Link
                      href="/dashboard/settings"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
                      onClick={() => setAccountOpen(false)}
                    >
                      <Settings className="h-4 w-4 text-slate-400" />
                      Settings
                    </Link>
                  )}

                  <div className="my-1 border-t border-slate-800" />

                  <div className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs text-slate-400">
                    <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                    <span className="truncate">{user?.tenant?.name || 'Central Platform'}</span>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg px-3 py-1.5">
                    <Shield className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                    <div className="flex flex-wrap gap-1">
                      {user?.roles?.map((r) => (
                        <span
                          key={r.id}
                          className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-bold tracking-wider text-emerald-300 border border-emerald-500/30 uppercase"
                        >
                          {r.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="my-1 border-t border-slate-800" />

                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300"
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