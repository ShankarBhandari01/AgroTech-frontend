'use client';

import { useCurrentUser } from '@/lib/queries/login/auth';
import { User, Mail, Phone, MapPin, Building2, Shield, CheckCircle2, XCircle, Loader2, KeyRound } from 'lucide-react';

/**
 * Logged-in user's own profile ("My Profile" in the sidebar account menu -> /dashboard/profile).
 * Distinct from the User Directory's UserProfileModal (which is for administering OTHER users).
 * Reads the current session from /auth/me (useCurrentUser).
 */
export default function MyProfilePage() {
  const { data: user, isLoading, error } = useCurrentUser();

  const roles: any[] = (user as any)?.roles ?? [];
  const roleName = (r: any) => (typeof r === 'string' ? r : r?.name ?? r?.role?.name ?? '');
  const permissions: any[] = Array.from(
    new Map(
      roles
        .flatMap((r: any) => r?.permissions ?? r?.role?.permissions ?? [])
        .map((p: any) => [typeof p === 'string' ? p : p?.name, p])
    ).values()
  );

  const firstName = (user as any)?.firstName ?? '';
  const lastName = (user as any)?.lastName ?? '';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'U';
  const status = (user as any)?.status ?? 'active';
  const tenant = (user as any)?.tenant;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-subtle flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-subtle flex items-center justify-center p-8">
        <div className="text-center">
          <XCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-content">Couldn&apos;t load your profile</h3>
          <p className="text-sm text-muted mt-1">{(error as any)?.message || 'Please try signing in again.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-subtle pb-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-8 space-y-8">

        {/* Header card */}
        <div className="bg-surface rounded-3xl border border-line shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary-strong text-2xl font-bold border border-primary/20">
            {initials}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border ${status === 'active' ? 'bg-primary-soft text-primary-strong border-primary/25' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                {status === 'active' ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
              {roles.map((r, i) => (
                <span key={i} className="inline-flex items-center rounded-md bg-subtle px-2 py-0.5 text-[11px] font-medium text-muted border border-line">
                  {roleName(r)}
                </span>
              ))}
            </div>
            <h1 className="text-2xl font-bold text-content leading-tight">{firstName} {lastName}</h1>
            <p className="text-sm text-muted">{(user as any)?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contact & account */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-surface rounded-3xl border border-line shadow-sm p-6 sm:p-8">
              <h2 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-6 border-b border-line pb-3">
                <User className="w-4 h-4 text-primary" /> Account Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Field icon={Mail} label="Email Address" value={(user as any)?.email} />
                <Field icon={Phone} label="Phone Number" value={(user as any)?.phone} />
                <Field icon={MapPin} label="Address" value={(user as any)?.address} full />
              </div>
            </div>

            <div className="bg-surface rounded-3xl border border-line shadow-sm p-6 sm:p-8">
              <h2 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-6 border-b border-line pb-3">
                <KeyRound className="w-4 h-4 text-primary" /> My Permissions
              </h2>
              {permissions.length === 0 ? (
                <p className="text-sm text-faint">No permissions assigned.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {permissions.map((p, i) => (
                    <span key={i} className="inline-flex items-center rounded-md bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary-strong border border-primary/20">
                      {typeof p === 'string' ? p : p?.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Tenant & roles sidebar */}
          <div className="space-y-6">
            <div className="bg-surface rounded-3xl border border-line shadow-sm p-6">
              <h2 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-4">
                <Building2 className="w-4 h-4 text-indigo-600" /> Organization
              </h2>
              <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-0.5">Name</p>
                  <p className="text-sm font-medium text-indigo-950">{tenant?.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-0.5">Type</p>
                  <p className="text-sm font-medium text-indigo-950">{tenant?.type || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-0.5">Tenant ID</p>
                  <p className="text-xs font-mono text-indigo-950/60 break-all">{tenant?.id || 'N/A'}</p>
                </div>
              </div>
            </div>

            <div className="bg-surface rounded-3xl border border-line shadow-sm p-6">
              <h2 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4 text-primary" /> Roles
              </h2>
              {roles.length === 0 ? (
                <p className="text-sm text-faint">No roles assigned.</p>
              ) : (
                <div className="space-y-2">
                  {roles.map((r, i) => (
                    <div key={i} className="rounded-xl border border-line p-3">
                      <p className="text-sm font-semibold text-content">{roleName(r)}</p>
                      {(r?.description || r?.role?.description) && (
                        <p className="text-xs text-muted mt-0.5">{r?.description || r?.role?.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ icon: Icon, label, value, full }: { icon: any; label: string; value?: string; full?: boolean }) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <p className="text-xs font-semibold text-faint uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-center gap-2 text-content font-medium">
        <Icon className="w-4 h-4 text-primary flex-shrink-0" /> {value || 'N/A'}
      </div>
    </div>
  );
}
