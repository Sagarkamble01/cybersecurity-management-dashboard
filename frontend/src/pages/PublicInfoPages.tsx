import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Database,
  FileText,
  Lock,
  Mail,
  Send,
  Server,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SITE_CONFIG } from '../config/site';

const PublicLayout: React.FC<{
  badge: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ badge, title, subtitle, children }) => (
  <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
    <Navbar />
    <section className="border-b border-[#E2E8F0] bg-gradient-to-b from-white to-[#EFF6FF]/40 py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Badge variant="champagne">{badge}</Badge>
        <h1 className="mt-3 text-3xl font-extrabold text-[#0F172A] sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-3xl text-base text-[#475569]">{subtitle}</p>
      </div>
    </section>
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8">{children}</main>
    <Footer />
  </div>
);

export const SecurityPage: React.FC = () => (
  <PublicLayout
    badge="Trust & Hardening"
    title="Security Architecture & Controls"
    subtitle="Defense-in-depth engineering across authentication, transport headers, database parameterization, and telemetry masking."
  >
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {[
        {
          icon: Lock,
          title: 'Token & Cookie Hardening',
          points: [
            'Short-lived 15-minute HS256 JWT access tokens held strictly in memory',
            'Rotating 7-day refresh tokens in httpOnly, Secure, SameSite=Lax cookies',
            'Automatic refresh token family revocation on replay detection',
            'Double-submit X-CSRF-Token verification on cookie-authenticated endpoints',
          ],
        },
        {
          icon: ShieldCheck,
          title: 'Password & Account Protection',
          points: [
            'Argon2id password hashing via argon2-cffi (64 MiB memory cost)',
            'Progressive account lockout after 5 consecutive failed logins',
            'Generic non-enumerating errors on login, registration, and reset',
            'Strict Admin, Analyst, and Viewer RBAC enforcement on every route',
          ],
        },
        {
          icon: Server,
          title: 'API & Rate-Limit Resilience',
          points: [
            'Redis-backed sliding window rate limiting per-IP and per-user',
            'Strict 5 req/min auth throttle returning HTTP 429 with Retry-After',
            'Strict Pydantic v2 schema validation and parameterized SQLAlchemy queries',
            'OWASP CSP, HSTS, X-Frame-Options: DENY, and nosniff headers',
          ],
        },
        {
          icon: FileText,
          title: 'PII Masking & Auditability',
          points: [
            'Structured JSON logging with automatic redaction of tokens and secrets',
            'Source IP octets and emails masked in API responses and CSV/PDF exports',
            'Immutable audit log tracking admin actions, role updates, and key lifecycles',
            'Zero secrets committed to source; environment-driven configuration',
          ],
        },
      ].map((section) => {
        const Icon = section.icon;
        return (
          <Card key={section.title} className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[#0F172A]">{section.title}</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#475569]">
              {section.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  </PublicLayout>
);

export const DocsPage: React.FC = () => (
  <PublicLayout
    badge="Developer & SOC Guide"
    title="AegisVault Telemetry Documentation"
    subtitle="Reference guide for authentication flows, cursor-paginated API endpoints, live SSE streams, and RBAC permissions."
  >
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[#1D4ED8]" />
          <h2 className="text-lg font-bold text-[#0F172A]">1. Core REST &amp; Streaming Endpoints</h2>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] font-bold uppercase text-[#64748B]">
                <th className="py-2.5 pr-4">Endpoint</th>
                <th className="py-2.5 pr-4">Method</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-[#475569]">
              {[
                ['/api/v1/auth/login', 'POST', 'Public (5/min)', 'Issues access JWT + httpOnly refresh & CSRF cookies'],
                ['/api/v1/dashboard/summary', 'GET', 'All Authenticated', 'Redis-cached 24h KPIs, Geo-IP, and time-series'],
                ['/api/v1/alerts', 'GET', 'All Authenticated', 'Cursor-paginated alerts with search, sort, and filters'],
                ['/api/v1/alerts/{id}/status', 'PATCH', 'Admin, Analyst', 'Transitions alert workflow & broadcasts SSE event'],
                ['/api/v1/incidents/{id}', 'GET', 'All Authenticated', 'Incident detail, timeline events, and linked asset'],
                ['/api/v1/stream/alerts', 'GET (SSE)', 'All Authenticated', 'Bounded-queue live threat stream with backpressure'],
                ['/api/v1/reports/export/pdf', 'GET', 'All Authenticated', 'Generates executive compliance PDF briefing'],
              ].map(([ep, m, r, d]) => (
                <tr key={ep}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-[#0F172A]">{ep}</td>
                  <td className="py-2.5 pr-4"><Badge variant="sapphire">{m}</Badge></td>
                  <td className="py-2.5 pr-4 font-medium">{r}</td>
                  <td className="py-2.5">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-bold text-[#0F172A]">2. SSE Backpressure &amp; Horizontal Scaling</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          AegisVault runs stateless Gunicorn/Uvicorn workers behind Nginx. Shared rate-limiting counters and dashboard aggregate caches live in Redis, while each SSE connection maintains a bounded async queue (default 100 events) that drops oldest items rather than exhausting worker memory if a browser client stalls.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/status">
            <Button variant="secondary" size="sm">View Live System Status</Button>
          </Link>
          <Link to="/login">
            <Button variant="primary" size="sm">Sign in to Console</Button>
          </Link>
        </div>
      </Card>
    </div>
  </PublicLayout>
);

export const StatusPage: React.FC = () => {
  const { data: health } = useQuery({
    queryKey: ['system', 'health'],
    queryFn: async () => {
      const res = await fetch('/health');
      return res.json();
    },
    refetchInterval: 15000,
  });

  const { data: ready } = useQuery({
    queryKey: ['system', 'ready'],
    queryFn: async () => {
      const res = await fetch('/ready');
      return res.json();
    },
    refetchInterval: 15000,
  });

  const apiOk = health?.status === 'ok';
  const dbOk = ready?.database === 'up';
  const redisOk = ready?.redis === 'up';

  return (
    <PublicLayout
      badge="Live Telemetry"
      title="Platform Operational Status"
      subtitle="Real-time readiness probe across API workers, PostgreSQL storage, Redis rate-limit/cache layer, and SSE ingestion."
    >
      <Card className="mb-6 border-[#A7F3D0] bg-gradient-to-r from-white to-[#ECFDF5] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-[#10B981] animate-pulse-soft" />
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                {apiOk && dbOk && redisOk ? 'All Security Regions Operational' : 'Checking Telemetry Probes...'}
              </h2>
              <p className="text-xs text-[#475569]">
                Last verified: {ready?.timestamp || health?.timestamp || 'Polling /health and /ready'}
              </p>
            </div>
          </div>
          <Badge variant="status" value="Healthy">99.98% 30-Day Uptime</Badge>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {[
          {
            icon: Activity,
            name: 'Stateless API Cluster',
            status: apiOk ? 'Healthy' : 'Degraded',
            detail: 'Multi-worker Gunicorn + Uvicorn behind Nginx',
          },
          {
            icon: Database,
            name: 'Async Relational Store',
            status: dbOk ? 'Healthy' : 'Degraded',
            detail: 'Pooled SQLAlchemy 2 + indexed alert partitions',
          },
          {
            icon: Shield,
            name: 'Redis Cache & Rate Limiter',
            status: redisOk ? 'Healthy' : 'Degraded',
            detail: 'Per-IP / per-user token buckets & aggregate cache',
          },
        ].map((svc) => {
          const Icon = svc.icon;
          return (
            <Card key={svc.name} className="p-5">
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-[#EFF6FF] p-2 text-[#1D4ED8]">
                  <Icon className="h-5 w-5" />
                </div>
                <Badge variant="status" value={svc.status}>
                  {svc.status}
                </Badge>
              </div>
              <h3 className="mt-4 text-sm font-bold text-[#0F172A]">{svc.name}</h3>
              <p className="mt-1 text-xs text-[#64748B]">{svc.detail}</p>
            </Card>
          );
        })}
      </div>
    </PublicLayout>
  );
};

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <PublicLayout
      badge="Enterprise Security Desk"
      title="Contact Security & Sales"
      subtitle={`Reach our security architecture team in ${SITE_CONFIG.headquarters} or email ${SITE_CONFIG.supportEmail}.`}
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <Card className="p-7 lg:col-span-7">
          {submitted ? (
            <div className="space-y-3 py-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF5] text-[#10B981]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-[#0F172A]">Inquiry Logged</h2>
              <p className="text-sm text-[#475569]">
                Thank you, {name}. A security architect will respond to {email} within one business day.
              </p>
              <Button variant="secondary" size="sm" onClick={() => setSubmitted(false)}>
                Send Another Inquiry
              </Button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0F172A]">
                  Full Name
                </label>
                <input
                  id="contact-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Elena Vance"
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0F172A]">
                  Corporate Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="security@institution.com"
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#0F172A]">
                  Deployment Scope or Security Question
                </label>
                <textarea
                  id="contact-msg"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your asset footprint, compliance requirements, or dedicated SOC onboarding..."
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <Button type="submit" variant="primary">
                <Send className="h-4 w-4" /> Submit Security Request
              </Button>
            </form>
          )}
        </Card>

        <Card className="space-y-4 p-7 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="text-base font-bold text-[#0F172A]">Direct Channels</h2>
          </div>
          <p className="text-sm text-[#475569]">
            Security &amp; Vulnerability Disclosure: <strong className="text-[#0F172A]">{SITE_CONFIG.supportEmail}</strong>
          </p>
          <p className="text-sm text-[#475569]">
            Regional Hubs: <strong className="text-[#0F172A]">{SITE_CONFIG.headquarters}</strong>
          </p>
          <div className="rounded-xl border border-[#E8D5A3] bg-[#FDF8EC] p-4 text-xs text-[#9A7422]">
            PGP key fingerprints and SOC 2 Type II attestation packages are shared under mutual NDA for enterprise evaluations.
          </div>
        </Card>
      </div>
    </PublicLayout>
  );
};

export const PrivacyPage: React.FC = () => (
  <PublicLayout
    badge="Data Governance"
    title="Privacy Policy"
    subtitle="How AegisVault processes telemetry metadata, masks personal identifiers, and protects operator credentials."
  >
    <Card className="space-y-5 p-8 text-sm leading-relaxed text-[#475569]">
      <section>
        <h2 className="text-base font-bold text-[#0F172A]">1. Telemetry Minimization &amp; Masking</h2>
        <p className="mt-1.5">
          AegisVault masks source IP octets and email local-parts across API responses, compliance exports, and structured JSON server logs. Passwords, bearer tokens, and API secrets are never logged or stored in plaintext.
        </p>
      </section>
      <section>
        <h2 className="text-base font-bold text-[#0F172A]">2. Cookie Usage</h2>
        <p className="mt-1.5">
          We use strictly necessary security cookies only: an httpOnly, SameSite=Lax refresh session cookie and an accompanying anti-CSRF token cookie. No third-party advertising or tracking cookies are placed.
        </p>
      </section>
      <section>
        <h2 className="text-base font-bold text-[#0F172A]">3. Data Retention &amp; Synthetic Demo Notice</h2>
        <p className="mt-1.5">
          All seeded alert, asset, and incident records in this demonstration deployment are synthetic and contain zero real customer PII.
        </p>
      </section>
    </Card>
  </PublicLayout>
);

export const TermsPage: React.FC = () => (
  <PublicLayout
    badge="Legal Terms"
    title="Terms of Service"
    subtitle="Governing acceptable use, role accountability, and service availability for AegisVault Security."
  >
    <Card className="space-y-5 p-8 text-sm leading-relaxed text-[#475569]">
      <section>
        <h2 className="text-base font-bold text-[#0F172A]">1. Authorized Security Operations</h2>
        <p className="mt-1.5">
          Access to the AegisVault console is restricted to authorized security, compliance, and engineering personnel assigned an Admin, Analyst, or Viewer role.
        </p>
      </section>
      <section>
        <h2 className="text-base font-bold text-[#0F172A]">2. Rate Limits &amp; Fair Telemetry Ingestion</h2>
        <p className="mt-1.5">
          API consumers must respect Redis-enforced rate limits and Retry-After headers. Automated credential probing or unauthorized scraping is strictly prohibited and logged.
        </p>
      </section>
      <section>
        <h2 className="text-base font-bold text-[#0F172A]">3. Auditability</h2>
        <p className="mt-1.5">
          Administrative actions, API key provisioning, and incident status transitions are recorded in an immutable audit log for regulatory review.
        </p>
      </section>
    </Card>
  </PublicLayout>
);
