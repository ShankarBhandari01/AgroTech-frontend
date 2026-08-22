'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useRankedFarmersQuery,
  useReviewFarmerMutation,
  useUserDetailQuery,
} from '@/lib/queries/dashboard/dashboard';
import { useCropLookup } from '@/lib/queries/crops/crops';
import { cropNames } from '@/components/admin-dashboard/farmers/shared/farmer-form.logic';
import {
  Loader2, CheckCircle2, XCircle, Search, Clock, FileText, ChevronRight, MapPin, ImageOff, ShieldCheck,
} from 'lucide-react';
import { useNotify } from '@/lib/notifications/useNotify';
import { useConfirm } from '@/components/dialog-box/ConfirmDialogProvider';
import { resolveMediaSrc } from '@/lib/services/dashboard-api.service';
import nextDynamic from 'next/dynamic';

// ssr:false is required, not stylistic — Leaflet reaches for `window` at module scope.
const FarmReviewMap = nextDynamic(() => import('@/app/dashboard/users/components/FarmReviewMap'), {
  ssr: false,
  loading: () => <div className="h-56 w-full animate-pulse rounded-xl bg-subtle" />,
});

/**
 * useSearchParams needs a Suspense boundary above it, or the route cannot be prerendered and the
 * build fails. The page body is a separate component purely to give it one.
 */
export default function AdminReviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center p-16">
          <Loader2 className="h-6 w-6 animate-spin text-warning" />
        </div>
      }
    >
      <AdminReviewContent />
    </Suspense>
  );
}

/**
 * `/admin-dashboard/farmers/ranked` returns a FLAT RankedFarmerResponse — `firstName`, `email` and
 * `vulnerabilityScore` at the top level, and no `user` object at any point. Reading through these
 * accessors keeps that assumption in one place, so the next shape change breaks one line rather
 * than a dozen. See tests/ranked-farmer-shape.test.mts.
 */
export const farmerId = (f: any): string | undefined => f?.userId ?? f?.id;
export const farmerName = (f: any): string =>
  [f?.firstName, f?.lastName].filter(Boolean).join(' ').trim() || 'Unnamed';

/**
 * farm_coordinates arrives as raw JSON TEXT, not an array (see FarmResponse.farmCoordinates).
 * Passing it straight to the map draws nothing, and a `.length` check reads the string's character
 * count rather than a vertex count. A malformed blob should cost one plot's outline, not the panel.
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

/** Plots with somewhere to be drawn. A farm with no coordinates is data, not an error. */
const mappableFarms = (farms: any[]) =>
  farms
    .map((farm: any, i: number) => ({
      label: `Farm ${i + 1}${farm.lga ? ` — ${farm.lga}` : ''}`,
      latitude: farm.latitude != null ? Number(farm.latitude) : null,
      longitude: farm.longitude != null ? Number(farm.longitude) : null,
      boundary: parseBoundary(farm.farmCoordinates ?? farm.farm_coordinates),
      photoCoords:
        farm.photoLat != null && farm.photoLng != null
          ? { lat: Number(farm.photoLat), lng: Number(farm.photoLng) }
          : null,
    }))
    .filter((f) => (f.latitude != null && f.longitude != null) || f.boundary.length > 0);

/**
 * Initials on a tinted disc — the same fallback the user directory and composer already use.
 *
 * A missing `src` was handled; a `src` that fails to LOAD was not, and the browser's broken-image
 * glyph is what showed instead. That is why the queue looked like it had no fallback while the
 * detail panel did: the two read the picture from different payloads, so a farmer whose stored key
 * no longer resolves broke on one side and fell back on the other.
 *
 * Failure is tracked against the specific URL rather than as a boolean, so pointing the same
 * avatar at a different picture retries instead of staying broken.
 */
function Avatar({ src, name, size = 'sm' }: { src?: string; name: string; size?: 'sm' | 'lg' }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const box = size === 'lg' ? 'h-14 w-14 rounded-2xl text-lg' : 'h-9 w-9 rounded-full text-xs';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (src && failedSrc !== src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        onError={() => setFailedSrc(src)}
        className={`${box} shrink-0 border border-line object-cover`}
      />
    );
  }
  return (
    <div className={`${box} flex shrink-0 items-center justify-center border border-primary/20 bg-primary-soft font-semibold text-primary-strong`}>
      {initials || '—'}
    </div>
  );
}

/** "Not provided" rather than a blank: a reviewer needs to tell absent from unrendered. */
function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  const empty = value === null || value === undefined || value === '';
  return (
    <div className="min-w-0">
      <dt className="mb-0.5 text-[11px] font-medium uppercase tracking-wider text-faint">{label}</dt>
      <dd className={`truncate text-sm ${empty ? 'text-faint' : 'font-medium text-content'}`}>
        {empty ? 'Not provided' : value}
      </dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-faint">{title}</h3>
      {children}
    </section>
  );
}

function AdminReviewContent() {
  // A farm's crops come back as ids into the crops reference table; this names them for display.
  const { nameById: cropNameById } = useCropLookup();
  const [searchTerm, setSearchTerm] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  // Rejecting is a two-step. The reason box does not exist until Reject is pressed, so a reason
  // cannot be typed, abandoned, and then carried into an approval — which is how a farmer ends up
  // approved with a rejection reason recorded against them.
  const [isRejecting, setIsRejecting] = useState(false);

  const notify = useNotify();
  const { confirm } = useConfirm();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: queryResult, isLoading, error } = useRankedFarmersQuery(undefined, 'PENDING');
  const reviewMutation = useReviewFarmerMutation();

  const farmers: any[] = useMemo(() => queryResult?.data ?? [], [queryResult]);

  /**
   * The URL is the only source of truth for which application is open — clicking a row rewrites
   * `?farmerId=`, and editing the address bar selects that farmer.
   *
   * It used to be local state that took precedence over the link, so once a reviewer had clicked
   * anything, changing farmerId in the URL did nothing at all: the click had won permanently. One
   * source instead of two also means the row highlight, the panel and the address bar cannot
   * disagree, and a link to a specific application is shareable.
   */
  const openFarmerId = searchParams.get('farmerId');

  const select = (id?: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id) params.set('farmerId', id);
    else params.delete('farmerId');
    router.replace(params.toString() ? `?${params.toString()}` : '?', { scroll: false });
    // A half-written rejection never follows the reviewer to another application.
    setIsRejecting(false);
    setRejectionReason('');
  };

  // A miss is normal rather than an error: somebody else may have reviewed this farmer already, in
  // which case they are no longer pending and the panel says so.
  const selectedRow = openFarmerId
    ? farmers.find((f) => farmerId(f) === openFarmerId) ?? null
    : null;

  // The same detail endpoint the User Management profile reads, so this screen shows the same facts
  // rather than a thinner second version of them. It ENRICHES: if it fails — a reviewer holding
  // only farmers:review gets a 403 from a route wanting users:read or farmers:read — the list row
  // still renders everything it knows.
  const { data: detail, isFetching: detailLoading } = useUserDetailQuery(openFarmerId);
  const person = detail ?? selectedRow;
  const profile = detail?.farmer ?? selectedRow;
  const farms: any[] = detail?.farmer?.farms ?? selectedRow?.farms ?? [];

  const submitReview = async (status: 'APPROVED' | 'REJECTED') => {
    const id = farmerId(selectedRow);
    // This once received `selectedFarmer.user.id` — always undefined — and submitted it, so the
    // request went out against no farmer at all. Refusing is the honest failure.
    if (!id) {
      notify.error('Could not identify this application. Reload the page and try again.');
      return;
    }
    if (status === 'REJECTED' && !rejectionReason.trim()) {
      notify.error('Please provide a reason for rejection.');
      return;
    }

    // Approving is one click on a decision that admits somebody to the platform and cannot be taken
    // back from this screen, so it asks first — and names the farmer, because the thing worth
    // catching is approving the wrong row, which a generic "are you sure" would not surface.
    // Rejection does not get a second dialog: it already requires opening the reject panel and
    // writing a reason before Confirm rejection becomes available.
    if (status === 'APPROVED') {
      const ok = await confirm({
        title: 'Approve this registration?',
        description: `${farmerName(person)} will be approved and gain access to the platform.`,
        confirmText: 'Yes, approve',
        cancelText: 'No, go back',
      });
      if (!ok) return;
    }

    try {
      await reviewMutation.mutateAsync({
        id,
        status,
        reason: status === 'REJECTED' ? rejectionReason : undefined,
      });
      notify.success(`Farmer application ${status.toLowerCase()} successfully.`);
      select(null);
    } catch (err: any) {
      notify.error(err?.message || `Failed to ${status.toLowerCase()} farmer.`);
    }
  };

  // Every field is treated as possibly absent. This queue is fed by self-registration, so a record
  // with no surname is ordinary data rather than a broken row.
  const filteredFarmers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return farmers;
    return farmers.filter((f) =>
      [f?.firstName, f?.lastName, f?.email, f?.referenceNo].some(
        (field) => typeof field === 'string' && field.toLowerCase().includes(term),
      ),
    );
  }, [farmers, searchTerm]);

  const busy = reviewMutation.isPending;

  return (
    /* The page fills the viewport and the two panels scroll independently inside it. Reviewing
       means reading the detail while keeping the queue in view, and a single page scroll moved both
       together. `min-h-0` is what lets a flex/grid child shrink enough to scroll — without it
       `min-height: auto` holds it at content height and the overflow lands on the page again.
       Below `lg` the panels stack and the page scrolls normally, which is right on a phone. */
    <div className="flex flex-col gap-6 p-6 lg:h-[100dvh] lg:overflow-hidden lg:p-8">
      <div className="flex shrink-0 flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-content">
            <Clock className="h-6 w-6 text-warning" />
            Pending Registrations
          </h1>
          <p className="mt-1 text-sm text-muted">Review and approve new farmer registrations.</p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input
            type="text"
            placeholder="Search by name, email or reference"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-4 text-sm text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Queue */}
        <div className="flex max-h-[60vh] min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-surface lg:max-h-none">
          <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
            <span className="text-sm font-semibold text-content">Pending review</span>
            <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">
              {filteredFarmers?.length || 0}
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-warning" />
              </div>
            ) : error ? (
              <p className="p-4 text-center text-sm text-critical">Failed to load applications.</p>
            ) : filteredFarmers?.length === 0 ? (
              <div className="p-8 text-center text-muted">
                <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-faint" />
                <p className="text-sm">No pending applications.</p>
              </div>
            ) : (
              <div className="space-y-1">
                {filteredFarmers?.map((farmer: any) => {
                  const isSelected = farmerId(farmer) === openFarmerId;
                  return (
                    <button
                      key={farmerId(farmer)}
                      onClick={() => select(farmerId(farmer))}
                      /* Selection is a warning-token tint. `bg-amber-50` was a fixed light cream
                         behind `text-content`, which is near-white in dark mode — so selecting a
                         row made its own name and email disappear. */
                      className={`w-full rounded-lg border p-3 text-left transition-colors ${
                        isSelected
                          ? 'border-warning/40 bg-warning-soft'
                          : 'border-transparent hover:bg-subtle'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar src={resolveMediaSrc(farmer?.profilePicture)} name={farmerName(farmer)} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-content">{farmerName(farmer)}</span>
                            <ChevronRight className={`h-4 w-4 shrink-0 ${isSelected ? 'text-warning' : 'text-faint'}`} />
                          </div>
                          <span className="block truncate text-xs text-muted">
                            {farmer?.email || 'No email provided'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Detail */}
        <div className="flex min-h-0 flex-col">
          {selectedRow ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface">
              {/* The decision lives at the top. It used to sit below every field, so approving meant
                  scrolling past the whole application to reach the button. */}
              <div className="shrink-0 border-b border-line px-6 py-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <Avatar src={resolveMediaSrc(person?.profilePicture)} name={farmerName(person)} size="lg" />
                    <div className="min-w-0">
                      <h2 className="truncate text-xl font-semibold text-content">{farmerName(person)}</h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                        {person?.referenceNo && (
                          <span className="font-mono text-primary-strong">{person.referenceNo}</span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 font-semibold text-warning">
                          {profile?.verificationStatus || 'PENDING'}
                        </span>
                        {selectedRow?.vulnerabilityScore != null && (
                          <span>Vulnerability {Math.round(selectedRow.vulnerabilityScore)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => submitReview('APPROVED')}
                      disabled={busy || isRejecting}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-strong disabled:opacity-50"
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      Approve
                    </button>
                    <button
                      onClick={() => setIsRejecting(true)}
                      disabled={busy || isRejecting}
                      className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-critical transition-colors hover:bg-critical-soft disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  </div>
                </div>

                {/* Revealed only on Reject, and discarded on cancel — so a reason can never end up
                    attached to an approval. */}
                {isRejecting && (
                  <div className="mt-4 rounded-lg border border-critical/30 bg-critical-soft/40 p-4">
                    <label htmlFor="rejection-reason" className="mb-1 block text-sm font-medium text-content">
                      Why is this application being rejected?
                    </label>
                    <p className="mb-2 text-xs text-muted">
                      This is recorded against the application and shown to the farmer.
                    </p>
                    <textarea
                      id="rejection-reason"
                      autoFocus
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      rows={3}
                      placeholder="For example: the NIN does not match the name provided."
                      className="w-full rounded-lg border border-line bg-surface p-2 text-sm text-content placeholder:text-faint focus:border-critical focus:outline-none focus:ring-1 focus:ring-critical"
                    />
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => submitReview('REJECTED')}
                        disabled={busy || !rejectionReason.trim()}
                        /* text-surface, not text-white: `critical` is red-600 in light and red-400 in dark, so a
                           fixed white label is strong on one and washed out on the other. `surface` inverts
                           with the theme, staying dark on the light red and light on the dark red. */
                        className="inline-flex items-center gap-2 rounded-lg bg-critical px-4 py-2 text-sm font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                        Confirm rejection
                      </button>
                      <button
                        onClick={() => {
                          setIsRejecting(false);
                          setRejectionReason('');
                        }}
                        disabled={busy}
                        className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-content disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-6 py-6">
                {detailLoading && !detail && (
                  <p className="flex items-center gap-2 text-xs text-muted">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading full application…
                  </p>
                )}

                <Section title="Application">
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                    <Field label="Reference No" value={person?.referenceNo ? <span className="font-mono">{person.referenceNo}</span> : null} />
                    <Field label="Verification" value={profile?.verificationStatus || 'PENDING'} />
                    <Field label="Account Status" value={person?.status} />
                    <Field
                      label="Registered"
                      value={selectedRow?.createdAt ? new Date(selectedRow.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : null}
                    />
                    <Field label="Vulnerability Score" value={selectedRow?.vulnerabilityScore != null ? Math.round(selectedRow.vulnerabilityScore) : null} />
                    <Field label="Distance to Market" value={selectedRow?.distanceToMarket != null ? `${selectedRow.distanceToMarket} km` : null} />
                  </dl>
                </Section>

                <Section title="Contact">
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                    <Field label="Email" value={person?.email} />
                    <Field label="Phone" value={person?.phone} />
                    <Field label="State" value={person?.state} />
                    <Field label="LGA" value={person?.lga} />
                    <div className="col-span-2 sm:col-span-3">
                      <Field label="Residential Address" value={person?.address} />
                    </div>
                  </dl>
                </Section>

                <Section title="Identity & Household">
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                    <Field label="NIN" value={profile?.nin ? <span className="font-mono">{profile.nin}</span> : null} />
                    <Field label="Gender" value={profile?.gender} />
                    <Field label="Date of Birth" value={profile?.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString() : null} />
                    <Field label="Education" value={profile?.educationLevel} />
                    <Field label="Household Size" value={profile?.householdSize} />
                    <Field label="Dependents" value={profile?.dependents} />
                    <Field label="Income Band" value={profile?.incomeBand} />
                    <Field label="Support Received" value={profile?.supportReceived} />
                    <Field label="Market Access" value={profile?.marketAccess} />
                  </dl>
                </Section>

                {/* A registration is a claim about a person AND about a piece of ground. The ground
                    half was invisible here — a reviewer had to open the farmer's profile on another
                    screen to see the plot or the photo submitted as evidence. */}
                <Section title={`Land & Farms${farms.length ? ` · ${farms.length}` : ''}`}>
                  {farms.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                      No farm plots registered with this application.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {mappableFarms(farms).length > 0 ? (
                        <div className="overflow-hidden rounded-xl border border-line">
                          <FarmReviewMap farms={mappableFarms(farms)} />
                        </div>
                      ) : (
                        <p className="flex items-center gap-2 rounded-lg border border-dashed border-line px-4 py-4 text-sm text-muted">
                          <MapPin className="h-4 w-4 shrink-0 text-faint" />
                          No plot has coordinates, so there is nothing to place on a map.
                        </p>
                      )}

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {farms.map((farm: any, i: number) => {
                          const photo = resolveMediaSrc(farm.farmPhoto);
                          const crops = cropNames(farm, cropNameById);
                          return (
                            <div key={farm.id ?? i} className="overflow-hidden rounded-xl border border-line">
                              {photo ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={photo} alt={`Farm ${i + 1}`} className="h-40 w-full object-cover" />
                              ) : (
                                <div className="flex h-40 w-full flex-col items-center justify-center gap-1 bg-subtle text-faint">
                                  <ImageOff className="h-5 w-5" />
                                  <span className="text-xs">No photo submitted</span>
                                </div>
                              )}
                              <div className="space-y-3 p-4">
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="text-sm font-semibold text-content">Farm {i + 1}</p>
                                  {farm.photoVerified != null && (
                                    <span className={`inline-flex items-center gap-1 text-xs font-medium ${farm.photoVerified ? 'text-success' : 'text-warning'}`}>
                                      <ShieldCheck className="h-3.5 w-3.5" />
                                      {farm.photoVerified ? 'Photo location verified' : 'Not verified'}
                                    </span>
                                  )}
                                </div>
                                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                                  <Field label="Size" value={farm.farmSize ? `${farm.farmSize} ha` : null} />
                                  <Field label="Land Tenure" value={farm.landTenure} />
                                  <Field label="Location" value={[farm.lga, farm.state].filter(Boolean).join(', ') || null} />
                                  <Field label="Address" value={farm.location} />
                                </dl>
                                {crops.length > 0 && (
                                  <div>
                                    <dt className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-faint">Crops</dt>
                                    <div className="flex flex-wrap gap-1.5">
                                      {crops.map((crop: any, ci: number) => (
                                        <span key={ci} className="rounded-full border border-line bg-subtle px-2 py-0.5 text-xs text-content">
                                          {typeof crop === 'string' ? crop : crop?.name ?? String(crop)}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </Section>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[16rem] flex-1 items-center justify-center rounded-xl border border-line bg-surface p-12 text-center">
              <div>
                <FileText className="mx-auto mb-4 h-12 w-12 text-faint" />
                <h3 className="mb-1 text-base font-semibold text-content">
                  {openFarmerId ? 'That application is no longer pending' : 'No application selected'}
                </h3>
                <p className="text-sm text-muted">
                  {openFarmerId
                    ? 'Someone may have reviewed it already. Pick another from the list.'
                    : 'Select an application from the list to review their details.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
