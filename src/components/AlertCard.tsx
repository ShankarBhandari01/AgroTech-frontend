'use client';
import { Alert } from '@/types';
import { alertLevelBorder, alertLevelColor, interventionLabel, interventionIcon, formatDate, riskScoreColor, riskScoreBar } from '@/lib/utils';
import { Clock, Users, Maximize2, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface AlertCardProps {
  alert: Alert;
  compact?: boolean;
}

const statusIcon = {
  active: <AlertCircle className="w-3.5 h-3.5 text-orange-500" />,
  acknowledged: <Eye className="w-3.5 h-3.5 text-blue-500" />,
  resolved: <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />,
};

const statusLabel = {
  active: 'Active',
  acknowledged: 'Acknowledged',
  resolved: 'Resolved',
};

export default function AlertCard({ alert, compact = false }: AlertCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01, translateY: -2 }}
      transition={{ duration: 0.2 }}
      className={`alert-card cursor-pointer shadow-sm hover:shadow-md transition-shadow ${alertLevelBorder(alert.level)} ${alert.level === 'critical' ? 'ring-1 ring-red-200' : ''}`}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`badge ${alertLevelColor(alert.level)} text-xs md:text-sm`}>
              <span className={`w-1.5 h-1.5 rounded-full ${alert.level === 'critical' ? 'bg-red-500 pulse-critical' : alert.level === 'high' ? 'bg-orange-500' : alert.level === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`} />
              {alert.level.toUpperCase()}
            </span>
            <span className="text-stone-400 text-xs">{interventionIcon(alert.type)} {interventionLabel(alert.type)}</span>
            <div className="flex items-center gap-1 text-xs text-stone-400">
              {statusIcon[alert.status]}
              <span>{statusLabel[alert.status]}</span>
            </div>
          </div>
          <h3 className="font-semibold text-stone-800 text-xs sm:text-sm leading-snug line-clamp-2">{alert.title}</h3>
          <div className="text-xs text-stone-500 mt-0.5 truncate">{alert.region_name}</div>
        </div>

        {/* Risk Score */}
        <div className="flex-shrink-0 text-right">
          <div className={`text-xl sm:text-2xl font-bold font-mono ${riskScoreColor(alert.risk_score)}`}>
            {alert.risk_score}
          </div>
          <div className="text-xs text-stone-400">risk score</div>
        </div>
      </div>

      {/* Risk bar */}
      <div className="h-1.5 bg-stone-100 rounded-full mb-3">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${riskScoreBar(alert.risk_score)}`}
          style={{ width: `${alert.risk_score}%` }}
        />
      </div>

      {!compact && (
        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-3 line-clamp-2">{alert.description}</p>
      )}

      {/* Stats Row */}
      <div className="flex flex-wrap items-center gap-2 md:gap-4 text-xs text-stone-500">
        <span className="flex items-center gap-1">
          <Users className="w-3.5 h-3.5" />
          <span className="truncate">{alert.affected_farmers.toLocaleString()} farmers</span>
        </span>
        <span className="flex items-center gap-1">
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="truncate">{alert.affected_hectares.toLocaleString()} ha</span>
        </span>
        <span className="flex items-center gap-1 md:ml-auto">
          <Clock className="w-3.5 h-3.5" />
          <span className="truncate">{formatDate(alert.issued_at)}</span>
        </span>
      </div>

      {alert.assigned_to && (
        <div className="mt-2 pt-2 border-t border-stone-100 text-xs text-stone-500 truncate">
          Assigned to: <span className="font-medium text-stone-700">{alert.assigned_to}</span>
        </div>
      )}
    </motion.div>
  );
}
