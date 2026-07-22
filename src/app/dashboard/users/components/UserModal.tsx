import React, { useEffect, useState } from 'react';
import { Loader2, X, UserPlus, Shield, Mail, Phone, Lock, Edit3, RefreshCw, Copy, Check, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRegionsQuery, useSpecialtiesQuery, useCropsQuery } from '@/lib/queries/dashboard/dashboard';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingUser: any | null;
  formData: any;
  setFormData: (data: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  roles: any[];
  isPending: boolean;
  hideRoleSelection?: boolean;
  customTitle?: string;
  customSubtitle?: string;
}

export function UserModal({
  isOpen,
  onClose,
  editingUser,
  formData,
  setFormData,
  onSubmit,
  roles,
  isPending,
  hideRoleSelection = false,
  customTitle,
  customSubtitle,
}: UserModalProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);

  const { data: regions = [] } = useRegionsQuery();
  const { data: specialties = [] } = useSpecialtiesQuery();
  const { data: crops = [] } = useCropsQuery();

  const getHeaderTitle = () => {
    if (customTitle) return customTitle;
    if (formData.roles.includes('EXTENSION_WORKER')) {
      return editingUser ? "Edit Extension Worker" : "Add Extension Worker";
    }
    if (formData.roles.includes('FARMER')) {
      return editingUser ? "Edit Farmer Profile" : "Add Farmer Profile";
    }
    if (formData.roles.includes('OFFICE_USER')) {
      return editingUser ? "Edit Office User" : "Add Office User";
    }
    return editingUser ? "Edit User Profile" : "Create New User";
  };

  const getHeaderSubtitle = () => {
    if (customSubtitle) return customSubtitle;
    if (formData.roles.includes('EXTENSION_WORKER')) {
      return editingUser ? "Update extension agent details" : "Register new agricultural field agent";
    }
    if (formData.roles.includes('FARMER')) {
      return editingUser ? "Update farmer details & profile" : "Register new agricultural farmer";
    }
    if (formData.roles.includes('OFFICE_USER')) {
      return editingUser ? "Update office staff details" : "Register new office staff member";
    }
    return editingUser ? "Update system access and details" : "Add a new user to the platform";
  };

  const generateRandomPass = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
    let pass = '';
    for (let i = 0; i < 12; i++) pass += chars.charAt(Math.floor(Math.random() * chars.length));
    return pass;
  };
  
  // Close on escape key and auto generate password if creating user
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  useEffect(() => {
    if (isOpen && !editingUser && !formData.password) {
      setFormData({ ...formData, password: generateRandomPass() });
    }
  }, [isOpen, editingUser]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        {/* Backdrop for closing */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 cursor-pointer bg-stone-900/30"
          onClick={onClose}
        />
        
        {/* Slide-over panel */}
        <motion.div 
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="relative w-full max-w-2xl bg-stone-50 h-full shadow-2xl flex flex-col z-10"
        >
          {/* Header */}
          <div className="flex-none px-8 py-6 bg-white border-b border-stone-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 rounded-xl">
                {editingUser ? <Edit3 className="w-5 h-5 text-emerald-600" /> : <UserPlus className="w-5 h-5 text-emerald-600" />}
              </div>
              <div>
                <h2 className="text-xl font-bold text-stone-900">
                  {getHeaderTitle()}
                </h2>
                <p className="text-sm text-stone-500 font-medium">
                  {getHeaderSubtitle()}
                </p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Content */}
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            <form id="user-form" onSubmit={onSubmit} className="space-y-8 max-w-xl mx-auto">
              
              {/* Personal Information Section */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                  Personal Information
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">First Name</label>
                    <input 
                      required 
                      type="text" 
                      placeholder="e.g. Jane"
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm font-medium" 
                      value={formData.firstName} 
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Last Name</label>
                    <input 
                      required 
                      type="text" 
                      placeholder="e.g. Doe"
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm font-medium" 
                      value={formData.lastName} 
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Email Address</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail className="h-4 w-4 text-stone-400" />
                      </div>
                      <input 
                        required 
                        type="email" 
                        placeholder="jane@example.com"
                        className="w-full rounded-xl border border-stone-200 bg-stone-50 pl-10 pr-4 py-2.5 text-stone-900 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm font-medium" 
                        value={formData.email} 
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Phone Number</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Phone className="h-4 w-4 text-stone-400" />
                      </div>
                      <input 
                        required 
                        type="tel" 
                        placeholder="+1 (555) 000-0000"
                        className="w-full rounded-xl border border-stone-200 bg-stone-50 pl-10 pr-4 py-2.5 text-stone-900 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm font-medium" 
                        value={formData.phone} 
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })} 
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Authentication Section (Only for new users) */}
              {!editingUser && (
                <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                      Authentication & Password
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
                        let pass = '';
                        for (let i = 0; i < 12; i++) pass += chars.charAt(Math.floor(Math.random() * chars.length));
                        setFormData({ ...formData, password: pass });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Generate New
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Initial Password</label>
                    <div className="relative flex items-center">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-4 w-4 text-stone-400" />
                      </div>
                      <input 
                        required 
                        type={showPassword ? "text" : "password"}
                        className="w-full rounded-xl border border-stone-200 bg-stone-50 pl-10 pr-24 py-2.5 text-stone-900 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm font-mono tracking-wider font-semibold" 
                        value={formData.password} 
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })} 
                      />
                      <div className="absolute right-2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100 transition-colors"
                          title={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (formData.password) {
                              navigator.clipboard.writeText(formData.password);
                              setCopiedPassword(true);
                              setTimeout(() => setCopiedPassword(false), 2000);
                            }
                          }}
                          className="p-1.5 text-stone-400 hover:text-emerald-600 rounded-lg hover:bg-stone-100 transition-colors"
                          title="Copy to clipboard"
                        >
                          {copiedPassword ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs text-stone-500 font-medium bg-stone-50 p-2.5 rounded-xl border border-stone-200">
                      <span>🔑 Password generated automatically.</span>
                      <span className="text-emerald-600 font-semibold">Ready for SMS/Email dispatch</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Role Assignment Section */}
              {!hideRoleSelection && (
                <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                  <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2 mb-4">
                    <Shield className="w-4 h-4 text-emerald-500" />
                    Role Assignment
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {roles.map((role: any) => {
                      const isSelected = formData.roles.includes(role.name);
                      return (
                        <label 
                          key={role.id} 
                          className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                            isSelected 
                              ? "bg-emerald-50/50 border-emerald-500" 
                              : "bg-white border-stone-100 hover:border-stone-300 hover:bg-stone-50"
                          }`}
                        >
                          <div className="mt-0.5">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-600 focus:ring-offset-0" 
                              checked={isSelected} 
                              onChange={(e) => {
                                if (e.target.checked) setFormData({ ...formData, roles: [...formData.roles, role.name] });
                                else setFormData({ ...formData, roles: formData.roles.filter((r: string) => r !== role.name) });
                              }} 
                            />
                          </div>
                          <div>
                            <div className={`text-sm font-bold ${isSelected ? 'text-emerald-900' : 'text-stone-700'}`}>
                              {role.name.replace(/_/g, ' ')}
                            </div>
                            <div className={`text-xs mt-1 leading-relaxed ${isSelected ? 'text-emerald-700/80' : 'text-stone-500'}`}>
                              {role.description || `Grant ${role.name.replace(/_/g, ' ').toLowerCase()} access privileges to this user.`}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  {formData.roles.length === 0 && (
                    <p className="text-xs text-amber-600 font-medium bg-amber-50 p-3 rounded-lg border border-amber-200">
                      Warning: User will have no access privileges until a role is assigned.
                    </p>
                  )}
                </div>
              )}

              {/* Dynamic Role Specific Information */}
              {(formData.roles.includes('FARMER') || formData.roles.includes('EXTENSION_WORKER') || formData.roles.includes('OFFICE_USER') || formData.roles.includes('ADMIN') || formData.roles.includes('SUPER_ADMIN')) && (
                <div className="bg-emerald-50/50 p-6 rounded-2xl border border-emerald-200 shadow-sm space-y-6">
                  <h3 className="text-sm font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-2 border-b border-emerald-200 pb-3">
                    Role-Specific Profile Data
                  </h3>
                  
                  {formData.roles.includes('FARMER') && (
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2">Farmer Profile</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Gender</label>
                          <input type="text" placeholder="e.g. Female" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.gender || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, gender: e.target.value}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Education Level</label>
                          <input type="text" placeholder="e.g. High School" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.educationLevel || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, educationLevel: e.target.value}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Farm Size (Acres/Hectares)</label>
                          <input type="text" placeholder="e.g. 5 Acres" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.farmSize || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, farmSize: e.target.value}})} />
                        </div>
                        <div className="col-span-1 sm:col-span-2">
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-2">Crops Grown (Populated from DB)</label>
                          <div className="flex flex-wrap gap-2 bg-white p-3 rounded-xl border border-emerald-200 max-h-40 overflow-y-auto">
                            {crops.map((c: any) => {
                              const cropName = typeof c === 'string' ? c : c.name;
                              const selectedCrops = Array.isArray(formData.profileData.crops) ? formData.profileData.crops : [];
                              const isSelected = selectedCrops.includes(cropName);
                              return (
                                <button
                                  key={c.id || cropName}
                                  type="button"
                                  onClick={() => {
                                    const updated = isSelected
                                      ? selectedCrops.filter((item: string) => item !== cropName)
                                      : [...selectedCrops, cropName];
                                    setFormData({
                                      ...formData,
                                      profileData: { ...formData.profileData, crops: updated },
                                    });
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    isSelected
                                      ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30'
                                      : 'bg-stone-50 text-stone-700 hover:bg-emerald-50 hover:text-emerald-700 border border-stone-200'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3.5 h-3.5" />}
                                  {cropName}
                                </button>
                              );
                            })}
                            {crops.length === 0 && <span className="text-xs text-stone-400">Loading crops from database...</span>}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Assigned Region</label>
                          <select 
                            className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                            value={formData.profileData.regionId || ''} 
                            onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, regionId: e.target.value}})}
                          >
                            <option value="">Select Region...</option>
                            {regions.map((reg: any) => (
                              <option key={reg.id} value={reg.id}>
                                {reg.name} {reg.district ? `(${reg.district})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">State</label>
                          <input type="text" placeholder="e.g. Kano" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.state || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, state: e.target.value}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">LGA</label>
                          <input type="text" placeholder="e.g. Dala" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.lga || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, lga: e.target.value}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">NIN</label>
                          <input type="text" placeholder="National Identity Number" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.nin || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, nin: e.target.value}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Date of Birth</label>
                          <input type="date" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.dateOfBirth || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, dateOfBirth: e.target.value}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Household Size</label>
                          <input type="number" placeholder="e.g. 5" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.householdSize || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, householdSize: e.target.value ? parseInt(e.target.value) : ''}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Dependents</label>
                          <input type="number" placeholder="e.g. 3" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.dependents || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, dependents: e.target.value ? parseInt(e.target.value) : ''}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Land Tenure</label>
                          <select className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.landTenure || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, landTenure: e.target.value}})}>
                            <option value="">Select tenure type...</option>
                            <option value="Owned">Owned</option>
                            <option value="Leased">Leased</option>
                            <option value="Family">Family / Communal</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Income Band</label>
                          <select className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.incomeBand || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, incomeBand: e.target.value}})}>
                            <option value="">Select income band...</option>
                            <option value="Low">Low (&lt; 50,000 NGN)</option>
                            <option value="Medium">Medium (50k - 200k NGN)</option>
                            <option value="High">High (&gt; 200k NGN)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Latitude (°N)</label>
                          <input type="number" step="any" placeholder="e.g. 11.8333" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.latitude || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, latitude: e.target.value ? parseFloat(e.target.value) : ''}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Longitude (°E)</label>
                          <input type="number" step="any" placeholder="e.g. 13.1500" className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.longitude || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, longitude: e.target.value ? parseFloat(e.target.value) : ''}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Profile Picture URL</label>
                          <input type="url" placeholder="https://..." className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.profilePicture || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, profilePicture: e.target.value}})} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Farm Photo URL</label>
                          <input type="url" placeholder="https://..." className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none" value={formData.profileData.farmPhoto || ''} onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, farmPhoto: e.target.value}})} />
                        </div>
                      </div>
                    </div>
                  )}

                  {formData.roles.includes('EXTENSION_WORKER') && (
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2">Extension Worker Profile</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Assigned Region</label>
                          <select 
                            className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                            value={formData.profileData.regionId || ''} 
                            onChange={(e) => setFormData({...formData, profileData: {...formData.profileData, regionId: e.target.value}})}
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
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-2">Specialties</label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-emerald-200">
                            {specialties.map((spec: any) => {
                              const selectedSpecialties = formData.profileData.specialtyIds || [];
                              const isSelected = selectedSpecialties.includes(spec.id);
                              return (
                                <label key={spec.id} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-emerald-50/50 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => {
                                      const updated = e.target.checked
                                        ? [...selectedSpecialties, spec.id]
                                        : selectedSpecialties.filter((id: string) => id !== spec.id);
                                      setFormData({
                                        ...formData,
                                        profileData: { ...formData.profileData, specialtyIds: updated },
                                      });
                                    }}
                                    className="w-4 h-4 rounded text-emerald-600 border-emerald-300 focus:ring-emerald-500"
                                  />
                                  <div>
                                    <span className="text-xs font-semibold text-stone-800 block">{spec.name}</span>
                                    {spec.description && <span className="text-[10px] text-stone-500 block leading-tight">{spec.description}</span>}
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {(formData.roles.includes('OFFICE_USER') || (!formData.roles.includes('EXTENSION_WORKER') && !formData.roles.includes('FARMER') && (formData.roles.includes('ADMIN') || formData.roles.includes('SUPER_ADMIN')))) && (
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2">Office Profile & Job Assignment</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Department</label>
                          <select 
                            className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                            value={formData.profileData.department || ''}
                            onChange={(e) => {
                              setFormData({
                                ...formData,
                                profileData: { ...formData.profileData, department: e.target.value }
                              });
                            }}
                          >
                            <option value="">Select Department...</option>
                            {Array.from(new Set([
                              'Operations', 'IT & System Support', 'Field Logistics & Extension', 
                              'Risk Management & Compliance', 'Finance & Administration', 
                              'Executive Leadership', 'Research & Analytics', 'Senior Analyst',
                              ...(formData.profileData.department ? [formData.profileData.department] : [])
                            ])).filter(Boolean).map((d: string) => (
                              <option key={d} value={d}>{d}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">Designation / Job Role</label>
                          <select 
                            className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                            value={formData.profileData.designation || ''}
                            onChange={(e) => {
                              setFormData({
                                ...formData,
                                profileData: { ...formData.profileData, designation: e.target.value }
                              });
                            }}
                          >
                            <option value="">Select Designation / Job...</option>
                            {Array.from(new Set([
                              'Regional Manager', 'Operations Specialist', 'IT Administrator', 
                              'Field Coordinator', 'Risk Analyst', 'Compliance Officer', 
                              'Desk Officer', 'System Administrator', 'Executive Director', 'Risk Analytics',
                              ...(formData.profileData.designation ? [formData.profileData.designation] : [])
                            ])).filter(Boolean).map((d: string) => (
                              <option key={d} value={d}>{d}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

            </form>
          </div>
          
          {/* Footer Actions */}
          <div className="flex-none px-8 py-5 bg-white border-t border-stone-200 flex justify-end gap-3 items-center">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-6 py-2.5 text-sm font-bold text-stone-600 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 hover:text-stone-900 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              form="user-form"
              disabled={isPending || (!formData.firstName || !formData.lastName || !formData.email || !formData.phone || (!editingUser && !formData.password))} 
              className="px-8 py-2.5 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 focus:ring-4 focus:ring-emerald-600/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm shadow-emerald-600/20"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingUser ? "Save Changes" : "Create User"}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
