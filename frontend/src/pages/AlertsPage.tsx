import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowUpDown, ExternalLink, Filter, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import type { AlertItem, AlertStatus, CursorPage } from '../types';

export const AlertsPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canMutate = user?.role === 'admin' || user?.role === 'analyst';

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState<'created_at' | 'risk_score' | 'severity'>('created_at');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setCursorStack([null]);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const currentCursor = cursorStack[cursorStack.length - 1];

  const { data, isLoading } = useQuery({
    queryKey: ['alerts', debouncedSearch, severity, statusFilter, sortBy, sortDir, currentCursor],
    queryFn: () => {
      const params = new URLSearchParams({
        limit: '30',
        sort_by: sortBy,
        sort_dir: sortDir,
      });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (severity) params.set('severity', severity);
      if (statusFilter) params.set('status', statusFilter);
      if (currentCursor) params.set('cursor', currentCursor);
      return apiFetch<CursorPage<AlertItem>>(`/alerts?${params.toString()}`);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: AlertStatus }) =>
      apiFetch<AlertItem>(`/alerts/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const items = data?.items || [];
  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 68,
    overscan: 6,
  });

  return (
    <AppShell breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Alerts' }]}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Security Alerts Triage</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Virtualized high-volume alert stream with cursor pagination and status workflow.
          </p>
        </div>
        <Badge variant="sapphire">{data?.total_estimate ?? 0} total matching alerts</Badge>
      </div>

      {/* Filters Toolbar */}
      <Card className="mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
            <input
              type="search"
              aria-label="Search alerts"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title, endpoint, category, or country..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-10 pr-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
            <Filter className="h-4 w-4 shrink-0 text-[#64748B]" />
            <select
              aria-label="Filter by severity"
              value={severity}
              onChange={(e) => {
                setSeverity(e.target.value);
                setCursorStack([null]);
              }}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]"
            >
              <option value="">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCursorStack([null]);
              }}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]"
            >
              <option value="">All Statuses</option>
              <option value="New">New</option>
              <option value="Investigating">Investigating</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-3">
            <select
              aria-label="Sort alerts"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]"
            >
              <option value="created_at">Sort: Timestamp</option>
              <option value="risk_score">Sort: Risk Score</option>
              <option value="severity">Sort: Severity</option>
            </select>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              aria-label="Toggle sort direction"
            >
              <ArrowUpDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Virtualized Table */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-12 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#64748B]">
          <div className="col-span-4">Alert & Endpoint</div>
          <div className="col-span-2">Severity / Risk</div>
          <div className="col-span-2">Source / Asset</div>
          <div className="col-span-2">Status Workflow</div>
          <div className="col-span-2 text-right">Incident</div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#64748B]">Loading telemetry...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            No alerts matched the current filter criteria.
          </div>
        ) : (
          <div ref={parentRef} className="h-[520px] overflow-auto">
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const alert = items[virtualRow.index];
                return (
                  <div
                    key={alert.id}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className="grid grid-cols-12 items-center border-b border-[#F1F5F9] px-4 text-sm transition-colors hover:bg-[#F8FAFC]"
                  >
                    <div className="col-span-4 pr-3">
                      <Link
                        to={alert.incident_id ? `/incidents/${alert.incident_id}` : `/assets?highlight=${alert.asset_id}`}
                        className="block truncate font-semibold text-[#0F172A] hover:text-[#1D4ED8]"
                      >
                        {alert.title}
                      </Link>
                      <p className="truncate text-xs text-[#64748B]">
                        {alert.target_endpoint} • {formatRelativeTime(alert.created_at)}
                      </p>
                    </div>

                    <div className="col-span-2 flex items-center gap-2">
                      <Badge variant="severity" value={alert.severity}>
                        {alert.severity}
                      </Badge>
                      <span className="text-xs font-bold text-[#0F172A]">{alert.risk_score}</span>
                    </div>

                    <div className="col-span-2 pr-2">
                      <p className="text-xs font-medium text-[#0F172A]">
                        {alert.source_country} • {alert.source_ip}
                      </p>
                      <Link
                        to={`/assets?highlight=${alert.asset_id}`}
                        className="block truncate text-[11px] text-[#1D4ED8] hover:underline"
                      >
                        {alert.asset_name || 'Asset'}
                      </Link>
                    </div>

                    <div className="col-span-2">
                      {canMutate ? (
                        <select
                          aria-label={`Change status for ${alert.title}`}
                          value={alert.status}
                          disabled={statusMutation.isPending}
                          onChange={(e) =>
                            statusMutation.mutate({
                              id: alert.id,
                              nextStatus: e.target.value as AlertStatus,
                            })
                          }
                          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
                        >
                          <option value="New">New</option>
                          <option value="Investigating">Investigating</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      ) : (
                        <Badge variant="status" value={alert.status}>
                          {alert.status}
                        </Badge>
                      )}
                    </div>

                    <div className="col-span-2 text-right">
                      {alert.incident_id ? (
                        <Link
                          to={`/incidents/${alert.incident_id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                        >
                          Incident <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">Standalone</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Cursor Pagination Footer */}
        <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <p className="text-xs text-[#64748B]">
            Page {cursorStack.length} • Showing {items.length} items
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={cursorStack.length <= 1}
              onClick={() => setCursorStack((s) => s.slice(0, -1))}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!data?.has_more || !data?.next_cursor}
              onClick={() => {
                if (data?.next_cursor) {
                  setCursorStack((s) => [...s, data.next_cursor]);
                }
              }}
            >
              Next Cursor
            </Button>
          </div>
        </div>
      </Card>
    </AppShell>
  );
};
