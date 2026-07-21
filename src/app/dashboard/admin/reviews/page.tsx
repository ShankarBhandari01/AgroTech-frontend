'use client';

import React, { useState } from 'react';
import { useRankedFarmersQuery, useReviewFarmerMutation } from '@/lib/queries/dashboard/dashboard';
import { Loader2, AlertTriangle, CheckCircle2, XCircle, Search, Clock, FileText, ChevronRight } from 'lucide-react';
import { useNotify } from '@/lib/notifications/useNotify';

export default function AdminReviewPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFarmer, setSelectedFarmer] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  
  const notify = useNotify();
  const { data: farmers, isLoading, error } = useRankedFarmersQuery(undefined, 'PENDING');
  const reviewMutation = useReviewFarmerMutation();

  const handleReview = async (farmerId: string, status: 'APPROVED' | 'REJECTED') => {
    if (status === 'REJECTED' && !rejectionReason.trim()) {
      notify.error('Please provide a reason for rejection.');
      return;
    }
    
    try {
      await reviewMutation.mutateAsync({
        id: farmerId,
        status,
        reason: status === 'REJECTED' ? rejectionReason : undefined
      });
      notify.success(`Farmer application ${status.toLowerCase()} successfully.`);
      setSelectedFarmer(null);
      setRejectionReason('');
    } catch (err: any) {
      notify.error(err?.message || `Failed to ${status.toLowerCase()} farmer.`);
    }
  };

  const filteredFarmers = (farmers as any)?.filter((f: any) => 
    f.user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-900 tracking-tight flex items-center gap-2">
            <Clock className="w-8 h-8 text-amber-600" />
            Pending Registrations
          </h1>
          <p className="text-stone-500 mt-1">Review and approve new farmer registrations.</p>
        </div>
        
        <div className="bg-white p-2 rounded-xl shadow-sm border border-stone-100 w-full md:w-72 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            placeholder="Search pending applications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 bg-stone-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-amber-500 w-full"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* List Section */}
        <div className="lg:col-span-1 bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-[calc(100vh-200px)]">
          <div className="p-4 border-b border-stone-100 bg-stone-50 font-semibold text-stone-700 flex justify-between items-center">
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
              <div className="p-8 text-center text-stone-500">
                <CheckCircle2 className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                <p>No pending applications.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFarmers?.map((farmer: any) => (
                  <button 
                    key={farmer.user.id}
                    onClick={() => setSelectedFarmer(farmer)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      selectedFarmer?.user.id === farmer.user.id 
                        ? 'border-amber-500 bg-amber-50 shadow-sm' 
                        : 'border-transparent hover:border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold text-stone-900">{farmer.user.firstName} {farmer.user.lastName}</span>
                      <ChevronRight className={`w-4 h-4 ${selectedFarmer?.user.id === farmer.user.id ? 'text-amber-500' : 'text-stone-300'}`} />
                    </div>
                    <div className="text-sm text-stone-500 truncate flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Score: {Math.round(farmer.profile.vulnerabilityScore || 0)}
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
            <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden h-full flex flex-col">
              <div className="p-6 border-b border-stone-100 bg-stone-50/50 flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold text-stone-900 mb-1">
                    {selectedFarmer.user.firstName} {selectedFarmer.user.lastName}
                  </h2>
                  <p className="text-stone-500 text-sm">
                    {selectedFarmer.user.email || 'No email provided'} • {selectedFarmer.user.phone || 'No phone provided'}
                  </p>
                </div>
                <div className="bg-amber-100 text-amber-800 px-4 py-2 rounded-xl text-center">
                  <div className="text-xs font-bold uppercase tracking-wider mb-0.5">Vulnerability Score</div>
                  <div className="text-2xl font-black">{Math.round(selectedFarmer.profile.vulnerabilityScore || 0)}</div>
                </div>
              </div>

              <div className="p-6 flex-1 overflow-y-auto space-y-8">
                {/* Registration Data Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-3">Identity</h3>
                    <ul className="space-y-3">
                      <li className="flex flex-col"><span className="text-xs text-stone-500">NIN</span><span className="font-medium">{selectedFarmer.profile.nin || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Gender</span><span className="font-medium capitalize">{selectedFarmer.profile.gender || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Date of Birth</span><span className="font-medium">{selectedFarmer.profile.dateOfBirth ? new Date(selectedFarmer.profile.dateOfBirth).toLocaleDateString() : 'N/A'}</span></li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-3">Household</h3>
                    <ul className="space-y-3">
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Household Size</span><span className="font-medium">{selectedFarmer.profile.householdSize || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Dependents</span><span className="font-medium">{selectedFarmer.profile.dependents || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Education</span><span className="font-medium">{selectedFarmer.profile.educationLevel || 'N/A'}</span></li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-3">Farm Details</h3>
                    <ul className="space-y-3">
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Land Tenure</span><span className="font-medium capitalize">{selectedFarmer.profile.landTenure || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Farm Size</span><span className="font-medium">{selectedFarmer.profile.farmSize || 0} ha</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Location</span><span className="font-medium">{selectedFarmer.profile.lga || 'Unknown LGA'}, {selectedFarmer.profile.state || 'Unknown State'}</span></li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-3">Vulnerability Indicators</h3>
                    <ul className="space-y-3">
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Income Band</span><span className="font-medium">{selectedFarmer.profile.incomeBand || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Support Received</span><span className="font-medium">{selectedFarmer.profile.supportReceived || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Market Access</span><span className="font-medium">{selectedFarmer.profile.marketAccess || 'N/A'}</span></li>
                      <li className="flex flex-col"><span className="text-xs text-stone-500">Distance to Market</span><span className="font-medium">{selectedFarmer.profile.distanceToMarket || 0} km</span></li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="p-6 border-t border-stone-100 bg-stone-50">
                <div className="mb-4">
                  <label className="block text-sm font-medium text-stone-700 mb-1">Rejection Reason (if rejecting)</label>
                  <textarea 
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full rounded-lg border-stone-200 text-sm focus:ring-red-500 focus:border-red-500"
                    rows={2}
                    placeholder="Provide a reason for rejection..."
                  />
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={() => handleReview(selectedFarmer.user.id, 'APPROVED')}
                    disabled={reviewMutation.isPending || reviewMutation.isSuccess}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {reviewMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : reviewMutation.isSuccess ? <CheckCircle2 className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                    {reviewMutation.isSuccess ? "Approved" : "Approve Application"}
                  </button>
                  <button
                    onClick={() => handleReview(selectedFarmer.user.id, 'REJECTED')}
                    disabled={reviewMutation.isPending || reviewMutation.isSuccess}
                    className="flex-1 bg-white border border-red-200 text-red-600 hover:bg-red-50 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {reviewMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <XCircle className="w-5 h-5" />}
                    {reviewMutation.isSuccess ? "Rejected" : "Reject"}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-stone-200 rounded-2xl shadow-sm h-full flex items-center justify-center p-12 text-center text-stone-500">
              <div>
                <FileText className="w-16 h-16 text-stone-200 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-stone-800 mb-2">No Application Selected</h3>
                <p>Select an application from the list to review their details.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
