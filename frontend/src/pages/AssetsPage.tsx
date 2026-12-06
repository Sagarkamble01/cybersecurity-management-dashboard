import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Plus, Radio, Server } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import type { AssetItem, CursorPage } from '../types';

export const AssetsPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');
  const isAdmin = user?.role === 'admin';

  const [envFilter, setEnvFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    hostname: '',
    ip_address: '',
    asset_type: 'Cloud Gateway',
    environment: 'Production',
    log_source: 'CloudTrail',
    region: 'us-east-1',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['assets', envFilter],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '50' });
      if (envFilter) params.set('environment', envFilter);
      return apiFetch<CursorPage<AssetItem>>(`/assets?${params.toString()}`);
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<AssetItem>('/assets', {
        method: 'POST',
        body: JSON.stringify(form),
      }),
    onSuccess: () => {
      setShowAdd(false);
      setForm({
        name: '',
        hostname: '',
        ip_address: '',
        asset_type: 'Cloud Gateway',
        environment: 'Production',
        log_source: 'CloudTrail',
        region: 'us-east-1',
      });
      void queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });

  return (
    <AppShell breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Assets & Log Sources' }]}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Assets & Log Sources</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Monitored gateways, database clusters, WAF edge nodes, and telemetry collectors.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            aria-label="Filter assets by environment"
            value={envFilter}
            onChange={(e) => setEnvFilter(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]"
          >
            <option value="">All Environments</option>
            <option value="Production">Production</option>
            <option value="Staging">Staging</option>
            <option value="Corporate">Corporate</option>
          </select>
          {isAdmin && (
            <Button variant="primary" size="sm" onClick={() => setShowAdd((v) => !v)}>
              <Plus className="h-4 w-4" /> Register Asset
            </Button>
          )}
        </div>
      </div>

      {showAdd && isAdmin && (
        <Card className="mb-6 border-[#DBEAFE] p-6">
          <h2 className="text-base font-bold text-[#0F172A]">Register New Log Source</h2>
          {createMutation.isError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#B91C1C]"
            >
              {(createMutation.error as Error)?.message || 'Unable to register asset.'}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <input
              required
              placeholder="Asset name (e.g. prod-api-03)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Hostname"
              value={form.hostname}
              onChange={(e) => setForm({ ...form, hostname: e.target.value })}
              className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Private IP (e.g. 10.10.5.9)"
              value={form.ip_address}
              onChange={(e) => setForm({ ...form, ip_address: e.target.value })}
              className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Asset type"
              value={form.asset_type}
              onChange={(e) => setForm({ ...form, asset_type: e.target.value })}
              className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            <select
              aria-label="Asset environment"
              value={form.environment}
              onChange={(e) => setForm({ ...form, environment: e.target.value })}
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]"
            >
              <option value="Production">Production</option>
              <option value="Staging">Staging</option>
              <option value="Corporate">Corporate</option>
            </select>
            <input
              required
              placeholder="Log source"
              value={form.log_source}
              onChange={(e) => setForm({ ...form, log_source: e.target.value })}
              className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            <div className="flex gap-2 sm:col-span-3">
              <input
                required
                placeholder="Region"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="flex-1 rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
              />
              <Button type="submit" variant="primary" size="sm" disabled={createMutation.isPending}>
                Save
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-sm text-[#64748B]">Loading monitored assets...</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data?.items.map((asset) => {
            const isHighlighted = highlightId === asset.id;
            return (
              <Card
                key={asset.id}
                hover
                className={`p-5 ${
                  isHighlighted ? 'border-2 border-[#C9A24B] ring-4 ring-[#FDF8EC]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-xl bg-[#EFF6FF] p-2 text-[#1D4ED8]">
                      <Server className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A]">{asset.name}</h3>
                      <p className="text-xs text-[#64748B]">{asset.asset_type}</p>
                    </div>
                  </div>
                  <Badge variant="status" value={asset.status}>
                    {asset.status}
                  </Badge>
                </div>

                <div className="mt-4 space-y-1.5 rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#475569]">
                  <p>
                    Host: <code className="text-[#0F172A]">{asset.hostname}</code>
                  </p>
                  <p>
                    Source: <strong className="text-[#0F172A]">{asset.log_source}</strong> • {asset.region}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Radio className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>
                      <strong>{asset.events_per_min}</strong> events/min • seen{' '}
                      {formatRelativeTime(asset.last_seen_at)}
                    </span>
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <Badge variant="sapphire">{asset.environment}</Badge>
                  {isHighlighted && <Badge variant="champagne">Incident Target</Badge>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
};
