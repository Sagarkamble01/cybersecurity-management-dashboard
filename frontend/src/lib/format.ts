import type { AlertStatus, IncidentStatus, Severity } from '../types';

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString();
}

export function severityBadgeClass(severity: Severity | string): string {
  switch (severity) {
    case 'Critical':
      return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
    case 'High':
      return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
    case 'Medium':
      return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
    default:
      return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  }
}

export function statusBadgeClass(status: AlertStatus | IncidentStatus | string): string {
  switch (status) {
    case 'New':
    case 'Open':
      return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
    case 'Investigating':
    case 'Contained':
      return 'bg-[#FDF8EC] text-[#9A7422] border-[#E8D5A3]';
    case 'Resolved':
    case 'Healthy':
      return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
    case 'Degraded':
      return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
    default:
      return 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]';
  }
}
