'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRankedFarmersQuery, useReviewFarmerMutation } from '@/lib/queries/dashboard/dashboard';
import { Loader2, CheckCircle2, XCircle, Search, Clock, FileText, ChevronRight, MapPin, ImageOff } from 'lucide-react';
import { useNotify } from '@/lib/notifications/useNotify';
import { resolveMediaSrc } from '@/lib/services/dashboard-api.service';
import nextDynamic from 'next/dynamic';

// ssr:false is required, not stylistic — Leaflet reaches for `window` at module scope.
const FarmReviewMap = nextDynamic(() => import('@/app/dashboard/users/components/FarmReviewMap'), {
  ssr: false,
  loading: () => <div className="h-56 w-full rounded-xl bg-subtle animate-pulse" />,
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
 * `vulnerabilityScore` sit at the top level, and there is no `user` object at any point. This page
 * was reading `farmer.user.firstName`, a Nest-era shape that no longer exists, so every read
 * resolved to undefined: every row rendered "Unnamed", the row key was undefined, clicking a row
 * called setChosenFarmerId(null) so nothing could ever be selected, and Approve/Reject submitted an
 * undefined id. One wrong assumption about the shape, six symptoms.
 *
 * Reading through these accessors instead of inline keeps the assumption in one place, so the next
 * shape change breaks one line rather than a dozen.
 */
export const farmerId = (f: any): string | undefined => f?.userId ?? f?.id;
export const farmerName = (f: any): string =>
  [f?.firstName, f?.lastName].filter(Boolean).join(' ').trim() || 'Unnamed';

/**
 * Farm attributes moved off the farmer and onto `farms[]` in the Farm/Farmer normalization — they
 * describe land, not a person, and one farmer may work several plots. Reading them off the farmer
 * silently yields "N/A" and "0 ha" for records that do have land, which reads as missing data
 * rather than as a page looking in the wrong place.
 */
/**
 * farm_coordinates arrives as raw JSON TEXT, not an array (see FarmResponse.farmCoordinates).
 * Passing it straight to the map draws nothing, and a `.length` check on it reads the string's
 * character count rather than a vertex count. A malformed blob should cost one plot's outline,
 * not the whole panel.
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

/** Every plot this farmer registered, in the shape FarmReviewMap consumes. */
const mappableFarms = (f: any) =>
  (Array.isArray(f?.farms) ? f.farms : []).map((farm: any, i: number) => ({
    label: `Farm ${i + 1}${farm.lga ? ` — ${farm.lga}` : ''}`,
    latitude: farm.latitude != null ? Number(farm.latitude) : null,
    longitude: farm.longitude != null ? Number(farm.longitude) : null,
    boundary: parseBoundary(farm.farmCoordinates ?? farm.farm_coordinates),
    photoCoords:
      farm.photoLat != null && farm.photoLng != null
        ? { lat: Number(farm.photoLat), lng: Number(farm.photoLng) }
        : null,
  }));

export const primaryFarm = (f: any): any => (Array.isArray(f?.farms) ? f.farms[0] : undefined) ?? {};

function AdminReviewContent() {
  const [searchTerm, setSearchTerm] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  const notify = useNotify();
  const { data: queryResult, isLoading, error } = useRankedFarmersQuery(undefined, 'PENDING');
  const reviewMutation = useReviewFarmerMutation();

  // The query resolves to { data, pagination }, not an array. Calling .filter on the envelope threw
  // on every render — optional chaining does not help, because an object is not null — and the
  // dashboard error boundary reported it as "Something went wrong fetching data for this page",
  // which reads like the request failed when the request was fine.
  const farmers: any[] = useMemo(() => queryResult?.data ?? [], [queryResult]);

  // Deep link from the "Farmer pending review" notification, whose farmerId is the USER id (see
  // FarmerPendingReview.kt / RegisterUserUseCase) — the same id this list is keyed by.
  const searchParams = useSearchParams();
  const linkedFarmerId = searchParams.get('farmerId');

  // Which row is open is DERIVED, not stored, so there is no effect writing state on load. The
  // reviewer's own click wins once they make one; until then the notification's farmer is shown.
  // `dismissed` covers the case of them closing it or finishing a review — without it, the link in
  // the address bar would immediately reopen what they just dealt with.
  const [chosenFarmerId, setChosenFarmerId] = useState<string | null>(null);
  const [dismissedDeepLink, setDismissedDeepLink] = useState(false);

  const openFarmerId = chosenFarmerId ?? (dismissedDeepLink ? null : linkedFarmerId);
  // A miss is normal rather than an error: somebody else may have reviewed this farmer already, in
  // which case they are no longer pending and the page falls back to "nothing selected".
  const selectedFarmer = openFarmerId
    ? farmers.find((f) => farmerId(f) === openFarmerId) ?? null
    : null;

  const closeSelection = () => {
    setChosenFarmerId(null);
    setDismissedDeepLink(true);
  };

  const handleReview = async (id: string | undefined, status: 'APPROVED' | 'REJECTED') => {
    // Previously this received `selectedFarmer.user.id` — always undefined — and submitted it, so
    // the request went out against no farmer at all. Refusing is the honest failure: an approval
    // that silently applies to nobody is worse than one that says it could not be sent.
    if (!id) {
      notify.error('Could not identify this application. Reload the page and try again.');
      return;
    }
    if (status === 'REJECTED' && !rejectionReason.trim()) {
      notify.error('Please provide a reason for rejection.');
      return;
    }

    try {
      await reviewMutation.mutateAsync({
        id,
        status,
        reason: status === 'REJECTED' ? rejectionReason : undefined
      });
      notify.success(`Farmer application ${status.toLowerCase()} successfully.`);
      closeSelection();
      setRejectionReason('');
    } catch (err: any) {
      notify.error(err?.message || `Failed to ${status.toLowerCase()} farmer.`);
    }
  };

  // Every field is treated as possibly absent. This queue is fed by self-registration, so a record
  // with no surname is ordinary data rather than a broken row — and reading through it unguarded
  // throws during render, which is the same crash by a different route.
  const filteredFarmers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return farmers;
    return farmers.filter((f) =>
      [f?.firstName, f?.lastName, f?.email].some(
        (field) => typeof field === 'string' && field.toLowerCase().includes(term),
      ),
    );
  }, [farmers, searchTerm]);

  return (
    /* The page itself does not scroll on desktop: it fills the viewport and the two panels scroll
       independently inside it. Reviewing means reading the detail on the right while keeping the
       queue on the left in view, and a single page scroll moved both together. `min-h-0` on the
       flex/grid children is what actually allows them to shrink — without it the default
       `min-height: auto` keeps them at content height and the overflow lands on the page again.
       Below `lg` the panels stack and the page scrolls normally, which is the right behaviour on a
       phone. */
    <div className="flex flex-col gap-6 p-6 lg:h-[100dvh] lg:overflow-hidden lg:p-8">
      <div className="flex shrink-0 flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight text-content">
            <Clock className="h-8 w-8 text-warning" />
            Pending Registrations
          </h1>
          <p className="mt-1 text-muted">Review and approve new farmer registrations.</p>
        </div>

        <div className="relative w-full rounded-xl border border-line bg-surface p-2 shadow-sm md:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input
            type="text"
            placeholder="Search pending applications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border-none bg-subtle py-2 pl-9 pr-4 text-sm text-content placeholder:text-faint focus:ring-2 focus:ring-warning/40"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-3">
        {/* Queue */}
        <div className="flex max-h-[60vh] min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm lg:col-span-1 lg:max-h-none">
          <div className="flex shrink-0 items-center justify-between border-b border-line bg-subtle p-4 font-semibold text-content">
            <span>Pending Review</span>
            <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning">
              {filteredFarmers?.length || 0} Total
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-warning" />
              </div>
            ) : error ? (
              <div className="p-4 text-center text-sm text-critical">
                Failed to load applications.
              </div>
            ) : filteredFarmers?.length === 0 ? (
              <div className="p-8 text-center text-muted">
                <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-faint" />
                <p>No pending applications.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFarmers?.map((farmer: any) => {
                  const isSelected = farmerId(selectedFarmer) === farmerId(farmer);
                  const avatar = resolveMediaSrc(farmer?.profilePicture);
                  return (
                    <button
                      key={farmerId(farmer)}
                      onClick={() => setChosenFarmerId(farmerId(farmer) ?? null)}
                      /* Selection is a warning-token tint, not `bg-amber-50`. That was a fixed light
                         cream behind `text-content`, which is near-white in dark mode — so selecting
                         a row made its name and email disappear. */
                      className={`w-full rounded-xl border p-3 text-left transition-all ${
                        isSelected
                          ? 'border-warning bg-warning-soft shadow-sm'
                          : 'border-transparent hover:border-line hover:bg-subtle'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={avatar} alt="" className="h-9 w-9 shrink-0 rounded-full border border-line object-cover" />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-xs font-bold text-muted">
                            {farmerName(farmer).slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold text-content">{farmerName(farmer)}</span>
                            <ChevronRight className={`h-4 w-4 shrink-0 ${isSelected ? 'text-warning' : 'text-faint'}`} />
                          </div>
                          <span className="block truncate text-sm text-muted">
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
        <div className="flex min-h-0 flex-col lg:col-span-2">
          {selectedFarmer ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-subtle/50 p-6">
                <div className="flex min-w-0 items-center gap-4">
                  {/* The photo a farmer supplied at registration is evidence a reviewer is meant to
                      look at, so it belongs on the review screen rather than only in their profile. */}
                  {resolveMediaSrc(selectedFarmer?.profilePicture) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveMediaSrc(selectedFarmer?.profilePicture)}
                      alt={`${farmerName(selectedFarmer)}'s profile photo`}
                      className="h-16 w-16 shrink-0 rounded-2xl border border-line object-cover"
                    />
                  ) : (
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-line bg-subtle text-xl font-bold text-muted">
                      {farmerName(selectedFarmer).slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h2 className="mb-1 truncate text-2xl font-bold text-content">
                      {farmerName(selectedFarmer)}
                    </h2>
                    <p className="truncate text-sm text-muted">
                      {selectedFarmer?.email || 'No email provided'} • {selectedFarmer?.phone || 'No phone provided'}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 rounded-xl bg-warning-soft px-4 py-2 text-center text-warning">
                  <div className="mb-0.5 text-xs font-bold uppercase tracking-wider">Vulnerability Score</div>
                  <div className="text-2xl font-black">{Math.round(selectedFarmer?.vulnerabilityScore || 0)}</div>
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-8 overflow-y-auto p-6">
                {/* Registration Data Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h3 className="text-sm font-bold text-faint uppercase tracking-wider mb-3">Identity</h3>
                    <ul className="space-y-3">
                      <li className="flex flex-col"><span className="text-xs text-muted">NIN</span><span className="font-medium">{selectedFarmer?.profile?.nin || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Gender</span><span className="font-medium capitalize">{selectedFarmer?.profile?.gender || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Date of Birth</span><span className="font-medium">{selectedFarmer?.profile?.dateOfBirth ? new Date(selectedFarmer.profile.dateOfBirth).toLocaleDateString() : 'N/A'}</span></li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-faint uppercase tracking-wider mb-3">Household</h3>
                    <ul className="space-y-3">
                      <li className="flex flex-col"><span className="text-xs text-muted">Household Size</span><span className="font-medium">{selectedFarmer?.profile?.householdSize || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Dependents</span><span className="font-medium">{selectedFarmer?.profile?.dependents || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Education</span><span className="font-medium">{selectedFarmer?.profile?.educationLevel || 'N/A'}</span></li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-faint uppercase tracking-wider mb-3">
                      Farm Details
                      {(selectedFarmer?.farms?.length ?? 0) > 1 && (
                        <span className="ml-2 normal-case font-medium text-muted">
                          (first of {selectedFarmer.farms.length})
                        </span>
                      )}
                    </h3>
                    <ul className="space-y-3">
                      <li className="flex flex-col"><span className="text-xs text-muted">Land Tenure</span><span className="font-medium capitalize">{primaryFarm(selectedFarmer).landTenure || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Farm Size</span><span className="font-medium">{primaryFarm(selectedFarmer).farmSize ? `${primaryFarm(selectedFarmer).farmSize} ha` : 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Location</span><span className="font-medium">{[primaryFarm(selectedFarmer).lga, primaryFarm(selectedFarmer).state].filter(Boolean).join(', ') || 'No location recorded'}</span></li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-faint uppercase tracking-wider mb-3">Vulnerability Indicators</h3>
                    <ul className="space-y-3">
                      <li className="flex flex-col"><span className="text-xs text-muted">Income Band</span><span className="font-medium">{selectedFarmer?.profile?.incomeBand || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Support Received</span><span className="font-medium">{selectedFarmer?.profile?.supportReceived || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Market Access</span><span className="font-medium">{selectedFarmer?.profile?.marketAccess || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-muted">Distance to Market</span><span className="font-medium">{selectedFarmer?.profile?.distanceToMarket || 0} km</span></li>
                    </ul>
                  </div>
                </div>

                {/* Land & location. A registration is a claim about a person AND about a piece of
                    ground, and the ground half was invisible here — a reviewer had to open the
                    farmer's profile in another screen to see the plot or the photo they submitted. */}
                {(() => {
                  const farms: any[] = Array.isArray(selectedFarmer?.farms) ? selectedFarmer.farms : [];
                  const mapped = mappableFarms(selectedFarmer).filter(
                    (f: any) => (f.latitude != null && f.longitude != null) || f.boundary.length > 0,
                  );
                  const photos = farms
                    .map((farm: any, i: number) => ({ farm, i, src: resolveMediaSrc(farm.farmPhoto) }))
                    .filter((p) => Boolean(p.src));

                  if (farms.length === 0) {
                    return (
                      <div>
                        <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-faint">Land &amp; Location</h3>
                        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                          No farm plots registered with this application.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-faint">
                        Land &amp; Location
                        <span className="ml-2 font-medium normal-case text-muted">
                          {farms.length} {farms.length === 1 ? 'plot' : 'plots'}
                        </span>
                      </h3>

                      {mapped.length > 0 ? (
                        <div className="overflow-hidden rounded-xl border border-line">
                          <FarmReviewMap farms={mapped} />
                        </div>
                      ) : (
                        <p className="flex items-center gap-2 rounded-xl border border-dashed border-line px-4 py-4 text-sm text-muted">
                          <MapPin className="h-4 w-4 shrink-0 text-faint" />
                          No plot has coordinates, so there is nothing to place on a map.
                        </p>
                      )}

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {farms.map((farm: any, i: number) => {
                          const photo = photos.find((p) => p.i === i)?.src;
                          const place = [farm.lga, farm.state].filter(Boolean).join(', ');
                          return (
                            <div key={farm.id ?? i} className="overflow-hidden rounded-xl border border-line bg-subtle/40">
                              {photo ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={photo} alt={`Farm ${i + 1}`} className="h-36 w-full object-cover" />
                              ) : (
                                <div className="flex h-36 w-full flex-col items-center justify-center gap-1 bg-subtle text-faint">
                                  <ImageOff className="h-5 w-5" />
                                  <span className="text-xs">No photo submitted</span>
                                </div>
                              )}
                              <div className="space-y-0.5 p-3">
                                <p className="text-sm font-semibold text-content">
                                  Farm {i + 1}
                                  {farm.farmSize ? <span className="ml-1 font-normal text-muted">· {farm.farmSize} ha</span> : null}
                                </p>
                                <p className="flex items-center gap-1.5 text-xs text-muted">
                                  <MapPin className="h-3 w-3 shrink-0 text-faint" />
                                  {place || 'No location recorded'}
                                </p>
                                {farm.photoVerified != null && (
                                  <p className={`text-xs font-medium ${farm.photoVerified ? 'text-success' : 'text-warning'}`}>
                                    {farm.photoVerified
                                      ? 'Photo location matches the plot'
                                      : 'Photo location not verified'}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Action Bar */}
              <div className="shrink-0 border-t border-line bg-subtle p-6">
                <div className="mb-4">
                  <label className="mb-1 block text-sm font-medium text-content">Rejection Reason (if rejecting)</label>
                  {/* The textarea had no background of its own, so it fell back to the browser
                      default white — a bright box in an otherwise dark panel. */}
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface text-sm text-content placeholder:text-faint focus:border-critical focus:ring-critical"
                    rows={2}
                    placeholder="Provide a reason for rejection..."
                  />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                  <button
                    onClick={() => handleReview(farmerId(selectedFarmer), 'APPROVED')}
                    disabled={reviewMutation.isPending || reviewMutation.isSuccess}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 font-bold text-primary-fg transition-colors hover:bg-primary-strong disabled:opacity-50"
                  >
                    {reviewMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                    {reviewMutation.isSuccess ? 'Approved' : 'Approve Application'}
                  </button>
                  <button
                    onClick={() => handleReview(farmerId(selectedFarmer), 'REJECTED')}
                    disabled={reviewMutation.isPending || reviewMutation.isSuccess}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-critical/40 bg-surface py-3 font-bold text-critical transition-colors hover:bg-critical-soft disabled:opacity-50"
                  >
                    {reviewMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <XCircle className="h-5 w-5" />}
                    {reviewMutation.isSuccess ? 'Rejected' : 'Reject'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[16rem] flex-1 items-center justify-center rounded-2xl border border-line bg-surface p-12 text-center text-muted shadow-sm">
              <div>
                <FileText className="mx-auto mb-4 h-16 w-16 text-faint" />
                <h3 className="text-xl font-bold text-content mb-2">No Application Selected</h3>
                <p>Select an application from the list to review their details.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
