'use client';

import { MapPin, Phone, Mail, Briefcase } from 'lucide-react';
import { interventionIcon, interventionLabel } from '@/lib/utils';
import SlideOverPanel from '@/components/ui/SlideOverPanel';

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
    <SlideOverPanel
      isOpen={!!worker}
      onClose={onClose}
      width="sm"
      icon={
        <div className="w-6 h-6 flex items-center justify-center text-primary-strong font-bold text-xs">
          {(worker.name || 'W').split(' ').map((n: string) => n[0]).join('')}
        </div>
      }
      title={worker.name}
      subtitle="Extension Agent Profile"
      footer={
        <button
          onClick={onClose}
          className="px-4 py-2 bg-line hover:bg-stone-300 text-content font-semibold text-xs rounded-xl transition-colors"
        >
          Close Profile
        </button>
      }
    >
      <div className="space-y-5">
            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-subtle rounded-xl p-3.5 border border-line/60">
                <span className="text-xs font-semibold text-muted uppercase tracking-wide block">Active Caseload</span>
                <span className="text-2xl font-bold text-content mt-1 block">{activeCasesCount}</span>
                <div className="mt-2 w-full h-1.5 bg-line rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${activeCasesCount >= 5 ? 'bg-orange-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min((activeCasesCount / 7) * 100, 100)}%` }}
                  />
                </div>
              </div>

              <div className="bg-subtle rounded-xl p-3.5 border border-line/60">
                <span className="text-xs font-semibold text-muted uppercase tracking-wide block">Completed</span>
                <span className="text-2xl font-bold text-content mt-1 block">{completedCasesCount}</span>
                <span className="text-[11px] text-primary font-semibold mt-1 block">Resolved Interventions</span>
              </div>
            </div>

            {/* Contact & Base Info */}
            <div className="bg-subtle rounded-xl p-4 border border-line/60 space-y-3">
              <div className="text-xs font-bold text-content uppercase tracking-wide border-b border-line/80 pb-2">
                Agent Information
              </div>

              <div className="flex items-center gap-3 text-xs text-content">
                <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
                <div>
                  <span className="text-faint block text-[10px]">Assigned Region</span>
                  <span className="font-semibold">{worker.region_name || 'Unassigned'}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-content">
                <Phone className="w-4 h-4 text-primary flex-shrink-0" />
                <div>
                  <span className="text-faint block text-[10px]">Phone Number</span>
                  <span className="font-mono font-semibold">{worker.phone || '+234 800 000 0000'}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-content">
                <Mail className="w-4 h-4 text-primary flex-shrink-0" />
                <div>
                  <span className="text-faint block text-[10px]">Email Address</span>
                  <span className="font-semibold">{worker.email || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Specialties */}
            <div>
              <div className="text-xs font-bold text-content uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-primary" />
                Areas of Expertise
              </div>
              <div className="flex flex-wrap gap-1.5">
                {specialties.map((s: string) => (
                  <span
                    key={s}
                    className="text-xs bg-primary-soft text-primary-strong font-semibold px-2.5 py-1 rounded-xl border border-primary/25"
                  >
                    {interventionIcon(s)} {interventionLabel(s)}
                  </span>
                ))}
              </div>
            </div>

            {/* Assigned Interventions History */}
            <div>
              <div className="text-xs font-bold text-content uppercase tracking-wide mb-2.5 flex items-center justify-between">
                <span>Assigned Interventions</span>
                <span className="bg-subtle text-content text-xs px-2 py-0.5 rounded-full font-bold">
                  {assignedInterventions.length}
                </span>
              </div>

              {assignedInterventions.length === 0 ? (
                <div className="bg-subtle rounded-xl p-4 text-center text-xs text-faint border border-line/60">
                  No active interventions assigned yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {assignedInterventions.map((iv: any) => (
                    <div
                      key={iv.id}
                      className="p-3 bg-subtle rounded-xl border border-line/60 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-content line-clamp-1">{iv.title || iv.alert_id}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            iv.status === 'completed'
                              ? 'bg-primary-soft text-primary-strong'
                              : iv.status === 'in_progress'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-line text-content'
                          }`}
                        >
                          {iv.status?.replace(/_/g, ' ') || 'pending'}
                        </span>
                      </div>
                      <div className="text-muted flex justify-between">
                        <span>{iv.region_name}</span>
                        <span className="font-mono">{iv.scheduled_date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
      </div>
    </SlideOverPanel>
  );
}
