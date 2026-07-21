'use client';

import { useState, useEffect } from 'react';
import { X, Plus, User2, Loader2, RefreshCw, Copy, Check, Eye, EyeOff, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Farmer, FarmerStatus } from '@/types';
import { useAddFarmerMutation } from '@/lib/queries';

interface AddFarmerModalProps {
  open: boolean;
  onClose: () => void;
}

const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
  'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi',
  'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo',
  'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'FCT',
];

const CROP_OPTIONS = [
  'Maize', 'Groundnut', 'Rice', 'Tomato', 'Cowpea', 'Millet', 'Sesame',
  'Cassava', 'Vegetables', 'Pepper', 'Cocoyam', 'Sorghum', 'Yam',
];

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  dateOfBirth: string;
  phone: string;
  nin: string;
  gender: string;
  educationLevel: string;
  state: string;
  lga: string;
  location: string;
  latitude: string;
  longitude: string;
  farmSize: string;
  crops: string[];
  status: FarmerStatus;
  householdSize: string;
  dependents: string;
  landTenure: string;
  incomeBand: string;
  supportReceived: string;
  marketAccess: string;
  profilePicture: string;
  farmPhoto: string;
}

const initialForm: FormState = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  dateOfBirth: '',
  phone: '',
  nin: '',
  gender: '',
  educationLevel: '',
  state: '',
  lga: '',
  location: '',
  latitude: '',
  longitude: '',
  farmSize: '',
  crops: [],
  status: 'Active',
  householdSize: '',
  dependents: '',
  landTenure: '',
  incomeBand: '',
  supportReceived: '',
  marketAccess: '',
  profilePicture: '',
  farmPhoto: '',
};

type FormErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!form.firstName.trim()) errors.firstName = 'First name is required';
  if (!form.lastName.trim()) errors.lastName = 'Last name is required';
  if (!form.email.trim()) errors.email = 'Email is required';
  if (!form.password.trim()) errors.password = 'Password is required';

  if (!form.phone.trim()) {
    errors.phone = 'Phone number is required';
  } else if (!/^0\d{10}$/.test(form.phone.replace(/\s+/g, ''))) {
    errors.phone = 'Use an 11-digit number starting with 0';
  }

  if (!form.state) errors.state = 'Select a state';
  if (!form.lga.trim()) errors.lga = 'LGA is required';
  if (!form.location.trim()) errors.location = 'Location is required';
  if (!form.farmSize.trim()) errors.farmSize = 'Farm size is required';
  if (form.crops.length === 0) errors.crops = 'Select at least one crop';

  return errors;
}

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

function generateRandomPassword(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
  let pass = '';
  for (let i = 0; i < length; i++) pass += chars.charAt(Math.floor(Math.random() * chars.length));
  return pass;
}

export const AddFarmerModal = ({ open, onClose }: AddFarmerModalProps) => {
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);

  const addFarmer = useAddFarmerMutation();

  useEffect(() => {
    if (open && !form.password) {
      setForm((prev) => ({ ...prev, password: generateRandomPassword() }));
    }
  }, [open]);

  if (!open) return null;

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function toggleCrop(crop: string) {
    setForm((prev) => ({
      ...prev,
      crops: prev.crops.includes(crop)
        ? prev.crops.filter((c) => c !== crop)
        : [...prev.crops, crop],
    }));
    setErrors((prev) => ({ ...prev, crops: undefined }));
  }

  function resetAndClose() {
    setForm(initialForm);
    setErrors({});
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const validationErrors = validate(form);
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) return;

      const newFarmer = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.location.trim(),
        roles: ["FARMER"],
        userProfile: {
          nin: form.nin.trim() || undefined,
          gender: form.gender || undefined,
          dateOfBirth: form.dateOfBirth || undefined,
          educationLevel: form.educationLevel || undefined,
          state: form.state,
          lga: form.lga.trim(),
          crops: form.crops,
          location: form.location.trim(),
          latitude: form.latitude ? parseFloat(form.latitude) : undefined,
          longitude: form.longitude ? parseFloat(form.longitude) : undefined,
          farmSize: form.farmSize.trim(),
          status: form.status,
          householdSize: form.householdSize ? parseInt(form.householdSize) : undefined,
          dependents: form.dependents ? parseInt(form.dependents) : undefined,
          landTenure: form.landTenure.trim() || undefined,
          incomeBand: form.incomeBand.trim() || undefined,
          supportReceived: form.supportReceived.trim() || undefined,
          marketAccess: form.marketAccess.trim() || undefined,
          profilePicture: form.profilePicture.trim() || `https://ui-avatars.com/api/?name=${encodeURIComponent(form.firstName.trim())}&background=ecfdf5&color=047857`,
          farmPhoto: form.farmPhoto.trim() || undefined,
        }
      } as any;

      await addFarmer.mutateAsync(newFarmer);
      resetAndClose();
    } catch (error: any) {
      console.error(error);
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end bg-stone-900/40 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 cursor-pointer"
          onClick={resetAndClose}
        />
        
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
                <User2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-stone-900">Add New Farmer</h2>
                <p className="text-sm text-stone-500 font-medium">Register a new farmer into the system directory</p>
              </div>
            </div>
            <button 
              onClick={resetAndClose}
              className="p-2 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Content */}
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            <form id="add-farmer-form" onSubmit={handleSubmit} noValidate className="space-y-8 max-w-xl mx-auto">
              
              {/* Personal Information & Identity */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                  Personal Information & Identity
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">First Name</label>
                    <input
                      value={form.firstName}
                      onChange={(e) => updateField('firstName', e.target.value)}
                      placeholder="e.g. Baba"
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.firstName ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    />
                    {errors.firstName && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.firstName}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Last Name</label>
                    <input
                      value={form.lastName}
                      onChange={(e) => updateField('lastName', e.target.value)}
                      placeholder="e.g. Musa"
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.lastName ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    />
                    {errors.lastName && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.lastName}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Email Address</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="farmer@example.com"
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.email ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Phone Number</label>
                    <input
                      value={form.phone}
                      onChange={(e) => updateField('phone', formatPhone(e.target.value))}
                      placeholder="0803 123 4567"
                      inputMode="numeric"
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.phone ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    />
                    {errors.phone && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.phone}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">NIN (National Identity Number)</label>
                    <input
                      value={form.nin}
                      onChange={(e) => updateField('nin', e.target.value)}
                      placeholder="e.g. 12345678901"
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Date of Birth</label>
                    <input
                      type="date"
                      value={form.dateOfBirth}
                      onChange={(e) => updateField('dateOfBirth', e.target.value)}
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Gender</label>
                    <select
                      value={form.gender}
                      onChange={(e) => updateField('gender', e.target.value)}
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    >
                      <option value="">Select gender...</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2 bg-stone-50/80 p-4 rounded-xl border border-stone-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">Initial Password</label>
                      <button
                        type="button"
                        onClick={() => updateField('password', generateRandomPassword())}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700 bg-white hover:bg-emerald-50 px-3 py-1.5 rounded-lg border border-stone-200 transition-colors shadow-sm"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Generate New
                      </button>
                    </div>

                    <div className="relative flex items-center">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-4 w-4 text-stone-400" />
                      </div>
                      <input 
                        required 
                        type={showPassword ? "text" : "password"}
                        className={`w-full rounded-xl border bg-white pl-10 pr-24 py-2.5 text-stone-900 focus:outline-none focus:ring-2 transition-all text-sm font-mono tracking-wider font-semibold ${errors.password ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`} 
                        value={form.password} 
                        onChange={(e) => updateField('password', e.target.value)} 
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
                            if (form.password) {
                              navigator.clipboard.writeText(form.password);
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
                    {errors.password && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.password}</p>}
                    <div className="flex items-center justify-between text-xs text-stone-500 font-medium pt-1">
                      <span>🔑 Password generated automatically.</span>
                      <span className="text-emerald-600 font-semibold">Ready for SMS/Email dispatch</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Location & GPS Details */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                  Location & GPS Coordinates
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">State</label>
                    <select
                      value={form.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.state ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    >
                      <option value="">Select state...</option>
                      {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {errors.state && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.state}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Local Govt. Area</label>
                    <input
                      value={form.lga}
                      onChange={(e) => updateField('lga', e.target.value)}
                      placeholder="e.g. Igabi"
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.lga ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    />
                    {errors.lga && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.lga}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Full Address / Location</label>
                  <input
                    value={form.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    placeholder="e.g. 123 Main Street"
                    className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.location ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                  />
                  {errors.location && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.location}</p>}
                </div>

                {/* GPS Coordinates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Latitude (°N)</label>
                    <input
                      type="number" step="any"
                      value={form.latitude}
                      onChange={(e) => updateField('latitude', e.target.value)}
                      placeholder="e.g. 11.8333"
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Longitude (°E)</label>
                    <input
                      type="number" step="any"
                      value={form.longitude}
                      onChange={(e) => updateField('longitude', e.target.value)}
                      placeholder="e.g. 13.1500"
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* Farmer & Farm Media Photos */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                  Farmer & Farm Photos
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Profile Picture URL</label>
                    <input
                      type="url"
                      value={form.profilePicture}
                      onChange={(e) => updateField('profilePicture', e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Farm Photo URL</label>
                    <input
                      type="url"
                      value={form.farmPhoto}
                      onChange={(e) => updateField('farmPhoto', e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* Farm Details */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                  Farm Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Farm Size</label>
                    <input
                      value={form.farmSize}
                      onChange={(e) => updateField('farmSize', e.target.value)}
                      placeholder="e.g. 10 Hectares"
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.farmSize ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    />
                    {errors.farmSize && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.farmSize}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Status</label>
                    <div className="flex gap-2">
                      {(['Active', 'Inactive'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => updateField('status', status)}
                          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-bold shadow-sm transition-all ${
                            form.status === status 
                              ? (status === 'Active' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-amber-500 bg-amber-50 text-amber-700') 
                              : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 hover:border-stone-300'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-3">Crops Grown</label>
                  <div className="flex flex-wrap gap-2">
                    {CROP_OPTIONS.map((crop) => {
                      const active = form.crops.includes(crop);
                      return (
                        <label 
                          key={crop} 
                          className={`inline-flex items-center rounded-xl border px-4 py-2 text-sm font-bold cursor-pointer shadow-sm transition-all ${
                            active 
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-700' 
                              : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 hover:border-stone-300'
                          }`}
                        >
                          <input type="checkbox" className="sr-only" checked={active} onChange={() => toggleCrop(crop)} />
                          {crop}
                        </label>
                      );
                    })}
                  </div>
                  {errors.crops && <p className="mt-2 text-xs text-rose-500 font-medium">{errors.crops}</p>}
                </div>
              </div>

              {/* Socio-Economic & Household Profile */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <h3 className="text-sm font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                  Socio-Economic & Household Profile
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Education Level</label>
                    <select
                      value={form.educationLevel}
                      onChange={(e) => updateField('educationLevel', e.target.value)}
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    >
                      <option value="">Select education...</option>
                      <option value="None">None</option>
                      <option value="Primary">Primary Education</option>
                      <option value="Secondary">Secondary Education</option>
                      <option value="Tertiary">Tertiary / Higher Education</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Land Tenure</label>
                    <select
                      value={form.landTenure}
                      onChange={(e) => updateField('landTenure', e.target.value)}
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    >
                      <option value="">Select tenure type...</option>
                      <option value="Owned">Owned</option>
                      <option value="Leased">Leased</option>
                      <option value="Family">Family / Communal</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Household Size</label>
                    <input
                      type="number"
                      value={form.householdSize}
                      onChange={(e) => updateField('householdSize', e.target.value)}
                      placeholder="e.g. 5"
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.householdSize ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Dependents</label>
                    <input
                      type="number"
                      value={form.dependents}
                      onChange={(e) => updateField('dependents', e.target.value)}
                      placeholder="e.g. 3"
                      className={`w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium ${errors.dependents ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20' : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20'}`}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Income Band</label>
                    <select
                      value={form.incomeBand}
                      onChange={(e) => updateField('incomeBand', e.target.value)}
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    >
                      <option value="">Select income band...</option>
                      <option value="Low">Low (&lt; 50,000 NGN)</option>
                      <option value="Medium">Medium (50k - 200k NGN)</option>
                      <option value="High">High (&gt; 200k NGN)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">Market Access</label>
                    <input
                      value={form.marketAccess}
                      onChange={(e) => updateField('marketAccess', e.target.value)}
                      placeholder="e.g. Direct / Cooperative"
                      className="w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 transition-all text-sm font-medium border-stone-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              </div>

            </form>
          </div>
          
          {/* Footer Actions */}
          <div className="flex-none px-8 py-5 bg-white border-t border-stone-200 flex justify-end gap-3 items-center">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-6 py-2.5 text-sm font-bold text-stone-600 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 hover:text-stone-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-farmer-form"
              disabled={addFarmer.isPending}
              className="px-8 py-2.5 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 focus:ring-4 focus:ring-emerald-600/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm shadow-emerald-600/20"
            >
              {addFarmer.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {addFarmer.isPending ? 'Adding...' : 'Add Farmer'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}