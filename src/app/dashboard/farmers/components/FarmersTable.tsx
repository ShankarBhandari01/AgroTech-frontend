import React from 'react';
import { Farmer } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, CheckCircle2, XCircle, AlertTriangle, ChevronRight, Search, Filter } from 'lucide-react';
import { useCropLookup } from '@/lib/queries/crops/crops';

interface FarmersTableProps {
  farmers: Farmer[];
  isLoading: boolean;
  error: any;
  activeTab: 'all' | 'high_risk' | 'pending';
  onSelectFarmer: (farmer: Farmer) => void;
  lgaFilter: string;
  onLgaFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
}

/**
 * The farmer's crops, from ids where they exist and names where a cached response still carries them.
 * Farms stopped storing crop names when crops became a foreign key, so reading `crops` alone showed
 * an empty column for every farmer registered since.
 */
function useCropSummary() {
  const { nameById } = useCropLookup();
  return (profile: any): string => {
    const fromIds = (profile?.cropIds ?? []).map((id: string) => nameById.get(id)).filter(Boolean);
    if (fromIds.length) return fromIds.join(', ');
    return Array.isArray(profile?.crops) ? profile.crops.join(', ') : (profile?.crops || '');
  };
}

export function FarmersTable({ 
  farmers, 
  isLoading, 
  error, 
  activeTab, 
  onSelectFarmer,
  lgaFilter,
  onLgaFilterChange,
  statusFilter,
  onStatusFilterChange
}: FarmersTableProps) {
  const cropSummary = useCropSummary();
  return (
    <div className="bg-surface rounded-xl border border-line shadow-sm overflow-hidden relative min-h-[400px]">
      {/* Table Top Filter Bar */}
      <div className="p-5 border-b border-line flex flex-col sm:flex-row justify-between items-center gap-4 bg-subtle/50">
        <div className="relative w-full sm:max-w-md">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-5 w-5 text-faint" />
          </div>
          <input
            type="text"
            className="block w-full rounded-lg border border-line py-2 pl-10 text-content placeholder-stone-400 focus:ring-2 focus:ring-primary focus:outline-none sm:text-sm bg-surface"
            placeholder="Search by LGA or location..."
            value={lgaFilter}
            onChange={(e) => onLgaFilterChange(e.target.value)}
          />
        </div>
        
        {activeTab !== 'pending' && (
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="block w-full sm:w-auto rounded-lg border border-line py-2 pl-3 pr-10 text-content focus:ring-2 focus:ring-primary focus:outline-none sm:text-sm bg-surface"
          >
            <option value="">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending Review</option>
            <option value="REJECTED">Rejected</option>
          </select>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-surface/80 backdrop-blur-sm z-10"
          >
            <div className="w-10 h-10 relative">
              <div className="absolute inset-0 rounded-full border-[3px] border-line"></div>
              <div className="absolute inset-0 rounded-full border-[3px] border-primary border-t-transparent animate-spin"></div>
            </div>
          </motion.div>
        ) : error ? (
          <motion.div 
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-8 flex flex-col items-center justify-center text-center h-[400px]"
          >
            <AlertTriangle className="w-10 h-10 text-rose-500 mb-4" />
            <h3 className="text-lg font-bold text-content">Failed to load data</h3>
            <p className="text-sm text-muted mt-1">{error.message}</p>
          </motion.div>
        ) : farmers.length === 0 ? (
          <motion.div 
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-16 flex flex-col items-center justify-center text-center min-h-[400px]"
          >
            <div className="w-16 h-16 bg-subtle rounded-full flex items-center justify-center mb-4 border border-line">
              <Search className="w-6 h-6 text-faint" />
            </div>
            <h3 className="text-lg font-bold text-content mb-1">No farmers found</h3>
            <p className="text-muted text-sm max-w-sm">
              {activeTab === 'high_risk' 
                ? "No high-vulnerability farmers found."
                : activeTab === 'pending'
                ? "No pending registration requests."
                : "Try adjusting your search or filter options."}
            </p>
          </motion.div>
        ) : (
          <motion.div 
            key="table"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full overflow-x-auto"
          >
            <table className="min-w-full divide-y divide-line text-left border-collapse">
              <thead className="bg-subtle">
                <tr>
                  <th className="py-3.5 pl-6 pr-3 text-left text-xs font-semibold text-muted uppercase tracking-wider">Farmer Name</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Location</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Farm Info</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Risk Score</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-muted uppercase tracking-wider">Status</th>
                  <th className="relative py-3.5 pl-3 pr-6 text-right"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-surface">
                {farmers.map((user: any, index) => {
                  const profile = user.profile || {};
                  const score = profile.vulnerabilityScore || 0;
                  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
                  const displayName = fullName || (profile.nin ? `Farmer • NIN ${profile.nin}` : 'Farmer');
                  const initials = (user.firstName?.charAt(0) || '') + (user.lastName?.charAt(0) || '');
                  const isHighRisk = score >= 70;
                  const isMedRisk = score >= 40 && score < 70;
                  
                  return (
                    <tr 
                      key={user.id || index} 
                      onClick={() => onSelectFarmer(user)}
                      className="hover:bg-subtle transition-colors group cursor-pointer"
                    >
                      <td className="whitespace-nowrap py-4 pl-6 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary-strong font-semibold border border-primary/25">
                            {initials || 'F'}
                          </div>
                          <div>
                            <div className="font-medium text-content group-hover:text-primary-strong transition-colors">
                              {displayName}
                            </div>
                            <div className="text-xs text-muted mt-0.5">{user.phone || profile.lga || 'No phone'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-content">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-faint" />
                          {profile.lga || 'Unknown'}, {profile.state || 'N/A'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <div className="text-sm text-content font-medium">
                          {String(profile.farmSize || '0').replace(/ha|hectares?/gi, '').trim()} ha
                        </div>
                        <div className="text-xs text-muted truncate max-w-[150px]" title={cropSummary(profile)}>
                          {cropSummary(profile) || 'N/A'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-subtle rounded-full h-2 overflow-hidden border border-line">
                            <div 
                              className={`h-full rounded-full ${isHighRisk ? 'bg-rose-500' : isMedRisk ? 'bg-amber-400' : 'bg-emerald-500'}`}
                              style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                            ></div>
                          </div>
                          <span className={`text-xs font-bold ${isHighRisk ? 'text-rose-600' : isMedRisk ? 'text-amber-600' : 'text-primary'}`}>
                            {Math.round(score)}%
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border ${
                          profile.verificationStatus === 'APPROVED' ? 'bg-primary-soft text-primary-strong border-primary/25' : 
                          profile.verificationStatus === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200' : 
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {profile.verificationStatus === 'APPROVED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {profile.verificationStatus === 'REJECTED' && <XCircle className="w-3.5 h-3.5" />}
                          {profile.verificationStatus === 'PENDING' && <AlertTriangle className="w-3.5 h-3.5" />}
                          {profile.verificationStatus || 'N/A'}
                        </span>
                      </td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-6 text-right text-sm font-medium">
                        <ChevronRight className="w-5 h-5 text-faint ml-auto group-hover:text-primary transition-colors" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
