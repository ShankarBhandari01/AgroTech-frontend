
'use client';

import { useEffect, useState } from 'react';
import { X, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Farmer } from '@/types';
import { FarmerProfile } from './farmer-profile';

export const FarmerProfileModal = ({
  farmer,
  onClose,
}: {
  farmer: Farmer;
  onClose: () => void;
}) => {
  const [isEditing, setIsEditing] = useState(false);

  const handleBackdropClick = () => {
    if (!isEditing) {
      onClose();
    }
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isEditing) onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, isEditing]);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm"
          onClick={handleBackdropClick}
        />

        <motion.div
          initial={{ x: '100%', opacity: 0.5 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0.5 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed inset-y-0 right-0 z-50 w-full md:w-[85vw] lg:w-[1050px] bg-subtle shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header Bar */}
          <div className="flex-none px-6 py-4 bg-surface border-b border-line/80 flex items-center justify-between shadow-sm z-10">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-primary-soft rounded-2xl border border-primary/20">
                <UserCheck className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-content leading-tight">
                  {[farmer.firstName, farmer.lastName].filter(Boolean).join(' ').trim() || ((farmer as any).profile?.nin ? `Farmer • NIN ${(farmer as any).profile.nin}` : 'Farmer')}
                </h2>
                <p className="text-xs text-muted font-medium">
                  Farmer Profile & ML Risk Assessment Engine
                </p>
              </div>
            </div>
          </div>

          {/* Scrollable Side-Panel Content */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 custom-scrollbar">
            <FarmerProfile farmer={farmer} onEditingChange={setIsEditing} />
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};