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
  default: 'bg-surface border-line hover:border-line-strong',
  critical: 'bg-gradient-to-br from-rose-50/50 to-surface border-rose-200/80 hover:border-rose-300 dark:from-rose-500/10 dark:border-rose-500/30',
  warning: 'bg-gradient-to-br from-amber-50/50 to-surface border-amber-200/80 hover:border-amber-300 dark:from-amber-500/10 dark:border-amber-500/30',
  success: 'bg-gradient-to-br from-emerald-50/50 to-surface border-emerald-200/80 hover:border-emerald-300 dark:from-emerald-500/10 dark:border-emerald-500/30',
};

const variantValueColor = {
  default: 'text-content',
  critical: 'text-rose-700 dark:text-rose-300',
  warning: 'text-amber-800 dark:text-amber-300',
  success: 'text-emerald-700 dark:text-emerald-300',
};

const variantIconBg = {
  default: 'bg-subtle text-muted border-line',
  critical: 'bg-rose-100/80 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  warning: 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  success: 'bg-emerald-100/80 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
};

export default function StatsCard({ title, value, subtitle, icon, trend, variant = 'default' }: StatsCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-4 md:p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] hover:shadow-[0_4px_12px_0_rgba(0,0,0,0.06)] hover:-translate-y-[1px] transition-all duration-200 ${variantStyles[variant]}`}
    >
      {/* Top Accent Line */}
      <div
        className={`absolute top-0 left-0 right-0 h-1 ${
          variant === 'critical'
            ? 'bg-rose-500'
            : variant === 'warning'
            ? 'bg-amber-500'
            : variant === 'success'
            ? 'bg-emerald-500'
            : 'bg-transparent'
        }`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold text-muted uppercase tracking-wider mb-1 truncate">
            {title}
          </p>
          <p className={`text-2xl md:text-3xl font-extrabold font-mono tracking-tight truncate ${variantValueColor[variant]}`}>
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-muted font-medium mt-1 truncate">
              {subtitle}
            </p>
          )}
        </div>

        <div className={`p-2.5 rounded-xl border flex-shrink-0 shadow-xs ${variantIconBg[variant]}`}>
          {icon}
        </div>
      </div>

      {trend && (
        <div className="mt-3 pt-2.5 border-t border-line flex items-center gap-1.5 text-xs">
          <span
            className={`inline-flex items-center px-1.5 py-0.5 rounded-md font-bold text-[11px] ${
              trend.value > 0
                ? 'bg-rose-50 text-rose-600 border border-rose-200/60 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30'
                : 'bg-emerald-50 text-emerald-600 border border-emerald-200/60 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
            }`}
          >
            {trend.value > 0 ? '↑' : '↓'} {Math.abs(trend.value)}
          </span>
          <span className="text-faint font-medium truncate">{trend.label}</span>
        </div>
      )}
    </div>
  );
}
