'use client';

import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, Lock } from 'lucide-react';
import clsx from 'clsx';

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  required?: boolean;
  /** Overrides only the idle-state background (add-farmer nests this in an already-tinted box
   *  and wants a plain white input; UserModal renders it directly on a white card and wants the
   *  stone-tinted-until-focus look) — everything else about the control stays identical. */
  inputClassName?: string;
}

/**
 * Password input + show/hide + copy-to-clipboard, previously reimplemented with separate local
 * state (and separately-typed charset generator) in both add-farmer.modal.tsx and UserModal.tsx.
 * Generation itself lives in `generateRandomPassword` (lib/utils/password.ts) and is triggered by
 * the caller's own "Generate New" button, since that button's placement/styling differs between
 * the two call sites.
 */
export function PasswordInput({ value, onChange, error, required, inputClassName }: PasswordInputProps) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <div className="relative flex items-center">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Lock className="h-4 w-4 text-faint" />
      </div>
      <input
        required={required}
        type={show ? 'text' : 'password'}
        className={clsx(
          'w-full rounded-xl border pl-10 pr-24 py-2.5 text-content focus:outline-none focus:ring-2 transition-all text-sm font-mono tracking-wider font-semibold',
          inputClassName ?? 'bg-subtle focus:bg-surface',
          error
            ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/20'
            : 'border-line focus:border-primary focus:ring-primary/20',
        )}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="absolute right-2 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="p-1.5 text-faint hover:text-muted rounded-lg hover:bg-subtle transition-colors"
          title={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => {
            if (value) {
              navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }
          }}
          className="p-1.5 text-faint hover:text-primary rounded-lg hover:bg-subtle transition-colors"
          title="Copy to clipboard"
        >
          {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
