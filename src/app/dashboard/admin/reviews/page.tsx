'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRankedFarmersQuery, useReviewFarmerMutation } from '@/lib/queries/dashboard/dashboard';
import { Loader2, CheckCircle2, XCircle, Search, Clock, FileText, ChevronRight } from 'lucide-react';
import { useNotify } from '@/lib/notifications/useNotify';

/**
 * useSearchParams needs a Suspense boundary above it, or the route cannot be prerendered and the
 * build fails. The page body is a separate component purely to give it one.
 */
export default function AdminReviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center p-16">
          <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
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
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-content tracking-tight flex items-center gap-2">
            <Clock className="w-8 h-8 text-amber-600" />
            Pending Registrations
          </h1>
          <p className="text-muted mt-1">Review and approve new farmer registrations.</p>
        </div>
        
        <div className="bg-surface p-2 rounded-xl shadow-sm border border-line w-full md:w-72 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-faint" />
          <input
            type="text"
            placeholder="Search pending applications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 bg-subtle border-none rounded-lg text-sm focus:ring-2 focus:ring-amber-500 w-full"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* List Section */}
        <div className="lg:col-span-1 bg-surface border border-line rounded-2xl shadow-sm overflow-hidden flex flex-col h-[calc(100vh-200px)]">
          <div className="p-4 border-b border-line bg-subtle font-semibold text-content flex justify-between items-center">
            <span>Pending Review</span>
            <span className="bg-amber-100 text-amber-700 py-0.5 px-2.5 rounded-full text-xs">
              {filteredFarmers?.length || 0} Total
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
              </div>
            ) : error ? (
              <div className="p-4 text-sm text-red-600 text-center">
                Failed to load applications.
              </div>
            ) : filteredFarmers?.length === 0 ? (
              <div className="p-8 text-center text-muted">
                <CheckCircle2 className="w-12 h-12 text-faint mx-auto mb-3" />
                <p>No pending applications.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFarmers?.map((farmer: any) => (
                  <button
                    key={farmerId(farmer)}
                    onClick={() => setChosenFarmerId(farmerId(farmer) ?? null)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      farmerId(selectedFarmer) === farmerId(farmer)
                        ? 'border-amber-500 bg-amber-50 shadow-sm'
                        : 'border-transparent hover:border-line hover:bg-subtle'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold text-content">{farmerName(farmer)}</span>
                      <ChevronRight className={`w-4 h-4 ${farmerId(selectedFarmer) === farmerId(farmer) ? 'text-amber-500' : 'text-faint'}`} />
                    </div>
                    <div className="text-sm text-muted truncate flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      {farmer?.email || 'No email provided'}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Detail Section */}
        <div className="lg:col-span-2">
          {selectedFarmer ? (
            <div className="bg-surface border border-line rounded-2xl shadow-sm overflow-hidden h-full flex flex-col">
              <div className="p-6 border-b border-line bg-subtle/50 flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold text-content mb-1">
                    {farmerName(selectedFarmer)}
                  </h2>
                  <p className="text-muted text-sm">
                    {selectedFarmer?.email || 'No email provided'} • {selectedFarmer?.phone || 'No phone provided'}
                  </p>
                </div>
                <div className="bg-amber-100 text-amber-800 px-4 py-2 rounded-xl text-center">
                  <div className="text-xs font-bold uppercase tracking-wider mb-0.5">Vulnerability Score</div>
                  <div className="text-2xl font-black">{Math.round(selectedFarmer?.profile?.vulnerabilityScore || 0)}</div>
                </div>
              </div>

              <div className="p-6 flex-1 overflow-y-auto space-y-8">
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
              </div>

              {/* Action Bar */}
              <div className="p-6 border-t border-line bg-subtle">
                <div className="mb-4">
                  <label className="block text-sm font-medium text-content mb-1">Rejection Reason (if rejecting)</label>
                  <textarea 
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full rounded-lg border-line text-sm focus:ring-red-500 focus:border-red-500"
                    rows={2}
                    placeholder="Provide a reason for rejection..."
                  />
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={() => handleReview(farmerId(selectedFarmer), 'APPROVED')}
                    disabled={reviewMutation.isPending || reviewMutation.isSuccess}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {reviewMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : reviewMutation.isSuccess ? <CheckCircle2 className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                    {reviewMutation.isSuccess ? "Approved" : "Approve Application"}
                  </button>
                  <button
                    onClick={() => handleReview(farmerId(selectedFarmer), 'REJECTED')}
                    disabled={reviewMutation.isPending || reviewMutation.isSuccess}
                    className="flex-1 bg-surface border border-red-200 text-red-600 hover:bg-red-50 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {reviewMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <XCircle className="w-5 h-5" />}
                    {reviewMutation.isSuccess ? "Rejected" : "Reject"}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-surface border border-line rounded-2xl shadow-sm h-full flex items-center justify-center p-12 text-center text-muted">
              <div>
                <FileText className="w-16 h-16 text-stone-200 mx-auto mb-4" />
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
