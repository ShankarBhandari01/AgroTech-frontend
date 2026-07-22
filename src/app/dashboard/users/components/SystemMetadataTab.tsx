"use client";

import React, { useState } from "react";
import { 
  MapPin, Stethoscope, Building2, Plus, Edit2, Trash2, Globe2, Users, 
  Layers, CheckCircle2, Search, Filter, ShieldCheck, Sparkles, Map, AlertCircle, X, Save,
  ChevronLeft, ChevronRight, Check
} from "lucide-react";
import { 
  useRegionsQuery, useSpecialtiesQuery, useUsersQuery,
  useCreateRegionMutation, useUpdateRegionMutation, useDeleteRegionMutation,
  useCreateSpecialtyMutation, useUpdateSpecialtyMutation, useDeleteSpecialtyMutation
} from "@/lib/queries/dashboard/dashboard";
import { useConfirm } from "@/components/dialog-box/ConfirmDialogProvider";

export function SystemMetadataTab() {
  const [subTab, setSubTab] = useState<'regions' | 'specialties' | 'office'>('regions');
  const [search, setSearch] = useState('');
  const [regionPage, setRegionPage] = useState(1);
  const [specialtyPage, setSpecialtyPage] = useState(1);
  const [deptPage, setDeptPage] = useState(1);

  // Queries
  const { data: regions = [], isLoading: isLoadingRegions } = useRegionsQuery();
  const { data: specialties = [], isLoading: isLoadingSpecialties } = useSpecialtiesQuery();
  const { data: usersData } = useUsersQuery('all', 1, 100);
  const users = usersData?.data || [];

  // Mutations
  const createRegion = useCreateRegionMutation();
  const updateRegion = useUpdateRegionMutation();
  const deleteRegion = useDeleteRegionMutation();

  const createSpecialty = useCreateSpecialtyMutation();
  const updateSpecialty = useUpdateSpecialtyMutation();
  const deleteSpecialty = useDeleteSpecialtyMutation();

  const { confirm } = useConfirm();

  // Region Modal State
  const [isRegionModalOpen, setIsRegionModalOpen] = useState(false);
  const [editingRegion, setEditingRegion] = useState<any>(null);
  const [regionForm, setRegionForm] = useState({
    name: '', district: '', latitude: '9.0765', longitude: '7.3986', areaHectares: '15000', farmersCount: '120'
  });

  // Specialty Modal State
  const [isSpecialtyModalOpen, setIsSpecialtyModalOpen] = useState(false);
  const [editingSpecialty, setEditingSpecialty] = useState<any>(null);
  const [specialtyForm, setSpecialtyForm] = useState({ name: '', description: '' });

  // Office Department Modal State
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [deptList, setDeptList] = useState([
    { id: '1', name: 'Field Operations & Extension', designationCount: 4, staffCount: 12, description: 'Manages agricultural extension field agents and farmer outreach.' },
    { id: '2', name: 'Agronomy & Research', designationCount: 3, staffCount: 8, description: 'Conducts soil science, crop health, and yield research.' },
    { id: '3', name: 'Risk & Disaster Management', designationCount: 2, staffCount: 5, description: 'Monitors drought, flooding, pest outbreaks, and climate alerts.' },
    { id: '4', name: 'IT & Data Analytics', designationCount: 5, staffCount: 9, description: 'Maintains platform infrastructure, ML pipelines, and GIS map layers.' },
  ]);
  const [editingDept, setEditingDept] = useState<any>(null);
  const [deptForm, setDeptForm] = useState({ name: '', description: '' });

  // Inline Card Editing States
  const [inlineEditingRegionId, setInlineEditingRegionId] = useState<string | null>(null);
  const [inlineRegionData, setInlineRegionData] = useState<any>({});

  const [inlineEditingSpecialtyId, setInlineEditingSpecialtyId] = useState<string | null>(null);
  const [inlineSpecialtyData, setInlineSpecialtyData] = useState<any>({});

  const [inlineEditingDeptId, setInlineEditingDeptId] = useState<string | null>(null);
  const [inlineDeptData, setInlineDeptData] = useState<any>({});

  const handleStartInlineRegionEdit = (reg: any) => {
    setInlineEditingRegionId(reg.id);
    setInlineRegionData({
      name: reg.name || '',
      district: reg.district || reg.name || '',
      areaHectares: (reg.area_hectares || reg.areaHectares || 15000).toString(),
      farmersCount: (reg.farmers_count || reg.farmersCount || 120).toString(),
      latitude: (reg.coordinates?.lat || reg.latitude || '9.0765').toString(),
      longitude: (reg.coordinates?.lng || reg.longitude || '7.3986').toString(),
    });
  };

  const handleSaveInlineRegion = async (id: string) => {
    try {
      await updateRegion.mutateAsync({ id, data: inlineRegionData });
      setInlineEditingRegionId(null);
    } catch (err) {
      console.error("Failed to update region inline", err);
    }
  };

  const handleStartInlineSpecialtyEdit = (spec: any) => {
    setInlineEditingSpecialtyId(spec.id);
    setInlineSpecialtyData({
      name: spec.name || '',
      description: spec.description || '',
    });
  };

  const handleSaveInlineSpecialty = async (id: string) => {
    try {
      await updateSpecialty.mutateAsync({ id, data: inlineSpecialtyData });
      setInlineEditingSpecialtyId(null);
    } catch (err) {
      console.error("Failed to update specialty inline", err);
    }
  };

  const handleStartInlineDeptEdit = (dept: any) => {
    setInlineEditingDeptId(dept.id);
    setInlineDeptData({
      name: dept.name || '',
      description: dept.description || '',
    });
  };

  const handleSaveInlineDept = (id: string) => {
    setDeptList(prev => prev.map(d => d.id === id ? { ...d, name: inlineDeptData.name, description: inlineDeptData.description } : d));
    setInlineEditingDeptId(null);
  };

  // Region Actions
  const handleOpenRegionModal = (reg?: any) => {
    if (reg) {
      setEditingRegion(reg);
      setRegionForm({
        name: reg.name || '',
        district: reg.district || '',
        latitude: reg.coordinates?.lat || reg.latitude || '9.0765',
        longitude: reg.coordinates?.lng || reg.longitude || '7.3986',
        areaHectares: (reg.area_hectares || reg.areaHectares || 15000).toString(),
        farmersCount: (reg.farmers_count || reg.farmersCount || 120).toString(),
      });
    } else {
      setEditingRegion(null);
      setRegionForm({ name: '', district: '', latitude: '9.0765', longitude: '7.3986', areaHectares: '15000', farmersCount: '120' });
    }
    setIsRegionModalOpen(true);
  };

  const handleSaveRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regionForm.name.trim()) return;
    try {
      if (editingRegion) {
        await updateRegion.mutateAsync({ id: editingRegion.id, data: regionForm });
      } else {
        await createRegion.mutateAsync(regionForm);
      }
      setIsRegionModalOpen(false);
    } catch (err) {
      console.error("Failed to save region", err);
    }
  };

  const handleDeleteRegion = async (reg: any) => {
    const isConfirmed = await confirm({
      title: `Delete Region "${reg.name}"?`,
      description: `Are you sure you want to delete ${reg.name}? Farmers and extension agents linked to this region may become unassigned.`,
      confirmText: 'Delete Region',
      danger: true,
    });
    if (isConfirmed) {
      try {
        await deleteRegion.mutateAsync(reg.id);
      } catch (err) {
        console.error("Failed to delete region", err);
      }
    }
  };

  // Specialty Actions
  const handleOpenSpecialtyModal = (spec?: any) => {
    if (spec) {
      setEditingSpecialty(spec);
      setSpecialtyForm({ name: spec.name || '', description: spec.description || '' });
    } else {
      setEditingSpecialty(null);
      setSpecialtyForm({ name: '', description: '' });
    }
    setIsSpecialtyModalOpen(true);
  };

  const handleSaveSpecialty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specialtyForm.name.trim()) return;
    try {
      if (editingSpecialty) {
        await updateSpecialty.mutateAsync({ id: editingSpecialty.id, data: specialtyForm });
      } else {
        await createSpecialty.mutateAsync(specialtyForm);
      }
      setIsSpecialtyModalOpen(false);
    } catch (err) {
      console.error("Failed to save specialty", err);
    }
  };

  const handleDeleteSpecialty = async (spec: any) => {
    const isConfirmed = await confirm({
      title: `Delete Specialty "${spec.name}"?`,
      description: `Are you sure you want to delete ${spec.name}? Extension agents with this specialty will be updated.`,
      confirmText: 'Delete Specialty',
      danger: true,
    });
    if (isConfirmed) {
      try {
        await deleteSpecialty.mutateAsync(spec.id);
      } catch (err) {
        console.error("Failed to delete specialty", err);
      }
    }
  };

  // Department Actions
  const handleOpenDeptModal = (dept?: any) => {
    if (dept) {
      setEditingDept(dept);
      setDeptForm({ name: dept.name || '', description: dept.description || '' });
    } else {
      setEditingDept(null);
      setDeptForm({ name: '', description: '' });
    }
    setIsDeptModalOpen(true);
  };

  const handleSaveDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.name.trim()) return;
    if (editingDept) {
      setDeptList(prev => prev.map(d => d.id === editingDept.id ? { ...d, name: deptForm.name, description: deptForm.description } : d));
    } else {
      setDeptList(prev => [...prev, { id: Date.now().toString(), name: deptForm.name, designationCount: 1, staffCount: 0, description: deptForm.description }]);
    }
    setIsDeptModalOpen(false);
  };

  const handleDeleteDept = async (dept: any) => {
    const isConfirmed = await confirm({
      title: `Delete Department "${dept.name}"?`,
      description: `Are you sure you want to delete department ${dept.name}?`,
      confirmText: 'Delete Department',
      danger: true,
    });
    if (isConfirmed) {
      setDeptList(prev => prev.filter(d => d.id !== dept.id));
    }
  };

  // Filtered data
  const filteredRegions = regions.filter((r: any) => 
    r.name?.toLowerCase().includes(search.toLowerCase()) || r.district?.toLowerCase().includes(search.toLowerCase())
  );
  const filteredSpecialties = specialties.filter((s: any) => 
    s.name?.toLowerCase().includes(search.toLowerCase()) || s.description?.toLowerCase().includes(search.toLowerCase())
  );
  const filteredDepts = deptList.filter(d => 
    d.name.toLowerCase().includes(search.toLowerCase()) || d.description.toLowerCase().includes(search.toLowerCase())
  );

  // Pagination Math
  const itemsPerPage = 6;
  const totalRegionPages = Math.ceil(filteredRegions.length / itemsPerPage) || 1;
  const paginatedRegions = filteredRegions.slice((regionPage - 1) * itemsPerPage, regionPage * itemsPerPage);

  const totalSpecialtyPages = Math.ceil(filteredSpecialties.length / itemsPerPage) || 1;
  const paginatedSpecialties = filteredSpecialties.slice((specialtyPage - 1) * itemsPerPage, specialtyPage * itemsPerPage);

  const totalDeptPages = Math.ceil(filteredDepts.length / itemsPerPage) || 1;
  const paginatedDepts = filteredDepts.slice((deptPage - 1) * itemsPerPage, deptPage * itemsPerPage);

  return (
    <div className="space-y-6">
      {/* Sub Tab Navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex items-center gap-2 bg-stone-100 p-1 rounded-xl">
          <button
            onClick={() => setSubTab('regions')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'regions' 
                ? 'bg-white text-emerald-800 shadow-sm' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <MapPin className="w-4 h-4 text-emerald-600" />
            Regions ({regions.length})
          </button>
          <button
            onClick={() => setSubTab('specialties')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'specialties' 
                ? 'bg-white text-emerald-800 shadow-sm' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Stethoscope className="w-4 h-4 text-emerald-600" />
            Agent Specialties ({specialties.length})
          </button>
          <button
            onClick={() => setSubTab('office')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'office' 
                ? 'bg-white text-emerald-800 shadow-sm' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Building2 className="w-4 h-4 text-emerald-600" />
            Office Departments ({deptList.length})
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              type="text"
              placeholder={`Search ${subTab}...`}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          {subTab === 'regions' && (
            <button
              onClick={() => handleOpenRegionModal()}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Region
            </button>
          )}
          {subTab === 'specialties' && (
            <button
              onClick={() => handleOpenSpecialtyModal()}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Specialty
            </button>
          )}
          {subTab === 'office' && (
            <button
              onClick={() => handleOpenDeptModal()}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Department
            </button>
          )}
        </div>
      </div>

      {/* REGIONS TAB CONTENT */}
      {subTab === 'regions' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {isLoadingRegions ? (
              <div className="col-span-full py-12 text-center text-stone-500 font-medium">Loading registered regions...</div>
            ) : filteredRegions.length === 0 ? (
              <div className="col-span-full py-12 text-center text-stone-500 font-medium bg-white rounded-2xl border border-stone-200">No regions found. Click "+ Add Region" to create one.</div>
            ) : (
              paginatedRegions.map((reg: any) => {
                const assignedWorkersCount = users.filter((u: any) => 
                  u.extensionWorker?.regionId === reg.id || 
                  u.extensionWorker?.region === reg.name || 
                  u.extensionWorker?.region?.id === reg.id
                ).length;

                const isEditing = inlineEditingRegionId === reg.id;

                if (isEditing) {
                  return (
                    <div key={reg.id} className="bg-emerald-50/60 p-5 rounded-2xl border-2 border-emerald-500 shadow-md space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 space-y-2">
                          <input 
                            type="text" 
                            value={inlineRegionData.name || ''} 
                            onChange={(e) => setInlineRegionData({ ...inlineRegionData, name: e.target.value })}
                            placeholder="Region Name"
                            className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                          <input 
                            type="text" 
                            value={inlineRegionData.district || ''} 
                            onChange={(e) => setInlineRegionData({ ...inlineRegionData, district: e.target.value })}
                            placeholder="District / State"
                            className="w-full px-3 py-1 bg-white border border-emerald-300 rounded-lg text-xs font-medium text-stone-700 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={() => handleSaveInlineRegion(reg.id)} 
                            className="p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 shadow-sm transition-all"
                            title="Save Changes"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setInlineEditingRegionId(null)} 
                            className="p-2 bg-white text-stone-600 border border-stone-200 rounded-lg hover:bg-stone-100 transition-all"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-200/60">
                        <div>
                          <label className="text-[10px] font-bold text-emerald-800 uppercase">Area (ha)</label>
                          <input 
                            type="number" 
                            value={inlineRegionData.areaHectares || ''} 
                            onChange={(e) => setInlineRegionData({ ...inlineRegionData, areaHectares: e.target.value })}
                            className="w-full px-2.5 py-1 bg-white border border-emerald-300 rounded-md text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-emerald-800 uppercase">Active Farmers</label>
                          <input 
                            type="number" 
                            value={inlineRegionData.farmersCount || ''} 
                            onChange={(e) => setInlineRegionData({ ...inlineRegionData, farmersCount: e.target.value })}
                            className="w-full px-2.5 py-1 bg-white border border-emerald-300 rounded-md text-xs font-bold"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="text-[10px] font-bold text-emerald-800 uppercase">Latitude</label>
                          <input 
                            type="text" 
                            value={inlineRegionData.latitude || ''} 
                            onChange={(e) => setInlineRegionData({ ...inlineRegionData, latitude: e.target.value })}
                            className="w-full px-2 py-1 bg-white border border-emerald-300 rounded-md text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-emerald-800 uppercase">Longitude</label>
                          <input 
                            type="text" 
                            value={inlineRegionData.longitude || ''} 
                            onChange={(e) => setInlineRegionData({ ...inlineRegionData, longitude: e.target.value })}
                            className="w-full px-2 py-1 bg-white border border-emerald-300 rounded-md text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={reg.id} className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm hover:border-emerald-300 transition-all group">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-emerald-50 rounded-xl group-hover:scale-105 transition-transform">
                          <Globe2 className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-stone-900 text-base">{reg.name}</h3>
                          <p className="text-xs font-medium text-stone-500">{reg.district || reg.name} District</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleStartInlineRegionEdit(reg)} className="p-1.5 text-stone-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Inline Edit">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDeleteRegion(reg)} className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Delete Region">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-stone-100">
                      <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Area Hectares</p>
                        <p className="text-sm font-bold text-stone-800 mt-0.5">{(reg.area_hectares || reg.areaHectares || 0).toLocaleString()} ha</p>
                      </div>
                      <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Active Farmers</p>
                        <p className="text-sm font-bold text-stone-800 mt-0.5">{(reg.farmers_count || reg.farmersCount || 0).toLocaleString()}</p>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 flex items-center justify-between text-xs text-stone-500 font-medium">
                      <span className="flex items-center gap-1.5 text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-md">
                        <Users className="w-3.5 h-3.5" />
                        {assignedWorkersCount} Extension Agents
                      </span>
                      <span className="font-mono text-[11px] text-stone-400">
                        {reg.coordinates?.lat || reg.latitude}, {reg.coordinates?.lng || reg.longitude}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Region Pagination Controls */}
          {filteredRegions.length > 0 && (
            <div className="flex items-center justify-between bg-white px-5 py-3 rounded-2xl border border-stone-200 shadow-sm">
              <p className="text-xs font-medium text-stone-600">
                Showing <span className="font-bold text-stone-900">{(regionPage - 1) * itemsPerPage + 1}</span> to{" "}
                <span className="font-bold text-stone-900">{Math.min(regionPage * itemsPerPage, filteredRegions.length)}</span> of{" "}
                <span className="font-bold text-stone-900">{filteredRegions.length}</span> regions
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setRegionPage((p) => Math.max(1, p - 1))}
                  disabled={regionPage === 1}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalRegionPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setRegionPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                      regionPage === p
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setRegionPage((p) => Math.min(totalRegionPages, p + 1))}
                  disabled={regionPage >= totalRegionPages}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SPECIALTIES TAB CONTENT */}
      {subTab === 'specialties' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {isLoadingSpecialties ? (
              <div className="col-span-full py-12 text-center text-stone-500 font-medium">Loading specialties...</div>
            ) : filteredSpecialties.length === 0 ? (
              <div className="col-span-full py-12 text-center text-stone-500 font-medium bg-white rounded-2xl border border-stone-200">No specialties found. Click "+ Add Specialty" to create one.</div>
            ) : (
              paginatedSpecialties.map((spec: any) => {
                const isEditing = inlineEditingSpecialtyId === spec.id;

                if (isEditing) {
                  return (
                    <div key={spec.id} className="bg-emerald-50/60 p-5 rounded-2xl border-2 border-emerald-500 shadow-md space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <input 
                          type="text" 
                          value={inlineSpecialtyData.name || ''} 
                          onChange={(e) => setInlineSpecialtyData({ ...inlineSpecialtyData, name: e.target.value })}
                          placeholder="Specialty Name"
                          className="flex-1 px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={() => handleSaveInlineSpecialty(spec.id)} 
                            className="p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 shadow-sm transition-all"
                            title="Save Changes"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setInlineEditingSpecialtyId(null)} 
                            className="p-2 bg-white text-stone-600 border border-stone-200 rounded-lg hover:bg-stone-100 transition-all"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <textarea 
                        rows={2}
                        value={inlineSpecialtyData.description || ''} 
                        onChange={(e) => setInlineSpecialtyData({ ...inlineSpecialtyData, description: e.target.value })}
                        placeholder="Description"
                        className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-medium text-stone-700 focus:outline-none"
                      />
                    </div>
                  );
                }

                return (
                  <div key={spec.id} className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm hover:border-emerald-300 transition-all group">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-emerald-50 rounded-xl group-hover:scale-105 transition-transform">
                          <Stethoscope className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-stone-900 text-base">{spec.name}</h3>
                          <p className="text-xs font-medium text-stone-500 line-clamp-2">{spec.description || 'Agricultural field domain expertise'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleStartInlineSpecialtyEdit(spec)} className="p-1.5 text-stone-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Inline Edit">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDeleteSpecialty(spec)} className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Delete Specialty">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-md font-semibold border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Active Field Domain
                      </span>
                      <span className="text-stone-400 font-mono text-[11px]">ID: {spec.id.substring(0, 8)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Specialty Pagination Controls */}
          {filteredSpecialties.length > 0 && (
            <div className="flex items-center justify-between bg-white px-5 py-3 rounded-2xl border border-stone-200 shadow-sm">
              <p className="text-xs font-medium text-stone-600">
                Showing <span className="font-bold text-stone-900">{(specialtyPage - 1) * itemsPerPage + 1}</span> to{" "}
                <span className="font-bold text-stone-900">{Math.min(specialtyPage * itemsPerPage, filteredSpecialties.length)}</span> of{" "}
                <span className="font-bold text-stone-900">{filteredSpecialties.length}</span> specialties
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSpecialtyPage((p) => Math.max(1, p - 1))}
                  disabled={specialtyPage === 1}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalSpecialtyPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setSpecialtyPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                      specialtyPage === p
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setSpecialtyPage((p) => Math.min(totalSpecialtyPages, p + 1))}
                  disabled={specialtyPage >= totalSpecialtyPages}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* OFFICE DEPARTMENTS TAB CONTENT */}
      {subTab === 'office' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {paginatedDepts.map((dept) => {
              const departmentStaffCount = users.filter((u: any) => 
                u.officeProfile?.department?.toLowerCase() === dept.name.toLowerCase() ||
                u.roles?.some((r: any) => (typeof r === 'string' ? r : r.role?.name) === 'OFFICE_USER')
              ).length;

              const isEditing = inlineEditingDeptId === dept.id;

              if (isEditing) {
                return (
                  <div key={dept.id} className="bg-emerald-50/60 p-5 rounded-2xl border-2 border-emerald-500 shadow-md space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <input 
                        type="text" 
                        value={inlineDeptData.name || ''} 
                        onChange={(e) => setInlineDeptData({ ...inlineDeptData, name: e.target.value })}
                        placeholder="Department Name"
                        className="flex-1 px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <div className="flex items-center gap-1.5">
                        <button 
                          onClick={() => handleSaveInlineDept(dept.id)} 
                          className="p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 shadow-sm transition-all"
                          title="Save Changes"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setInlineEditingDeptId(null)} 
                          className="p-2 bg-white text-stone-600 border border-stone-200 rounded-lg hover:bg-stone-100 transition-all"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <input 
                      type="text" 
                      value={inlineDeptData.description || ''} 
                      onChange={(e) => setInlineDeptData({ ...inlineDeptData, description: e.target.value })}
                      placeholder="Description"
                      className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-medium text-stone-700 focus:outline-none"
                    />
                  </div>
                );
              }

              return (
                <div key={dept.id} className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm hover:border-emerald-300 transition-all group">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-emerald-50 rounded-xl group-hover:scale-105 transition-transform">
                        <Building2 className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-stone-900 text-base">{dept.name}</h3>
                        <p className="text-xs font-medium text-stone-500">{dept.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handleStartInlineDeptEdit(dept)} className="p-1.5 text-stone-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Inline Edit">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteDept(dept)} className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Delete Department">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-stone-100">
                    <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                      <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Designations</p>
                      <p className="text-sm font-bold text-stone-800 mt-0.5">{dept.designationCount} Active Roles</p>
                    </div>
                    <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                      <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Assigned Staff</p>
                      <p className="text-sm font-bold text-stone-800 mt-0.5">{departmentStaffCount || dept.staffCount} Members</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Department Pagination Controls */}
          {filteredDepts.length > 0 && (
            <div className="flex items-center justify-between bg-white px-5 py-3 rounded-2xl border border-stone-200 shadow-sm">
              <p className="text-xs font-medium text-stone-600">
                Showing <span className="font-bold text-stone-900">{(deptPage - 1) * itemsPerPage + 1}</span> to{" "}
                <span className="font-bold text-stone-900">{Math.min(deptPage * itemsPerPage, filteredDepts.length)}</span> of{" "}
                <span className="font-bold text-stone-900">{filteredDepts.length}</span> departments
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setDeptPage((p) => Math.max(1, p - 1))}
                  disabled={deptPage === 1}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalDeptPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setDeptPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                      deptPage === p
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setDeptPage((p) => Math.min(totalDeptPages, p + 1))}
                  disabled={deptPage >= totalDeptPages}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* REGION MODAL */}
      {isRegionModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-100 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <MapPin className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-bold text-stone-900 text-lg">
                  {editingRegion ? "Edit Region" : "Add New Region"}
                </h3>
              </div>
              <button onClick={() => setIsRegionModalOpen(false)} className="text-stone-400 hover:text-stone-600 p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRegion} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Region Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kano Central"
                  value={regionForm.name}
                  onChange={e => setRegionForm({ ...regionForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">District / LGA *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dala / Municipal"
                  value={regionForm.district}
                  onChange={e => setRegionForm({ ...regionForm, district: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Latitude</label>
                  <input
                    type="text"
                    value={regionForm.latitude}
                    onChange={e => setRegionForm({ ...regionForm, latitude: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Longitude</label>
                  <input
                    type="text"
                    value={regionForm.longitude}
                    onChange={e => setRegionForm({ ...regionForm, longitude: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Area (Hectares)</label>
                  <input
                    type="number"
                    value={regionForm.areaHectares}
                    onChange={e => setRegionForm({ ...regionForm, areaHectares: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Farmers Count</label>
                  <input
                    type="number"
                    value={regionForm.farmersCount}
                    onChange={e => setRegionForm({ ...regionForm, farmersCount: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone-100">
                <button type="button" onClick={() => setIsRegionModalOpen(false)} className="px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={createRegion.isPending || updateRegion.isPending} className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shadow-sm">
                  <Save className="w-4 h-4" />
                  Save Region
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SPECIALTY MODAL */}
      {isSpecialtyModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-100 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <Stethoscope className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-bold text-stone-900 text-lg">
                  {editingSpecialty ? "Edit Specialty" : "Add New Specialty"}
                </h3>
              </div>
              <button onClick={() => setIsSpecialtyModalOpen(false)} className="text-stone-400 hover:text-stone-600 p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSpecialty} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Specialty Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pest Control & IPM"
                  value={specialtyForm.name}
                  onChange={e => setSpecialtyForm({ ...specialtyForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe field domain scope and skills..."
                  value={specialtyForm.description}
                  onChange={e => setSpecialtyForm({ ...specialtyForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone-100">
                <button type="button" onClick={() => setIsSpecialtyModalOpen(false)} className="px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={createSpecialty.isPending || updateSpecialty.isPending} className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shadow-sm">
                  <Save className="w-4 h-4" />
                  Save Specialty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OFFICE DEPT MODAL */}
      {isDeptModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-100 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <Building2 className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-bold text-stone-900 text-lg">
                  {editingDept ? "Edit Department" : "Add Office Department"}
                </h3>
              </div>
              <button onClick={() => setIsDeptModalOpen(false)} className="text-stone-400 hover:text-stone-600 p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDept} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Department Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Risk & Advisory"
                  value={deptForm.name}
                  onChange={e => setDeptForm({ ...deptForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe department responsibilities..."
                  value={deptForm.description}
                  onChange={e => setDeptForm({ ...deptForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone-100">
                <button type="button" onClick={() => setIsDeptModalOpen(false)} className="px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shadow-sm">
                  <Save className="w-4 h-4" />
                  Save Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
