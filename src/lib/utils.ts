import { AlertLevel, InterventionType } from '@/types';
import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function alertLevelColor(level: AlertLevel): string {
  const map: Record<AlertLevel, string> = {
    critical: 'bg-red-100 text-red-800 border-red-300',
    high: 'bg-orange-100 text-orange-800 border-orange-300',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    low: 'bg-green-100 text-green-800 border-green-300',
  };
  return map[level];
}

export function alertLevelDot(level: AlertLevel): string {
  const map: Record<AlertLevel, string> = {
    critical: 'bg-red-500',
    high: 'bg-orange-500',
    medium: 'bg-yellow-500',
    low: 'bg-green-500',
  };
  return map[level];
}

export function alertLevelBorder(level: AlertLevel): string {
  const map: Record<AlertLevel, string> = {
    critical: 'border-l-red-500',
    high: 'border-l-orange-500',
    medium: 'border-l-yellow-500',
    low: 'border-l-green-500',
  };
  return map[level];
}

export function interventionLabel(type: InterventionType | string): string {
  const map: Record<string, string> = {
    pest_control: 'Pest Control',
    irrigation: 'Irrigation',
    fertilizer: 'Fertilizer',
    disease_management: 'Disease Management',
    harvest_advisory: 'Harvest Advisory',
    credit_support: 'Credit Support',
  };
  return map[type] || type;
}

export function interventionIcon(type: InterventionType | string): string {
  const map: Record<string, string> = {
    pest_control: '🦗',
    irrigation: '💧',
    fertilizer: '🌱',
    disease_management: '🔬',
    harvest_advisory: '🌾',
    credit_support: '💰',
  };
  return map[type] || '📌';
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

export function riskScoreColor(score: number): string {
  if (score >= 80) return 'text-red-600';
  if (score >= 60) return 'text-orange-600';
  if (score >= 40) return 'text-yellow-600';
  return 'text-green-600';
}

export function riskScoreBar(score: number): string {
  if (score >= 80) return 'bg-red-500';
  if (score >= 60) return 'bg-orange-500';
  if (score >= 40) return 'bg-yellow-500';
  return 'bg-green-500';
}
