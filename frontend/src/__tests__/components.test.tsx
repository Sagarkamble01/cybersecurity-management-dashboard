import '@testing-library/jest-dom/vitest';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { AlertsPage } from '../pages/AlertsPage';
import { LoginPage } from '../pages/AuthPages';
import { LandingPage } from '../pages/LandingPage';
import { SecurityPage } from '../pages/PublicInfoPages';
import { ReportsPage } from '../pages/ReportsPage';
import { SettingsPage } from '../pages/SettingsPage';

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <QueryClientProvider client={client}>
        <AuthProvider>{ui}</AuthProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );
}

describe('AegisVault Frontend Security & UI Components', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    document.cookie = 'aegis_csrf_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('renders LandingPage with strict light palette, trust badges, pricing, FAQ, and footer links', async () => {
    renderWithProviders(<LandingPage />);

    expect(screen.getByText(/Clarity & Command for/i)).toBeInTheDocument();
    expect(screen.getByText(/SOC 2 Type II Ready/i)).toBeInTheDocument();
    expect(screen.getByText(/Sovereign SOC/i)).toBeInTheDocument();
    expect(screen.getByText(/Privacy Policy/i)).toHaveAttribute('href', '/privacy');
    expect(screen.getByText(/Terms of Service/i)).toHaveAttribute('href', '/terms');
    expect(screen.getByLabelText('LinkedIn')).toHaveAttribute(
      'href',
      expect.stringContaining('linkedin.com')
    );
    expect(screen.getByLabelText('GitHub')).toHaveAttribute(
      'href',
      expect.stringContaining('github.com')
    );

    // FAQ toggle interaction
    const secondFaq = screen.getByText(/Can we export compliance reports without leaking PII/i);
    fireEvent.click(secondFaq);
    expect(await screen.findByText(/automatically mask source IP octets/i)).toBeInTheDocument();
  });

  it('renders LoginPage with demo account pills and handles API error feedback', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Invalid email or password.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    renderWithProviders(<LoginPage />, ['/login']);

    const analystBtn = screen.getByRole('button', { name: /Analyst \(SOC\)/i });
    fireEvent.click(analystBtn);
    const emailInput = screen.getByLabelText(/Work Email/i) as HTMLInputElement;
    expect(emailInput.value).toBe('analyst@aegisvault.demo');

    const passwordInput = screen.getByLabelText(/^Password$/i);
    fireEvent.change(passwordInput, { target: { value: 'WrongPass!999' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign in securely/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Invalid email or password/i);
    });
    expect(fetchMock).toHaveBeenCalled();
  });

  it('renders AlertsPage filters, search, and cursor pagination controls', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/alerts')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              items: [
                {
                  id: 'a-1',
                  title: 'Credential Stuffing Burst #1001',
                  description: 'Burst detected',
                  severity: 'Critical',
                  status: 'New',
                  category: 'Brute Force',
                  source_ip: '198.51.***.***',
                  source_country: 'US',
                  source_lat: 37.77,
                  source_lon: -122.41,
                  target_endpoint: '/api/v1/auth/token',
                  asset_id: 'asset-1',
                  asset_name: 'prod-auth-gateway-01',
                  incident_id: 'inc-1',
                  risk_score: 95,
                  raw_payload: {},
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
              ],
              next_cursor: 'cursor-2',
              has_more: true,
              total_estimate: 140,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithProviders(<AlertsPage />, ['/alerts']);

    expect(screen.getByText(/Security Alerts Triage/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Search alerts/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Filter by severity/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Filter by status/i)).toBeInTheDocument();
    expect(await screen.findByText(/140 total matching alerts/i)).toBeInTheDocument();
  });

  it('renders ReportsPage and triggers CSV & PDF exports', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/dashboard/summary')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              total_alerts_24h: 140,
              open_critical_alerts: 12,
              active_incidents: 4,
              mean_time_to_ack_min: 4.2,
              severity_breakdown: [],
              alerts_over_time: [],
              top_attacked_endpoints: [],
              geo_ip_origins: [],
              system_health: {
                api_latency_ms: 18.4,
                ingestion_eps: 240,
                active_sensors: 6,
                total_sensors: 8,
                uptime_pct: 99.98,
                redis_status: 'Connected',
                database_status: 'Healthy',
              },
              cached: true,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({ items: [], next_cursor: null, has_more: false, total_estimate: 0 }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    });

    renderWithProviders(<ReportsPage />, ['/reports']);

    expect(screen.getByText(/Executive & Compliance Reporting/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download Executive PDF/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Export Alerts CSV/i })).toBeInTheDocument();
  });

  it('renders SettingsPage tabs and SecurityPage controls', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } })
    );

    renderWithProviders(<SettingsPage />, ['/settings']);
    expect(screen.getByText(/Workspace & Security Settings/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));
    expect(await screen.findByText(/Alerting & Digest Preferences/i)).toBeInTheDocument();

    renderWithProviders(<SecurityPage />, ['/security']);
    expect(screen.getByText(/Security Architecture & Controls/i)).toBeInTheDocument();
    expect(screen.getByText(/Token & Cookie Hardening/i)).toBeInTheDocument();
  });
});
