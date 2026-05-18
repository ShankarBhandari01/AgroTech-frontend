import { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: { value: number; label: string };
  variant?: 'default' | 'critical' | 'warning' | 'success';
}

const variantStyles = {
  default: 'bg-white border-stone-200',
  critical: 'bg-red-50 border-red-200',
  warning: 'bg-orange-50 border-orange-200',
  success: 'bg-green-50 border-green-200',
};

const variantValueColor = {
  default: 'text-stone-800',
  critical: 'text-red-700',
  warning: 'text-orange-700',
  success: 'text-green-700',
};

export default function StatsCard({ title, value, subtitle, icon, trend, variant = 'default' }: StatsCardProps) {
  return (
    <div className={`rounded-xl border shadow-sm p-5 ${variantStyles[variant]}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-stone-500 font-medium mb-1">{title}</p>
          <p className={`text-3xl font-bold font-display ${variantValueColor[variant]}`}>{value}</p>
          {subtitle && <p className="text-xs text-stone-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${variant === 'critical' ? 'bg-red-100' : variant === 'warning' ? 'bg-orange-100' : variant === 'success' ? 'bg-green-100' : 'bg-stone-100'}`}>
          {icon}
        </div>
      </div>

      {trend && (
        <div className="mt-3 flex items-center gap-1.5">
          <span className={`text-xs font-semibold ${trend.value > 0 ? 'text-red-500' : 'text-green-500'}`}>
            {trend.value > 0 ? '↑' : '↓'} {Math.abs(trend.value)}
          </span>
          <span className="text-xs text-stone-400">{trend.label}</span>
        </div>
      )}
    </div>
  );
}
