'use client';

import { useState } from 'react';
import { interventionLabel, interventionIcon } from '@/lib/utils';
import { Download, FileText, Users, CheckCircle, Loader2, RefreshCw, Search, Filter, Shield, Briefcase, Eye, BarChart2 } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell
} from 'recharts';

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
  'bg-primary-soft text-primary-strong border border-primary/25',
  'bg-blue-100 text-blue-800 border border-blue-200',
  'bg-purple-100 text-purple-800 border border-purple-200',
  'bg-orange-100 text-orange-800 border border-orange-200',
  'bg-pink-100 text-pink-800 border border-pink-200',
  'bg-yellow-100 text-yellow-800 border border-yellow-200',
  'bg-indigo-100 text-indigo-800 border border-indigo-200',
  'bg-rose-100 text-rose-800 border border-rose-200',
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'interventions'>('overview');

  // Worker filters retained: they still shape the "Extension Worker Caseload" analytics chart below.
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
      <div className="p-4 sm:p-6 space-y-6 bg-subtle min-h-screen">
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
    <div className="min-h-screen bg-subtle space-y-6 p-4 sm:p-6">

      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-surface p-4 rounded-2xl border border-line shadow-sm">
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
          className="flex items-center justify-center gap-2 text-muted hover:text-content bg-subtle hover:bg-line text-xs font-semibold px-3 py-2 rounded-xl transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Telemetry
        </button>
      </div>

      {/* Tabs Bar - Identical to User Management Tab UI */}
      <div className="border-b border-line">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-muted hover:border-line-strong hover:text-content'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            Reports Overview
          </button>
          <button
            onClick={() => setActiveTab('interventions')}
            className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
              activeTab === 'interventions'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-muted hover:border-line-strong hover:text-content'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Intervention Log
          </button>
        </nav>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface p-5 rounded-2xl border border-line shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-primary-soft text-primary-strong rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-content text-xs uppercase tracking-wider">Extension Agents</h3>
          </div>
          <p className="text-3xl font-bold text-content mt-2">{extensionWorkers.length}</p>
          <p className="text-xs text-primary mt-1 font-medium">Registered in system</p>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-line shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-orange-100 text-orange-700 rounded-xl">
              <Briefcase className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-content text-xs uppercase tracking-wider">Active Caseload</h3>
          </div>
          <p className="text-3xl font-bold text-content mt-2">{totalCaseload}</p>
          <p className="text-xs text-muted mt-1 font-medium">Assigned field tasks</p>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-line shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-content text-xs uppercase tracking-wider">Total Interventions</h3>
          </div>
          <p className="text-3xl font-bold text-content mt-2">{interventions.length}</p>
          <p className="text-xs text-muted mt-1 font-medium">Logged in database</p>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-line shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-green-100 text-green-700 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-content text-xs uppercase tracking-wider">Completed Cases</h3>
          </div>
          <p className="text-3xl font-bold text-content mt-2">{completedInterventions}</p>
          <p className="text-xs text-green-600 mt-1 font-medium">Successfully resolved</p>
        </div>
      </div>

      {/* Tab 1: Reports Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-surface rounded-2xl border border-line shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Alert Volume — 6 Weeks</h2>
            <span className="text-xs font-mono font-semibold text-primary bg-primary-soft px-2 py-1 rounded-md">Live Telemetry</span>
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

        <div className="bg-surface rounded-2xl border border-line shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Extension Worker Caseload</h2>
            <span className="text-xs font-semibold text-muted">{workerPerformance.length} Workers Assigned</span>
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

      {/* Tab 3: Database Interventions Log Table */}
      {activeTab === 'interventions' && (
      <div className="bg-surface rounded-2xl border border-line shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <div>
            <h2 className="section-title">Intervention Log</h2>
            <p className="text-xs text-faint mt-0.5">Live database tracking of field intervention activities</p>
          </div>
          <span className="text-xs font-mono font-bold bg-subtle text-content px-2.5 py-1 rounded-lg">
            {interventions.length} records
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted uppercase tracking-wide bg-subtle/80 border-b border-line">
                <th className="px-5 py-3.5 font-semibold">Alert / Title</th>
                <th className="px-5 py-3.5 font-semibold">Region</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 font-semibold">Field Agent</th>
                <th className="px-5 py-3.5 font-semibold hidden md:table-cell">Scheduled</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold hidden lg:table-cell">Notes / Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {interventions.map((iv: any) => (
                <tr key={iv.id} className="hover:bg-subtle/60 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-content text-xs line-clamp-2 max-w-[200px]">
                      {iv.title || iv.alert_id}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-muted font-medium whitespace-nowrap">{iv.region_name}</td>
                  <td className="px-5 py-4">
                    <span className="whitespace-nowrap font-medium text-content">
                      {interventionIcon(iv.type)} {interventionLabel(iv.type)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-content font-semibold whitespace-nowrap">{iv.worker_name}</td>
                  <td className="px-5 py-4 text-muted whitespace-nowrap font-mono text-xs hidden md:table-cell">
                    {iv.scheduled_date || '2026-07-22'}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      iv.status === 'completed' ? 'bg-primary-soft text-primary-strong' :
                      iv.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                      'bg-subtle text-muted'
                    }`}>
                      {iv.status === 'completed' && <CheckCircle className="w-3.5 h-3.5" />}
                      {(iv.status || 'pending').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-muted text-xs max-w-xs hidden lg:table-cell">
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
