import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCircle2,
  Copy,
  Key,
  Plus,
  Shield,
  Trash2,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { ApiError, apiFetch } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import type {
  ApiKeyItem,
  AuditLogItem,
  CursorPage,
  NotificationPrefs,
  Role,
  TeamMemberItem,
} from '../types';

type SettingsTab = 'profile' | 'api-keys' | 'notifications' | 'team' | 'audit';

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<SettingsTab>('profile');

  // Profile state
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Notification prefs state
  const [prefs, setPrefs] = useState<NotificationPrefs>(
    user?.notification_prefs || {
      email_critical: true,
      email_daily_digest: true,
      slack_alerts: false,
      weekly_executive_pdf: true,
    }
  );
  const [prefsMsg, setPrefsMsg] = useState<string | null>(null);

  // API key creation state
  const [keyName, setKeyName] = useState('');
  const [keyScopes, setKeyScopes] = useState<string[]>(['read:alerts', 'read:assets']);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setPrefs(user.notification_prefs);
    }
  }, [user]);

  const canManageKeys = user?.role === 'admin' || user?.role === 'analyst';
  const isAdmin = user?.role === 'admin';

  const { data: apiKeys } = useQuery({
    queryKey: ['settings', 'api-keys'],
    queryFn: () => apiFetch<ApiKeyItem[]>('/settings/api-keys'),
  });

  const { data: teamMembers } = useQuery({
    queryKey: ['settings', 'team'],
    queryFn: () => apiFetch<TeamMemberItem[]>('/settings/team'),
  });

  const { data: auditLogs } = useQuery({
    queryKey: ['settings', 'audit-logs'],
    queryFn: () => apiFetch<CursorPage<AuditLogItem>>('/settings/audit-logs?limit=25'),
    enabled: isAdmin && tab === 'audit',
  });

  const profileMutation = useMutation({
    mutationFn: () =>
      apiFetch('/settings/profile', {
        method: 'PATCH',
        body: JSON.stringify({ full_name: fullName }),
      }),
    onSuccess: async () => {
      setActionError(null);
      await refreshUser();
      setProfileMsg('Profile updated and logged to audit trail.');
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update profile.');
    },
  });

  const prefsMutation = useMutation({
    mutationFn: () =>
      apiFetch('/settings/notifications', {
        method: 'PATCH',
        body: JSON.stringify(prefs),
      }),
    onSuccess: async () => {
      setActionError(null);
      await refreshUser();
      setPrefsMsg('Notification preferences saved.');
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update notification preferences.');
    },
  });

  const createKeyMutation = useMutation({
    mutationFn: () =>
      apiFetch<ApiKeyItem>('/settings/api-keys', {
        method: 'POST',
        body: JSON.stringify({ name: keyName, scopes: keyScopes }),
      }),
    onSuccess: (created) => {
      setActionError(null);
      setKeyName('');
      setNewlyCreatedKey(created.raw_key || null);
      setCopiedKey(false);
      void queryClient.invalidateQueries({ queryKey: ['settings', 'api-keys'] });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : 'Unable to create API key.');
    },
  });

  const revokeKeyMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/settings/api-keys/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['settings', 'api-keys'] });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : 'Unable to revoke API key.');
    },
  });

  const teamRoleMutation = useMutation({
    mutationFn: ({ id, role, is_active }: { id: string; role: Role; is_active: boolean }) =>
      apiFetch(`/settings/team/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role, is_active }),
      }),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['settings', 'team'] });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update team member.');
    },
  });

  const toggleScope = (scope: string) => {
    setKeyScopes((prev) =>
      prev.includes(scope)
        ? prev.length > 1
          ? prev.filter((s) => s !== scope)
          : prev
        : [...prev, scope]
    );
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'api-keys', label: 'API Keys', icon: Key },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'team', label: 'Team Members', icon: Users },
    ...(isAdmin ? [{ id: 'audit' as const, label: 'Audit Logs', icon: Shield }] : []),
  ];

  return (
    <AppShell breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Settings' }]}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Workspace &amp; Security Settings
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Manage operator identity, scoped API keys, alerting preferences, and RBAC team governance.
          </p>
        </div>
        {user && <Badge variant="champagne">Role: {user.role.toUpperCase()}</Badge>}
      </div>

      {actionError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]"
        >
          {actionError}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#3B82F6] hover:text-[#0F172A]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Profile Tab */}
      {tab === 'profile' && (
        <Card className="max-w-2xl p-6">
          <h2 className="text-base font-bold text-[#0F172A]">Operator Profile</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Update your display name used across incident timeline events and audit entries.
          </p>

          {profileMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-semibold text-[#047857]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{profileMsg}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setProfileMsg(null);
              profileMutation.mutate();
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <label htmlFor="profile-email" className="block text-xs font-semibold text-[#0F172A]">
                Work Email
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={user?.email || ''}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#64748B]"
              />
            </div>

            <div>
              <label htmlFor="profile-name" className="block text-xs font-semibold text-[#0F172A]">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#DBEAFE]"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[#64748B]">
                Assigned Role: <strong className="text-[#0F172A]">{user?.role}</strong>
              </span>
              <Button type="submit" variant="primary" disabled={profileMutation.isPending}>
                {profileMutation.isPending ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* API Keys Tab */}
      {tab === 'api-keys' && (
        <div className="space-y-6">
          {newlyCreatedKey && (
            <Card className="border-[#E8D5A3] bg-[#FDF8EC] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A7422]">
                Copy Your New API Key Now — Shown Once
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8D5A3] bg-white px-4 py-2.5">
                <code className="break-all text-xs font-bold text-[#0F172A]">{newlyCreatedKey}</code>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    void navigator.clipboard?.writeText(newlyCreatedKey);
                    setCopiedKey(true);
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedKey ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </Card>
          )}

          {canManageKeys ? (
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#0F172A]">Provision Scoped API Key</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Keys are stored as SHA-256 hashes only; raw secrets are never persisted in the database.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createKeyMutation.mutate();
                }}
                className="mt-4 space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    required
                    minLength={3}
                    maxLength={80}
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    placeholder="Connector name (e.g. Splunk Telemetry Exporter)"
                    className="flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <Button type="submit" variant="primary" disabled={createKeyMutation.isPending}>
                    <Plus className="h-4 w-4" /> Generate Key
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['read:alerts', 'read:assets', 'read:reports', 'write:incidents'].map((sc) => {
                    const selected = keyScopes.includes(sc);
                    return (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => toggleScope(sc)}
                        className={`rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                        }`}
                      >
                        {sc}
                      </button>
                    );
                  })}
                </div>
              </form>
            </Card>
          ) : (
            <Card className="p-5 text-xs text-[#475569]">
              Viewer accounts have read-only access to API key metadata. Contact an Admin or Analyst to provision connectors.
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5">
              <h3 className="text-sm font-bold text-[#0F172A]">Active &amp; Revoked Keys</h3>
            </div>
            <div className="divide-y divide-[#F1F5F9]">
              {(apiKeys || []).map((k) => (
                <div key={k.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#0F172A]">{k.name}</span>
                      <Badge variant="status" value={k.is_active ? 'Healthy' : 'Offline'}>
                        {k.is_active ? 'Active' : 'Revoked'}
                      </Badge>
                    </div>
                    <p className="mt-1 font-mono text-xs text-[#64748B]">
                      {k.key_prefix} • Scopes: {k.scopes.join(', ')} • Created {formatRelativeTime(k.created_at)}
                    </p>
                  </div>
                  {canManageKeys && k.is_active && (
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={revokeKeyMutation.isPending}
                      onClick={() => revokeKeyMutation.mutate(k.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Revoke
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Notifications Tab */}
      {tab === 'notifications' && (
        <Card className="max-w-2xl p-6">
          <h2 className="text-base font-bold text-[#0F172A]">Alerting &amp; Digest Preferences</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Choose how AegisVault dispatches high-severity telemetry alerts and executive summaries.
          </p>

          {prefsMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-semibold text-[#047857]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{prefsMsg}</span>
            </div>
          )}

          <div className="mt-5 space-y-3">
            {[
              {
                key: 'email_critical' as const,
                title: 'Immediate Critical Alert Emails',
                desc: 'Dispatch instant notifications when Critical severity alerts remain unacknowledged.',
              },
              {
                key: 'email_daily_digest' as const,
                title: 'Daily SOC Posture Digest',
                desc: 'Morning briefing summarizing 24h alert counts, top endpoints, and asset health.',
              },
              {
                key: 'slack_alerts' as const,
                title: 'Slack / Webhook Escalation',
                desc: 'Forward contained or critical incident state changes to security operations channel.',
              },
              {
                key: 'weekly_executive_pdf' as const,
                title: 'Weekly Executive PDF Report',
                desc: 'Automated weekly compliance summary delivered every Monday at 07:00 UTC.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 hover:border-[#3B82F6]"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{item.title}</p>
                  <p className="text-xs text-[#64748B]">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) => {
                    setPrefsMsg(null);
                    setPrefs((p) => ({ ...p, [item.key]: e.target.checked }));
                  }}
                  className="h-4 w-4 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
              </label>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <Button
              variant="primary"
              disabled={prefsMutation.isPending}
              onClick={() => prefsMutation.mutate()}
            >
              {prefsMutation.isPending ? 'Saving...' : 'Save Preferences'}
            </Button>
          </div>
        </Card>
      )}

      {/* Team Members Tab */}
      {tab === 'team' && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Security Team Directory</h2>
              <p className="text-xs text-[#64748B]">
                Email addresses are masked by default. Only Admins can change RBAC roles.
              </p>
            </div>
            <Badge variant="sapphire">{teamMembers?.length ?? 0} Members</Badge>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {(teamMembers || []).map((member) => (
              <div key={member.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#0F172A]">{member.full_name}</span>
                    <Badge variant={member.role === 'admin' ? 'champagne' : 'sapphire'}>
                      {member.role.toUpperCase()}
                    </Badge>
                    {!member.is_active && <Badge variant="status" value="Offline">Disabled</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {member.email_masked} • Joined {formatRelativeTime(member.created_at)}
                  </p>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${member.full_name}`}
                      value={member.role}
                      disabled={teamRoleMutation.isPending}
                      onChange={(e) =>
                        teamRoleMutation.mutate({
                          id: member.id,
                          role: e.target.value as Role,
                          is_active: member.is_active,
                        })
                      }
                      className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A]"
                    >
                      <option value="admin">Admin</option>
                      <option value="analyst">Analyst</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Admin Audit Logs Tab */}
      {tab === 'audit' && isAdmin && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Immutable Security Audit Log</h2>
              <p className="text-xs text-[#64748B]">
                Tracks logins, lockouts, RBAC updates, API key provisioning, and asset changes.
              </p>
            </div>
            <Badge variant="champagne">{auditLogs?.total_estimate ?? 0} Events</Badge>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {(auditLogs?.items || []).map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="sapphire">{log.action}</Badge>
                    <span className="font-semibold text-[#0F172A]">{log.actor_email_masked}</span>
                    <span className="text-[#64748B]">({log.ip_masked})</span>
                  </div>
                  <p className="mt-1 text-[#475569]">
                    Target: <code>{log.resource_type}:{log.resource_id.slice(0, 8)}</code>
                  </p>
                </div>
                <span className="text-[#64748B]">{formatRelativeTime(log.created_at)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </AppShell>
  );
};
