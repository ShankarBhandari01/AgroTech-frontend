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
          // bg-primary-soft, not bg-green-50: the latter is a fixed light colour, so a selected
          // card stayed near-white in the dark theme with light text on it. Now that Farmer is
          // pre-selected the card is ALWAYS in this state, which made it permanent.
          ? 'border-primary bg-primary-soft shadow-sm'
          : 'border-line bg-surface hover:border-primary/40 hover:bg-subtle'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
      // A radio announces its state through aria-checked; aria-pressed is for toggle buttons and is
      // ignored on this role, so a screen reader was told nothing about which role was selected.
      role="radio"
      aria-checked={selected}
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-1 transition-colors ${selected ? 'text-primary-strong' : 'text-faint'
            }`}
        >
          {ROLE_ICONS[id] || <Users className="w-6 h-6" />}
        </div>

        <div className="flex-1">
          <h3 className="font-semibold text-content text-sm">{title}</h3>
          <p className="text-xs text-muted mt-1">{description}</p>
        </div>

        <div
          className={`flex-shrink-0 w-4 h-4 rounded-full border-2 mt-1 transition-all
            ${selected
              ? 'border-green-500 bg-green-500'
              : 'border-line-strong'
            }
          `}
        />
      </div>
    </button>
  );
};

export default RoleCard;
