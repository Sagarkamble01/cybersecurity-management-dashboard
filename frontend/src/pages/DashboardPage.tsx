import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Cpu,
  Database,
  ShieldAlert,
} from 'lucide-react';
import { AlertsOverTimeChart, SeverityDonutChart } from '../components/dashboard/Charts';
import { GeoIpMap } from '../components/dashboard/GeoIpMap';
import { ThreatFeed } from '../components/dashboard/ThreatFeed';
import { AppShell } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { apiFetch } from '../lib/api';
import type { AlertItem, CursorPage, DashboardSummary, IncidentItem } from '../types';

export const DashboardPage: React.FC = () => {
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => apiFetch<DashboardSummary>('/dashboard/summary'),
    refetchInterval: 15000,
  });

  const { data: latestAlerts } = useQuery({
    queryKey: ['alerts', 'feed'],
    queryFn: () => apiFetch<CursorPage<AlertItem>>('/alerts?limit=10'),
  });

  const { data: incidents } = useQuery({
    queryKey: ['incidents', 'top'],
    queryFn: () => apiFetch<CursorPage<IncidentItem>>('/incidents?limit=5'),
  });

  return (
    <AppShell breadcrumbs={[{ label: 'Security Dashboard' }]}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Security Operations Overview
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Real-time telemetry, Redis-cached aggregates, and live SSE threat stream.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {summary?.cached && <Badge variant="champagne">Redis Cache Hit</Badge>}
          <Link
            to="/alerts"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1E40AF]"
          >
            Triage All Alerts <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {summaryLoading || !summary ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-3 h-8 w-20" />
            </Card>
          ))
        ) : (
          <>
            <Card hover className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  24h Alerts
                </p>
                <div className="rounded-lg bg-[#EFF6FF] p-2 text-[#1D4ED8]">
                  <Activity className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
                {summary.total_alerts_24h}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">Across all monitored log sources</p>
            </Card>

            <Card hover className="border-[#FECACA] bg-gradient-to-br from-white to-[#FEF2F2]/60 p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
                  Open Critical
                </p>
                <div className="rounded-lg bg-[#FEF2F2] p-2 text-[#EF4444]">
                  <ShieldAlert className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#B91C1C]">
                {summary.open_critical_alerts}
              </p>
              <p className="mt-1 text-xs text-[#991B1B]">Requires immediate analyst triage</p>
            </Card>

            <Card hover className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Active Incidents
                </p>
                <div className="rounded-lg bg-[#FDF8EC] p-2 text-[#C9A24B]">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
                {summary.active_incidents}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">Open or contained investigations</p>
            </Card>

            <Card hover className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Mean Time to Ack
                </p>
                <div className="rounded-lg bg-[#ECFDF5] p-2 text-[#10B981]">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">
                {summary.mean_time_to_ack_min}m
              </p>
              <p className="mt-1 text-xs font-semibold text-[#047857]">Within 5m SLA target</p>
            </Card>
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Alerts Over Time (24h)</h2>
              <p className="text-xs text-[#64748B]">Total volume vs Critical severity spikes</p>
            </div>
            <Badge variant="sapphire">UTC Buckets</Badge>
          </div>
          {summary ? (
            <AlertsOverTimeChart data={summary.alerts_over_time} />
          ) : (
            <Skeleton className="h-64 w-full" />
          )}
        </Card>

        <Card className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Severity Breakdown</h2>
              <p className="text-xs text-[#64748B]">Distribution across active 24h telemetry</p>
            </div>
          </div>
          {summary ? (
            <SeverityDonutChart data={summary.severity_breakdown} />
          ) : (
            <Skeleton className="h-52 w-full" />
          )}
        </Card>
      </div>

      {/* Geo-IP Map + Top Attacked Endpoints */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">Geo-IP Threat Origins</h2>
            <p className="text-xs text-[#64748B]">
              Click a region beacon or country row to inspect attribution volume.
            </p>
          </div>
          {summary ? <GeoIpMap origins={summary.geo_ip_origins} /> : <Skeleton className="h-64 w-full" />}
        </Card>

        <Card className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Top Attacked Endpoints</h2>
              <p className="text-xs text-[#64748B]">Highest-frequency API & auth targets</p>
            </div>
          </div>
          <div className="space-y-3">
            {summary?.top_attacked_endpoints.map((ep) => {
              const maxHits = summary.top_attacked_endpoints[0]?.hits || 1;
              const pct = Math.max(8, Math.round((ep.hits / maxHits) * 100));
              return (
                <div key={ep.endpoint} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <code className="font-semibold text-[#0F172A]">{ep.endpoint}</code>
                    <span className="font-semibold text-[#475569]">
                      {ep.hits} hits{' '}
                      {ep.critical_hits > 0 && (
                        <span className="text-[#B91C1C]">({ep.critical_hits} crit)</span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#3B82F6]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Live Threat Feed + Active Incidents + System Health */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Live Threat Feed</h2>
              <p className="text-xs text-[#64748B]">Real-time alerts with bounded SSE backpressure</p>
            </div>
          </div>
          <ThreatFeed initialAlerts={latestAlerts?.items || []} />
        </Card>

        <div className="space-y-6 lg:col-span-4">
          <Card className="p-6">
            <h2 className="text-base font-bold text-[#0F172A]">System Health</h2>
            <p className="text-xs text-[#64748B]">Stateless API & sensor pipeline</p>
            {summary && (
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                  <span className="flex items-center gap-2 font-medium text-[#475569]">
                    <Cpu className="h-4 w-4 text-[#1D4ED8]" /> API Latency (p95)
                  </span>
                  <span className="font-bold text-[#0F172A]">{summary.system_health.api_latency_ms} ms</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                  <span className="flex items-center gap-2 font-medium text-[#475569]">
                    <Activity className="h-4 w-4 text-[#10B981]" /> Active Sensors
                  </span>
                  <span className="font-bold text-[#0F172A]">
                    {summary.system_health.active_sensors} / {summary.system_health.total_sensors}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                  <span className="flex items-center gap-2 font-medium text-[#475569]">
                    <Database className="h-4 w-4 text-[#1D4ED8]" /> PostgreSQL & Redis
                  </span>
                  <Badge variant="status" value="Healthy">
                    {summary.system_health.database_status} / {summary.system_health.redis_status}
                  </Badge>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-bold text-[#0F172A]">Active Incidents</h2>
            <p className="text-xs text-[#64748B]">Jump directly to timeline investigation</p>
            <div className="mt-4 space-y-2.5">
              {incidents?.items.map((inc) => (
                <Link
                  key={inc.id}
                  to={`/incidents/${inc.id}`}
                  className="block rounded-xl border border-[#E2E8F0] p-3 transition-colors hover:border-[#3B82F6] hover:bg-[#EFF6FF]/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1D4ED8]">{inc.reference_code}</span>
                    <Badge variant="status" value={inc.status}>
                      {inc.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#0F172A] line-clamp-1">
                    {inc.title}
                  </p>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
};
