'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, User, MapPin, Phone, Mail, Briefcase, CheckCircle, Clock } from 'lucide-react';
import { interventionIcon, interventionLabel } from '@/lib/utils';

interface WorkerProfileModalProps {
  worker: any | null;
  interventions: any[];
  onClose: () => void;
}

export default function WorkerProfileModal({
  worker,
  interventions,
  onClose,
}: WorkerProfileModalProps) {
  if (!worker) return null;

  const assignedInterventions = interventions.filter(
    (i) => i.worker_id === worker.user_id || i.worker_id === worker.id || i.worker_name === worker.name
  );

  const activeCasesCount = worker.active_cases || 0;
  const completedCasesCount = assignedInterventions.filter((i) => i.status === 'completed').length;
  const specialties = Array.isArray(worker.specialty) ? worker.specialty : [worker.specialty || 'Agronomy'];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        {/* Non-blurry dark backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="absolute inset-0 bg-stone-900/30"
          onClick={onClose}
        />

        {/* Side Panel Drawer */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-md bg-white h-full shadow-2xl border-l border-stone-200 flex flex-col z-10 overflow-hidden"
        >
          {/* Header */}
          <div className="p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center font-bold text-sm shadow-sm">
                {(worker.name || 'W').split(' ').map((n: string) => n[0]).join('')}
              </div>
              <div>
                <h2 className="text-base font-bold text-stone-900">{worker.name}</h2>
                <p className="text-xs font-semibold text-emerald-600">Extension Agent Profile</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-200/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-stone-50 rounded-xl p-3.5 border border-stone-200/60">
                <span className="text-xs font-semibold text-stone-500 uppercase tracking-wide block">Active Caseload</span>
                <span className="text-2xl font-bold text-stone-900 mt-1 block">{activeCasesCount}</span>
                <div className="mt-2 w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${activeCasesCount >= 5 ? 'bg-orange-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min((activeCasesCount / 7) * 100, 100)}%` }}
                  />
                </div>
              </div>

              <div className="bg-stone-50 rounded-xl p-3.5 border border-stone-200/60">
                <span className="text-xs font-semibold text-stone-500 uppercase tracking-wide block">Completed</span>
                <span className="text-2xl font-bold text-stone-900 mt-1 block">{completedCasesCount}</span>
                <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">Resolved Interventions</span>
              </div>
            </div>

            {/* Contact & Base Info */}
            <div className="bg-stone-50 rounded-xl p-4 border border-stone-200/60 space-y-3">
              <div className="text-xs font-bold text-stone-800 uppercase tracking-wide border-b border-stone-200/80 pb-2">
                Agent Information
              </div>

              <div className="flex items-center gap-3 text-xs text-stone-700">
                <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="text-stone-400 block text-[10px]">Assigned Region</span>
                  <span className="font-semibold">{worker.region_name || 'Unassigned'}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-stone-700">
                <Phone className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="text-stone-400 block text-[10px]">Phone Number</span>
                  <span className="font-mono font-semibold">{worker.phone || '+234 800 000 0000'}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-stone-700">
                <Mail className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="text-stone-400 block text-[10px]">Email Address</span>
                  <span className="font-semibold">{worker.email || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Specialties */}
            <div>
              <div className="text-xs font-bold text-stone-800 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                Areas of Expertise
              </div>
              <div className="flex flex-wrap gap-1.5">
                {specialties.map((s: string) => (
                  <span
                    key={s}
                    className="text-xs bg-emerald-50 text-emerald-800 font-semibold px-2.5 py-1 rounded-xl border border-emerald-200/60"
                  >
                    {interventionIcon(s)} {interventionLabel(s)}
                  </span>
                ))}
              </div>
            </div>

            {/* Assigned Interventions History */}
            <div>
              <div className="text-xs font-bold text-stone-800 uppercase tracking-wide mb-2.5 flex items-center justify-between">
                <span>Assigned Interventions</span>
                <span className="bg-stone-100 text-stone-700 text-xs px-2 py-0.5 rounded-full font-bold">
                  {assignedInterventions.length}
                </span>
              </div>

              {assignedInterventions.length === 0 ? (
                <div className="bg-stone-50 rounded-xl p-4 text-center text-xs text-stone-400 border border-stone-200/60">
                  No active interventions assigned yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {assignedInterventions.map((iv: any) => (
                    <div
                      key={iv.id}
                      className="p-3 bg-stone-50 rounded-xl border border-stone-200/60 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-stone-800 line-clamp-1">{iv.title || iv.alert_id}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            iv.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : iv.status === 'in_progress'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-stone-200 text-stone-700'
                          }`}
                        >
                          {iv.status?.replace(/_/g, ' ') || 'pending'}
                        </span>
                      </div>
                      <div className="text-stone-500 flex justify-between">
                        <span>{iv.region_name}</span>
                        <span className="font-mono">{iv.scheduled_date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-stone-100 bg-stone-50/80 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 font-semibold text-xs rounded-xl transition-colors"
            >
              Close Profile
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
