import { useState, useEffect } from 'react';
import {
  Calendar, Ruler, Clock, Cpu, Activity, Info, Loader2, AlertTriangle, CheckCircle, XCircle, MapPin, Edit3, Save, AlertOctagon, User, Sprout, Camera
} from 'lucide-react';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { Farmer } from '@/types';
import { advisories, InfoRow, StatusPill } from '../farmers';
import { FarmerRiskAssessment } from '@/components/farmers/FarmerRiskAssessment';
import { useReviewFarmerMutation, useUpdateUserMutation } from '@/lib/queries/dashboard/dashboard';
import { useCurrentUser } from '@/lib/queries/login/auth';
import { RoleEnum } from '@/lib/core/useRBAC';

const detailTabs = ['Overview', 'Farm Info', 'Activity', 'Risk Assessment'];

export function FarmerProfile({ farmer, onEditingChange }: { farmer: Farmer; onEditingChange?: (editing: boolean) => void }) {
  const [tab, setTab] = useState('Overview');

  // ML risk-assessment now runs through the shared <FarmerRiskAssessment/> panel (usePredictionPipeline),
  // so the queue/socket/prediction state that used to live here is gone — no duplication.

  const { data: currentUser } = useCurrentUser();
  const isAdmin = currentUser?.roles?.some(
    (r: any) => r.role?.name?.toUpperCase() === RoleEnum.ADMIN || r.role?.name?.toUpperCase() === RoleEnum.SUPER_ADMIN
  );

  const profile = (farmer as any).profile || (farmer as any).farmer || {};
  const [isEditing, setIsEditingState] = useState(false);

  const setIsEditing = (editing: boolean) => {
    setIsEditingState(editing);
    onEditingChange?.(editing);
  };

  const reviewFarmerMutation = useReviewFarmerMutation();
  const updateUserMutation = useUpdateUserMutation();

  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const isPending = profile.verificationStatus === 'PENDING';
  const isRejected = profile.verificationStatus === 'REJECTED';

  const resetFormFromFarmer = () => {
    const p = (farmer as any).profile || (farmer as any).farmer || {};
    setEditForm({
      firstName: farmer.firstName || '',
      lastName: farmer.lastName || '',
      email: farmer.email || '',
      phone: farmer.phone || '',
      state: p.state || '',
      lga: p.lga || '',
      location: p.location || farmer.address || '',
      farmSize: p.farmSize || '',
      nin: p.nin || '',
      gender: p.gender || '',
      educationLevel: p.educationLevel || '',
      landTenure: p.landTenure || '',
      incomeBand: p.incomeBand || '',
      dateOfBirth: p.dateOfBirth ? new Date(p.dateOfBirth).toISOString().split('T')[0] : '',
      householdSize: p.householdSize?.toString() || '',
      dependents: p.dependents?.toString() || '',
      crops: p.crops ? (Array.isArray(p.crops) ? p.crops.join(', ') : p.crops) : '',
      latitude: p.latitude?.toString() || '',
      longitude: p.longitude?.toString() || '',
      profilePicture: p.profilePicture || '',
      farmPhoto: p.farmPhoto || '',
      supportReceived: p.supportReceived || '',
      marketAccess: p.marketAccess || '',
    });
  };

  const [editForm, setEditForm] = useState({
    firstName: farmer.firstName || '',
    lastName: farmer.lastName || '',
    email: farmer.email || '',
    phone: farmer.phone || '',
    state: profile.state || '',
    lga: profile.lga || '',
    location: profile.location || farmer.address || '',
    farmSize: profile.farmSize || '',
    nin: profile.nin || '',
    gender: profile.gender || '',
    educationLevel: profile.educationLevel || '',
    landTenure: profile.landTenure || '',
    incomeBand: profile.incomeBand || '',
    dateOfBirth: profile.dateOfBirth ? new Date(profile.dateOfBirth).toISOString().split('T')[0] : '',
    householdSize: profile.householdSize?.toString() || '',
    dependents: profile.dependents?.toString() || '',
    crops: profile.crops ? (Array.isArray(profile.crops) ? profile.crops.join(', ') : profile.crops) : '',
    latitude: profile.latitude?.toString() || '',
    longitude: profile.longitude?.toString() || '',
    profilePicture: profile.profilePicture || '',
    farmPhoto: profile.farmPhoto || '',
    supportReceived: profile.supportReceived || '',
    marketAccess: profile.marketAccess || '',
  });

  useEffect(() => {
    resetFormFromFarmer();
  }, [farmer]);

  const handleCancelEdit = () => {
    resetFormFromFarmer();
    setIsEditing(false);
  };

  const handleSaveProfile = async () => {
    try {
      await updateUserMutation.mutateAsync({
        id: farmer.id!,
        data: {
          firstName: editForm.firstName,
          lastName: editForm.lastName,
          email: editForm.email,
          phone: editForm.phone,
          address: editForm.location,
          userProfile: {
            state: editForm.state,
            lga: editForm.lga,
            location: editForm.location,
            farmSize: editForm.farmSize,
            nin: editForm.nin,
            gender: editForm.gender,
            educationLevel: editForm.educationLevel,
            landTenure: editForm.landTenure,
            incomeBand: editForm.incomeBand,
            dateOfBirth: editForm.dateOfBirth || undefined,
            householdSize: editForm.householdSize ? parseInt(editForm.householdSize) : undefined,
            dependents: editForm.dependents ? parseInt(editForm.dependents) : undefined,
            crops: editForm.crops ? editForm.crops.split(',').map((c: any) => c.trim()).filter(Boolean) : [],
            latitude: editForm.latitude ? parseFloat(editForm.latitude) : undefined,
            longitude: editForm.longitude ? parseFloat(editForm.longitude) : undefined,
            profilePicture: editForm.profilePicture || undefined,
            farmPhoto: editForm.farmPhoto || undefined,
            supportReceived: editForm.supportReceived || undefined,
            marketAccess: editForm.marketAccess || undefined,
            // Reset status to PENDING on extension worker edit if previously rejected
            ...(isRejected ? { verificationStatus: 'PENDING' } : {}),
          }
        }
      });
      setIsEditing(false);
    } catch (err) {
      console.error("Failed to update profile:", err);
    }
  };
  const riskScore = profile.vulnerabilityScore;

  useEffect(() => {
    setTab('Overview');
  }, [farmer.id]);

  const renderTabContent = () => {
    switch (tab) {
      case 'Overview':
        return (
          <div className="space-y-4">
            <InfoRow icon={Calendar} label="Registration Date" value={new Date((farmer as any).createdAt || Date.now()).toLocaleDateString()} />
            <InfoRow icon={MapPin} label="Location" value={`${profile.lga || 'Unknown'}, ${profile.state || 'Unknown'}`} />
            <InfoRow icon={Info} label="Email Address" value={farmer.email || 'N/A'} />
            <InfoRow icon={Info} label="NIN" value={profile.nin || 'N/A'} />
            <InfoRow icon={Info} label="Gender" value={profile.gender || 'N/A'} />
            <InfoRow icon={Calendar} label="Date of Birth" value={profile.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString() : 'N/A'} />
            <InfoRow icon={Clock} label="Verification Status" value={profile.verificationStatus || 'N/A'} />
          </div>
        );

      case 'Farm Info':
        return (
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-stone-500 mb-2">Primary Crops</p>
              <div className="flex flex-wrap gap-1.5">
                {Array.isArray(profile.crops) ? profile.crops.map((c: string) => (
                  <span
                    key={c}
                    className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"
                  >
                    {c}
                  </span>
                )) : profile.crops ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    {profile.crops}
                  </span>
                ) : 'N/A'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <p className="text-xs text-stone-500 mb-1">Farm Size</p>
                <p className="font-medium text-stone-800">{profile.farmSize || 0} ha</p>
              </div>
              <div>
                <p className="text-xs text-stone-500 mb-1">Land Tenure</p>
                <p className="font-medium text-stone-800">{profile.landTenure || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-stone-500 mb-1">Location</p>
                <p className="font-medium text-stone-800">
                  {profile.lga}, {profile.state}
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-500 mb-1">Distance to Market</p>
                <p className="font-medium text-stone-800">{profile.distanceToMarket ? `${profile.distanceToMarket} km` : 'N/A'}</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-stone-100">
              <p className="text-xs text-stone-500 font-bold uppercase tracking-wider mb-3">Socio-Economic Info</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-stone-500 mb-1">Household Size</p>
                  <p className="font-medium text-stone-800">{profile.householdSize || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500 mb-1">Dependents</p>
                  <p className="font-medium text-stone-800">{profile.dependents || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500 mb-1">Education Level</p>
                  <p className="font-medium text-stone-800">{profile.educationLevel || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500 mb-1">Income Band</p>
                  <p className="font-medium text-stone-800">{profile.incomeBand || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500 mb-1">Market Access</p>
                  <p className="font-medium text-stone-800">{profile.marketAccess || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500 mb-1">Support Received</p>
                  <p className="font-medium text-stone-800">{profile.supportReceived || 'None'}</p>
                </div>
              </div>
            </div>

            {profile.shocksExperienced && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <p className="text-xs text-stone-500 font-bold uppercase tracking-wider mb-3">Shocks Experienced</p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.isArray(profile.shocksExperienced) ? profile.shocksExperienced.map((s: string) => (
                    <span key={s} className="rounded-full bg-rose-50 border border-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700">
                      {s}
                    </span>
                  )) : (
                    <span className="text-stone-800 font-medium">{profile.shocksExperienced}</span>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      case 'Activity':
        return (
          <div className="text-sm text-stone-500">
            No recent activity recorded.
          </div>
        );

      case 'Risk Assessment':
        return <FarmerRiskAssessment farmerId={farmer.id} currentRiskScore={riskScore} />;

      default:
        return null;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">

      {/* LEFT MAIN */}
      <div className="space-y-6">

        {/* Rejection Warning Banner */}
        {isRejected && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 shadow-sm flex items-start gap-4">
            <div className="p-2 bg-rose-100 rounded-xl text-rose-600 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-rose-900 uppercase tracking-wider">Registration Rejected</h4>
              <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                <span className="font-semibold">Reason:</span> {profile.rejectionReason || 'Details provided by admin during review.'}
              </p>
              <p className="text-xs text-rose-600/80 mt-2 font-medium">
                💡 Extension workers can update the profile fields below and click "Save & Resubmit" to send back for admin verification.
              </p>
            </div>
          </div>
        )}

        {/* SINGLE HEADER */}
        <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <img
                src={profile.profilePicture || "https://ui-avatars.com/api/?name=" + farmer.firstName + "+" + farmer.lastName + "&background=10b981&color=fff"}
                alt={`${farmer.firstName} ${farmer.lastName}`}
                className="h-14 w-14 rounded-full object-cover border border-emerald-200"
              />

              <div>
                <p className="text-lg font-semibold text-stone-900">
                  {farmer.firstName} {farmer.lastName}
                </p>
                <p className="text-xs text-stone-500">{farmer.phone}</p>
                <p className="text-xs text-stone-500">
                  {profile.lga || 'Unknown'}, {profile.state || 'Unknown'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isEditing && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-3 py-1.5 text-xs font-semibold text-stone-600 bg-white border border-stone-200 rounded-xl hover:bg-stone-100 shadow-sm transition-all"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={() => {
                  if (isEditing) handleSaveProfile();
                  else {
                    resetFormFromFarmer();
                    setIsEditing(true);
                  }
                }}
                disabled={updateUserMutation.isPending}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm transition-all ${isEditing
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200'
                  }`}
              >
                {updateUserMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : isEditing ? (
                  <><Save className="w-3.5 h-3.5" /> Save Changes</>
                ) : (
                  <><Edit3 className="w-3.5 h-3.5" /> Edit Profile</>
                )}
              </button>
              <StatusPill status={farmer.status} />
            </div>
          </div>

          {/* EDITING FORM OVERLAY - Premium Sectioned UX/UI */}
          {isEditing && (
            <div className="mt-6 p-6 bg-gradient-to-br from-stone-50 to-emerald-50/20 rounded-3xl border border-stone-200 shadow-lg space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
              <div className="border-b border-stone-200/80 pb-4">
                <h4 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-emerald-600" />
                  Edit Farmer Profile
                </h4>
                <p className="text-xs text-stone-500 mt-0.5">Update personal details, farm location, crop production, and media URLs.</p>
              </div>

              <div className="space-y-6">
                {/* 1. Personal & Contact Info */}
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
                  <h5 className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-2 border-b border-stone-100 pb-2">
                    <User className="w-3.5 h-3.5 text-emerald-600" /> Personal & Contact Information
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">First Name</label>
                      <input value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Last Name</label>
                      <input value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Phone Number</label>
                      <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Email Address</label>
                      <input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">NIN (National Identity No.)</label>
                      <input value={editForm.nin} onChange={(e) => setEditForm({ ...editForm, nin: e.target.value })} placeholder="11-digit NIN" className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Date of Birth</label>
                      <input type="date" value={editForm.dateOfBirth} onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Gender</label>
                      <select value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all">
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Education Level</label>
                      <input value={editForm.educationLevel} onChange={(e) => setEditForm({ ...editForm, educationLevel: e.target.value })} placeholder="Primary / Secondary / Tertiary" className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                  </div>
                </div>

                {/* 2. Location & GPS */}
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
                  <h5 className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-2 border-b border-stone-100 pb-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Location & GPS Coordinates
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">State</label>
                      <select value={editForm.state} onChange={(e) => setEditForm({ ...editForm, state: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all">
                        <option value="">Select State</option>
                        {['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'FCT'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">LGA (Local Government Area)</label>
                      <input value={editForm.lga} onChange={(e) => setEditForm({ ...editForm, lga: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div className="col-span-full">
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Full Address / Location</label>
                      <input value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Latitude (°N)</label>
                      <input type="number" step="any" value={editForm.latitude} onChange={(e) => setEditForm({ ...editForm, latitude: e.target.value })} placeholder="e.g. 11.8333" className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Longitude (°E)</label>
                      <input type="number" step="any" value={editForm.longitude} onChange={(e) => setEditForm({ ...editForm, longitude: e.target.value })} placeholder="e.g. 13.1500" className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                  </div>
                </div>

                {/* 3. Farm & Crop Details */}
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
                  <h5 className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-2 border-b border-stone-100 pb-2">
                    <Sprout className="w-3.5 h-3.5 text-emerald-600" /> Agricultural & Farm Information
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Farm Size (hectares)</label>
                      <input value={editForm.farmSize} onChange={(e) => setEditForm({ ...editForm, farmSize: e.target.value })} placeholder="e.g. 4.5" className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Land Tenure</label>
                      <select value={editForm.landTenure} onChange={(e) => setEditForm({ ...editForm, landTenure: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all">
                        <option value="">Select Land Tenure</option>
                        <option value="Owned">Owned</option>
                        <option value="Leased">Leased</option>
                        <option value="Rented">Rented</option>
                        <option value="Communal">Communal</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Income Band</label>
                      <select value={editForm.incomeBand} onChange={(e) => setEditForm({ ...editForm, incomeBand: e.target.value })} className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all">
                        <option value="">Select Income Band</option>
                        <option value="Low">Low (&lt; ₦500k / yr)</option>
                        <option value="Medium">Medium (₦500k - ₦2M / yr)</option>
                        <option value="High">High (&gt; ₦2M / yr)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Market Access</label>
                      <input value={editForm.marketAccess} onChange={(e) => setEditForm({ ...editForm, marketAccess: e.target.value })} placeholder="Direct / Cooperative / Middlemen" className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div className="col-span-full">
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Crops Grown (comma separated)</label>
                      <input value={editForm.crops} onChange={(e) => setEditForm({ ...editForm, crops: e.target.value })} placeholder="e.g. Maize, Cassava, Rice" className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                  </div>
                </div>

                {/* 4. Media & Photos */}
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
                  <h5 className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-2 border-b border-stone-100 pb-2">
                    <Camera className="w-3.5 h-3.5 text-emerald-600" /> Media & Photos
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Profile Picture URL</label>
                      <input type="url" value={editForm.profilePicture} onChange={(e) => setEditForm({ ...editForm, profilePicture: e.target.value })} placeholder="https://..." className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Farm Photo URL</label>
                      <input type="url" value={editForm.farmPhoto} onChange={(e) => setEditForm({ ...editForm, farmPhoto: e.target.value })} placeholder="https://..." className="w-full px-3.5 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white focus:outline-none transition-all" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TABS (Hidden when in Edit Mode) */}
          {!isEditing && (
            <>
              <div className="mt-5 flex gap-5 border-b border-stone-100 text-sm">
                {detailTabs.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`-mb-px border-b-2 pb-2.5 font-medium transition ${tab === t
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-stone-400 hover:text-stone-600'
                      }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="mt-4">{renderTabContent()}</div>
            </>
          )}
        </div>

        {/* ADVISORIES (Hidden when in Edit Mode) */}
        {!isEditing && (
          <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-stone-900 mb-4">
              Recent Advisories
            </h3>

            <div className="space-y-3">
              {advisories.map(({ title, date, tag, icon: Icon }) => (
                <div
                  key={title}
                  className="flex items-center justify-between rounded-xl bg-stone-50 p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                      <Icon className="h-4 w-4 text-emerald-600" />
                    </div>

                    <div>
                      <p className="text-sm font-medium text-stone-900">{title}</p>
                      <p className="text-xs text-stone-400">{date}</p>
                    </div>
                  </div>

                  <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">
                    {tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT SIDEBAR  */}
      <div className="space-y-4 lg:sticky lg:top-6 h-fit">

        {/* STATUS SUMMARY ONLY */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Profile Summary
          </p>

          <div className="flex items-center justify-between">
            <span className="text-stone-500">Account Status</span>
            <StatusPill status={farmer.status} />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-stone-500">Verification</span>
            <span className={`px-2 py-0.5 rounded-md text-xs font-bold ${profile.verificationStatus === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' :
                profile.verificationStatus === 'REJECTED' ? 'bg-rose-50 text-rose-700' :
                  'bg-amber-50 text-amber-700'
              }`}>
              {profile.verificationStatus || 'N/A'}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-stone-500">Risk Score</span>
            <span className={`font-medium ${riskScore >= 70 ? 'text-rose-600' : riskScore >= 40 ? 'text-amber-600' : 'text-emerald-600'
              }`}>
              {riskScore !== undefined && riskScore !== null ? `${riskScore}%` : 'N/A'}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-stone-500">Farm Size</span>
            <span className="font-medium text-stone-800">
              {profile.farmSize || 0} ha
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-stone-500">Gender</span>
            <span className="font-medium text-stone-800">
              {profile.gender || 'N/A'}
            </span>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Quick Actions
          </p>

          <button className="w-full rounded-lg bg-emerald-600 text-white py-2 text-sm font-medium hover:bg-emerald-700">
            Send Advisory
          </button>

          <button className="w-full mt-2 rounded-lg border border-stone-200 py-2 text-sm text-stone-600 hover:bg-stone-50">
            Contact Farmer
          </button>
        </div>

        {/* REVIEW REQUEST */}
        {isPending && (
          <PermissionGuard resource="farmers" action="review">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm">
              <p className="text-xs text-amber-700 font-bold uppercase mb-3 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Pending Approval
              </p>
              <p className="text-xs text-stone-600 mb-4 leading-relaxed">
                Review this farmer's details carefully. Once approved, they will gain access to the platform.
              </p>

              {isRejecting ? (
                <div className="space-y-3">
                  <textarea
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    placeholder="Reason for rejection..."
                    disabled={reviewFarmerMutation.isSuccess}
                    className="w-full p-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 min-h-[80px] disabled:opacity-50"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        if (!farmer.id) return;
                        reviewFarmerMutation.mutate({ id: farmer.id, status: 'REJECTED', reason: rejectReason });
                      }}
                      disabled={!rejectReason.trim() || reviewFarmerMutation.isPending || reviewFarmerMutation.isSuccess}
                      className="flex-1 bg-rose-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-rose-700 disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      {reviewFarmerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : reviewFarmerMutation.isSuccess ? "Rejected" : "Confirm"}
                    </button>
                    <button
                      onClick={() => setIsRejecting(false)}
                      disabled={reviewFarmerMutation.isPending || reviewFarmerMutation.isSuccess}
                      className="flex-1 border border-stone-200 py-2 rounded-lg text-sm text-stone-600 hover:bg-stone-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (!farmer.id) return;
                      reviewFarmerMutation.mutate({ id: farmer.id, status: 'APPROVED' });
                    }}
                    disabled={reviewFarmerMutation.isPending || reviewFarmerMutation.isSuccess}
                    className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {reviewFarmerMutation.isPending ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Approving...</>
                    ) : reviewFarmerMutation.isSuccess ? (
                      <><CheckCircle className="w-4 h-4" /> Approved</>
                    ) : (
                      <><CheckCircle className="w-4 h-4" /> Approve</>
                    )}
                  </button>
                  <button
                    onClick={() => setIsRejecting(true)}
                    disabled={reviewFarmerMutation.isPending || reviewFarmerMutation.isSuccess}
                    className="flex-1 bg-white border border-rose-200 text-rose-600 py-2 rounded-lg text-sm font-medium hover:bg-rose-50 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              )}
            </div>
          </PermissionGuard>
        )}

        {/* FARM OVERVIEW */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Farm Overview
          </p>

          <div className="flex justify-between text-sm">
            <span className="text-stone-500">Crops</span>
            <span className="font-medium">{Array.isArray(profile.crops) ? profile.crops.length : profile.crops ? 1 : 0}</span>
          </div>

          <div className="mt-2 flex justify-between text-sm">
            <span className="text-stone-500">Location</span>
            <span className="font-medium">{profile.state || 'Unknown'}</span>
          </div>
        </div>

      </div>
    </div>
  );
}