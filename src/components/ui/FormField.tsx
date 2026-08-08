'use client';

import {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  forwardRef,
} from 'react';
import clsx from 'clsx';

interface FieldProps {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Label + control + error/hint wrapper — the label/error markup that was hand-repeated around
 * every input across add-farmer.modal.tsx, UserModal.tsx, and UserProfileModal.tsx. Only handles
 * the surrounding chrome; the control itself (Input/Select/Textarea below, or something bespoke
 * like a chip toggle) is passed as children so this doesn't constrain what a field can contain.
 */
export function Field({ label, error, hint, required, className, children }: FieldProps) {
  return (
    <div className={className}>
      <label className="block text-xs font-semibold text-content uppercase tracking-wider mb-2">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-rose-500 font-medium">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

type Variant = 'default' | 'compact';

// The two input styles already coexisting side by side in UserModal.tsx: "default" is the
// stone-toned, error-aware style used for top-level identity/contact fields; "compact" is the
// smaller emerald-toned style used inside role-specific profile sub-sections. Kept as two
// variants rather than merged into one so neither section's existing look changes.
function controlClassName(variant: Variant, hasError: boolean, extra?: string) {
  if (variant === 'compact') {
    return clsx(
      // text-content and placeholder:text-faint are not optional here: without an explicit colour
      // the control inherits whatever the ancestor sets, which in dark theme can land light text on
      // a light background. The default variant has always set them; this one had not.
      'w-full px-3 py-2 bg-surface border rounded-lg text-sm text-content placeholder:text-faint focus:ring-1 focus:outline-none transition-colors',
      hasError ? 'border-rose-300 focus:ring-rose-400' : 'border-primary/25 focus:ring-primary',
      extra,
    );
  }
  return clsx(
    'w-full rounded-xl border bg-subtle px-4 py-2.5 text-content placeholder:text-faint focus:bg-surface focus:outline-none focus:ring-2 transition-all text-sm font-medium',
    hasError
      ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20'
      : 'border-line focus:border-primary focus:ring-primary/20',
    extra,
  );
}

interface ControlProps {
  error?: boolean;
  variant?: Variant;
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & ControlProps>(
  function Input({ error, variant = 'default', className, ...props }, ref) {
    return <input ref={ref} className={controlClassName(variant, !!error, className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & ControlProps>(
  function Select({ error, variant = 'default', className, ...props }, ref) {
    return <select ref={ref} className={controlClassName(variant, !!error, className)} {...props} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & ControlProps>(
  function Textarea({ error, variant = 'default', className, ...props }, ref) {
    return <textarea ref={ref} className={controlClassName(variant, !!error, className)} {...props} />;
  },
);
