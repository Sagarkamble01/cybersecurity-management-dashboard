import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { apiDownload, apiFetch } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import type { AlertItem, CursorPage, DashboardSummary, Severity } from '../types';

export const ReportsPage: React.FC = () => {
  const [csvSeverity, setCsvSeverity] = useState<'' | Severity>('');
  const [downloading, setDownloading] = useState<'csv' | 'pdf' | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const { data: summary } = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => apiFetch<DashboardSummary>('/dashboard/summary'),
  });

  const { data: previewAlerts } = useQuery({
    queryKey: ['alerts', 'report-preview', csvSeverity],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '8' });
      if (csvSeverity) params.set('severity', csvSeverity);
      return apiFetch<CursorPage<AlertItem>>(`/alerts?${params.toString()}`);
    },
  });

  const handleExportCsv = async () => {
    setExportError(null);
    setExportMessage(null);
    setDownloading('csv');
    try {
      const qs = csvSeverity ? `?severity=${encodeURIComponent(csvSeverity)}` : '';
      const suffix = csvSeverity ? `-${csvSeverity.toLowerCase()}` : '';
      await apiDownload(`/reports/export/csv${qs}`, `aegisvault-alerts${suffix}.csv`);
      setExportMessage('CSV telemetry export generated with masked source IP addresses.');
    } catch {
      setExportError('Failed to download CSV export. Please verify your session.');
    } finally {
      setDownloading(null);
    }
  };

  const handleExportPdf = async () => {
    setExportError(null);
    setExportMessage(null);
    setDownloading('pdf');
    try {
      await apiDownload('/reports/export/pdf', 'aegisvault-executive-report.pdf');
      setExportMessage('Executive PDF compliance briefing downloaded successfully.');
    } catch {
      setExportError('Failed to generate executive PDF report.');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <AppShell breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Reports & Exports' }]}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Executive & Compliance Reporting
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Export board-ready PDF briefings and masked CSV alert ledgers for SOC 2 and PCI-DSS audits.
          </p>
        </div>
        <Badge variant="champagne">PII & IP Masking Enforced</Badge>
      </div>

      {exportMessage && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-semibold text-[#047857]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C]"
        >
          {exportError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Executive PDF Export */}
        <Card hover className="flex flex-col justify-between border-[#DBEAFE] bg-gradient-to-br from-white to-[#EFF6FF]/40 p-7">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                <FileText className="h-6 w-6" />
              </div>
              <Badge variant="sapphire">PDF Brief</Badge>
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#0F172A]">
              Executive Threat & Posture Report
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Generates a structured PDF containing asset health coverage, active incident summaries, MITRE ATT&amp;CK mapping, and recent masked alert telemetry.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-center">
              <div>
                <p className="text-[11px] font-semibold uppercase text-[#64748B]">24h Alerts</p>
                <p className="mt-1 text-lg font-extrabold text-[#0F172A]">
                  {summary?.total_alerts_24h ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-[#64748B]">Open Crit</p>
                <p className="mt-1 text-lg font-extrabold text-[#B91C1C]">
                  {summary?.open_critical_alerts ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-[#64748B]">Incidents</p>
                <p className="mt-1 text-lg font-extrabold text-[#1D4ED8]">
                  {summary?.active_incidents ?? '—'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-5">
            <span className="flex items-center gap-1.5 text-xs text-[#64748B]">
              <Lock className="h-3.5 w-3.5 text-[#10B981]" /> Source IPs automatically masked
            </span>
            <Button variant="primary" onClick={handleExportPdf} disabled={downloading === 'pdf'}>
              <Download className="h-4 w-4" />
              {downloading === 'pdf' ? 'Generating PDF...' : 'Download Executive PDF'}
            </Button>
          </div>
        </Card>

        {/* CSV Telemetry Export */}
        <Card hover className="flex flex-col justify-between p-7">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FDF8EC] text-[#C9A24B]">
                <FileSpreadsheet className="h-6 w-6" />
              </div>
              <Badge variant="champagne">CSV Ledger</Badge>
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#0F172A]">
              Structured Alert Telemetry CSV
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Download up to 500 recent alert records with severity, status workflow, target endpoint, risk score, country code, and masked source IP octets.
            </p>

            <div className="mt-5">
              <label htmlFor="csv-severity-filter" className="block text-xs font-bold text-[#0F172A]">
                Filter Export by Severity
              </label>
              <select
                id="csv-severity-filter"
                value={csvSeverity}
                onChange={(e) => setCsvSeverity(e.target.value as '' | Severity)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              >
                <option value="">All Severities</option>
                <option value="Critical">Critical Only</option>
                <option value="High">High Only</option>
                <option value="Medium">Medium Only</option>
                <option value="Low">Low Only</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-5">
            <span className="flex items-center gap-1.5 text-xs text-[#64748B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8]" /> UTF-8 RFC 4180 CSV
            </span>
            <Button variant="champagne" onClick={handleExportCsv} disabled={downloading === 'csv'}>
              <Download className="h-4 w-4" />
              {downloading === 'csv' ? 'Preparing CSV...' : 'Export Alerts CSV'}
            </Button>
          </div>
        </Card>
      </div>

      {/* Preview Table of Exported Rows */}
      <Card className="mt-8 overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
          <div className="flex items-center gap-2">
            <FileBarChart2 className="h-4 w-4 text-[#1D4ED8]" />
            <h2 className="text-sm font-bold text-[#0F172A]">Masked Export Sample Preview</h2>
          </div>
          <span className="text-xs text-[#64748B]">
            Showing {previewAlerts?.items.length ?? 0} of {previewAlerts?.total_estimate ?? 0} matching records
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-white text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <th className="px-6 py-3">Alert</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Source IP (Masked)</th>
                <th className="px-4 py-3">Endpoint</th>
                <th className="px-6 py-3 text-right">Captured</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {(previewAlerts?.items || []).map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-6 py-3 font-semibold text-[#0F172A]">{item.title}</td>
                  <td className="px-4 py-3">
                    <Badge variant="severity" value={item.severity}>
                      {item.severity}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="status" value={item.status}>
                      {item.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#475569]">{item.source_ip}</td>
                  <td className="px-4 py-3 font-mono text-[#0F172A]">{item.target_endpoint}</td>
                  <td className="px-6 py-3 text-right text-[#64748B]">
                    {formatRelativeTime(item.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
};
