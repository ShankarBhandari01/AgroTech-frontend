'use client';

import { AlertTriangle } from 'lucide-react';
import Portal from './dialogProtal';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
};

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmText = 'Yes',
  cancelText = 'Cancel',
  loading = false,
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
        <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div className="p-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-7 w-7 text-red-600" />
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-xl font-bold text-stone-900">{title}</h2>

              <p className="mt-2 text-sm leading-6 text-stone-600">
                {description}
              </p>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={onCancel}
                disabled={loading}
                className="flex-1 rounded-xl border border-stone-300 px-4 py-3 font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-50"
              >
                {cancelText}
              </button>

              <button
                onClick={onConfirm}
                disabled={loading}
                className={`flex-1 rounded-xl px-4 py-3 font-semibold text-white transition disabled:opacity-50 ${danger
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-green-600 hover:bg-green-700'
                  }`}
              >
                {loading ? 'Please wait...' : confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}