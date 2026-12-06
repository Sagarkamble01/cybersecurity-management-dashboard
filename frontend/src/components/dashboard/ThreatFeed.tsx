import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, Radio, ShieldAlert } from 'lucide-react';
import { getAccessToken } from '../../lib/api';
import { formatRelativeTime } from '../../lib/format';
import type { AlertItem } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface FeedEvent {
  id: string;
  title: string;
  severity: string;
  status: string;
  target_endpoint: string;
  created_at: string;
  incident_id?: string | null;
}

export const ThreatFeed: React.FC<{ initialAlerts: AlertItem[] }> = ({ initialAlerts }) => {
  const [events, setEvents] = useState<FeedEvent[]>(() =>
    initialAlerts.slice(0, 8).map((a) => ({
      id: a.id,
      title: a.title,
      severity: a.severity,
      status: a.status,
      target_endpoint: a.target_endpoint,
      created_at: a.created_at,
      incident_id: a.incident_id,
    }))
  );
  const [live, setLive] = useState(true);
  const [streamStatus, setStreamStatus] = useState<'Connected' | 'Paused' | 'Reconnecting'>('Connected');
  const [droppedCount, setDroppedCount] = useState(0);

  useEffect(() => {
    setEvents(
      initialAlerts.slice(0, 8).map((a) => ({
        id: a.id,
        title: a.title,
        severity: a.severity,
        status: a.status,
        target_endpoint: a.target_endpoint,
        created_at: a.created_at,
        incident_id: a.incident_id,
      }))
    );
  }, [initialAlerts]);

  useEffect(() => {
    if (!live) {
      setStreamStatus('Paused');
      return;
    }

    const controller = new AbortController();
    const token = getAccessToken();
    const apiBase = import.meta.env.VITE_API_BASE_URL || '/api/v1';

    async function connectSse() {
      try {
        const res = await fetch(`${apiBase}/stream/alerts`, {
          method: 'GET',
          credentials: 'include',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          setStreamStatus('Reconnecting');
          return;
        }
        setStreamStatus('Connected');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';
          for (const frame of frames) {
            const dataLine = frame
              .split('\n')
              .find((l) => l.startsWith('data:'));
            if (!dataLine) continue;
            try {
              const parsed = JSON.parse(dataLine.slice(5).trim());
              if (parsed.dropped_events) {
                setDroppedCount((c) => c + Number(parsed.dropped_events));
              } else if (parsed.data) {
                setEvents((prev) => [parsed.data, ...prev.filter((e) => e.id !== parsed.data.id)].slice(0, 10));
              }
            } catch {
              // ignore non-JSON keepalive
            }
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setStreamStatus('Reconnecting');
        }
      }
    }

    void connectSse();
    return () => controller.abort();
  }, [live]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Radio
            className={`h-4 w-4 ${
              streamStatus === 'Connected' ? 'text-[#10B981] animate-pulse-soft' : 'text-[#F59E0B]'
            }`}
          />
          <span className="text-[#0F172A]">SSE Telemetry Stream: {streamStatus}</span>
          {droppedCount > 0 && (
            <Badge variant="champagne">Backpressure coalesced: {droppedCount}</Badge>
          )}
        </div>
        <Button variant="secondary" size="sm" onClick={() => setLive((v) => !v)}>
          {live ? (
            <>
              <Pause className="h-3.5 w-3.5" /> Pause Feed
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" /> Resume Feed
            </>
          )}
        </Button>
      </div>

      <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="flex flex-col justify-between gap-2 px-4 py-3 transition-colors hover:bg-white sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-lg bg-[#EFF6FF] p-1.5 text-[#1D4ED8]">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <Link
                  to={ev.incident_id ? `/incidents/${ev.incident_id}` : '/alerts'}
                  className="text-sm font-semibold text-[#0F172A] hover:text-[#1D4ED8]"
                >
                  {ev.title}
                </Link>
                <p className="text-xs text-[#64748B]">
                  Target: <code className="rounded bg-white px-1.5 py-0.5 text-[#0F172A]">{ev.target_endpoint}</code> •{' '}
                  {formatRelativeTime(ev.created_at)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="severity" value={ev.severity}>
                {ev.severity}
              </Badge>
              <Badge variant="status" value={ev.status}>
                {ev.status}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
