'use client';

import { useState } from 'react';
import { X, Plus, User2 } from 'lucide-react';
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
  name: string;
  age: string;
  phone: string;
  state: string;
  lga: string;
  crops: string[];
  status: FarmerStatus;
}

const initialForm: FormState = {
  name: '',
  age: '',
  phone: '',
  state: '',
  lga: '',
  crops: [],
  status: 'Active',
};

type FormErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!form.name.trim()) errors.name = 'Name is required';

  const ageNum = Number(form.age);
  if (!form.age.trim()) {
    errors.age = 'Age is required';
  } else if (Number.isNaN(ageNum) || ageNum < 16 || ageNum > 120) {
    errors.age = 'Enter a valid age';
  }

  if (!form.phone.trim()) {
    errors.phone = 'Phone number is required';
  } else if (!/^0\d{10}$/.test(form.phone.replace(/\s+/g, ''))) {
    errors.phone = 'Use an 11-digit number starting with 0';
  }

  if (!form.state) errors.state = 'Select a state';
  if (!form.lga.trim()) errors.lga = 'LGA is required';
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
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});

  const addFarmer = useAddFarmerMutation()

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
    try {
      e.preventDefault();
      const validationErrors = validate(form);
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) return;

      const newFarmer: Farmer = {
        firstName: form.name.trim(),
        lastName: form.name.trim(),
        email:"example@example.com",
        phone: form.phone.trim(),
        state: form.state,
        lga: form.lga.trim(),
        //crops: form.crops,
        status: form.status,
        location: "unknown",
        farmSize: "12",
        tenantId:"demo-01",
        profilePicture: `https://ui-avatars.com/api/?name=${encodeURIComponent(form.name.trim())}&background=ecfdf5&color=047857`,
      };

      addFarmer.mutateAsync(newFarmer);
    } catch (error: any) {
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <button
        aria-label="Close"
        onClick={resetAndClose}
        className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
      />

      {/* Modal */}
      <div className="relative max-h-[100vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
              <User2 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-stone-900">Add Farmer</h2>
              <p className="text-xs text-stone-400">Register a new farmer to the system</p>
            </div>
          </div>
          <button
            onClick={resetAndClose}
            className="rounded-lg p-2 text-stone-400 hover:bg-stone-50 hover:text-stone-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Name */}
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                Full Name
              </label>
              <input
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. Baba Musa"
                className={`w-full rounded-lg border bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-1 ${errors.name
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400'
                  : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500'
                  }`}
              />
              {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name}</p>}
            </div>

            {/* Age */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Age</label>
              <input
                type="number"
                min={16}
                max={120}
                value={form.age}
                onChange={(e) => updateField('age', e.target.value)}
                placeholder="45"
                className={`w-full rounded-lg border bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-1 ${errors.age
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400'
                  : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500'
                  }`}
              />
              {errors.age && <p className="mt-1 text-xs text-rose-500">{errors.age}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                Phone Number
              </label>
              <input
                value={form.phone}
                onChange={(e) => updateField('phone', formatPhone(e.target.value))}
                placeholder="0803 123 4567"
                inputMode="numeric"
                className={`w-full rounded-lg border bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-1 ${errors.phone
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400'
                  : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500'
                  }`}
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-500">{errors.phone}</p>}
            </div>

            {/* State */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">State</label>
              <select
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                className={`w-full rounded-lg border bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-800 focus:outline-none focus:ring-1 ${errors.state
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400'
                  : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500'
                  }`}
              >
                <option value="">Select state</option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {errors.state && <p className="mt-1 text-xs text-rose-500">{errors.state}</p>}
            </div>

            {/* LGA */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">LGA</label>
              <input
                value={form.lga}
                onChange={(e) => updateField('lga', e.target.value)}
                placeholder="e.g. Igabi"
                className={`w-full rounded-lg border bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-1 ${errors.lga
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400'
                  : 'border-stone-200 focus:border-emerald-500 focus:ring-emerald-500'
                  }`}
              />
              {errors.lga && <p className="mt-1 text-xs text-rose-500">{errors.lga}</p>}
            </div>

            {/* Status */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Status</label>
              <div className="flex gap-2">
                {(['Active', 'Inactive'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => updateField('status', status)}
                    className={`flex-1 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${form.status === status
                      ? status === 'Active'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-amber-200 bg-amber-50 text-amber-700'
                      : 'border-stone-200 text-stone-500 hover:bg-stone-50'
                      }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Crops */}
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                Crops Grown
              </label>
              <div className="flex flex-wrap gap-2">
                {CROP_OPTIONS.map((crop) => {
                  const active = form.crops.includes(crop);
                  return (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => toggleCrop(crop)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-stone-200 text-stone-500 hover:bg-stone-50'
                        }`}
                    >
                      {crop}
                    </button>
                  );
                })}
              </div>
              {errors.crops && <p className="mt-1.5 text-xs text-rose-500">{errors.crops}</p>}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-stone-100 pt-5">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addFarmer.isPending}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {addFarmer.isPending ? 'Adding...' : 'Add Farmer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}