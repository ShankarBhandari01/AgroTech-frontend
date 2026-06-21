'use client';

import React from 'react';
import { Check, X } from 'lucide-react';

interface PasswordRequirement {
  label: string;
  met: boolean;
}

interface PasswordStrengthProps {
  password: string;
  showRequirements?: boolean;
}

const PasswordStrength: React.FC<PasswordStrengthProps> = ({
  password,
  showRequirements = true,
}) => {
  const requirements: PasswordRequirement[] = [
    {
      label: 'At least 8 characters',
      met: password.length >= 8,
    },
    {
      label: 'One uppercase letter (A-Z)',
      met: /[A-Z]/.test(password),
    },
    {
      label: 'One lowercase letter (a-z)',
      met: /[a-z]/.test(password),
    },
    {
      label: 'One number (0-9)',
      met: /[0-9]/.test(password),
    },
    {
      label: 'One special character (!@#$%^&*)',
      met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
    },
  ];

  const metCount = requirements.filter((r) => r.met).length;
  const strength = Math.round((metCount / requirements.length) * 100);

  const getStrengthLabel = (score: number): string => {
    if (score === 0) return 'None';
    if (score <= 20) return 'Very Weak';
    if (score <= 40) return 'Weak';
    if (score <= 60) return 'Fair';
    if (score <= 80) return 'Good';
    return 'Strong';
  };

  const getStrengthColor = (score: number): string => {
    if (score === 0) return 'bg-stone-200';
    if (score <= 20) return 'bg-red-500';
    if (score <= 40) return 'bg-orange-500';
    if (score <= 60) return 'bg-yellow-500';
    if (score <= 80) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const getStrengthTextColor = (score: number): string => {
    if (score === 0) return 'text-stone-600';
    if (score <= 20) return 'text-red-600';
    if (score <= 40) return 'text-orange-600';
    if (score <= 60) return 'text-yellow-600';
    if (score <= 80) return 'text-blue-600';
    return 'text-green-600';
  };

  return (
    <div className="space-y-3">
      {/* Strength Bar */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-medium text-stone-600">Password Strength</span>
          <span className={`text-xs font-semibold ${getStrengthTextColor(strength)}`}>
            {getStrengthLabel(strength)}
          </span>
        </div>
        <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${getStrengthColor(strength)}`}
            style={{ width: `${strength}%` }}
            aria-valuenow={strength}
            aria-valuemin={0}
            aria-valuemax={100}
            role="progressbar"
            aria-label="Password strength"
          />
        </div>
      </div>

      {/* Requirements Checklist */}
      {showRequirements && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-stone-700">Requirements:</p>
          <div className="space-y-1">
            {requirements.map((req, index) => (
              <div
                key={index}
                className="flex items-center gap-2 text-xs text-stone-600"
              >
                {req.met ? (
                  <Check className="w-4 h-4 text-green-600" aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 text-red-400" aria-hidden="true" />
                )}
                <span className={req.met ? 'text-green-700' : 'text-stone-600'}>
                  {req.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PasswordStrength;
