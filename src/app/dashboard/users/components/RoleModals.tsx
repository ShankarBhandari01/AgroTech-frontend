import React from 'react';
import { Shield, Plus, Loader2 } from 'lucide-react';

interface CreateRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  newRoleName: string;
  setNewRoleName: (val: string) => void;
  newRoleDesc: string;
  setNewRoleDesc: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
}

export function CreateRoleModal({
  isOpen, onClose, newRoleName, setNewRoleName, newRoleDesc, setNewRoleDesc, onSubmit, isPending
}: CreateRoleModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm transition-opacity">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-stone-100 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Shield className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-semibold text-stone-900">New Role</h3>
        </div>
        <form onSubmit={onSubmit} className="p-6 space-y-5 bg-stone-50/30">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Role Name</label>
            <input required type="text" placeholder="e.g. FIELD_AGENT" value={newRoleName} onChange={(e) => setNewRoleName(e.target.value.toUpperCase().replace(/\s+/g, '_'))} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 placeholder-stone-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none sm:text-sm" />
            <p className="text-xs text-stone-500 mt-1.5">Auto-formatted to uppercase with underscores.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Description</label>
            <textarea placeholder="Describe the purpose of this role..." value={newRoleDesc} onChange={(e) => setNewRoleDesc(e.target.value)} rows={3} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 placeholder-stone-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none sm:text-sm resize-none" />
          </div>
        </form>
        <div className="px-6 py-4 border-t border-stone-100 bg-white flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors">Cancel</button>
          <button type="button" onClick={onSubmit} disabled={isPending || !newRoleName} className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-2">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Role
          </button>
        </div>
      </div>
    </div>
  );
}

interface CreateModuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  newModuleName: string;
  setNewModuleName: (val: string) => void;
  newModuleDesc: string;
  setNewModuleDesc: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
}

export function CreateModuleModal({
  isOpen, onClose, newModuleName, setNewModuleName, newModuleDesc, setNewModuleDesc, onSubmit, isPending
}: CreateModuleModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm transition-opacity">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-stone-100 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
            <Plus className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-stone-900">New Module</h3>
            <p className="text-xs text-stone-500 mt-1">Creates a new resource and auto-generates permissions.</p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="p-6 space-y-5 bg-stone-50/30">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Module Name <span className="text-stone-400 font-normal">(lowercase, no spaces)</span></label>
            <input 
              required 
              type="text"
              placeholder="e.g. billing, inventory" 
              value={newModuleName} 
              onChange={(e) => setNewModuleName(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))} 
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 placeholder-stone-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none sm:text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Description (Optional)</label>
            <textarea placeholder="What is this module for?" value={newModuleDesc} onChange={(e) => setNewModuleDesc(e.target.value)} rows={3} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-stone-900 placeholder-stone-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none sm:text-sm resize-none" />
          </div>
        </form>
        <div className="px-6 py-4 border-t border-stone-100 bg-white flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors">Cancel</button>
          <button type="button" onClick={onSubmit} disabled={isPending || !newModuleName} className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-2">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Module
          </button>
        </div>
      </div>
    </div>
  );
}
