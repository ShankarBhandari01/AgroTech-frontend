'use client';

import { useState } from 'react';
import { 
  Save, Bell, Shield, Database, Sliders,
  Building, Smartphone, Monitor, Loader2, LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useActiveSessions, useRevokeSessionMutation, useRevokeAllOtherSessionsMutation } from '@/lib/queries/login/auth';
import { useSettings, useUpdateSettings } from '@/lib/queries/dashboard/dashboard';
import { useSnackbar } from 'notistack';
import { useConfirm } from '@/components/dialog-box/ConfirmDialogProvider';

function parseUserAgent(ua: string): string {
  if (!ua || ua.toLowerCase() === 'node' || ua === 'Unknown Device') return 'Unknown Device';
  
  let browser = 'Unknown Browser';
  if (ua.includes('Chrome') && !ua.includes('Edg') && !ua.includes('OPR')) browser = 'Chrome';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('OPR')) browser = 'Opera';

  let os = 'Unknown OS';
  if (ua.includes('Mac OS')) os = 'macOS';
  else if (ua.includes('Windows NT 10.0')) os = 'Windows 10/11';
  else if (ua.includes('Windows NT')) os = 'Windows';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  return `${browser} on ${os}`;
}

function Toggle({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-line last:border-0">
      <div className="pr-8">
        <div className="text-sm font-medium text-content">{label}</div>
        <div className="text-sm text-muted mt-0.5">{description}</div>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors duration-200 ease-in-out ${checked ? 'bg-primary' : 'bg-line'}`}
      >
        <span className="sr-only">Toggle {label}</span>
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-surface shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-2' : '-translate-x-2'}`}
        />
      </button>
    </div>
  );
}

function SettingsSection({ 
  id, 
  title, 
  description, 
  children, 
  isActive,
  onSave,
  isSaving
}: { 
  id: string; 
  title: string; 
  description: string; 
  children: React.ReactNode; 
  isActive: boolean;
  onSave: () => void;
  isSaving: boolean;
}) {
  if (!isActive) return null;
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      <div className="mb-6">
        <h2 className="text-lg font-medium text-content">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <div className="bg-surface shadow-sm ring-1 ring-line-strong rounded-xl overflow-hidden">
        <div className="px-4 py-5 sm:p-6 space-y-6">
          {children}
        </div>
        <div className="bg-subtle border-t border-line px-4 py-3 sm:px-6 flex justify-end">
          <button 
            type="button" 
            onClick={onSave}
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg shadow-sm hover:bg-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

const TABS = [
  { id: 'organization', name: 'Organization', icon: Building },
  { id: 'thresholds', name: 'Alert Thresholds', icon: Sliders },
  { id: 'notifications', name: 'Notifications', icon: Bell },
  { id: 'security', name: 'Security', icon: Shield },
  { id: 'integrations', name: 'Integrations', icon: Database },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('organization');
  
  const { data: settingsData, isLoading: isSettingsLoading } = useSettings();
  const { mutate: updateSettings, isPending: isUpdating } = useUpdateSettings();

  const { enqueueSnackbar } = useSnackbar();
  const { confirm } = useConfirm();

  const { data: activeSessions, isLoading: isLoadingSessions } = useActiveSessions();
  const revokeSessionMutation = useRevokeSessionMutation();
  const revokeAllMutation = useRevokeAllOtherSessionsMutation();

  // Edit buffer over the fetched settings. `edits` holds only what the user has changed; the
  // fetched object supplies everything else, and a fresh fetch (identity change) drops the buffer.
  // The previous version copied the whole server object into state from an effect, which rendered
  // an empty form on first paint and silently discarded in-flight edits on any background refetch.
  const [edits, setEdits] = useState<any>({});
  const [loadedFrom, setLoadedFrom] = useState<any>(null);

  if (settingsData && settingsData !== loadedFrom) {
    setLoadedFrom(settingsData);
    setEdits({});
  }

  const localSettings = { ...(settingsData ?? {}), ...edits };
  const setLocalSettings = (updater: any) =>
    setEdits((prev: any) =>
      typeof updater === 'function'
        ? { ...prev, ...updater({ ...(settingsData ?? {}), ...prev }) }
        : updater,
    );

  const handleRevoke = async (sessionId: string) => {
    const isConfirmed = await confirm({
      title: 'Revoke Session',
      description: 'Are you sure you want to revoke this session? The user will be immediately logged out of that device.',
      confirmText: 'Revoke',
      cancelText: 'Cancel',
      danger: true,
    });
    if (isConfirmed) {
      revokeSessionMutation.mutate(sessionId);
    }
  };

  const handleRevokeAll = async () => {
    const isConfirmed = await confirm({
      title: 'Sign out all other devices',
      description: 'Are you sure you want to sign out of all other devices? You will remain logged in on this device.',
      confirmText: 'Sign out all',
      cancelText: 'Cancel',
      danger: true,
    });
    if (isConfirmed) {
      revokeAllMutation.mutate();
    }
  };

  const handleChange = (key: string, value: any) => {
    setLocalSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    const { 
      tenantId, 
      tenant, 
      id, 
      createdAt, 
      updatedAt, 
      ...dataToSave 
    } = localSettings;

    updateSettings(dataToSave, {
      onSuccess: () => {
        enqueueSnackbar('Settings saved successfully', { variant: 'success' });
      },
      onError: (error: any) => {
        enqueueSnackbar(error.message || 'Failed to save settings', { variant: 'error' });
      }
    });
  };

  if (isSettingsLoading) {
    return (
      <div className="min-h-screen bg-app flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">
        <div className="lg:grid lg:grid-cols-12 lg:gap-8">
          
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 pb-8 lg:pb-0">
            <nav className="flex overflow-x-auto lg:flex-col space-x-2 lg:space-x-0 lg:space-y-1 relative pb-2 lg:pb-0 scrollbar-hide">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`group whitespace-nowrap flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors relative z-10 ${
                      isActive
                        ? 'text-primary-strong'
                        : 'text-content hover:text-content'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        className="absolute inset-0 bg-primary-soft rounded-lg -z-10"
                        initial={false}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <Icon
                      className={`flex-shrink-0 -ml-1 mr-3 h-5 w-5 ${
                        isActive ? 'text-primary' : 'text-faint group-hover:text-muted'
                      }`}
                    />
                    <span className="truncate">{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Content Area */}
          <main className="lg:col-span-9">
            <AnimatePresence mode="wait">
              {/* Organization Settings */}
              {activeTab === 'organization' && (
                <SettingsSection 
                  key="organization"
                  id="organization" 
                  isActive={true}
                  onSave={handleSave}
                  isSaving={isUpdating}
                  title="Organization Profile" 
                  description="Update your organization's descriptive information and tenant branding."
                >
                  <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-6 sm:gap-x-6">
                    <div className="sm:col-span-3">
                      <label className="block text-sm font-medium text-content">Organization Name</label>
                      <input 
                        type="text" 
                        value={localSettings.organizationName || ''}
                        onChange={(e) => handleChange('organizationName', e.target.value)}
                        placeholder="Acme AgriTech Corp" 
                        className="mt-2 block w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm" 
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-sm font-medium text-content">Support Email</label>
                      <input 
                        type="email" 
                        value={localSettings.supportEmail || ''}
                        onChange={(e) => handleChange('supportEmail', e.target.value)}
                        placeholder="support@acme-agri.com" 
                        className="mt-2 block w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm" 
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <label className="block text-sm font-medium text-content">Timezone</label>
                      <select 
                        value={localSettings.timezone || ''}
                        onChange={(e) => handleChange('timezone', e.target.value)}
                        className="mt-2 block w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-content focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                      >
                        <option value="Africa/Nairobi (UTC+03:00)">Africa/Nairobi (UTC+03:00)</option>
                        <option value="Africa/Lagos (UTC+01:00)">Africa/Lagos (UTC+01:00)</option>
                        <option value="Africa/Johannesburg (UTC+02:00)">Africa/Johannesburg (UTC+02:00)</option>
                      </select>
                    </div>
                  </div>
                </SettingsSection>
              )}

              {/* Alert Thresholds */}
              {activeTab === 'thresholds' && (
                <SettingsSection 
                  key="thresholds"
                  id="thresholds" 
                  isActive={true}
                  onSave={handleSave}
                  isSaving={isUpdating}
                  title="Global Alert Thresholds" 
                  description="Configure the sensitivity of the ML pipeline across all geographic regions."
                >
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <label className="block text-sm font-medium text-content">
                          Minimum Risk Score (0-100)
                        </label>
                        <span className="inline-flex items-center rounded-md bg-primary-soft px-2.5 py-0.5 text-sm font-medium text-primary-strong ring-1 ring-inset ring-primary/20">
                          {localSettings.minRiskScore ?? 60}
                        </span>
                      </div>
                      <input
                        type="range" min="20" max="90"
                        value={localSettings.minRiskScore ?? 60}
                        onChange={e => handleChange('minRiskScore', Number(e.target.value))}
                        className="w-full accent-[rgb(var(--primary))] h-2 bg-line rounded-lg appearance-none cursor-pointer"
                      />
                      <div className="flex justify-between text-xs text-faint mt-2">
                        <span>High Sensitivity (20)</span>
                        <span>Critical Only (90)</span>
                      </div>
                    </div>

                    <hr className="border-line" />

                    {/* highRiskThreshold and autoApproveFarmers below: the backend has accepted and
                        stored both all along, but no control existed for either, so they were
                        unreachable at their stored defaults with no way to tell from the UI. */}
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <label htmlFor="highRiskThreshold" className="block text-sm font-medium text-content">
                          High Risk Threshold (0-100)
                        </label>
                        <span className="inline-flex items-center rounded-md bg-warning-soft px-2.5 py-0.5 text-sm font-medium text-warning ring-1 ring-inset ring-warning/30">
                          {localSettings.highRiskThreshold ?? 70}
                        </span>
                      </div>
                      <input
                        id="highRiskThreshold"
                        type="range" min="0" max="100"
                        value={localSettings.highRiskThreshold ?? 70}
                        onChange={e => handleChange('highRiskThreshold', Number(e.target.value))}
                        className="w-full accent-[rgb(var(--warning))] h-2 bg-line rounded-lg appearance-none cursor-pointer"
                      />
                      <p className="text-xs text-faint mt-2">
                        The score at or above which a farmer is treated as high risk in the directory
                        and risk views. Separate from the minimum score above, which decides whether an
                        alert is raised at all.
                      </p>
                    </div>

                    <hr className="border-line" />

                    <Toggle
                      label="Auto-approve new farmers"
                      description="Skip manual verification: farmers are active as soon as they are registered. Leave off and each new farmer stays disabled until somebody reviews them."
                      checked={localSettings.autoApproveFarmers ?? false}
                      onChange={(v) => handleChange('autoApproveFarmers', v)}
                    />

                    <hr className="border-line" />

                    <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 sm:gap-x-8">
                      <div>
                        <label className="block text-sm font-medium text-content">NDVI Drought Threshold</label>
                        <div className="mt-2 flex rounded-md shadow-sm">
                          <input 
                            type="number" 
                            step="0.01" 
                            value={localSettings.ndviDroughtThreshold ?? ''}
                            onChange={(e) => handleChange('ndviDroughtThreshold', Number(e.target.value))}
                            placeholder="0.35"
                            className="block w-full rounded-none rounded-l-lg border border-line-strong bg-surface px-3 py-2 text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm" 
                          />
                          <span className="inline-flex items-center rounded-r-lg border border-l-0 border-line-strong bg-subtle px-3 text-muted sm:text-sm">NDVI</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-content">Rainfall Deficit Threshold</label>
                        <div className="mt-2 flex rounded-md shadow-sm">
                          <input 
                            type="number" 
                            value={localSettings.rainfallDeficitThreshold ?? ''}
                            onChange={(e) => handleChange('rainfallDeficitThreshold', Number(e.target.value))}
                            placeholder="15"
                            className="block w-full rounded-none rounded-l-lg border border-line-strong bg-surface px-3 py-2 text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm" 
                          />
                          <span className="inline-flex items-center rounded-r-lg border border-l-0 border-line-strong bg-subtle px-3 text-muted sm:text-sm">mm</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-content">Pest Pressure Alert Level</label>
                        <div className="mt-2 flex rounded-md shadow-sm">
                          <input 
                            type="number" 
                            value={localSettings.pestPressureAlertLevel ?? ''}
                            onChange={(e) => handleChange('pestPressureAlertLevel', Number(e.target.value))}
                            placeholder="70"
                            className="block w-full rounded-none rounded-l-lg border border-line-strong bg-surface px-3 py-2 text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm" 
                          />
                          <span className="inline-flex items-center rounded-r-lg border border-l-0 border-line-strong bg-subtle px-3 text-muted sm:text-sm">%</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-content">Auto-Escalate After</label>
                        <div className="mt-2 flex rounded-md shadow-sm">
                          <input 
                            type="number" 
                            value={localSettings.autoEscalateAfterHrs ?? ''}
                            onChange={(e) => handleChange('autoEscalateAfterHrs', Number(e.target.value))}
                            placeholder="24"
                            className="block w-full rounded-none rounded-l-lg border border-line-strong bg-surface px-3 py-2 text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm" 
                          />
                          <span className="inline-flex items-center rounded-r-lg border border-l-0 border-line-strong bg-subtle px-3 text-muted sm:text-sm">hrs</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </SettingsSection>
              )}

              {/* Notifications */}
              {activeTab === 'notifications' && (
                <SettingsSection 
                  key="notifications"
                  id="notifications" 
                  isActive={true}
                  onSave={handleSave}
                  isSaving={isUpdating}
                  title="Notification Preferences" 
                  description="Manage how your team receives automated alerts and reports."
                >
                  <div className="space-y-2">
                    <Toggle 
                      label="SMS Alerts to Extension Workers" 
                      description="Send instant SMS when a new alert is assigned." 
                      checked={localSettings.smsAlertsEnabled ?? false} 
                      onChange={(v) => handleChange('smsAlertsEnabled', v)} 
                    />
                    <Toggle 
                      label="Email Digest — Daily Summary" 
                      description="Morning email with previous day's alert summary." 
                      checked={localSettings.emailDigestEnabled ?? false} 
                      onChange={(v) => handleChange('emailDigestEnabled', v)} 
                    />
                    <Toggle
                      label="Critical Alert Push Notification"
                      description="Instant push to mobile for Level: Critical alerts."
                      checked={localSettings.criticalPushEnabled ?? false}
                      onChange={(v) => handleChange('criticalPushEnabled', v)}
                    />
                    <Toggle 
                      label="Weekly Analytics Report" 
                      description="Auto-generate and email regional report every Monday." 
                      checked={localSettings.weeklyReportEnabled ?? false} 
                      onChange={(v) => handleChange('weeklyReportEnabled', v)} 
                    />
                  </div>
                  <div className="pt-4 border-t border-line">
                    <label className="block text-sm font-medium text-content">CC Alert Emails</label>
                    <p className="mt-1 text-sm text-muted mb-3">These addresses will be CC&apos;d on all critical incident emails.</p>
                    <textarea
                      value={localSettings.ccAlertEmails || ''}
                      onChange={(e) => handleChange('ccAlertEmails', e.target.value)}
                      placeholder="director@acme-agri.com, response-team@acme-agri.com"
                      rows={2}
                      className="block w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-content placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm resize-none"
                    />
                  </div>
                </SettingsSection>
              )}

              {/* Security */}
              {activeTab === 'security' && (
                <SettingsSection 
                  key="security"
                  id="security" 
                  isActive={true}
                  onSave={handleSave}
                  isSaving={isUpdating}
                  title="Security & Access" 
                  description="Configure tenant-level security constraints."
                >
                  <div className="space-y-2">
                    <Toggle 
                      label="Require 2FA" 
                      description="Mandate Two-Factor Authentication for all admins." 
                      checked={localSettings.require2Fa ?? false} 
                      onChange={(v) => handleChange('require2Fa', v)} 
                    />
                    <div className="flex items-center justify-between py-4 border-b border-line">
                      <div className="pr-8">
                        <div className="text-sm font-medium text-content">Session Timeout</div>
                        <div className="text-sm text-muted mt-0.5">Automatically log out inactive users after this many minutes.</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={5}
                          max={1440}
                          value={localSettings.sessionTimeoutMins ?? 30}
                          onChange={(e) => handleChange('sessionTimeoutMins', Number(e.target.value))}
                          className="w-24 rounded-lg border border-line-strong bg-surface px-3 py-2 text-content focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                        />
                        <span className="text-sm text-muted">mins</span>
                      </div>
                    </div>
                    <Toggle
                      label="Audit Logging"
                      description="Maintain immutable logs of all configuration changes." 
                      checked={localSettings.auditLoggingEnabled ?? false} 
                      onChange={(v) => handleChange('auditLoggingEnabled', v)} 
                    />
                  </div>
                  <div className="pt-6 mt-4 border-t border-line">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-medium text-content">Active Sessions</h3>
                      {activeSessions && activeSessions.length > 1 && (
                        <button 
                          onClick={handleRevokeAll}
                          disabled={revokeAllMutation.isPending}
                          className="text-sm font-medium text-critical hover:opacity-80 flex items-center gap-1"
                        >
                          {revokeAllMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                          Sign out all other devices
                        </button>
                      )}
                    </div>
                    <div className="rounded-lg border border-line overflow-hidden">
                      {isLoadingSessions ? (
                        <div className="p-4 text-center text-sm text-muted">Loading sessions...</div>
                      ) : activeSessions?.length === 0 ? (
                        <div className="p-4 text-center text-sm text-muted">No active sessions found.</div>
                      ) : (
                        activeSessions?.map((session, idx) => {
                          return (
                            <div key={session.sessionId || idx} className={`px-4 py-3 border-b border-line last:border-0 flex items-center justify-between ${session.isCurrent ? 'bg-subtle' : 'bg-surface'}`}>
                              <div className="flex items-center gap-3">
                                {session.userAgent?.toLowerCase().includes('mobi') ? (
                                  <Smartphone className="h-5 w-5 text-faint" />
                                ) : (
                                  <Monitor className="h-5 w-5 text-faint" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-content truncate">{parseUserAgent(session.userAgent)}</p>
                                  <p className="text-xs text-muted truncate">
                                    IP: {session.ipAddress} • {session.isCurrent ? 'Active now' : `Last active: ${new Date(session.lastActiveAt).toLocaleString()}`}
                                  </p>
                                </div>
                              </div>
                              {session.isCurrent ? (
                                <span className="inline-flex items-center rounded-md bg-primary-soft px-2 py-1 text-xs font-medium text-primary-strong ring-1 ring-inset ring-primary/20">
                                  Current
                                </span>
                              ) : (
                                <button 
                                  onClick={() => handleRevoke(session.sessionId)}
                                  disabled={revokeSessionMutation.isPending}
                                  className="text-sm font-medium text-critical hover:opacity-80 disabled:opacity-50"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </SettingsSection>
              )}

              {/* Integrations */}
              {activeTab === 'integrations' && (
                <SettingsSection 
                  key="integrations"
                  id="integrations" 
                  isActive={true}
                  onSave={handleSave}
                  isSaving={isUpdating}
                  title="Data Integrations" 
                  description="Manage connections to external data providers and APIs."
                >
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-content">Primary Satellite Provider</label>
                      <select 
                        value={localSettings.primarySatelliteProvider || ''}
                        onChange={(e) => handleChange('primarySatelliteProvider', e.target.value)}
                        className="mt-2 block w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-content focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                      >
                        <option value="Sentinel-2 (ESA) - Primary">Sentinel-2 (ESA) - Primary</option>
                        <option value="Landsat-9 (USGS)">Landsat-9 (USGS)</option>
                        <option value="PlanetScope (Commercial)">PlanetScope (Commercial)</option>
                      </select>
                    </div>
                    
                    <hr className="border-line" />

                    <div className="space-y-2">
                      <Toggle 
                        label="ICPAC Weather API" 
                        description="Pull real-time regional weather telemetry." 
                        checked={localSettings.icpacWeatherApiEnabled ?? false} 
                        onChange={(v) => handleChange('icpacWeatherApiEnabled', v)} 
                      />
                      <Toggle 
                        label="IoT Sensor Network" 
                        description="Ingest data from field moisture sensors." 
                        checked={localSettings.iotSensorNetworkEnabled ?? false} 
                        onChange={(v) => handleChange('iotSensorNetworkEnabled', v)} 
                      />
                      <Toggle 
                        label="KoBoCollect Webhook" 
                        description="Auto-import extension worker field surveys." 
                        checked={localSettings.koboCollectWebhookEnabled ?? false} 
                        onChange={(v) => handleChange('koboCollectWebhookEnabled', v)} 
                      />
                    </div>
                  </div>
                </SettingsSection>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
