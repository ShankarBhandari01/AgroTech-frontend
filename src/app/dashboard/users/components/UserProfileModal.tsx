'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, User2, MapPin, Sprout, Briefcase, Building2, Activity, ShieldOff, ShieldCheck, Trash2, Edit2, CheckCircle2, XCircle, Calendar, Key, PowerOff, ChevronRight, Loader2, Zap, Mail } from 'lucide-react';
import clsx from 'clsx';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { motion, AnimatePresence } from 'framer-motion';
import { useTenantsQuery, useUserActivityQuery, useRegionsQuery, useSpecialtiesQuery, useReviewFarmerMutation, useResendInviteMutation } from '@/lib/queries/dashboard/dashboard';
import { enqueueSnackbar } from 'notistack';
import { useCurrentUser } from '@/lib/queries/login/auth';
import { useRBAC } from '@/lib/core/useRBAC';
import { useQueryClient } from '@tanstack/react-query';
import { FarmerRiskAssessment } from '@/components/farmers/FarmerRiskAssessment';
import nextDynamic from 'next/dynamic';

// ssr:false is required, not stylistic — Leaflet reaches for `window` at module scope.
const FarmReviewMap = nextDynamic(() => import('./FarmReviewMap'), {
  ssr: false,
  loading: () => <div className="h-64 w-full rounded-2xl bg-subtle animate-pulse" />,
});

/**
 * The API serves farm_coordinates as raw JSON TEXT (see FarmResponse.farmCoordinates), not an
 * array — passing it straight to the map draws nothing, and a `.length` check on it silently reads
 * the string's character count instead of a vertex count. Parsed defensively: a malformed blob
 * should cost one plot's outline, not the whole panel.
 */
const parseBoundary = (raw: unknown): { lat: number; lng: number }[] => {
  if (Array.isArray(raw)) return raw as { lat: number; lng: number }[];
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((p: any) => typeof p?.lat === 'number' && typeof p?.lng === 'number')
      : [];
  } catch {
    return [];
  }
};

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  roles?: any[];
  onUpdateUser?: (data: any) => Promise<void>;
  /** Admin password reset. Separate from onUpdateUser: it hits its own endpoint and revokes sessions. */
  onResetPassword?: (newPassword: string) => Promise<void>;
  onEdit: () => void;
  onToggleStatus: () => void;
  onRevokeSession: () => void;
  onDelete: () => void;
  hasActiveSession: boolean;
  isOnline: boolean;
  /** Viewer can read all users (users:read/manage). Non-privileged viewers skip admin-only sub-queries. */
  privileged?: boolean;
}

type SectionKey = 'Overview' | 'Farmer' | 'Farms' | 'Risk' | 'Verification' | 'Extension' | 'Office' | 'Activity';

/**
 * Read-only master–detail profile panel. Editing goes through the full User composer (the header
 * "Edit User" action) — this panel only VIEWS. On desktop it's a two-pane layout: a left section
 * rail + a wide content pane; on mobile the rail collapses to a scrollable tab bar above the pane.
 * Sections appear only for the data the user actually has (farmer/farms/extension/office). Account
 * actions (edit, disable, delete, reset password, revoke session) live in the header + Activity.
 */
export function UserProfileModal({
  isOpen, onClose, user, onUpdateUser, onResetPassword, onEdit, onToggleStatus, onRevokeSession, onDelete, hasActiveSession, isOnline,
  privileged = true,
}: UserProfileModalProps) {
  // These hooks must run unconditionally (rules of hooks), but the panel is always mounted on the page.
  // Gate each so an unprivileged viewer (e.g. an extension worker opening one of their farmers) never
  // fires an admin-only call it would 403 on: tenants/activity need users:read; regions/specialties are
  // only needed to name an extension-worker's region/specialties, so require the viewed user to HAVE
  // that profile. All also wait for the panel to actually be open.
  const isWorker = !!user?.extensionWorker;
  // Activity / sign-in history is private: only a privileged viewer, or the logged-in user viewing
  // their OWN profile, may see it. An extension worker viewing a farmer never sees it.
  const { data: currentUser } = useCurrentUser();
  const isSelf = !!user?.id && user.id === ((currentUser as any)?.userId ?? (currentUser as any)?.id);
  const canSeeActivity = privileged || isSelf;
  const { data: tenants = [] } = useTenantsQuery({ enabled: isOpen && privileged });
  const { data: userActivities = [], isLoading: isLoadingActivity } = useUserActivityQuery(user?.id, 20, { enabled: isOpen && canSeeActivity && !!user?.id });
  const { data: regions = [] } = useRegionsQuery({ enabled: isOpen && isWorker });
  const { data: specialties = [] } = useSpecialtiesQuery({ enabled: isOpen && isWorker });

  const [active, setActive] = useState<SectionKey>('Overview');
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetPending, setResetPending] = useState(false);
  const [resendPending, setResendPending] = useState(false);
  const resendInvite = useResendInviteMutation();

  // Farmer verification review (approve/reject) — reuses the existing review endpoint. Only shown to
  // reviewers (farmers:review or manage); a farmer's own record can't be self-reviewed.
  const { hasPermission } = useRBAC();
  const canReview = hasPermission('farmers', 'review') || hasPermission('farmers', 'manage');
  const reviewMutation = useReviewFarmerMutation();
  const queryClient = useQueryClient();
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const submitReview = async (status: 'APPROVED' | 'REJECTED') => {
    if (!user?.id) return;
    await reviewMutation.mutateAsync({ id: user.id, status, reason: status === 'REJECTED' ? rejectReason : undefined });
    // Refresh the directory + this user's cached detail so the new status shows everywhere.
    queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    queryClient.invalidateQueries({ queryKey: ['user-detail', user.id] });
    onUpdateUser?.({ farmer: { ...(user.farmer || {}), verificationStatus: status } });
    setIsRejecting(false);
    setRejectReason('');
  };

  // Reset the panel when it switches to a different user. Done by comparing during render (React's
  // documented pattern for resetting state on a prop change) rather than in an effect: the effect
  // version painted the *previous* user's open tab, half-typed password and rejection reason for a
  // frame before clearing them.
  const [lastUserId, setLastUserId] = useState(user?.id);
  if (user?.id !== lastUserId) {
    setLastUserId(user?.id);
    setActive('Overview');
    setIsResettingPassword(false);
    setNewPassword('');
    setIsRejecting(false);
    setRejectReason('');
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const farmer = user?.farmer;
  const extension = user?.extensionWorker;
  const office = user?.officeProfile;
  const farms: any[] = Array.isArray(farmer?.farms) ? farmer.farms : [];

  const roleNames: string[] = useMemo(
    () => (user?.roles || []).map((r: any) => (typeof r === 'string' ? r : r.role?.name || r.name)).filter(Boolean),
    [user],
  );
  // Mirrors the server-side guards in UsersService.deleteUser and AdminSessionController —
  // the backend rejects these regardless, this only stops the UI offering an action that 403s.
  const isPlatformAdmin = roleNames.includes('SUPER_ADMIN');
  const canDeleteUser = !isSelf && !isPlatformAdmin;

  const tenantName = tenants.find((t: any) => t.id === user?.tenantId)?.name;
  const regionName = regions.find((r: any) => r.id === extension?.regionId)?.name;
  const specialtyNames: string[] = (extension?.specialtyIds || [])
    .map((id: string) => specialties.find((s: any) => s.id === id)?.name)
    .filter(Boolean);

  // Sections adapt to the data the user has.
  const sections: { key: SectionKey; label: string; icon: any; hint: string }[] = useMemo(() => {
    const list: { key: SectionKey; label: string; icon: any; hint: string }[] = [
      { key: 'Overview', label: 'Overview', icon: User2, hint: 'Identity & roles' },
    ];
    if (farmer) list.push({ key: 'Farmer', label: 'Farmer', icon: Sprout, hint: 'Demographics' });
    if (farms.length) list.push({ key: 'Farms', label: 'Farms', icon: Sprout, hint: `${farms.length} plot${farms.length === 1 ? '' : 's'}` });
    if (farmer) list.push({ key: 'Risk', label: 'Risk Assessment', icon: Zap, hint: 'ML vulnerability' });
    if (farmer) list.push({ key: 'Verification', label: 'Verification', icon: ShieldCheck, hint: 'Approve / reject' });
    if (extension) list.push({ key: 'Extension', label: 'Extension', icon: Briefcase, hint: 'Region & specialties' });
    if (office) list.push({ key: 'Office', label: 'Office', icon: Building2, hint: 'Job details' });
    if (canSeeActivity) list.push({ key: 'Activity', label: 'Activity', icon: Activity, hint: 'Sign-ins & security' });
    return list;
  }, [farmer, farms.length, extension, office, canSeeActivity]);

  if (!isOpen || !user) return null;

  const activeSection = sections.some((s) => s.key === active) ? active : 'Overview';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }} className="fixed inset-0 z-50 bg-slate-950/40 dark:bg-slate-950/60" onClick={onClose} />

          <motion.div
            initial={{ x: '100%', opacity: 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.5 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 z-50 w-full md:w-[85vw] lg:w-[1080px] bg-subtle shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header + action bar */}
            <div className="relative bg-surface border-b border-line/80 px-6 py-4 flex-shrink-0 shadow-sm z-10">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="relative">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary-strong text-lg font-bold border border-primary/20 shadow-sm">
                    {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                  </div>
                  {(hasActiveSession || isOnline) && (
                    <div className="absolute -bottom-0.5 -right-0.5 p-0.5 rounded-full bg-surface shadow-sm">
                      <span className={clsx('block h-3 w-3 rounded-full ring-2 ring-white', isOnline ? 'bg-primary' : 'bg-faint')} />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border', user.status === 'active' ? 'bg-primary-soft text-primary-strong border-primary/25' : 'bg-rose-50 text-rose-700 border-rose-200')}>
                      {user.status === 'active' ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {String(user.status || '').charAt(0).toUpperCase() + String(user.status || '').slice(1)}
                    </span>
                    <span className="text-faint text-[11px] flex items-center gap-1 font-medium">
                      {/* No Date.now() fallback: it's impure in render, and it displayed *today*
                          as the join date whenever createdAt was missing — a plausible-looking lie. */}
                      <Calendar className="w-3 h-3" /> Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '—'}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-content leading-tight truncate">{user.firstName} {user.lastName}</h2>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-muted font-medium text-xs truncate">{user.email}</p>
                    {user.referenceNo && (
                      <span className="inline-flex items-center rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-mono font-semibold text-primary-strong border border-primary/20">
                        {user.referenceNo}
                      </span>
                    )}
                  </div>
                </div>

                <PermissionGuard resource="users" action="manage">
                  <div className="flex flex-wrap gap-2 items-center">
                    <button onClick={onEdit} className="px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm bg-primary text-white border border-primary hover:bg-primary-strong transition-colors">
                      <Edit2 className="w-3.5 h-3.5" /> Edit User
                    </button>
                    <button onClick={onToggleStatus} className={clsx('px-3 py-1.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm border transition-colors', user.status === 'active' ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' : 'bg-primary-soft text-primary-strong border-primary/25 hover:bg-primary-soft')}>
                      <ShieldOff className="w-3.5 h-3.5" /> {user.status === 'active' ? 'Disable' : 'Enable'}
                    </button>
                    <button onClick={onDelete} className="px-3 py-1.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm border bg-surface text-rose-600 border-line hover:bg-rose-50 hover:border-rose-200 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </PermissionGuard>
                <button onClick={onClose} className="absolute top-0 right-0 md:static p-1.5 text-faint hover:text-content rounded-lg hover:bg-subtle transition-colors" aria-label="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Master–detail body: rail (left on desktop / tabs on mobile) + content pane */}
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
              <nav className="lg:w-56 lg:shrink-0 border-b lg:border-b-0 lg:border-r border-line bg-surface p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto no-scrollbar">
                {sections.map((s) => {
                  const Icon = s.icon;
                  const isActive = s.key === activeSection;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setActive(s.key)}
                      className={clsx('shrink-0 lg:w-full text-left flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors', isActive ? 'bg-primary-soft border border-primary/25' : 'border border-transparent hover:bg-subtle')}
                    >
                      <span className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', isActive ? 'bg-primary text-white' : 'bg-subtle text-muted')}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className={clsx('block text-sm font-bold', isActive ? 'text-primary-strong' : 'text-content')}>{s.label}</span>
                        <span className="block text-xs text-faint truncate">{s.hint}</span>
                      </span>
                    </button>
                  );
                })}
              </nav>

              <div className="flex-1 min-w-0 overflow-y-auto p-6 md:p-8">
                <div className="max-w-3xl">
                  {activeSection === 'Overview' && (
                    <div className="space-y-6">
                      <Card title="Account & Status">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                          <div>
                            <DetailLabel>Reference No</DetailLabel>
                            <p className="text-sm font-mono font-semibold text-primary-strong">{user.referenceNo || '—'}</p>
                          </div>
                          <div>
                            <DetailLabel>Account Status</DetailLabel>
                            <span className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold border', user.status === 'active' ? 'bg-primary-soft text-primary-strong border-primary/25' : 'bg-rose-50 text-rose-700 border-rose-200')}>
                              {user.status === 'active' ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                              {String(user.status || 'unknown').charAt(0).toUpperCase() + String(user.status || 'unknown').slice(1)}
                            </span>
                          </div>
                          <div>
                            <DetailLabel>Presence</DetailLabel>
                            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-content">
                              <span className={clsx('h-2 w-2 rounded-full', isOnline ? 'bg-primary' : 'bg-faint')} />
                              {isOnline ? 'Online' : hasActiveSession ? 'Signed in' : 'Offline'}
                            </span>
                          </div>
                          {farmer && (
                            <div>
                              <DetailLabel>Verification</DetailLabel>
                              <span className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold border',
                                farmer.verificationStatus === 'APPROVED' ? 'bg-primary-soft text-primary-strong border-primary/25'
                                  : farmer.verificationStatus === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200')}>
                                {farmer.verificationStatus || 'PENDING'}
                              </span>
                            </div>
                          )}
                          <Detail label="Tenant" value={tenantName || user.tenantId} />
                          <Detail label="Member Since" value={user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : null} />
                          <Detail label="Last Updated" value={user.updatedAt ? new Date(user.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : null} />
                        </div>
                        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-line">
                          {farmer && <span className="inline-flex items-center rounded-lg bg-subtle px-2.5 py-1 text-[11px] font-semibold text-content border border-line">Farmer profile</span>}
                          {extension && <span className="inline-flex items-center rounded-lg bg-subtle px-2.5 py-1 text-[11px] font-semibold text-content border border-line">Extension profile</span>}
                          {office && <span className="inline-flex items-center rounded-lg bg-subtle px-2.5 py-1 text-[11px] font-semibold text-content border border-line">Office profile</span>}
                          {!farmer && !extension && !office && <span className="text-[11px] font-medium text-faint">No role-specific profile</span>}
                        </div>
                      </Card>
                      <Card title="Contact">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                          <Detail label="Email Address" value={user.email} />
                          <Detail label="Phone Number" value={user.phone} />
                          <div className="sm:col-span-2">
                            <DetailLabel>Residential Address</DetailLabel>
                            <div className="flex items-center gap-2 text-content font-medium bg-subtle p-3 rounded-xl border border-line text-sm">
                              <MapPin className="w-4 h-4 text-primary shrink-0" />
                              {[user.address, user.lga, user.state].filter(Boolean).join(', ') || 'Not provided'}
                            </div>
                          </div>
                          <Detail label="State" value={user.state} />
                          <Detail label="LGA" value={user.lga} />
                        </div>
                      </Card>
                      <Card title="Roles">
                        {roleNames.length ? (
                          <div className="flex flex-wrap gap-2">
                            {roleNames.map((r) => (
                              <span key={r} className="inline-flex items-center gap-1.5 rounded-xl bg-subtle px-3 py-2 text-xs font-semibold text-content border border-line shadow-sm">
                                <Key className="w-3 h-3 text-faint" /> {r.replace(/_/g, ' ')}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm font-medium text-faint">No roles assigned.</p>
                        )}
                      </Card>
                    </div>
                  )}

                  {activeSection === 'Farmer' && farmer && (
                    <Card title="Farmer Profile">
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-4">
                        <Detail label="Gender" value={farmer.gender} />
                        <Detail label="NIN" value={farmer.nin} />
                        <Detail label="Date of Birth" value={farmer.dateOfBirth ? new Date(farmer.dateOfBirth).toLocaleDateString() : null} />
                        <Detail label="Education Level" value={farmer.educationLevel} />
                        <Detail label="Household Size" value={farmer.householdSize} />
                        <Detail label="Dependents" value={farmer.dependents} />
                        <Detail label="Income Band" value={farmer.incomeBand} />
                        <Detail label="Support Received" value={farmer.supportReceived} />
                        <Detail label="Market Access" value={farmer.marketAccess} />
                        <Detail label="Verification" value={farmer.verificationStatus} />
                      </div>
                    </Card>
                  )}

                  {activeSection === 'Farms' && (
                    <div className="space-y-4">
                      {/* The recorded plots, drawn. This section listed addresses and hectares only,
                          so a boundary captured in the field could never be checked afterwards —
                          the one place the shape actually matters is when someone is reviewing it.
                          Rendered once for all plots rather than per card, so their relative
                          positions are visible; the map fits every boundary in view. */}
                      {farms.some((f: any) => f.latitude != null || parseBoundary(f.farmCoordinates).length > 0) && (
                        <div className="bg-surface rounded-2xl border border-line shadow-sm p-4">
                          <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-3">
                            Mapped plots
                          </h4>
                          <FarmReviewMap
                            farms={farms.map((farm: any, i: number) => ({
                              label: `Farm ${i + 1}${farm.lga ? ` — ${farm.lga}` : ''}`,
                              latitude: farm.latitude != null ? Number(farm.latitude) : null,
                              longitude: farm.longitude != null ? Number(farm.longitude) : null,
                              boundary: parseBoundary(farm.farmCoordinates ?? farm.farm_coordinates),
                              photoCoords: farm.photoCoords ?? null,
                            }))}
                          />
                        </div>
                      )}
                      {farms.map((farm, i) => {
                        const crops = Array.isArray(farm.crops) ? farm.crops : (farm.crops ? [farm.crops] : []);
                        const size = String(farm.farmSize || '0').replace(/ha|hectares?/gi, '').trim() || '0';
                        return (
                          <div key={farm.id || i} className="bg-surface rounded-2xl border border-line shadow-sm p-5">
                            <div className="flex items-center justify-between mb-3">
                              <span className="inline-flex items-center gap-2 text-sm font-bold text-primary-strong bg-primary-soft px-3 py-1.5 rounded-lg border border-primary/20"><Sprout className="w-4 h-4" /> Farm {i + 1}</span>
                              <span className="text-xs font-semibold text-muted">{size} ha</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                              <Detail label="Location" value={[farm.lga, farm.state].filter(Boolean).join(', ')} />
                              <Detail label="Land Tenure" value={farm.landTenure} />
                              <div className="sm:col-span-2"><Detail label="Address" value={farm.location} /></div>
                              <div className="sm:col-span-2">
                                <DetailLabel>Crops</DetailLabel>
                                <div className="flex flex-wrap gap-1.5">
                                  {crops.length ? crops.map((c: string) => <span key={c} className="rounded-full bg-primary-soft border border-primary/20 px-2.5 py-1 text-xs font-medium text-primary-strong">{c}</span>) : <span className="text-sm text-faint">—</span>}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeSection === 'Risk' && farmer && (
                    <FarmerRiskAssessment farmerId={user?.id} currentRiskScore={farmer.vulnerabilityScore ?? user?.farmerSummary?.riskScore} />
                  )}

                  {activeSection === 'Verification' && farmer && (() => {
                    const vs: string = (farmer.verificationStatus || 'PENDING').toUpperCase();
                    const tone = vs === 'APPROVED' ? 'bg-success-soft text-success border-success/25'
                      : vs === 'REJECTED' ? 'bg-critical-soft text-critical border-critical/25'
                      : 'bg-warning-soft text-warning border-warning/25';
                    return (
                      <Card title="Verification">
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-semibold ${tone}`}>
                            <ShieldCheck className="w-4 h-4" /> {vs.charAt(0) + vs.slice(1).toLowerCase()}
                          </span>
                          <span className="text-xs text-muted">
                            {vs === 'PENDING' ? 'Awaiting admin review.' : vs === 'APPROVED' ? 'Verified farmer.' : 'Registration was rejected.'}
                          </span>
                        </div>

                        {canReview && vs !== 'APPROVED' && !isRejecting && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              onClick={() => submitReview('APPROVED')}
                              disabled={reviewMutation.isPending}
                              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-fg hover:bg-primary-strong disabled:opacity-50 transition-colors"
                            >
                              {reviewMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Approve
                            </button>
                            {vs !== 'REJECTED' && (
                              <button
                                onClick={() => setIsRejecting(true)}
                                className="inline-flex items-center gap-2 rounded-lg border border-critical/40 bg-critical-soft px-4 py-2 text-sm font-bold text-critical hover:bg-critical/10 transition-colors"
                              >
                                <XCircle className="w-4 h-4" /> Reject
                              </button>
                            )}
                          </div>
                        )}

                        {canReview && isRejecting && (
                          <div className="mt-4 space-y-2">
                            <textarea
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Reason for rejection (shown to the registrar)…"
                              rows={3}
                              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-content placeholder:text-faint focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => submitReview('REJECTED')}
                                disabled={reviewMutation.isPending || !rejectReason.trim()}
                                className="inline-flex items-center gap-2 rounded-lg bg-critical px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
                              >
                                {reviewMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />} Confirm rejection
                              </button>
                              <button onClick={() => { setIsRejecting(false); setRejectReason(''); }} className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-muted hover:bg-subtle transition-colors">Cancel</button>
                            </div>
                          </div>
                        )}
                      </Card>
                    );
                  })()}

                  {activeSection === 'Extension' && extension && (
                    <Card title="Extension Worker Profile">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                        <Detail label="Assigned Region" value={regionName || extension.regionId} />
                        <Detail label="Active Cases" value={extension.activeCases} />
                        <div className="sm:col-span-2">
                          <DetailLabel>Specialties</DetailLabel>
                          <div className="flex flex-wrap gap-1.5">
                            {specialtyNames.length ? specialtyNames.map((n) => <span key={n} className="rounded-full bg-subtle border border-line px-2.5 py-1 text-xs font-medium text-content">{n}</span>) : <span className="text-sm text-faint">None</span>}
                          </div>
                        </div>
                      </div>
                    </Card>
                  )}

                  {activeSection === 'Office' && office && (
                    <Card title="Office Profile">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                        <Detail label="Employee Code" value={office.employeeCode} />
                        <Detail label="Job Title" value={office.jobTitle} />
                        <Detail label="Department" value={office.department} />
                        <Detail label="Designation" value={office.designation} />
                      </div>
                    </Card>
                  )}

                  {activeSection === 'Activity' && (
                    <div className="space-y-6">
                      <Card title="Recent Activity & Sign-in History">
                        {isLoadingActivity ? (
                          <div className="py-6 text-center text-faint flex flex-col items-center">
                            <Loader2 className="h-5 w-5 animate-spin mb-2 text-primary" />
                            <span className="text-xs">Loading activity…</span>
                          </div>
                        ) : userActivities.length === 0 ? (
                          <p className="text-xs text-faint italic py-2">No recent activity recorded.</p>
                        ) : (
                          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                            {userActivities.map((act: any) => (
                              <div key={act.id} className="flex items-start justify-between bg-subtle p-3 rounded-2xl border border-line text-xs">
                                <div className="space-y-1">
                                  <span className="font-semibold text-content bg-surface px-2 py-0.5 rounded-md border border-line/80">{String(act.action || '').replace(/_/g, ' ')}</span>
                                  <p className="text-muted text-[11px] font-mono">{act.ipAddress || '127.0.0.1'}</p>
                                </div>
                                <span className="text-[11px] font-medium text-faint shrink-0">{new Date(act.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </Card>

                      {/* Hidden entirely on your own profile: every action here is destructive to
                          the account you are using right now, and the server refuses all of them. */}
                      <PermissionGuard resource="users" action="manage">
                        {isSelf ? (
                        <div className="bg-subtle p-6 rounded-2xl border border-line">
                          <h3 className="text-sm font-bold text-muted uppercase tracking-widest flex items-center gap-2 mb-2"><Key className="w-4 h-4" /> Your Own Account</h3>
                          <p className="text-xs text-muted">Account actions are unavailable on your own profile. Change your password from account settings, and use logout to end this session.</p>
                        </div>
                        ) : (
                        <div className="bg-red-50 p-6 rounded-2xl border border-red-100 shadow-sm">
                          <h3 className="text-sm font-bold text-red-500 uppercase tracking-widest flex items-center gap-2 mb-4"><Trash2 className="w-4 h-4" /> Security & Danger Zone</h3>
                          <div className="space-y-3">
                            {/* Resend, not reset: if the person never activated, they have no
                                password to reset — setting one for them would put the credential
                                back in an admin's hands, which the invite flow exists to avoid. */}
                            <button
                              onClick={async () => {
                                setResendPending(true);
                                try {
                                  await resendInvite.mutateAsync({ id: user.id });
                                  enqueueSnackbar('Activation link sent. Any earlier link no longer works.', { variant: 'success' });
                                } catch (e: any) {
                                  enqueueSnackbar(e?.message || 'Could not send the activation link.', { variant: 'error' });
                                } finally {
                                  setResendPending(false);
                                }
                              }}
                              disabled={resendPending}
                              className="w-full px-4 py-3 text-sm font-bold text-content bg-surface border border-line rounded-xl hover:bg-subtle transition-colors flex items-center justify-between shadow-sm disabled:opacity-60"
                            >
                              <span className="flex items-center gap-2">
                                <Mail className="w-4 h-4" /> {resendPending ? 'Sending…' : 'Resend Activation Link'}
                              </span>
                              <ChevronRight className="w-4 h-4 opacity-50" />
                            </button>

                            {!isResettingPassword ? (
                              <button onClick={() => setIsResettingPassword(true)} className="w-full px-4 py-3 text-sm font-bold text-content bg-surface border border-line rounded-xl hover:bg-subtle transition-colors flex items-center justify-between shadow-sm">
                                <span className="flex items-center gap-2"><Key className="w-4 h-4" /> Reset Password</span>
                                <ChevronRight className="w-4 h-4 opacity-50" />
                              </button>
                            ) : (
                              <div className="bg-surface p-4 border border-line rounded-xl shadow-sm space-y-3">
                                <label className="block text-xs font-semibold text-muted uppercase tracking-wider">New Password</label>
                                <input type="password" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); setResetError(null); }} placeholder="At least 8 characters" className="w-full px-3 py-2 bg-subtle border border-line rounded-lg text-sm text-content placeholder:text-faint focus:ring-2 focus:ring-faint focus:outline-none" />
                                {resetError && <p className="text-xs font-medium text-red-600">{resetError}</p>}
                                <p className="text-[11px] text-muted">This signs the user out of every device.</p>
                                <div className="flex gap-2">
                                  {/* Awaits the call and only closes on success — the old version fired a
                                      promise it never awaited and closed regardless, so a rejected reset
                                      still looked like it worked. */}
                                  <button
                                    onClick={async () => {
                                      if (newPassword.length < 8) { setResetError('Password must be at least 8 characters'); return; }
                                      setResetPending(true);
                                      setResetError(null);
                                      try {
                                        await onResetPassword?.(newPassword);
                                        setIsResettingPassword(false);
                                        setNewPassword('');
                                      } catch (e: any) {
                                        setResetError(e?.message || 'Password reset failed');
                                      } finally {
                                        setResetPending(false);
                                      }
                                    }}
                                    disabled={!newPassword || resetPending}
                                    className="flex-1 px-4 py-2 bg-content text-app rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
                                  >{resetPending ? 'Resetting…' : 'Confirm Reset'}</button>
                                  <button onClick={() => { setIsResettingPassword(false); setNewPassword(''); setResetError(null); }} className="px-4 py-2 bg-subtle text-muted border border-line rounded-lg text-xs font-bold hover:bg-line transition-colors">Cancel</button>
                                </div>
                              </div>
                            )}
                            {hasActiveSession && (
                              <button onClick={() => { onClose(); onRevokeSession(); }} className="w-full px-4 py-3 text-sm font-bold text-orange-700 bg-surface border border-orange-200 rounded-xl hover:bg-orange-50 transition-colors flex items-center justify-between shadow-sm">
                                <span className="flex items-center gap-2"><PowerOff className="w-4 h-4" /> Revoke Session</span>
                                <ChevronRight className="w-4 h-4 opacity-50" />
                              </button>
                            )}
                            {canDeleteUser ? (
                              <button onClick={() => { onClose(); onDelete(); }} className="w-full px-4 py-3 text-sm font-bold text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors flex items-center justify-between shadow-md shadow-red-600/20">
                                <span className="flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete User Permanently</span>
                                <ChevronRight className="w-4 h-4 opacity-50" />
                              </button>
                            ) : (
                              <p className="text-xs text-muted px-1">Platform super admins cannot be deleted.</p>
                            )}
                          </div>
                        </div>
                        )}
                      </PermissionGuard>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-surface p-6 rounded-2xl border border-line shadow-sm">
      <h3 className="text-sm font-bold text-faint uppercase tracking-widest mb-5 border-b border-line pb-3">{title}</h3>
      {children}
    </div>
  );
}

function DetailLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold text-faint uppercase tracking-wider mb-1">{children}</p>;
}

function Detail({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <DetailLabel>{label}</DetailLabel>
      <p className="text-sm font-medium text-content break-words">{value != null && value !== '' ? String(value) : '—'}</p>
    </div>
  );
}
