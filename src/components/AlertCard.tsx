'use client';
import { Alert } from '@/types';
import { alertLevelColor, interventionLabel, interventionIcon, formatDate, riskScoreColor, riskScoreBar } from '@/lib/utils';
import { Clock, Users, Maximize2, CheckCircle2, AlertCircle, Eye, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface AlertCardProps {
  alert: Alert;
  compact?: boolean;
}

const statusIcon = {
  active: <AlertCircle className="w-3.5 h-3.5 text-amber-600" />,
  acknowledged: <Eye className="w-3.5 h-3.5 text-sky-600" />,
  resolved: <CheckCircle2 className="w-3.5 h-3.5 text-primary" />,
};

const statusLabel = {
  active: 'Active',
  acknowledged: 'Acknowledged',
  resolved: 'Resolved',
};

const levelBadgeStyles = {
  critical: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  high: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  medium: 'bg-yellow-50 text-yellow-800 border-yellow-200/80 dark:bg-yellow-500/15 dark:text-yellow-300 dark:border-yellow-500/30',
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
};

export default function AlertCard({ alert, compact = false }: AlertCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ translateY: -2 }}
      transition={{ duration: 0.2 }}
      className={`relative overflow-hidden rounded-2xl bg-surface border border-line/80 p-4 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] hover:shadow-[0_4px_12px_0_rgba(0,0,0,0.06)] transition-all ${
        alert.level === 'critical' ? 'ring-1 ring-rose-300/80' : ''
      }`}
    >
      {/* Top Level Accent Bar */}
      <div
        className={`absolute top-0 left-0 right-0 h-1 ${
          alert.level === 'critical'
            ? 'bg-rose-500'
            : alert.level === 'high'
            ? 'bg-amber-500'
            : alert.level === 'medium'
            ? 'bg-yellow-500'
            : 'bg-emerald-500'
        }`}
      />

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                levelBadgeStyles[alert.level] || 'bg-subtle text-content'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  alert.level === 'critical'
                    ? 'bg-rose-500 animate-ping'
                    : alert.level === 'high'
                    ? 'bg-amber-500'
                    : alert.level === 'medium'
                    ? 'bg-yellow-500'
                    : 'bg-emerald-500'
                }`}
              />
              {alert.level}
            </span>

            <span className="text-muted text-xs font-medium flex items-center gap-1 bg-subtle/80 px-2 py-0.5 rounded-md">
              {interventionIcon(alert.type)} {interventionLabel(alert.type)}
            </span>

            <div className="flex items-center gap-1 text-xs text-muted font-medium">
              {statusIcon[alert.status]}
              <span>{statusLabel[alert.status]}</span>
            </div>
          </div>

          <h3 className="font-bold text-content text-xs sm:text-sm leading-snug line-clamp-2">
            {alert.title}
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-xs text-muted font-medium truncate">
              {alert.region_name}
            </p>
            {/* View on Map Cross-link Shortcut */}
            <Link
              href={`/dashboard/map?regionId=${alert.region_id}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-strong hover:text-primary bg-primary-soft border border-primary/25 px-2 py-0.5 rounded-md transition hover:bg-primary-soft/80"
              title="View on Geospatial Risk Map"
            >
              <MapPin className="w-3 h-3 text-primary" />
              <span>Map</span>
            </Link>
          </div>
        </div>

        {/* Risk Score Display */}
        <div className="flex-shrink-0 text-right bg-subtle p-2 rounded-xl border border-line">
          <div className={`text-xl sm:text-2xl font-black font-mono tracking-tight ${riskScoreColor(alert.risk_score)}`}>
            {alert.risk_score}
          </div>
          <div className="text-[10px] font-bold text-faint uppercase tracking-wider">Risk Score</div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 bg-subtle rounded-full mb-3 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${riskScoreBar(alert.risk_score)}`}
          style={{ width: `${alert.risk_score}%` }}
        />
      </div>

      {!compact && (
        <p className="text-xs text-content leading-relaxed mb-3 line-clamp-2">{alert.description}</p>
      )}

      {/* Footer Stats Row */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted font-medium pt-2 border-t border-line">
        <span className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-faint" />
          <span className="truncate">{alert.affected_farmers.toLocaleString()} farmers</span>
        </span>
        <span className="flex items-center gap-1.5">
          <Maximize2 className="w-3.5 h-3.5 text-faint" />
          <span className="truncate">{alert.affected_hectares.toLocaleString()} ha</span>
        </span>
        <span className="flex items-center gap-1 md:ml-auto text-faint">
          <Clock className="w-3.5 h-3.5" />
          <span className="truncate">{formatDate(alert.issued_at)}</span>
        </span>
      </div>

      {alert.assigned_to && (
        <div className="mt-2 pt-2 border-t border-line text-xs text-muted font-medium truncate">
          Assigned extension agent: <span className="font-semibold text-content">{alert.assigned_to}</span>
        </div>
      )}
    </motion.div>
  );
}
