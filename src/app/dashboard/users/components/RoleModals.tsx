import React from 'react';
import { Shield, Plus, Loader2 } from 'lucide-react';
import SlideOverPanel from '@/components/ui/SlideOverPanel';
import { Field, Input, Textarea } from '@/components/ui/FormField';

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
  return (
    <SlideOverPanel
      isOpen={isOpen}
      onClose={onClose}
      width="sm"
      icon={<Shield className="h-5 w-5 text-emerald-600" />}
      title="New Role"
      footer={
        <>
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors">Cancel</button>
          <button type="button" onClick={onSubmit} disabled={isPending || !newRoleName} className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-2">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Role
          </button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="Role Name" hint="Auto-formatted to uppercase with underscores.">
          <Input
            required
            type="text"
            placeholder="e.g. FIELD_AGENT"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
          />
        </Field>
        <Field label="Description">
          <Textarea
            placeholder="Describe the purpose of this role..."
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
            rows={3}
            className="resize-none"
          />
        </Field>
      </form>
    </SlideOverPanel>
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
  return (
    <SlideOverPanel
      isOpen={isOpen}
      onClose={onClose}
      width="sm"
      icon={<Plus className="h-5 w-5 text-emerald-600" />}
      title="New Module"
      subtitle="Creates a new resource and auto-generates permissions."
      footer={
        <>
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors">Cancel</button>
          <button type="button" onClick={onSubmit} disabled={isPending || !newModuleName} className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-2">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Module
          </button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label={<>Module Name <span className="text-stone-400 font-normal normal-case tracking-normal">(lowercase, no spaces)</span></>}>
          <Input
            required
            type="text"
            placeholder="e.g. billing, inventory"
            value={newModuleName}
            onChange={(e) => setNewModuleName(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))}
            className="bg-white"
          />
        </Field>
        <Field label="Description (Optional)">
          <Textarea
            placeholder="What is this module for?"
            value={newModuleDesc}
            onChange={(e) => setNewModuleDesc(e.target.value)}
            rows={3}
            className="resize-none"
          />
        </Field>
      </form>
    </SlideOverPanel>
  );
}
