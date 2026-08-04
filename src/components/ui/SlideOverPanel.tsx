'use client';

import { ReactNode, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface SlideOverPanelProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  /** sm ~ 28rem, md ~ 42rem, lg ~ 56rem, xl ~ 72rem, full = whole viewport (all cap out at 100vw on
   *  mobile regardless). */
  width?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  footer?: ReactNode;
  children: ReactNode;
  /** When true, ESC and backdrop-click are ignored — for panels with an in-progress edit that
   *  shouldn't be discarded by an accidental outside click (e.g. UserProfileModal's inline
   *  section editing). The panel's own close (X) button still works. */
  preventClose?: boolean;
}

const WIDTH_CLASS: Record<NonNullable<SlideOverPanelProps['width']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-none',
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Shared slide-over drawer shell — previously reimplemented independently in WorkerProfileModal,
 * UserModal, and several other admin-dashboard modals (identical backdrop/animation/header/footer
 * scaffold copy-pasted each time, each with its own slightly-different fixed, non-responsive
 * padding). Header/body/footer padding is responsive (tighter on mobile) so a `w-full` drawer on
 * a narrow viewport doesn't lose most of its usable width to fixed 32px+ side padding.
 */
export default function SlideOverPanel({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  width = 'md',
  footer,
  children,
  preventClose = false,
}: SlideOverPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !preventClose) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose, preventClose]);

  // Focus trap + restore-on-close — previously ESC/backdrop-close was the only keyboard-accessible
  // affordance; Tab could escape the panel into the page behind it, and closing never returned
  // focus to whatever triggered the panel (e.g. the "Add Farmer" button), dropping keyboard users
  // back at the top of the page instead.
  useEffect(() => {
    if (!isOpen) return;

    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusables = panel?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    (focusables && focusables[0] ? focusables[0] : panel)?.focus();

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !panelRef.current) return;
      const nodes = panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleTab);

    return () => {
      window.removeEventListener('keydown', handleTab);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 bg-stone-900/30 cursor-pointer"
            onClick={() => !preventClose && onClose()}
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={`relative w-full ${WIDTH_CLASS[width]} bg-subtle h-full shadow-2xl border-l border-line flex flex-col z-10 overflow-hidden`}
          >
            <div className="flex-none px-4 sm:px-8 py-4 sm:py-6 bg-surface border-b border-line flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {icon && <div className="p-2 sm:p-2.5 bg-primary-soft rounded-xl shrink-0">{icon}</div>}
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-xl font-bold text-content truncate">{title}</h2>
                  {subtitle && (
                    <p className="text-xs sm:text-sm text-muted font-medium truncate">{subtitle}</p>
                  )}
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-faint hover:text-muted hover:bg-subtle rounded-full transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-8 custom-scrollbar">{children}</div>

            {footer && (
              <div className="flex-none px-4 sm:px-8 py-3.5 sm:py-5 bg-surface border-t border-line flex flex-wrap justify-end gap-3 items-center">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
