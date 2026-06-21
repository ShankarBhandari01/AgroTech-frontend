'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';

interface PasswordInputProps {
  label: string;
  name: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  error?: string;
  touched?: boolean;
  disabled?: boolean;
  required?: boolean;
  autoComplete?: string;
  helperText?: string;
}

const PasswordInput: React.FC<PasswordInputProps> = ({
  label,
  name,
  placeholder = '••••••••',
  value,
  onChange,
  onBlur,
  error,
  touched,
  disabled = false,
  required = false,
  autoComplete,
  helperText,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const hasError = touched && error;

  return (
    <div className="space-y-2">
      <label
        htmlFor={name}
        className="block text-sm font-semibold text-stone-900"
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      <div className="relative">
        <input
          id={name}
          name={name}
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={hasError ? 'true' : 'false'}
          aria-describedby={hasError ? `${name}-error` : helperText ? `${name}-helper` : undefined}
          className={`w-full px-4 py-3 rounded-lg border-2 transition-all duration-200 focus:outline-none pr-12
            ${
              hasError
                ? 'border-red-400 bg-red-50 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                : 'border-stone-200 bg-white focus:border-green-500 focus:ring-2 focus:ring-green-100'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed bg-stone-100' : ''}
          `}
        />

        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          disabled={disabled}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-700 transition disabled:opacity-50"
        >
          {showPassword ? (
            <EyeOff className="w-5 h-5" />
          ) : (
            <Eye className="w-5 h-5" />
          )}
        </button>
      </div>

      {hasError && (
        <div
          id={`${name}-error`}
          className="flex items-center gap-2 text-sm text-red-600"
          role="alert"
        >
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {!hasError && helperText && (
        <p
          id={`${name}-helper`}
          className="text-xs text-stone-500"
        >
          {helperText}
        </p>
      )}
    </div>
  );
};

export default PasswordInput;
