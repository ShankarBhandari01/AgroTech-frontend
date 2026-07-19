'use client';

import { interventions, alerts, extensionWorkers } from '@/lib/data';
import { useDashboardStats } from '@/lib/queries';
import { interventionLabel, interventionIcon, formatDate } from '@/lib/utils';
import { Download, FileText, Users, TrendingUp, CheckCircle } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend
} from 'recharts';
import { useState } from 'react';

import AddWorkerModal from '@/components/AddWorkerModal';

import { useRegionsQuery } from '@/lib/queries/dashboard/dashboard';
import { ShimmerTable, ShimmerChart } from '@/components/ui/ShimmerLoader';

export default function ReportsPage() {
  const dashboardStats = useDashboardStats();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data: regionsData, isLoading: loadingRegions } = useRegionsQuery();
  const regions = regionsData || [];

  const workerPerformance = extensionWorkers.map(w => ({
    name: w.name.split(' ')[0],
    cases: w.active_cases,
    region: regions.find(r => r.id === w.region_id)?.name?.split(' ')[0] ?? '',
  }));

  if (dashboardStats.isLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-6 bg-stone-50 min-h-screen">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <ShimmerChart />
          <ShimmerChart />
        </div>
        <ShimmerTable />
        <ShimmerTable />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <AddWorkerModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={() => {
          alert('Worker added successfully! (In a real app, we would refetch the workers list here.)');
        }}
        regions={regions}
      />
      
      <div className="p-4 sm:p-6 space-y-6">
        {/* Action bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto">
            <Download className="w-4 h-4" />
            Export PDF Report
          </button>
          <button className="btn-secondary flex items-center justify-center gap-2 w-full sm:w-auto">
            <FileText className="w-4 h-4" />
            Generate Weekly Summary
          </button>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4 sm:p-5">
            <h2 className="section-title mb-4">Alert Volume — 6 Weeks</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={dashboardStats.data?.alertTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="critical" fill="#dc2626" name="Critical" />
                <Bar dataKey="high" fill="#ea580c" name="High" />
                <Bar dataKey="medium" fill="#ca8a04" name="Medium" />
                <Bar dataKey="low" fill="#16a34a" name="Low" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4 sm:p-5">
            <h2 className="section-title mb-4">Extension Worker Caseload</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={workerPerformance} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={65} />
                <Tooltip />
                <Bar dataKey="cases" fill="#265929" name="Active Cases" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Intervention Log */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm">
          <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between">
            <h2 className="section-title">Intervention Log</h2>
            <span className="text-sm text-stone-400">{interventions.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-stone-500 uppercase tracking-wide bg-stone-50">
                  <th className="px-5 py-3 font-semibold">Alert</th>
                  <th className="px-5 py-3 font-semibold">Region</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Worker</th>
                  <th className="px-5 py-3 font-semibold hidden md:table-cell">Scheduled</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold hidden lg:table-cell">Notes / Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {interventions.map(iv => {
                  const alert = alerts.find(a => a.id === iv.alert_id);
                  return (
                    <tr key={iv.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-medium text-stone-800 text-xs line-clamp-2 max-w-[200px]">
                          {alert?.title ?? iv.alert_id}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-stone-600 whitespace-nowrap">{iv.region_name}</td>
                      <td className="px-5 py-4">
                        <span className="whitespace-nowrap">{interventionIcon(iv.type)} {interventionLabel(iv.type)}</span>
                      </td>
                      <td className="px-5 py-4 text-stone-600 whitespace-nowrap">{iv.worker_name}</td>
                      <td className="px-5 py-4 text-stone-500 whitespace-nowrap font-mono text-xs hidden md:table-cell">{iv.scheduled_date}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${iv.status === 'completed' ? 'bg-green-100 text-green-700' :
                          iv.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                            'bg-stone-100 text-stone-600'
                          }`}>
                          {iv.status === 'completed' && <CheckCircle className="w-3 h-3" />}
                          {iv.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-stone-500 text-xs max-w-xs hidden lg:table-cell">
                        {iv.outcome ?? iv.notes}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Extension Workers Table */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm">
          <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between">
            <h2 className="section-title">Extension Worker Directory</h2>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="btn-primary flex items-center gap-2 text-xs"
            >
              <Users className="w-3.5 h-3.5" />
              Add Worker
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-stone-500 uppercase tracking-wide bg-stone-50">
                  <th className="px-5 py-3 font-semibold">Name</th>
                  <th className="px-5 py-3 font-semibold">Region</th>
                  <th className="px-5 py-3 font-semibold">Contact</th>
                  <th className="px-5 py-3 font-semibold">Active Cases</th>
                  <th className="px-5 py-3 font-semibold">Specialties</th>
                  <th className="px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {extensionWorkers.map(worker => {
                  const region = regions.find(r => r.id === worker.region_id);
                  return (
                    <tr key={worker.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-forest-100 text-forest-700 rounded-full flex items-center justify-center text-xs font-bold">
                            {worker.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div className="font-medium text-stone-800">{worker.name}</div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-stone-600">{region?.name}</td>
                      <td className="px-5 py-4">
                        <div className="text-stone-600 text-xs">{worker.phone}</div>
                        <div className="text-stone-400 text-xs">{worker.email}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold text-lg ${worker.active_cases >= 5 ? 'text-orange-600' : worker.active_cases >= 3 ? 'text-yellow-600' : 'text-green-600'}`}>
                            {worker.active_cases}
                          </span>
                          <div className="w-16 h-1.5 bg-stone-100 rounded-full">
                            <div className={`h-full rounded-full ${worker.active_cases >= 5 ? 'bg-orange-500' : 'bg-green-500'}`}
                              style={{ width: `${Math.min(worker.active_cases / 7 * 100, 100)}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1">
                          {worker.specialty.map(s => (
                            <span key={s} className="text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
                              {interventionIcon(s)} {interventionLabel(s)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button className="text-xs text-forest-600 hover:text-forest-800 font-medium">View</button>
                          <button className="text-xs text-stone-400 hover:text-stone-600 font-medium">Assign</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
