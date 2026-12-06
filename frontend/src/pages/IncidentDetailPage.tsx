import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, PlusCircle, Server, ShieldAlert } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import type { IncidentDetail, IncidentStatus } from '../types';

export const IncidentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canMutate = user?.role === 'admin' || user?.role === 'analyst';

  const [note, setNote] = useState('');
  const [eventType, setEventType] = useState<'Triage' | 'Containment' | 'Note' | 'Resolved'>('Note');

  const { data: incident, isLoading } = useQuery({
    queryKey: ['incident', id],
    queryFn: () => apiFetch<IncidentDetail>(`/incidents/${id}`),
    enabled: Boolean(id),
  });

  const addNoteMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/incidents/${id}/timeline`, {
        method: 'POST',
        body: JSON.stringify({ event_type: eventType, message: note }),
      }),
    onSuccess: () => {
      setNote('');
      void queryClient.invalidateQueries({ queryKey: ['incident', id] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: IncidentStatus) =>
      apiFetch(`/incidents/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['incident', id] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Alerts', to: '/alerts' },
        { label: incident?.reference_code || 'Incident Detail' },
      ]}
    >
      <div className="mb-4">
        <Link
          to="/alerts"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Alerts Triage
        </Link>
      </div>

      {isLoading || !incident ? (
        <Card className="p-8">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="mt-4 h-24 w-full" />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                      {incident.reference_code}
                    </span>
                    <Badge variant="severity" value={incident.severity}>
                      {incident.severity}
                    </Badge>
                    <Badge variant="status" value={incident.status}>
                      {incident.status}
                    </Badge>
                  </div>
                  <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A]">{incident.title}</h1>
                </div>

                {canMutate && (
                  <div className="flex items-center gap-2">
                    {(['Open', 'Contained', 'Resolved'] as IncidentStatus[]).map((st) => (
                      <Button
                        key={st}
                        variant={incident.status === st ? 'primary' : 'secondary'}
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate(st)}
                      >
                        {st}
                      </Button>
                    ))}
                  </div>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#475569]">{incident.summary}</p>

              <div className="mt-5 flex flex-wrap gap-3 border-t border-[#F1F5F9] pt-4 text-xs text-[#64748B]">
                <span>MITRE ATT&CK: <strong className="text-[#0F172A]">{incident.mitre_tactic}</strong></span>
                <span>•</span>
                <span>Opened {formatRelativeTime(incident.created_at)}</span>
              </div>
            </Card>

            {/* Investigation Timeline */}
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#0F172A]">Incident Response Timeline</h2>
              <div className="mt-5 space-y-5 border-l-2 border-[#DBEAFE] pl-5">
                {incident.timeline.map((ev) => (
                  <div key={ev.id} className="relative">
                    <span className="absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-[#1D4ED8]" />
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="sapphire">{ev.event_type}</Badge>
                      <span className="text-xs font-bold text-[#0F172A]">{ev.actor_name}</span>
                      <span className="flex items-center gap-1 text-xs text-[#64748B]">
                        <Clock className="h-3 w-3" /> {formatRelativeTime(ev.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#475569]">{ev.message}</p>
                  </div>
                ))}
              </div>

              {canMutate && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (note.trim().length >= 3) addNoteMutation.mutate();
                  }}
                  className="mt-6 border-t border-[#E2E8F0] pt-5"
                >
                  <label className="block text-xs font-bold text-[#0F172A]">
                    Append Investigation Note
                  </label>
                  <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                    <select
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value as typeof eventType)}
                      className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
                    >
                      <option value="Note">Note</option>
                      <option value="Triage">Triage</option>
                      <option value="Containment">Containment</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Document containment step or forensic observation..."
                      className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                    <Button type="submit" variant="primary" size="sm" disabled={addNoteMutation.isPending}>
                      <PlusCircle className="h-4 w-4" /> Add Event
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          </div>

          {/* Right Rail: Affected Asset Backlink + Linked Alerts */}
          <div className="space-y-6 lg:col-span-4">
            {incident.affected_asset && (
              <Card className="border-[#DBEAFE] bg-gradient-to-br from-white to-[#EFF6FF]/40 p-6">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-[#EFF6FF] p-2 text-[#1D4ED8]">
                    <Server className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Affected Asset
                    </p>
                    <h2 className="text-base font-bold text-[#0F172A]">
                      {incident.affected_asset.name}
                    </h2>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-xs text-[#475569]">
                  <p>
                    Hostname: <code className="text-[#0F172A]">{incident.affected_asset.hostname}</code>
                  </p>
                  <p>
                    Type: <strong className="text-[#0F172A]">{incident.affected_asset.asset_type}</strong>
                  </p>
                  <p>
                    Environment: <strong className="text-[#0F172A]">{incident.affected_asset.environment}</strong> ({incident.affected_asset.region})
                  </p>
                  <div className="pt-1">
                    <Badge variant="status" value={incident.affected_asset.status}>
                      {incident.affected_asset.status}
                    </Badge>
                  </div>
                </div>
                <Link
                  to={`/assets?highlight=${incident.affected_asset.id}`}
                  className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                >
                  Inspect Affected Asset
                </Link>
              </Card>
            )}

            <Card className="p-6">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#1D4ED8]" />
                <h2 className="text-base font-bold text-[#0F172A]">Correlated Alerts</h2>
              </div>
              <div className="mt-4 space-y-2.5">
                {incident.linked_alerts.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No alerts linked yet.</p>
                ) : (
                  incident.linked_alerts.map((al) => (
                    <div key={al.id} className="rounded-xl border border-[#E2E8F0] p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <Badge variant="severity" value={al.severity}>
                          {al.severity}
                        </Badge>
                        <span className="text-[#64748B]">{al.source_ip}</span>
                      </div>
                      <p className="mt-1.5 font-semibold text-[#0F172A]">{al.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">{al.target_endpoint}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-4 flex items-center gap-1.5 text-[11px] text-[#047857]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Source IPs automatically masked
              </div>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
};
