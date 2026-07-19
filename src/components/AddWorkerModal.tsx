"use client";

import { useState } from "react";
import { X, UserPlus } from "lucide-react";
import { getHttpClient } from "@/lib/services";

interface AddWorkerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  regions: any[];
}

export default function AddWorkerModal({ isOpen, onClose, onSuccess, regions }: AddWorkerModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    regionId: "",
    active_cases: 0,
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const client = getHttpClient();
      await client.post(
        "/agents/create-agent",
        {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          password: formData.password,
          roles: ["EXTENSION_AGENT"],
          userProfile: {
            regionId: formData.regionId,
            active_cases: Number(formData.active_cases),
          },
        }
      );
      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to create worker", error);
      alert("Failed to create worker. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50">
          <h2 className="text-lg font-bold text-stone-800 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-forest-600" />
            Add Extension Worker
          </h2>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-600 rounded-full hover:bg-stone-200 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          <form id="add-worker-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">First Name</label>
                <input required type="text" className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500" value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Last Name</label>
                <input required type="text" className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500" value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
              <input required type="email" className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Phone</label>
              <input required type="tel" className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Address</label>
              <input required type="text" className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Temporary Password</label>
              <input required type="password" placeholder="e.g. Worker123!" className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Region</label>
                <select required className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500" value={formData.regionId} onChange={(e) => setFormData({ ...formData, regionId: e.target.value })}>
                  <option value="">Select Region</option>
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Initial Cases</label>
                <input type="number" min="0" className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-500" value={formData.active_cases} onChange={(e) => setFormData({ ...formData, active_cases: parseInt(e.target.value) })} />
              </div>
            </div>
          </form>
        </div>

        <div className="px-6 py-4 border-t border-stone-100 flex justify-end gap-3 bg-stone-50">
          <button type="button" onClick={onClose} className="px-4 py-2 text-stone-600 hover:bg-stone-200 font-medium rounded-lg transition">
            Cancel
          </button>
          <button type="submit" form="add-worker-form" disabled={loading} className="px-4 py-2 bg-forest-600 hover:bg-forest-700 text-white font-medium rounded-lg transition disabled:opacity-50">
            {loading ? "Saving..." : "Save Worker"}
          </button>
        </div>
      </div>
    </div>
  );
}
