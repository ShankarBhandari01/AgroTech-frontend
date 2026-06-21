'use client';

import React from 'react';
import { Users, TrendingUp, Shield } from 'lucide-react';

interface RoleCardProps {
  id: string;
  title: string;
  description: string;
  selected: boolean;
  onChange: (roleId: string) => void;
  disabled?: boolean;
}

const ROLE_ICONS: Record<string, React.ReactNode> = {
  farmer: <Users className="w-6 h-6" />,
  buyer: <TrendingUp className="w-6 h-6" />,
  admin: <Shield className="w-6 h-6" />,
};

const RoleCard: React.FC<RoleCardProps> = ({
  id,
  title,
  description,
  selected,
  onChange,
  disabled = false,
}) => {
  return (
    <button
      type="button"
      onClick={() => onChange(id)}
      disabled={disabled}
      className={`relative w-full p-4 rounded-xl border-2 transition-all duration-200 text-left
        ${selected
          ? 'border-green-500 bg-green-50 shadow-sm'
          : 'border-stone-200 bg-white hover:border-green-300 hover:bg-stone-50'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
      aria-pressed={selected}
      role="radio"
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-1 transition-colors ${selected ? 'text-green-600' : 'text-stone-400'
            }`}
        >
          {ROLE_ICONS[id] || <Users className="w-6 h-6" />}
        </div>

        <div className="flex-1">
          <h3 className="font-semibold text-stone-900 text-sm">{title}</h3>
          <p className="text-xs text-stone-600 mt-1">{description}</p>
        </div>

        <div
          className={`flex-shrink-0 w-4 h-4 rounded-full border-2 mt-1 transition-all
            ${selected
              ? 'border-green-500 bg-green-500'
              : 'border-stone-300'
            }
          `}
        />
      </div>
    </button>
  );
};

export default RoleCard;
