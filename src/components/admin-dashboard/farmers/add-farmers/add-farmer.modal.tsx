'use client';

import { useState, useEffect } from 'react';
import { Loader2, User2, RefreshCw } from 'lucide-react';
import { FarmerStatus } from '@/types';
import { useAddFarmerMutation } from '@/lib/queries';
import SlideOverPanel from '@/components/ui/SlideOverPanel';
import { Field, Input, Select } from '@/components/ui/FormField';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { generateRandomPassword } from '@/lib/utils/password';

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

export const AddFarmerModal = ({ open, onClose }: AddFarmerModalProps) => {
  // The generated password is seeded once here and re-seeded on close (see resetAndClose), so a
  // freshly opened form always carries a new one. Generating it from an effect that watched `open`
  // meant the field rendered empty for a frame every time the panel opened — long enough to be
  // copied blank — and crypto.getRandomValues has no business running during render.
  const [form, setForm] = useState<FormState>(() => ({
    ...initialForm,
    password: generateRandomPassword(),
  }));
  const [errors, setErrors] = useState<FormErrors>({});

  const addFarmer = useAddFarmerMutation();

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
    // New password ready for the next open — this is an event handler, so generating here is safe.
    setForm({ ...initialForm, password: generateRandomPassword() });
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
        // Backend's CreateFarmerRequest (POST /farmers) has no `roles` field — the farmer role is
        // implicit for this endpoint — and nests profile fields under `profile`, not `userProfile`
        // (that name is specific to /auth/register's differently-shaped RegisterUserRequest).
        profile: {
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
    <SlideOverPanel
      isOpen={open}
      onClose={resetAndClose}
      width="lg"
      icon={<User2 className="w-5 h-5 text-primary" />}
      title="Add New Farmer"
      subtitle="Register a new farmer into the system directory"
      footer={
        <>
          <button
            type="button"
            onClick={resetAndClose}
            className="px-6 py-2.5 text-sm font-bold text-muted bg-surface border border-line rounded-xl hover:bg-subtle hover:text-content transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-farmer-form"
            disabled={addFarmer.isPending}
            className="px-8 py-2.5 text-sm font-bold text-white bg-primary rounded-xl hover:bg-primary focus:ring-4 focus:ring-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm shadow-emerald-600/20"
          >
            {addFarmer.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {addFarmer.isPending ? 'Adding...' : 'Add Farmer'}
          </button>
        </>
      }
    >
      <form id="add-farmer-form" onSubmit={handleSubmit} noValidate className="space-y-8 max-w-xl mx-auto">

        {/* Personal Information & Identity */}
        <div className="bg-surface p-6 rounded-2xl border border-line shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-2">
            Personal Information & Identity
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="First Name" error={errors.firstName}>
              <Input value={form.firstName} onChange={(e) => updateField('firstName', e.target.value)} placeholder="e.g. Baba" error={!!errors.firstName} />
            </Field>
            <Field label="Last Name" error={errors.lastName}>
              <Input value={form.lastName} onChange={(e) => updateField('lastName', e.target.value)} placeholder="e.g. Musa" error={!!errors.lastName} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Email Address" error={errors.email}>
              <Input type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} placeholder="farmer@example.com" error={!!errors.email} />
            </Field>
            <Field label="Phone Number" error={errors.phone}>
              <Input value={form.phone} onChange={(e) => updateField('phone', formatPhone(e.target.value))} placeholder="0803 123 4567" inputMode="numeric" error={!!errors.phone} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="NIN (National Identity Number)">
              <Input value={form.nin} onChange={(e) => updateField('nin', e.target.value)} placeholder="e.g. 12345678901" />
            </Field>
            <Field label="Date of Birth">
              <Input type="date" value={form.dateOfBirth} onChange={(e) => updateField('dateOfBirth', e.target.value)} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Gender">
              <Select value={form.gender} onChange={(e) => updateField('gender', e.target.value)}>
                <option value="">Select gender...</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </Select>
            </Field>
            <div className="sm:col-span-2 bg-subtle/80 p-4 rounded-xl border border-line space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-content uppercase tracking-wider">Initial Password</label>
                <button
                  type="button"
                  onClick={() => updateField('password', generateRandomPassword())}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-strong bg-surface hover:bg-primary-soft px-3 py-1.5 rounded-lg border border-line transition-colors shadow-sm"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Generate New
                </button>
              </div>

              <PasswordInput
                required
                value={form.password}
                onChange={(value) => updateField('password', value)}
                error={!!errors.password}
                inputClassName="bg-surface"
              />
              {errors.password && <p className="mt-1 text-xs text-rose-500 font-medium">{errors.password}</p>}
              <div className="flex items-center justify-between text-xs text-muted font-medium pt-1">
                <span>🔑 Password generated automatically.</span>
                <span className="text-primary font-semibold">Ready for SMS/Email dispatch</span>
              </div>
            </div>
          </div>
        </div>

        {/* Location & GPS Details */}
        <div className="bg-surface p-6 rounded-2xl border border-line shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-2">
            Location & GPS Coordinates
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="State" error={errors.state}>
              <Select value={form.state} onChange={(e) => updateField('state', e.target.value)} error={!!errors.state}>
                <option value="">Select state...</option>
                {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </Field>
            <Field label="Local Govt. Area" error={errors.lga}>
              <Input value={form.lga} onChange={(e) => updateField('lga', e.target.value)} placeholder="e.g. Igabi" error={!!errors.lga} />
            </Field>
          </div>

          <Field label="Full Address / Location" error={errors.location}>
            <Input value={form.location} onChange={(e) => updateField('location', e.target.value)} placeholder="e.g. 123 Main Street" error={!!errors.location} />
          </Field>

          {/* GPS Coordinates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
            <Field label="Latitude (°N)">
              <Input type="number" step="any" value={form.latitude} onChange={(e) => updateField('latitude', e.target.value)} placeholder="e.g. 11.8333" />
            </Field>
            <Field label="Longitude (°E)">
              <Input type="number" step="any" value={form.longitude} onChange={(e) => updateField('longitude', e.target.value)} placeholder="e.g. 13.1500" />
            </Field>
          </div>
        </div>

        {/* Farmer & Farm Media Photos */}
        <div className="bg-surface p-6 rounded-2xl border border-line shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-2">
            Farmer & Farm Photos
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Profile Picture URL">
              <Input type="url" value={form.profilePicture} onChange={(e) => updateField('profilePicture', e.target.value)} placeholder="https://..." />
            </Field>
            <Field label="Farm Photo URL">
              <Input type="url" value={form.farmPhoto} onChange={(e) => updateField('farmPhoto', e.target.value)} placeholder="https://..." />
            </Field>
          </div>
        </div>

        {/* Farm Details */}
        <div className="bg-surface p-6 rounded-2xl border border-line shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-2">
            Farm Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Farm Size" error={errors.farmSize}>
              <Input value={form.farmSize} onChange={(e) => updateField('farmSize', e.target.value)} placeholder="e.g. 10 Hectares" error={!!errors.farmSize} />
            </Field>
            <Field label="Status">
              <div className="flex gap-2">
                {(['Active', 'Inactive'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => updateField('status', status)}
                    className={`flex-1 rounded-xl border px-3 py-2 text-sm font-bold shadow-sm transition-all ${
                      form.status === status
                        ? (status === 'Active' ? 'border-primary bg-primary-soft text-primary-strong' : 'border-amber-500 bg-amber-50 text-amber-700')
                        : 'border-line bg-surface text-muted hover:bg-subtle hover:border-line-strong'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <div>
            <label className="block text-xs font-semibold text-content uppercase tracking-wider mb-3">Crops Grown</label>
            <div className="flex flex-wrap gap-2">
              {CROP_OPTIONS.map((crop) => {
                const active = form.crops.includes(crop);
                return (
                  <label
                    key={crop}
                    className={`inline-flex items-center rounded-xl border px-4 py-2 text-sm font-bold cursor-pointer shadow-sm transition-all ${
                      active
                        ? 'border-primary bg-primary-soft text-primary-strong'
                        : 'border-line bg-surface text-muted hover:bg-subtle hover:border-line-strong'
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
        <div className="bg-surface p-6 rounded-2xl border border-line shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-faint uppercase tracking-widest flex items-center gap-2 mb-2">
            Socio-Economic & Household Profile
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Education Level">
              <Select value={form.educationLevel} onChange={(e) => updateField('educationLevel', e.target.value)}>
                <option value="">Select education...</option>
                <option value="None">None</option>
                <option value="Primary">Primary Education</option>
                <option value="Secondary">Secondary Education</option>
                <option value="Tertiary">Tertiary / Higher Education</option>
              </Select>
            </Field>
            <Field label="Land Tenure">
              <Select value={form.landTenure} onChange={(e) => updateField('landTenure', e.target.value)}>
                <option value="">Select tenure type...</option>
                <option value="Owned">Owned</option>
                <option value="Leased">Leased</option>
                <option value="Family">Family / Communal</option>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Household Size">
              <Input type="number" value={form.householdSize} onChange={(e) => updateField('householdSize', e.target.value)} placeholder="e.g. 5" error={!!errors.householdSize} />
            </Field>
            <Field label="Dependents">
              <Input type="number" value={form.dependents} onChange={(e) => updateField('dependents', e.target.value)} placeholder="e.g. 3" error={!!errors.dependents} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Income Band">
              <Select value={form.incomeBand} onChange={(e) => updateField('incomeBand', e.target.value)}>
                <option value="">Select income band...</option>
                <option value="Low">Low (&lt; 50,000 NGN)</option>
                <option value="Medium">Medium (50k - 200k NGN)</option>
                <option value="High">High (&gt; 200k NGN)</option>
              </Select>
            </Field>
            <Field label="Market Access">
              <Input value={form.marketAccess} onChange={(e) => updateField('marketAccess', e.target.value)} placeholder="e.g. Direct / Cooperative" />
            </Field>
          </div>
        </div>

      </form>
    </SlideOverPanel>
  );
}
