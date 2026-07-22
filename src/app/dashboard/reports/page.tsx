'use client';

import { useState } from 'react';
import { interventionLabel, interventionIcon } from '@/lib/utils';
import { Download, FileText, Users, CheckCircle, Loader2, RefreshCw, Search, Filter, Shield, Briefcase, Eye, BarChart2 } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell
} from 'recharts';

import AddWorkerModal from '@/components/AddWorkerModal';
import WorkerProfileModal from './components/WorkerProfileModal';
import { ShimmerTable, ShimmerChart } from '@/components/ui/ShimmerLoader';
import {
  useRegionsQuery,
  useReportSummaryQuery,
  useInterventionsReportQuery,
  useExtensionWorkersReportQuery,
  useExportReportMutation,
  useSpecialtiesQuery,
} from '@/lib/queries/dashboard/dashboard';

const DYNAMIC_PALETTE = [
  '#059669', // Emerald
  '#0284c7', // Sky Blue
  '#7c3aed', // Purple
  '#ea580c', // Orange
  '#db2777', // Pink
  '#ca8a04', // Yellow
  '#2563eb', // Royal Blue
  '#16a34a', // Green
  '#9333ea', // Violet
  '#d97706', // Amber
];

const AVATAR_BG_STYLES = [
  'bg-emerald-100 text-emerald-800 border border-emerald-200',
  'bg-blue-100 text-blue-800 border border-blue-200',
  'bg-purple-100 text-purple-800 border border-purple-200',
  'bg-orange-100 text-orange-800 border border-orange-200',
  'bg-pink-100 text-pink-800 border border-pink-200',
  'bg-yellow-100 text-yellow-800 border border-yellow-200',
  'bg-indigo-100 text-indigo-800 border border-indigo-200',
  'bg-rose-100 text-rose-800 border border-rose-200',
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'directory' | 'interventions'>('overview');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState<any | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');

  const { data: summaryData, isLoading: loadingSummary, refetch: refetchSummary } = useReportSummaryQuery();
  const { data: interventionsData, isLoading: loadingInterventions, refetch: refetchInterventions } = useInterventionsReportQuery();
  const { data: workersData, isLoading: loadingWorkers, refetch: refetchWorkers } = useExtensionWorkersReportQuery();
  const { data: regionsData, isLoading: loadingRegions, refetch: refetchRegions } = useRegionsQuery();
  const { data: specialtiesData } = useSpecialtiesQuery();

  const exportMutation = useExportReportMutation();

  const regions = regionsData || [];
  const interventions = interventionsData || [];
  const extensionWorkers = workersData || [];
  const specialties = specialtiesData || [];
  const alertTrendData = summaryData?.alertTrendData || [];

  const isLoading = loadingSummary || loadingInterventions || loadingWorkers || loadingRegions;

  const handleRefreshAll = () => {
    refetchSummary();
    refetchInterventions();
    refetchWorkers();
    refetchRegions();
  };

  const handleExport = (type: 'pdf' | 'summary' | 'csv') => {
    exportMutation.mutate(
      { type },
      {
        onSuccess: (data) => {
          const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
            JSON.stringify(data, null, 2)
          )}`;
          const downloadAnchor = document.createElement('a');
          downloadAnchor.setAttribute('href', jsonString);
          downloadAnchor.setAttribute(
            'download',
            `agri_report_${type}_${new Date().toISOString().slice(0, 10)}.json`
          );
          document.body.appendChild(downloadAnchor);
          downloadAnchor.click();
          downloadAnchor.remove();
        },
        onError: (err) => {
          alert(`Export failed: ${err.message}`);
        },
      }
    );
  };

  // Filter Extension Workers
  const filteredWorkers = extensionWorkers.filter((worker: any) => {
    const matchesSearch =
      (worker.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (worker.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (worker.phone || '').includes(searchTerm);

    const matchesRegion = !selectedRegion || worker.region_id === selectedRegion || worker.region_name === selectedRegion;

    const workerSpecialties = Array.isArray(worker.specialty) ? worker.specialty : [worker.specialty || 'Agronomy'];
    const matchesSpecialty = !selectedSpecialty || workerSpecialties.includes(selectedSpecialty);

    return matchesSearch && matchesRegion && matchesSpecialty;
  });

  const workerPerformance = filteredWorkers.map((w: any) => ({
    name: (w.name || 'Agent').split(' ')[0],
    cases: w.active_cases || 0,
    region: w.region_name || regions.find((r: any) => r.id === w.region_id)?.name?.split(' ')[0] || '',
  }));

  const totalCaseload = extensionWorkers.reduce((acc: number, curr: any) => acc + (curr.active_cases || 0), 0);
  const completedInterventions = interventions.filter((i: any) => i.status === 'completed').length;

  if (isLoading) {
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
    <div className="min-h-screen bg-stone-50 space-y-6 p-4 sm:p-6">
      {/* Slide-over Side Panel for Add Worker */}
      <AddWorkerModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={() => {
          refetchWorkers();
        }}
        regions={regions}
      />

      {/* Slide-over Side Panel for Worker Profile */}
      <WorkerProfileModal
        worker={selectedWorker}
        interventions={interventions}
        onClose={() => setSelectedWorker(null)}
      />
      
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <button 
            onClick={() => handleExport('pdf')}
            disabled={exportMutation.isPending}
            className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto text-xs font-semibold px-4 py-2.5 rounded-xl"
          >
            {exportMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Export PDF Report
          </button>
          <button 
            onClick={() => handleExport('summary')}
            disabled={exportMutation.isPending}
            className="btn-secondary flex items-center justify-center gap-2 w-full sm:w-auto text-xs font-semibold px-4 py-2.5 rounded-xl"
          >
            {exportMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            Generate Weekly Summary
          </button>
        </div>

        <button
          onClick={handleRefreshAll}
          className="flex items-center justify-center gap-2 text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 text-xs font-semibold px-3 py-2 rounded-xl transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Telemetry
        </button>
      </div>

      {/* Tabs Bar - Identical to User Management Tab UI */}
      <div className="border-b border-stone-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-emerald-500 text-emerald-600 font-bold'
                : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            Reports Overview
          </button>
          <button
            onClick={() => setActiveTab('directory')}
            className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
              activeTab === 'directory'
                ? 'border-emerald-500 text-emerald-600 font-bold'
                : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700'
            }`}
          >
            <Users className="w-4 h-4" />
            Extension Worker Directory
          </button>
          <button
            onClick={() => setActiveTab('interventions')}
            className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
              activeTab === 'interventions'
                ? 'border-emerald-500 text-emerald-600 font-bold'
                : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Intervention Log
          </button>
        </nav>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-stone-700 text-xs uppercase tracking-wider">Extension Agents</h3>
          </div>
          <p className="text-3xl font-bold text-stone-900 mt-2">{extensionWorkers.length}</p>
          <p className="text-xs text-emerald-600 mt-1 font-medium">Registered in system</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-orange-100 text-orange-700 rounded-xl">
              <Briefcase className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-stone-700 text-xs uppercase tracking-wider">Active Caseload</h3>
          </div>
          <p className="text-3xl font-bold text-stone-900 mt-2">{totalCaseload}</p>
          <p className="text-xs text-stone-500 mt-1 font-medium">Assigned field tasks</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-stone-700 text-xs uppercase tracking-wider">Total Interventions</h3>
          </div>
          <p className="text-3xl font-bold text-stone-900 mt-2">{interventions.length}</p>
          <p className="text-xs text-stone-500 mt-1 font-medium">Logged in database</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-green-100 text-green-700 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-stone-700 text-xs uppercase tracking-wider">Completed Cases</h3>
          </div>
          <p className="text-3xl font-bold text-stone-900 mt-2">{completedInterventions}</p>
          <p className="text-xs text-green-600 mt-1 font-medium">Successfully resolved</p>
        </div>
      </div>

      {/* Tab 1: Reports Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Alert Volume — 6 Weeks</h2>
            <span className="text-xs font-mono font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">Live Telemetry</span>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={alertTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
              <XAxis dataKey="week" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="critical" fill="#dc2626" name="Critical" radius={[4, 4, 0, 0]} />
              <Bar dataKey="high" fill="#ea580c" name="High" radius={[4, 4, 0, 0]} />
              <Bar dataKey="medium" fill="#ca8a04" name="Medium" radius={[4, 4, 0, 0]} />
              <Bar dataKey="low" fill="#16a34a" name="Low" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Extension Worker Caseload</h2>
            <span className="text-xs font-semibold text-stone-500">{workerPerformance.length} Workers Assigned</span>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={workerPerformance} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={75} />
              <Tooltip />
              <Bar dataKey="cases" name="Active Cases" radius={[0, 4, 4, 0]}>
                {workerPerformance.map((entry: any, index: number) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={
                      entry.cases >= 5
                        ? '#dc2626'
                        : entry.cases >= 3
                        ? '#ea580c'
                        : DYNAMIC_PALETTE[index % DYNAMIC_PALETTE.length]
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      )}

      {/* Tab 2: Extension Worker Directory */}
      {activeTab === 'directory' && (
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div>
            <h2 className="section-title">Extension Worker Directory</h2>
            <p className="text-xs text-stone-400 mt-0.5">Active agricultural agents registered with role EXTENSION_WORKER</p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search */}
            <div className="relative min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search agent name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>

            {/* Region Filter */}
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-700 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">All Regions</option>
              {regions.map((r: any) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            {/* Specialty Filter */}
            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-700 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">All Specialties</option>
              {(specialties.length > 0
                ? specialties.map((s: any) => s.name)
                : ['Agronomy', 'Soil Science', 'Crop Protection', 'Irrigation & Water', 'Pest Control']
              ).map((spec: string) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>

            <button 
              onClick={() => setIsModalOpen(true)}
              className="btn-primary flex items-center justify-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-xl whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" />
              Add Worker
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-stone-500 uppercase tracking-wide bg-stone-50/80 border-b border-stone-100">
                <th className="px-5 py-3.5 font-semibold">Name & Email</th>
                <th className="px-5 py-3.5 font-semibold">Region</th>
                <th className="px-5 py-3.5 font-semibold">Phone Contact</th>
                <th className="px-5 py-3.5 font-semibold">Active Caseload</th>
                <th className="px-5 py-3.5 font-semibold">Specialties</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredWorkers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-xs text-stone-400">
                    No extension workers match your search filters.
                  </td>
                </tr>
              ) : (
                filteredWorkers.map((worker: any, index: number) => {
                  const regionName = worker.region_name || regions.find((r: any) => r.id === worker.region_id)?.name;
                  const workerSpecialties = Array.isArray(worker.specialty) ? worker.specialty : [worker.specialty || 'Agronomy'];

                  return (
                    <tr key={worker.id} className="hover:bg-stone-50/60 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shadow-sm ${AVATAR_BG_STYLES[index % AVATAR_BG_STYLES.length]}`}>
                            {(worker.name || 'W').split(' ').map((n: string) => n[0]).join('')}
                          </div>
                          <div>
                            <div className="font-semibold text-stone-900">{worker.name}</div>
                            <div className="text-[11px] text-stone-400">{worker.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-stone-700 font-medium">{regionName || 'Unassigned'}</td>
                      <td className="px-5 py-4">
                        <div className="text-stone-700 font-mono text-xs">{worker.phone}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold text-base ${
                            (worker.active_cases || 0) >= 5 ? 'text-orange-600' :
                            (worker.active_cases || 0) >= 3 ? 'text-yellow-600' : 'text-emerald-600'
                          }`}>
                            {worker.active_cases || 0}
                          </span>
                          <div className="w-16 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${
                                (worker.active_cases || 0) >= 5 ? 'bg-orange-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(((worker.active_cases || 0) / 7) * 100, 100)}%` }} 
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1">
                          {workerSpecialties.map((s: string) => (
                            <span key={s} className="text-xs bg-stone-100 font-semibold text-stone-700 px-2 py-0.5 rounded-lg border border-stone-200/60">
                              {interventionIcon(s)} {interventionLabel(s)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedWorker(worker)}
                          className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs rounded-xl transition-colors inline-flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          View Profile
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Tab 3: Database Interventions Log Table */}
      {activeTab === 'interventions' && (
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="section-title">Intervention Log</h2>
            <p className="text-xs text-stone-400 mt-0.5">Live database tracking of field intervention activities</p>
          </div>
          <span className="text-xs font-mono font-bold bg-stone-100 text-stone-700 px-2.5 py-1 rounded-lg">
            {interventions.length} records
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-stone-500 uppercase tracking-wide bg-stone-50/80 border-b border-stone-100">
                <th className="px-5 py-3.5 font-semibold">Alert / Title</th>
                <th className="px-5 py-3.5 font-semibold">Region</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 font-semibold">Field Agent</th>
                <th className="px-5 py-3.5 font-semibold hidden md:table-cell">Scheduled</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold hidden lg:table-cell">Notes / Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {interventions.map((iv: any) => (
                <tr key={iv.id} className="hover:bg-stone-50/60 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-stone-900 text-xs line-clamp-2 max-w-[200px]">
                      {iv.title || iv.alert_id}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-stone-600 font-medium whitespace-nowrap">{iv.region_name}</td>
                  <td className="px-5 py-4">
                    <span className="whitespace-nowrap font-medium text-stone-700">
                      {interventionIcon(iv.type)} {interventionLabel(iv.type)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-stone-700 font-semibold whitespace-nowrap">{iv.worker_name}</td>
                  <td className="px-5 py-4 text-stone-500 whitespace-nowrap font-mono text-xs hidden md:table-cell">
                    {iv.scheduled_date || '2026-07-22'}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      iv.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                      iv.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                      'bg-stone-100 text-stone-600'
                    }`}>
                      {iv.status === 'completed' && <CheckCircle className="w-3.5 h-3.5" />}
                      {(iv.status || 'pending').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-stone-500 text-xs max-w-xs hidden lg:table-cell">
                    {iv.outcome || iv.notes || 'Routine intervention check'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
}
