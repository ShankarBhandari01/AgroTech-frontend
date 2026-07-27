import React, { useState, useEffect } from 'react';
import { X, User, Mail, Phone, MapPin, Calendar, Shield, Activity, PowerOff, ShieldOff, Trash2, Edit2, CheckCircle2, XCircle, ChevronRight, Hash, Building2, Key, Loader2, Info, Check } from 'lucide-react';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { useRBAC } from '@/lib/core/useRBAC';
import { motion, AnimatePresence } from 'framer-motion';
import { useTenantsQuery, useUserActivityQuery, useRegionsQuery, useSpecialtiesQuery } from '@/lib/queries/dashboard/dashboard';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  roles?: any[];
  onUpdateUser?: (data: any) => Promise<void>;
  onEdit: () => void;
  onToggleStatus: () => void;
  onRevokeSession: () => void;
  onDelete: () => void;
  hasActiveSession: boolean;
  isOnline: boolean;
}

export function UserProfileModal({
  isOpen,
  onClose,
  user,
  roles = [],
  onUpdateUser,
  onEdit,
  onToggleStatus,
  onRevokeSession,
  onDelete,
  hasActiveSession,
  isOnline
}: UserProfileModalProps) {
  const { hasPermission } = useRBAC();
  const { data: tenants = [], isLoading: isLoadingTenants } = useTenantsQuery();
  const { data: userActivities = [], isLoading: isLoadingActivity } = useUserActivityQuery(user?.id);
  const { data: regions = [] } = useRegionsQuery();
  const { data: specialties = [] } = useSpecialtiesQuery();

  const [isEditingRoles, setIsEditingRoles] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [isUpdatingRoles, setIsUpdatingRoles] = useState(false);

  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const handleBackdropClick = () => {
    if (!isEditingProfile) {
      onClose();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isEditingProfile) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isEditingProfile]);
  const [editingSection, setEditingSection] = useState<'basic' | 'farmer' | 'extension' | 'office' | 'tenant' | null>(null);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileFormData, setProfileFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '', address: '', tenantId: '',
    // Farmer fields
    farmSize: '', crops: '', lga: '', state: '', educationLevel: '', gender: '', landTenure: '', incomeBand: '',
    nin: '', dateOfBirth: '', householdSize: '', dependents: '', shocksExperienced: '', supportReceived: '', marketAccess: '', distanceToMarket: '',
    latitude: '', longitude: '', profilePicture: '', farmPhoto: '',
    // Extension Worker fields
    regionId: '', region: '', specialtyIds: [] as string[], specialization: '',
    // Office User fields
    department: '', designation: ''
  });

  useEffect(() => {
    if (user) {
      if (user.roles) {
        setSelectedRoles(user.roles.map((r: any) => typeof r === 'string' ? r : r.role?.name));
      }
      const farmerObj = user.profile || user.farmer || {};
      const extObj = user.extensionWorker || user.profile || {};
      const officeObj = user.officeProfile || user.office_profile || user.officeUserProfile || user.office_user_profile || user.profile || {};

      const currentRegionId = extObj.regionId || extObj.region_id || (typeof extObj.region === 'object' ? extObj.region?.id : '') || farmerObj.regionId || farmerObj.region?.id || '';
      const currentRegionName = typeof extObj.region === 'object' ? (extObj.region?.name || '') : (extObj.region || extObj.regionName || extObj.assignedRegion || farmerObj.region?.name || '');
      const currentSpecialties = extObj.specialties ? extObj.specialties.map((s: any) => s.specialtyId || s.specialty?.id || s.id || (typeof s === 'string' ? s : '')) : [];

      setProfileFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        tenantId: user.tenantId || '',
        farmSize: farmerObj.farmSize || '',
        crops: farmerObj.crops ? (Array.isArray(farmerObj.crops) ? farmerObj.crops.join(', ') : farmerObj.crops) : '',
        lga: farmerObj.lga || '',
        state: farmerObj.state || '',
        educationLevel: farmerObj.educationLevel || '',
        gender: farmerObj.gender || '',
        landTenure: farmerObj.landTenure || '',
        incomeBand: farmerObj.incomeBand || '',
        nin: farmerObj.nin || '',
        dateOfBirth: farmerObj.dateOfBirth ? new Date(farmerObj.dateOfBirth).toISOString().split('T')[0] : '',
        householdSize: farmerObj.householdSize?.toString() || '',
        dependents: farmerObj.dependents?.toString() || '',
        shocksExperienced: farmerObj.shocksExperienced ? (Array.isArray(farmerObj.shocksExperienced) ? farmerObj.shocksExperienced.join(', ') : farmerObj.shocksExperienced) : '',
        supportReceived: farmerObj.supportReceived || '',
        marketAccess: farmerObj.marketAccess || '',
        distanceToMarket: farmerObj.distanceToMarket?.toString() || '',
        latitude: farmerObj.latitude?.toString() || '',
        longitude: farmerObj.longitude?.toString() || '',
        profilePicture: farmerObj.profilePicture || '',
        farmPhoto: farmerObj.farmPhoto || '',
        regionId: currentRegionId,
        region: currentRegionName,
        specialtyIds: currentSpecialties,
        specialization: extObj.specialization || (extObj.activeCases ? `${extObj.activeCases} active cases` : ''),
        department: officeObj.department || officeObj.dept || '',
        designation: officeObj.designation || officeObj.jobTitle || officeObj.job_title || ''
      });
      setIsEditingProfile(false);
      setIsEditingRoles(false);
      setEditingSection(null);
    }
  }, [user]);

  const handleRoleToggle = (roleName: string) => {
    setSelectedRoles(prev => 
      prev.includes(roleName) ? prev.filter(r => r !== roleName) : [...prev, roleName]
    );
  };

  const handleSaveRoles = async () => {
    if (!onUpdateUser) return;
    setIsUpdatingRoles(true);
    try {
      await onUpdateUser({ roles: selectedRoles });
      setIsEditingRoles(false);
    } catch (error) {
      console.error("Failed to update roles", error);
    } finally {
      setIsUpdatingRoles(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateUser) return;
    setIsUpdatingProfile(true);
    
    try {
      const { firstName, lastName, email, phone, address, tenantId, farmSize, crops, lga, state, educationLevel, gender, landTenure, incomeBand, region, specialization, department, designation, nin, dateOfBirth, householdSize, dependents, shocksExperienced, supportReceived, marketAccess, distanceToMarket, latitude, longitude, profilePicture, farmPhoto } = profileFormData;
      
      const payload: any = {
        firstName, lastName, email, phone, address, tenantId,
        userProfile: {}
      };

      const hasFarmerRole = user.profile || user.farmer || (user.roles && user.roles.some((r: any) => (typeof r === 'string' ? r : r.role?.name)?.toUpperCase() === 'FARMER'));

      if (hasFarmerRole) {
        payload.userProfile = {
          ...payload.userProfile,
          farmSize, lga, state, educationLevel, gender, landTenure, incomeBand, nin, supportReceived, marketAccess,
          profilePicture: profilePicture || undefined,
          farmPhoto: farmPhoto || undefined,
          dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString() : null,
          householdSize: householdSize ? parseInt(householdSize) : null,
          dependents: dependents ? parseInt(dependents) : null,
          distanceToMarket: distanceToMarket ? parseFloat(distanceToMarket) : null,
          latitude: latitude ? parseFloat(latitude) : null,
          longitude: longitude ? parseFloat(longitude) : null,
          crops: crops ? crops.split(',').map(c => c.trim()) : [],
          shocksExperienced: shocksExperienced ? shocksExperienced.split(',').map(s => s.trim()) : []
        };
      }
      if (user.extensionWorker || selectedRoles.includes('EXTENSION_WORKER')) {
        payload.userProfile = {
          ...payload.userProfile,
          region: profileFormData.region,
          regionId: profileFormData.regionId,
          specialization: profileFormData.specialization,
          specialtyIds: profileFormData.specialtyIds,
          specialties: profileFormData.specialtyIds,
        };
      }
      if (user.officeProfile || selectedRoles.includes('OFFICE_USER') || (!selectedRoles.includes('EXTENSION_WORKER') && !selectedRoles.includes('FARMER') && (selectedRoles.includes('ADMIN') || selectedRoles.includes('SUPER_ADMIN')))) {
        payload.userProfile = {
          ...payload.userProfile,
          department,
          designation,
          jobTitle: designation,
          employeeCode: designation,
        };
      }

      await onUpdateUser(payload);
      setIsEditingProfile(false);
      setEditingSection(null);
    } catch (error) {
      console.error("Failed to update profile", error);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  if (!isOpen || !user) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-stone-900/30"
            onClick={handleBackdropClick}
          />

          {/* Full Screen / Slide Over Panel */}
          <motion.div
            initial={{ x: '100%', opacity: 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.5 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 z-50 w-full md:w-[80vw] lg:w-[1000px] bg-stone-50 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header / Cover Area - Compact Light UX */}
            <div className="relative bg-white border-b border-stone-200/80 px-6 py-4 text-stone-900 flex-shrink-0 shadow-sm z-10">
              <div className="relative flex flex-col md:flex-row md:items-center gap-4 z-10">
                <div className="relative inline-block">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 text-lg font-bold border border-emerald-100 shadow-sm">
                    {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                  </div>
                  {(hasActiveSession || isOnline) && (
                    <div className="absolute -bottom-0.5 -right-0.5 p-0.5 rounded-full bg-white shadow-sm">
                      <span className={`block h-3 w-3 rounded-full ring-2 ring-white ${isOnline ? 'bg-emerald-500' : 'bg-stone-400'}`} />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border ${user.status === "active" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>
                      {user.status === "active" ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                    </span>
                    <span className="text-stone-400 text-[11px] flex items-center gap-1 font-medium">
                      <Calendar className="w-3 h-3" />
                      Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-stone-900 leading-tight">
                    {user.firstName} {user.lastName}
                  </h2>
                  <p className="text-stone-500 font-medium text-xs">{user.email}</p>
                </div>

                <div className="flex flex-wrap gap-2 mt-2 md:mt-0 items-center">
                  <PermissionGuard resource="users" action="manage">
                    <button 
                      onClick={onToggleStatus}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 shadow-sm border ${user.status === "active" ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100" : "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"}`}
                    >
                      <ShieldOff className="w-3.5 h-3.5" /> {user.status === "active" ? "Disable User" : "Enable User"}
                    </button>
                  </PermissionGuard>
                </div>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto bg-stone-50/50 p-6 md:p-10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
                
                {/* Left Column (Main Details) */}
                <div className="lg:col-span-2 space-y-8">
                  {/* Detailed Information */}
                  <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm transition-all hover:shadow-md">
                    <div className="flex items-center justify-between mb-6 border-b border-stone-100 pb-3">
                      <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                        <User className="w-4 h-4 text-emerald-600" />
                        User Information
                      </h3>
                      {!isEditingProfile && editingSection !== 'basic' ? (
                        <button 
                          onClick={() => setEditingSection('basic')}
                          className="px-3 py-1 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-xl transition-all flex items-center gap-1.5"
                          title="Inline Edit User Information"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Edit
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={handleSaveProfile}
                            disabled={isUpdatingProfile}
                            className="px-3 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                            title="Save Changes"
                          >
                            {isUpdatingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                          </button>
                          <button 
                            onClick={() => { setIsEditingProfile(false); setEditingSection(null); }}
                            className="px-2.5 py-1 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl transition-all flex items-center gap-1"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" /> Cancel
                          </button>
                        </div>
                      )}
                    </div>
                    
                    {!isEditingProfile && editingSection !== 'basic' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        <div>
                          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">Email Address</p>
                          <div className="flex items-center gap-2 text-stone-900 font-medium">
                            <Mail className="w-4 h-4 text-emerald-600" /> {user.email || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">Phone Number</p>
                          <div className="flex items-center gap-2 text-stone-900 font-medium">
                            <Phone className="w-4 h-4 text-emerald-600" /> {user.phone || 'N/A'}
                          </div>
                        </div>
                        <div className="sm:col-span-2">
                          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">Physical Address</p>
                          <div className="flex items-center gap-2 text-stone-900 font-medium bg-stone-50 p-3 rounded-xl border border-stone-100">
                            <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0" /> {user.address || 'Not provided'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">First Name</label>
                            <input type="text" value={profileFormData.firstName} onChange={e => setProfileFormData(p => ({...p, firstName: e.target.value}))} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-sm font-medium" />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Last Name</label>
                            <input type="text" value={profileFormData.lastName} onChange={e => setProfileFormData(p => ({...p, lastName: e.target.value}))} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-sm font-medium" />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Email Address</label>
                            <input type="email" value={profileFormData.email} onChange={e => setProfileFormData(p => ({...p, email: e.target.value}))} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-sm font-medium" />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Phone Number</label>
                            <input type="tel" value={profileFormData.phone} onChange={e => setProfileFormData(p => ({...p, phone: e.target.value}))} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-sm font-medium" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Physical Address</label>
                          <textarea value={profileFormData.address} onChange={e => setProfileFormData(p => ({...p, address: e.target.value}))} rows={2} className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-sm font-medium custom-scrollbar" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Dynamic Role Specific Information */}
                  {(selectedRoles.includes('FARMER') || selectedRoles.includes('EXTENSION_WORKER') || selectedRoles.includes('OFFICE_USER') || selectedRoles.includes('ADMIN') || selectedRoles.includes('SUPER_ADMIN') || user.farmer || user.extensionWorker || user.officeProfile) && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white p-6 md:p-8 rounded-3xl border border-stone-200 shadow-sm text-stone-900 space-y-6"
                    >
                      <h3 className="text-sm font-bold text-stone-900 uppercase tracking-widest flex items-center gap-2 border-b border-stone-100 pb-3">
                        <Activity className="w-4 h-4 text-emerald-600" />
                        Platform Profile Data
                      </h3>
                      
                      <div>
                        {(selectedRoles.includes('FARMER') || user.farmer) && (
                          <div className={!isEditingProfile && editingSection !== 'farmer' ? "grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6" : "space-y-4 mb-6"}>
                            <div className="col-span-full flex items-center justify-between border-b border-stone-100 pb-2 mb-1">
                              <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-widest">Farmer Profile</h4>
                              {!isEditingProfile && editingSection !== 'farmer' ? (
                                <button 
                                  onClick={() => setEditingSection('farmer')}
                                  className="px-2.5 py-1 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg transition-all flex items-center gap-1"
                                  title="Inline Edit Farmer Profile"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Edit
                                </button>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <button 
                                    onClick={handleSaveProfile}
                                    disabled={isUpdatingProfile}
                                    className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all flex items-center gap-1 shadow-sm disabled:opacity-50"
                                    title="Save Changes"
                                  >
                                    {isUpdatingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                                  </button>
                                  <button 
                                    onClick={() => { setIsEditingProfile(false); setEditingSection(null); }}
                                    className="px-2 py-1 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-all flex items-center gap-1"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" /> Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                            {!isEditingProfile && editingSection !== 'farmer' ? (
                              <>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Gender</p>
                                  <p className="text-base font-semibold text-stone-900">{user.farmer?.gender || 'N/A'}</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Education Level</p>
                                  <p className="text-base font-semibold text-stone-900">{user.farmer?.educationLevel || 'N/A'}</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Farm Size</p>
                                  <p className="text-base font-semibold text-stone-900">{user.farmer?.farmSize || 'N/A'} ha</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">Crops Grown</p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {user.farmer?.crops?.map((crop: string) => (
                                      <span key={crop} className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-100">{crop}</span>
                                    ))}
                                    {!user.farmer?.crops?.length && <span className="text-stone-400 text-xs">None listed</span>}
                                  </div>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Region / State / LGA</p>
                                  <p className="text-base font-semibold text-stone-900">
                                    {user.farmer?.region?.name ? `${user.farmer.region.name} • ` : ''}{user.farmer?.state || 'N/A'} / {user.farmer?.lga || 'N/A'}
                                  </p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Land Tenure</p>
                                  <p className="text-base font-semibold text-stone-900">{user.farmer?.landTenure || 'N/A'}</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Income Band</p>
                                  <p className="text-base font-semibold text-stone-900">{user.farmer?.incomeBand || 'N/A'}</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">NIN</p>
                                  <p className="text-base font-semibold text-stone-900">{user.farmer?.nin || 'N/A'}</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Household / Dependents</p>
                                  <p className="text-base font-semibold text-stone-900">{user.farmer?.householdSize || 'N/A'} / {user.farmer?.dependents || 'N/A'}</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Shocks / Support</p>
                                  <p className="text-xs font-medium text-stone-800">{user.farmer?.shocksExperienced?.join(', ') || 'None'} <br/><span className="text-stone-500">Support:</span> {user.farmer?.supportReceived || 'None'}</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Market Access</p>
                                  <p className="text-xs font-medium text-stone-800">{user.farmer?.marketAccess || 'N/A'} <br/><span className="text-stone-500">Distance:</span> {user.farmer?.distanceToMarket || '0'}km</p>
                                </div>
                                <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 col-span-1 sm:col-span-2">
                                  <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1 flex items-center gap-2"><Activity className="w-3.5 h-3.5 text-emerald-600"/> ML Vulnerability Score</p>
                                  <div className="flex items-center gap-4">
                                    <div className="flex-1 h-2 bg-emerald-100 rounded-full overflow-hidden">
                                      <div className="h-full bg-gradient-to-r from-emerald-500 to-amber-500" style={{ width: `${(user.farmer?.vulnerabilityScore || 0) * 10}%` }}></div>
                                    </div>
                                    <span className="font-mono font-bold text-lg text-emerald-950">{user.farmer?.vulnerabilityScore || 'N/A'}</span>
                                  </div>
                                </div>
                              </>
                            ) : (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Gender</label>
                                    <input type="text" value={profileFormData.gender} onChange={e => setProfileFormData(p => ({...p, gender: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Education</label>
                                    <input type="text" value={profileFormData.educationLevel} onChange={e => setProfileFormData(p => ({...p, educationLevel: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">NIN</label>
                                    <input type="text" value={profileFormData.nin} onChange={e => setProfileFormData(p => ({...p, nin: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Date of Birth</label>
                                    <input type="date" value={profileFormData.dateOfBirth} onChange={e => setProfileFormData(p => ({...p, dateOfBirth: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Household Size</label>
                                    <input type="number" value={profileFormData.householdSize} onChange={e => setProfileFormData(p => ({...p, householdSize: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Dependents</label>
                                    <input type="number" value={profileFormData.dependents} onChange={e => setProfileFormData(p => ({...p, dependents: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Farm Size</label>
                                    <input type="text" value={profileFormData.farmSize} onChange={e => setProfileFormData(p => ({...p, farmSize: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Crops (comma separated)</label>
                                    <input type="text" value={profileFormData.crops} onChange={e => setProfileFormData(p => ({...p, crops: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">State</label>
                                    <input type="text" value={profileFormData.state} onChange={e => setProfileFormData(p => ({...p, state: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">LGA</label>
                                    <input type="text" value={profileFormData.lga} onChange={e => setProfileFormData(p => ({...p, lga: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Land Tenure</label>
                                    <input type="text" value={profileFormData.landTenure} onChange={e => setProfileFormData(p => ({...p, landTenure: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Income Band</label>
                                    <input type="text" value={profileFormData.incomeBand} onChange={e => setProfileFormData(p => ({...p, incomeBand: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Shocks Experienced</label>
                                    <input type="text" value={profileFormData.shocksExperienced} onChange={e => setProfileFormData(p => ({...p, shocksExperienced: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Support Received</label>
                                    <input type="text" value={profileFormData.supportReceived} onChange={e => setProfileFormData(p => ({...p, supportReceived: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Market Access</label>
                                    <input type="text" value={profileFormData.marketAccess} onChange={e => setProfileFormData(p => ({...p, marketAccess: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Distance to Market (km)</label>
                                    <input type="number" value={profileFormData.distanceToMarket} onChange={e => setProfileFormData(p => ({...p, distanceToMarket: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Latitude (°N)</label>
                                    <input type="number" step="any" placeholder="e.g. 11.8333" value={profileFormData.latitude} onChange={e => setProfileFormData(p => ({...p, latitude: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Longitude (°E)</label>
                                    <input type="number" step="any" placeholder="e.g. 13.1500" value={profileFormData.longitude} onChange={e => setProfileFormData(p => ({...p, longitude: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Profile Picture URL</label>
                                    <input type="url" placeholder="https://..." value={profileFormData.profilePicture} onChange={e => setProfileFormData(p => ({...p, profilePicture: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">Farm Photo URL</label>
                                    <input type="url" placeholder="https://..." value={profileFormData.farmPhoto} onChange={e => setProfileFormData(p => ({...p, farmPhoto: e.target.value}))} className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none" />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                        
                        {/* Extension Worker Specifics */}
                        {(selectedRoles.includes('EXTENSION_WORKER') || user.extensionWorker) && (
                          <div className={!isEditingProfile && editingSection !== 'extension' ? "grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6" : "space-y-4 mb-6"}>
                            <div className="col-span-full flex items-center justify-between border-b border-stone-100 pb-2 mb-1">
                              <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-widest">Extension Worker Profile</h4>
                              {!isEditingProfile && editingSection !== 'extension' ? (
                                <button 
                                  onClick={() => setEditingSection('extension')}
                                  className="px-2.5 py-1 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg transition-all flex items-center gap-1"
                                  title="Inline Edit Extension Worker Profile"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Edit
                                </button>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <button 
                                    onClick={handleSaveProfile}
                                    disabled={isUpdatingProfile}
                                    className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all flex items-center gap-1 shadow-sm disabled:opacity-50"
                                    title="Save Changes"
                                  >
                                    {isUpdatingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                                  </button>
                                  <button 
                                    onClick={() => { setIsEditingProfile(false); setEditingSection(null); }}
                                    className="px-2 py-1 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-all flex items-center gap-1"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" /> Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                            {!isEditingProfile && editingSection !== 'extension' ? (
                              <>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Assigned Region</p>
                                  <p className="text-base font-semibold text-stone-900">
                                    {user.extensionWorker?.region?.name || (typeof user.extensionWorker?.region === 'string' ? user.extensionWorker.region : null) || user.extensionWorker?.regionName || (typeof profileFormData.region === 'string' ? profileFormData.region : (profileFormData.region as any)?.name) || 'N/A'}
                                  </p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Specialties & Active Cases</p>
                                  {user.extensionWorker?.specialties && user.extensionWorker.specialties.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5 mt-1">
                                      {user.extensionWorker.specialties.map((s: any) => (
                                        <span key={s.specialtyId || s.specialty?.id || Math.random()} className="px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded-md text-xs font-semibold border border-emerald-200">
                                          {s.specialty?.name || s.name || 'Specialty'}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-base font-semibold text-stone-900">
                                      {user.extensionWorker?.specialization || (user.extensionWorker?.activeCases !== undefined ? `${user.extensionWorker.activeCases} active cases` : 'N/A')}
                                    </p>
                                  )}
                                </div>
                              </>
                            ) : (
                              <div className="space-y-4">
                                <div>
                                  <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
                                    Assigned Region *
                                  </label>
                                  <select
                                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                                    value={profileFormData.regionId || regions.find((r: any) => r.name === profileFormData.region)?.id || ''}
                                    onChange={(e) => {
                                      const selectedId = e.target.value;
                                      const selectedReg = regions.find((r: any) => r.id === selectedId);
                                      setProfileFormData((p) => ({
                                        ...p,
                                        regionId: selectedId,
                                        region: selectedReg ? selectedReg.name : selectedId,
                                      }));
                                    }}
                                  >
                                    <option value="">Select Assigned Region...</option>
                                    {regions.map((reg: any) => (
                                      <option key={reg.id} value={reg.id}>
                                        {reg.name} {reg.district ? `(${reg.district})` : ''}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                                    Specialties
                                  </label>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-stone-50 p-3 rounded-xl border border-stone-200 max-h-48 overflow-y-auto">
                                    {(specialties.length > 0
                                      ? specialties
                                      : [
                                          { id: 'Agronomy', name: 'Agronomy' },
                                          { id: 'Soil Science', name: 'Soil Science' },
                                          { id: 'Crop Protection', name: 'Crop Protection' },
                                          { id: 'Irrigation & Water', name: 'Irrigation & Water' },
                                          { id: 'Pest Control', name: 'Pest Control' },
                                        ]
                                    ).map((spec: any) => {
                                      const specId = spec.id || spec.name;
                                      const isSelected = profileFormData.specialtyIds.includes(specId) || profileFormData.specialtyIds.includes(spec.name);
                                      return (
                                        <label key={specId} className="flex items-center gap-2 p-2 rounded-lg hover:bg-white cursor-pointer transition-colors border border-transparent hover:border-stone-200">
                                          <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={(e) => {
                                              const updated = e.target.checked
                                                ? [...profileFormData.specialtyIds, specId]
                                                : profileFormData.specialtyIds.filter((id) => id !== specId && id !== spec.name);
                                              setProfileFormData((p) => ({
                                                ...p,
                                                specialtyIds: updated,
                                                specialization: updated.join(', '),
                                              }));
                                            }}
                                            className="w-4 h-4 rounded text-emerald-600 border-stone-300 focus:ring-emerald-500"
                                          />
                                          <span className="text-xs font-medium text-stone-800">{spec.name}</span>
                                        </label>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                        
                        {/* Office User Specifics */}
                        {(selectedRoles.includes('OFFICE_USER') || (!selectedRoles.includes('EXTENSION_WORKER') && !selectedRoles.includes('FARMER') && (selectedRoles.includes('ADMIN') || selectedRoles.includes('SUPER_ADMIN') || user.officeProfile))) && (
                          <div className={!isEditingProfile && editingSection !== 'office' ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "space-y-4"}>
                            <div className="col-span-full flex items-center justify-between border-b border-stone-100 pb-2 mb-1">
                              <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-widest">Office Profile</h4>
                              {!isEditingProfile && editingSection !== 'office' ? (
                                <button 
                                  onClick={() => setEditingSection('office')}
                                  className="px-2.5 py-1 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg transition-all flex items-center gap-1"
                                  title="Inline Edit Office Profile"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Edit
                                </button>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <button 
                                    onClick={handleSaveProfile}
                                    disabled={isUpdatingProfile}
                                    className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all flex items-center gap-1 shadow-sm disabled:opacity-50"
                                    title="Save Changes"
                                  >
                                    {isUpdatingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                                  </button>
                                  <button 
                                    onClick={() => { setIsEditingProfile(false); setEditingSection(null); }}
                                    className="px-2 py-1 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-all flex items-center gap-1"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" /> Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                            {!isEditingProfile && editingSection !== 'office' ? (
                              <>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Department</p>
                                  <p className="text-base font-semibold text-stone-900">{user.officeProfile?.department || user.officeProfile?.jobTitle || profileFormData.department || 'N/A'}</p>
                                </div>
                                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Designation</p>
                                  <p className="text-base font-semibold text-stone-900">{user.officeProfile?.designation || user.officeProfile?.employeeCode || profileFormData.designation || 'N/A'}</p>
                                </div>
                              </>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-semibold text-stone-700 mb-1">Department</label>
                                  <select 
                                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                                    value={profileFormData.department || ''}
                                    onChange={(e) => setProfileFormData(p => ({...p, department: e.target.value}))}
                                  >
                                    <option value="">Select Department...</option>
                                    {Array.from(new Set([
                                      'Operations', 'IT & System Support', 'Field Logistics & Extension', 
                                      'Risk Management & Compliance', 'Finance & Administration', 
                                      'Executive Leadership', 'Research & Analytics', 'Senior Analyst',
                                      ...(profileFormData.department ? [profileFormData.department] : [])
                                    ])).filter(Boolean).map((d: string) => (
                                      <option key={d} value={d}>{d}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-stone-700 mb-1">Designation / Job Role</label>
                                  <select 
                                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:outline-none"
                                    value={profileFormData.designation || ''}
                                    onChange={(e) => setProfileFormData(p => ({...p, designation: e.target.value}))}
                                  >
                                    <option value="">Select Designation / Job...</option>
                                    {Array.from(new Set([
                                      'Regional Manager', 'Operations Specialist', 'IT Administrator', 
                                      'Field Coordinator', 'Risk Analyst', 'Compliance Officer', 
                                      'Desk Officer', 'System Administrator', 'Executive Director', 'Risk Analytics',
                                      ...(profileFormData.designation ? [profileFormData.designation] : [])
                                    ])).filter(Boolean).map((d: string) => (
                                      <option key={d} value={d}>{d}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Right Column (Sidebar Details) */}
                <div className="space-y-6">
                  {/* Tenant Context */}
                  <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm transition-all hover:shadow-md">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-indigo-600" />
                        Tenant Context
                      </h3>
                      {!isEditingProfile && editingSection !== 'tenant' ? (
                        <button 
                          onClick={() => setEditingSection('tenant')}
                          className="px-2.5 py-1 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg transition-all flex items-center gap-1"
                          title="Inline Edit Tenant Assignment"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Edit
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={handleSaveProfile}
                            disabled={isUpdatingProfile}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all flex items-center gap-1 shadow-sm disabled:opacity-50"
                            title="Save Tenant Assignment"
                          >
                            {isUpdatingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                          </button>
                          <button 
                            onClick={() => { setIsEditingProfile(false); setEditingSection(null); }}
                            className="px-2 py-1 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-all flex items-center gap-1"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" /> Cancel
                          </button>
                        </div>
                      )}
                    </div>
                    {!isEditingProfile && editingSection !== 'tenant' ? (
                      <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 space-y-3">
                        <div>
                          <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">Tenant Name</p>
                          <div className="flex items-center gap-2 text-indigo-950 font-medium text-sm break-all">
                            {user.tenant?.name || 'System Default'}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">Tenant ID</p>
                          <div className="flex items-center gap-2 text-indigo-950/60 font-mono text-xs break-all">
                            {user.tenantId || 'N/A'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50">
                        <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-2">Assign to Tenant</label>
                        {isLoadingTenants ? (
                          <div className="flex items-center justify-center p-2"><Loader2 className="w-4 h-4 animate-spin text-indigo-400" /></div>
                        ) : (
                          <select 
                            value={profileFormData.tenantId || ''} 
                            onChange={(e) => setProfileFormData(prev => ({ ...prev, tenantId: e.target.value }))}
                            className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-sm text-indigo-950 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          >
                            <option value="">System Default (No Tenant)</option>
                            {tenants?.map((tenant: any) => (
                              <option key={tenant.id} value={tenant.id}>
                                {tenant.name}
                              </option>
                            ))}
                          </select>
                        )}
                        <p className="text-[10px] text-indigo-400 mt-2">Changing the tenant will move the user to a different workspace.</p>
                      </div>
                    )}
                  </div>

                  {/* Role Assignment */}
                  <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm transition-all hover:shadow-md flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                        <Shield className="w-4 h-4 text-emerald-600" />
                        Roles
                      </h3>
                      <PermissionGuard resource="users" action="manage">
                        {!isEditingRoles ? (
                          <button onClick={() => setIsEditingRoles(true)} className="px-2.5 py-1 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg transition-all flex items-center gap-1" title="Inline Edit Roles">
                            <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Edit
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button onClick={handleSaveRoles} disabled={isUpdatingRoles} className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all flex items-center gap-1 shadow-sm disabled:opacity-50" title="Save Roles">
                              {isUpdatingRoles ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                            </button>
                            <button onClick={() => { setIsEditingRoles(false); setSelectedRoles(user.roles.map((r:any) => typeof r === 'string' ? r : r.role?.name)); }} className="px-2 py-1 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-all flex items-center gap-1" title="Cancel">
                              <X className="w-3.5 h-3.5" /> Cancel
                            </button>
                          </div>
                        )}
                      </PermissionGuard>
                    </div>

                    {!isEditingRoles ? (
                      <div className="flex flex-wrap gap-2">
                        {user.roles && user.roles.length > 0 ? (
                          user.roles.map((r: any) => (
                            <span key={r.roleId} className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700 border border-stone-200 shadow-sm">
                              <Key className="w-3 h-3 text-stone-400" />
                              {r.role.name.replace('_', ' ')}
                            </span>
                          ))
                        ) : (
                          <div className="w-full text-center py-4 bg-stone-50 rounded-xl border border-stone-100 border-dashed">
                            <span className="text-sm font-medium text-stone-400">No roles assigned</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                        {roles.map((role: any) => (
                          <label key={role.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${selectedRoles.includes(role.name) ? 'border-emerald-500 bg-emerald-50' : 'border-stone-200 hover:bg-stone-50'}`}>
                            <input 
                              type="checkbox" 
                              checked={selectedRoles.includes(role.name)}
                              onChange={() => handleRoleToggle(role.name)}
                              className="w-4 h-4 rounded text-emerald-600 border-stone-300 focus:ring-emerald-600 focus:ring-offset-0"
                            />
                            <span className={`text-sm font-semibold ${selectedRoles.includes(role.name) ? 'text-emerald-900' : 'text-stone-700'}`}>{role.name.replace('_', ' ')}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Recent Activity Timeline */}
                  <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-widest flex items-center gap-2 mb-4">
                      <Activity className="w-4 h-4 text-emerald-600" />
                      Recent Activity & Sign-in History
                    </h3>

                    {isLoadingActivity ? (
                      <div className="py-6 text-center text-stone-400 flex flex-col items-center">
                        <Loader2 className="h-5 w-5 animate-spin mb-2 text-emerald-500" />
                        <span className="text-xs">Loading activity logs...</span>
                      </div>
                    ) : userActivities.length === 0 ? (
                      <p className="text-xs text-stone-400 italic py-2">No recent activity recorded for this user.</p>
                    ) : (
                      <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                        {userActivities.map((act: any) => (
                          <div key={act.id} className="flex items-start justify-between bg-stone-50 p-3 rounded-2xl border border-stone-100 text-xs">
                            <div className="space-y-1">
                              <span className="font-semibold text-stone-800 bg-white px-2 py-0.5 rounded-md border border-stone-200/80 shadow-2xs">
                                {act.action.replace('_', ' ')}
                              </span>
                              <p className="text-stone-500 text-[11px] font-mono">{act.ipAddress || '127.0.0.1'}</p>
                            </div>
                            <span className="text-[11px] font-medium text-stone-400 shrink-0">
                              {new Date(act.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Danger Zone */}
                  <PermissionGuard resource="users" action="manage">
                    <div className="bg-red-50 p-6 rounded-3xl border border-red-100 shadow-sm transition-all hover:shadow-md">
                      <h3 className="text-sm font-bold text-red-500 uppercase tracking-widest flex items-center gap-2 mb-4">
                        <Trash2 className="w-4 h-4" />
                        Danger Zone
                      </h3>
                      <p className="text-xs text-red-700/80 mb-4 leading-relaxed font-medium">
                        These actions are destructive and will immediately affect the user's ability to access the platform.
                      </p>
                      <div className="space-y-3 flex flex-col">
                        {!isResettingPassword ? (
                          <button 
                            onClick={() => setIsResettingPassword(true)}
                            className="w-full px-4 py-3 text-sm font-bold text-stone-700 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors flex items-center justify-between group shadow-sm"
                          >
                            <span className="flex items-center gap-2"><Key className="w-4 h-4" /> Reset Password</span>
                            <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                          </button>
                        ) : (
                          <div className="bg-white p-4 border border-stone-200 rounded-xl shadow-sm space-y-3">
                            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider">New Password</label>
                            <input 
                              type="password" 
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Enter new password"
                              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-sm text-stone-900 focus:ring-2 focus:ring-stone-500 focus:outline-none"
                            />
                            <div className="flex gap-2">
                              <button 
                                onClick={() => {
                                  if (newPassword) {
                                    onUpdateUser?.({ password: newPassword });
                                    setIsResettingPassword(false);
                                    setNewPassword('');
                                  }
                                }}
                                disabled={!newPassword}
                                className="flex-1 px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-bold hover:bg-stone-800 disabled:opacity-50 transition-colors"
                              >
                                Confirm Reset
                              </button>
                              <button 
                                onClick={() => { setIsResettingPassword(false); setNewPassword(''); }}
                                className="px-4 py-2 bg-stone-100 text-stone-600 border border-stone-200 rounded-lg text-xs font-bold hover:bg-stone-200 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                        {hasActiveSession && (
                          <button 
                            onClick={() => { onClose(); onRevokeSession(); }}
                            className="w-full px-4 py-3 text-sm font-bold text-orange-700 bg-white border border-orange-200 rounded-xl hover:bg-orange-50 transition-colors flex items-center justify-between group shadow-sm"
                          >
                            <span className="flex items-center gap-2"><PowerOff className="w-4 h-4" /> Revoke Session</span>
                            <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                          </button>
                        )}
                        <button 
                          onClick={() => { onClose(); onDelete(); }}
                          className="w-full px-4 py-3 text-sm font-bold text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors flex items-center justify-between group shadow-md shadow-red-600/20"
                        >
                          <span className="flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete User Permanently</span>
                          <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                        </button>
                      </div>
                    </div>
                  </PermissionGuard>

                </div>
              </div>
            </div>

          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
