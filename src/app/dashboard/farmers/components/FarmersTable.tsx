import React from 'react';
import { Farmer } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, CheckCircle2, XCircle, AlertTriangle, ChevronRight, Search, Filter } from 'lucide-react';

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
  return (
    <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden relative min-h-[400px]">
      {/* Table Top Filter Bar */}
      <div className="p-5 border-b border-stone-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-stone-50/50">
        <div className="relative w-full sm:max-w-md">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-5 w-5 text-stone-400" />
          </div>
          <input
            type="text"
            className="block w-full rounded-lg border border-stone-200 py-2 pl-10 text-stone-900 placeholder-stone-400 focus:ring-2 focus:ring-emerald-600 focus:outline-none sm:text-sm bg-white"
            placeholder="Search by LGA or location..."
            value={lgaFilter}
            onChange={(e) => onLgaFilterChange(e.target.value)}
          />
        </div>
        
        {activeTab !== 'pending' && (
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="block w-full sm:w-auto rounded-lg border border-stone-200 py-2 pl-3 pr-10 text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none sm:text-sm bg-white"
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
            className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-10"
          >
            <div className="w-10 h-10 relative">
              <div className="absolute inset-0 rounded-full border-[3px] border-stone-200"></div>
              <div className="absolute inset-0 rounded-full border-[3px] border-emerald-600 border-t-transparent animate-spin"></div>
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
            <h3 className="text-lg font-bold text-stone-900">Failed to load data</h3>
            <p className="text-sm text-stone-500 mt-1">{error.message}</p>
          </motion.div>
        ) : farmers.length === 0 ? (
          <motion.div 
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-16 flex flex-col items-center justify-center text-center min-h-[400px]"
          >
            <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center mb-4 border border-stone-200">
              <Search className="w-6 h-6 text-stone-300" />
            </div>
            <h3 className="text-lg font-bold text-stone-900 mb-1">No farmers found</h3>
            <p className="text-stone-500 text-sm max-w-sm">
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
            <table className="min-w-full divide-y divide-stone-200 text-left border-collapse">
              <thead className="bg-stone-50">
                <tr>
                  <th className="py-3.5 pl-6 pr-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Farmer Name</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Location</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Farm Info</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Risk Score</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Status</th>
                  <th className="relative py-3.5 pl-3 pr-6 text-right"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 bg-white">
                {farmers.map((user: any, index) => {
                  const profile = user.profile || {};
                  const score = profile.vulnerabilityScore || 0;
                  const isHighRisk = score >= 70;
                  const isMedRisk = score >= 40 && score < 70;
                  
                  return (
                    <tr 
                      key={user.id || index} 
                      onClick={() => onSelectFarmer(user)}
                      className="hover:bg-stone-50 transition-colors group cursor-pointer"
                    >
                      <td className="whitespace-nowrap py-4 pl-6 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-semibold border border-emerald-200">
                            {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium text-stone-900 group-hover:text-emerald-700 transition-colors">
                              {user.firstName} {user.lastName}
                            </div>
                            <div className="text-xs text-stone-500 mt-0.5">{user.phone || 'No phone'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-stone-700">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-stone-400" />
                          {profile.lga || 'Unknown'}, {profile.state || 'N/A'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <div className="text-sm text-stone-900 font-medium">
                          {profile.farmSize || 0} ha
                        </div>
                        <div className="text-xs text-stone-500 truncate max-w-[150px]" title={Array.isArray(profile.crops) ? profile.crops.join(', ') : profile.crops}>
                          {Array.isArray(profile.crops) ? profile.crops.join(', ') : profile.crops || 'N/A'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-stone-100 rounded-full h-2 overflow-hidden border border-stone-200">
                            <div 
                              className={`h-full rounded-full ${isHighRisk ? 'bg-rose-500' : isMedRisk ? 'bg-amber-400' : 'bg-emerald-500'}`}
                              style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                            ></div>
                          </div>
                          <span className={`text-xs font-bold ${isHighRisk ? 'text-rose-600' : isMedRisk ? 'text-amber-600' : 'text-emerald-600'}`}>
                            {score}%
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border ${
                          profile.verificationStatus === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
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
                        <ChevronRight className="w-5 h-5 text-stone-400 ml-auto group-hover:text-emerald-600 transition-colors" />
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
