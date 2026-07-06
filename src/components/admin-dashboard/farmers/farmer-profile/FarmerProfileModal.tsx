
'use client';

import { useEffect, useState } from 'react';
import { X, } from 'lucide-react';
import { Farmer } from '@/types';import { FarmerProfile } from './farmer-profile';
;

export const FarmerProfileModal = ({
  farmer,
  onClose,
}: {
  farmer: Farmer;
  onClose: () => void;
}) => {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex bg-stone-900/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full flex-col overflow-y-auto bg-[#f4f1ea]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-[#f4f1ea]/95 px-6 py-4 backdrop-blur">
          <div>
            <p className="text-sm font-semibold text-stone-900">
              Farmer Profile
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close farmer profile"
            className="rounded-lg p-2 text-stone-500 hover:bg-red-500/90 hover:text-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-auto w-full max-w-5xl px-6 py-6">
          <FarmerProfile farmer={farmer} />
        </div>
      </div>
    </div>
  );
}