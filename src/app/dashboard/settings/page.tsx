'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import { Save, Bell, Shield, Database, Globe, Sliders } from 'lucide-react';

function Toggle({ label, description, defaultOn = false }: { label: string; description: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-start justify-between py-4 border-b border-stone-100 last:border-0">
      <div>
        <div className="font-medium text-stone-800 text-sm">{label}</div>
        <div className="text-xs text-stone-500 mt-0.5">{description}</div>
      </div>
      <button
        onClick={() => setOn(!on)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ml-4 ${on ? 'bg-forest-600' : 'bg-stone-300'}`}
      >
        <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 shadow-sm">
      <div className="flex items-center gap-3 p-5 border-b border-stone-100">
        <div className="p-2 bg-forest-50 rounded-lg text-forest-700">{icon}</div>
        <h2 className="font-bold text-stone-800 font-display">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const [riskThreshold, setRiskThreshold] = useState(60);
  const [syncInterval, setSyncInterval] = useState('15');

  return (
    <div className="min-h-screen bg-stone-50">
      <Header title="System Settings" subtitle="Configure alert thresholds, notifications, and data sources" />

      <div className="p-6 space-y-6 max-w-3xl">
        {/* Alert Thresholds */}
        <Section icon={<Sliders className="w-4 h-4" />} title="Alert Thresholds">
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Minimum Risk Score to Trigger Alert: <span className="font-bold text-forest-700">{riskThreshold}</span>
              </label>
              <input
                type="range"
                min="20"
                max="90"
                value={riskThreshold}
                onChange={e => setRiskThreshold(Number(e.target.value))}
                className="w-full accent-forest-600"
              />
              <div className="flex justify-between text-xs text-stone-400 mt-1">
                <span>20 (sensitive)</span>
                <span>90 (critical only)</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">NDVI Drought Threshold</label>
                <input type="number" defaultValue="0.35" step="0.01" min="0" max="1"
                  className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Pest Pressure Alert Level (%)</label>
                <input type="number" defaultValue="70" min="0" max="100"
                  className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Rainfall Deficit Threshold (mm)</label>
                <input type="number" defaultValue="15" min="0"
                  className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Auto-escalate after (hours)</label>
                <input type="number" defaultValue="24" min="1"
                  className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400" />
              </div>
            </div>
          </div>
        </Section>

        {/* Notifications */}
        <Section icon={<Bell className="w-4 h-4" />} title="Notification Settings">
          <Toggle label="SMS Alerts to Extension Workers" description="Send SMS when a new alert is assigned to a worker" defaultOn />
          <Toggle label="Email Digest — Daily Summary" description="Morning email with previous day's alert summary" defaultOn />
          <Toggle label="Critical Alert Push Notification" description="Instant push to mobile for Level: Critical alerts" defaultOn />
          <Toggle label="Weekly Analytics Report" description="Auto-generate and email regional report every Monday" />
          <Toggle label="Escalation Reminders" description="Remind coordinator if alert is unacknowledged after 6 hours" defaultOn />

          <div className="mt-4">
            <label className="block text-xs font-medium text-stone-600 mb-1">Alert Recipient Emails (comma-separated)</label>
            <textarea
              defaultValue="s.kimani@extension.go.ke, coordinator@agri.go.ke"
              rows={2}
              className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400 resize-none"
            />
          </div>
        </Section>

        {/* Data Sources */}
        <Section icon={<Database className="w-4 h-4" />} title="Data Sources & Sync">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Sync Interval (minutes)</label>
              <select
                value={syncInterval}
                onChange={e => setSyncInterval(e.target.value)}
                className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400"
              >
                <option value="5">Every 5 minutes</option>
                <option value="15">Every 15 minutes</option>
                <option value="30">Every 30 minutes</option>
                <option value="60">Every 1 hour</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Satellite Provider</label>
              <select className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-400">
                <option>Sentinel-2 (ESA)</option>
                <option>Landsat-9 (USGS)</option>
                <option>PlanetScope</option>
              </select>
            </div>
          </div>

          <Toggle label="Weather API Integration" description="Pull real-time weather from ICPAC regional service" defaultOn />
          <Toggle label="Soil Moisture Sensors" description="Connect to IoT sensor network (342 active nodes)" defaultOn />
          <Toggle label="Field Survey Import" description="Auto-import ODK/KoBoCollect survey submissions" defaultOn />
          <Toggle label="Market Price Feed" description="Integrate commodity price data for harvest advisories" />
        </Section>

        {/* Security */}
        <Section icon={<Shield className="w-4 h-4" />} title="Access & Security">
          <Toggle label="Two-Factor Authentication" description="Require 2FA for all system logins" defaultOn />
          <Toggle label="Audit Log" description="Log all alert status changes and user actions" defaultOn />
          <Toggle label="Role-Based Access Control" description="Restrict data editing to senior extension officers" defaultOn />
          <Toggle label="API Access" description="Allow external systems to read alert data via REST API" />
        </Section>

        {/* System Info */}
        <Section icon={<Globe className="w-4 h-4" />} title="System Information">
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ['System Version', 'FarmerXential v2.4.1'],
              ['Database', 'PostgreSQL 16.2'],
              ['Last Backup', '2026-05-16 03:00 UTC'],
              ['Uptime', '99.7% (30-day)'],
              ['Regions Monitored', '6'],
              ['Active Sensors', '342 / 360'],
              ['Total Alerts (Season)', '47'],
              ['Data Retention', '5 years'],
            ].map(([key, val]) => (
              <div key={key} className="bg-stone-50 rounded-lg p-3">
                <div className="text-xs text-stone-400">{key}</div>
                <div className="font-medium text-stone-700 mt-0.5">{val}</div>
              </div>
            ))}
          </div>
        </Section>

        <div className="flex gap-3 pb-6">
          <button className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            Save All Settings
          </button>
          <button className="btn-secondary">Reset to Defaults</button>
        </div>
      </div>
    </div>
  );
}
