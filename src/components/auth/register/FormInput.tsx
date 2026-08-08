'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';

interface FormInputProps {
  label: string;
  name: string;
  type?: string;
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

const FormInput: React.FC<FormInputProps> = ({
  label,
  name,
  type = 'text',
  placeholder,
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
  const hasError = touched && error;

  return (
    <div className="space-y-2">
      <label
        htmlFor={name}
        className="block text-sm font-semibold text-content"
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        aria-invalid={hasError ? 'true' : 'false'}
        aria-describedby={hasError ? `${name}-error` : helperText ? `${name}-helper` : undefined}
        className={`w-full px-4 py-3 rounded-lg border-2 transition-all duration-200 focus:outline-none text-content placeholder:text-faint
          ${
            hasError
              ? 'bg-surface border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
              : 'border-line bg-surface focus:border-green-500 focus:ring-2 focus:ring-green-100'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed bg-subtle' : ''}
        `}
      />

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
          className="text-xs text-muted"
        >
          {helperText}
        </p>
      )}
    </div>
  );
};

export default FormInput;
