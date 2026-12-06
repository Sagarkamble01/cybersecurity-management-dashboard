import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Globe,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

const FEATURES = [
  {
    icon: Zap,
    title: 'Sub-Second Threat Telemetry',
    desc: 'Stream real-time security alerts over backpressure-safe SSE pipelines with bounded queues and Redis caching.',
  },
  {
    icon: Lock,
    title: 'Zero-Trust Cryptographic Auth',
    desc: 'Short-lived JWT access tokens, httpOnly Secure SameSite refresh rotation, Argon2id hashing, and double-submit CSRF.',
  },
  {
    icon: Globe,
    title: 'Global Geo-IP & Endpoint Mapping',
    desc: 'Visualize attack origin vectors across jurisdictions and isolate top-targeted payment and identity endpoints instantly.',
  },
  {
    icon: Activity,
    title: 'Structured Incident Timelines',
    desc: 'Pivot seamlessly from alert triage to full incident timelines and directly inspect the affected infrastructure asset.',
  },
  {
    icon: FileCheck2,
    title: 'Board-Ready PDF & CSV Exports',
    desc: 'Generate masked compliance telemetry exports and executive risk briefings in one click for auditors and regulators.',
  },
  {
    icon: ShieldCheck,
    title: 'Granular RBAC & Audit Trail',
    desc: 'Strict Admin, Analyst, and Viewer role separation with immutable audit logging and automated lockout protection.',
  },
];

const PRICING = [
  {
    name: 'Core Watch',
    price: '$490',
    period: '/month',
    badge: 'Growing Teams',
    highlight: false,
    features: [
      'Up to 25 monitored assets',
      'Live SSE threat feed & alert triage',
      'CSV telemetry exports',
      'Role-based access (Admin, Analyst, Viewer)',
    ],
  },
  {
    name: 'Sovereign SOC',
    price: '$1,850',
    period: '/month',
    badge: 'Most Popular',
    highlight: true,
    features: [
      'Up to 250 monitored assets & log sources',
      'Geo-IP threat attribution & executive PDF reports',
      'Redis-backed high-volume rate protection',
      'Dedicated audit logs & API key governance',
    ],
  },
  {
    name: 'Global Institution',
    price: 'Custom',
    period: '',
    badge: 'Regulated FinTech',
    highlight: false,
    features: [
      'Unlimited multi-region Kubernetes & HSM sensors',
      '99.99% uptime SLA & custom retention',
      'Dedicated security architect & 24/7 response',
      'On-prem / sovereign cloud deployment',
    ],
  },
];

const FAQS = [
  {
    q: 'How does AegisVault protect session tokens and prevent CSRF?',
    a: 'Access tokens live strictly in memory with a 15-minute TTL. Refresh tokens are stored in httpOnly, Secure, SameSite=Lax cookies and protected by a rotating double-submit CSRF token header.',
  },
  {
    q: 'Can we export compliance reports without leaking PII or raw IPs?',
    a: 'Yes. Both executive PDF and CSV exports automatically mask source IP octets and redact sensitive user fields, matching our structured JSON log redaction policy.',
  },
  {
    q: 'How does the live threat feed handle high-volume alert bursts?',
    a: 'Each SSE subscriber runs with a bounded async queue. If a client slows down, older non-critical events coalesce gracefully while the dashboard aggregates stay cached in Redis.',
  },
  {
    q: 'What roles are supported out of the box?',
    a: 'Three strict roles: Admin (full governance, assets, team roles, audit logs), Analyst (alert workflow, incident timelines, API keys), and Viewer (read-only monitoring and exports).',
  },
];

export const LandingPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A]">
      <Navbar />

      {/* Hero Section — Bright Luxury Pearl & Sapphire Gradient */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#EFF6FF]/60">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E8D5A3] bg-[#FDF8EC] px-3.5 py-1.5 text-xs font-semibold text-[#9A7422]">
                <Sparkles className="h-3.5 w-3.5 text-[#C9A24B]" />
                SOC 2 Type II & ISO 27001 Engineered Telemetry
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl lg:text-6xl">
                Clarity & Command for{' '}
                <span className="bg-gradient-to-r from-[#1D4ED8] to-[#3B82F6] bg-clip-text text-transparent">
                  Modern Security Teams
                </span>
              </h1>
              <p className="max-w-2xl text-lg leading-relaxed text-[#475569]">
                Monitor live threat telemetry, triage high-volume alerts, investigate incident timelines, and export audit-ready reports in a crisp, zero-clutter workspace built for global fintech and enterprise security operations.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/login">
                  <Button variant="primary" size="lg">
                    Launch Security Console
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/security">
                  <Button variant="secondary" size="lg">
                    Inspect Security Architecture
                  </Button>
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-semibold text-[#64748B]">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" /> Argon2id & Rotating JWT
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" /> Redis Rate-Limited API
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" /> 99.98% Telemetry Uptime
                </span>
              </div>
            </div>

            {/* Bright Executive Preview Card */}
            <div className="lg:col-span-5">
              <Card className="border-[#DBEAFE] bg-white p-6 shadow-luxury">
                <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">Live Posture Snapshot</p>
                      <p className="text-xs text-[#64748B]">Synthetic Telemetry Preview</p>
                    </div>
                  </div>
                  <Badge variant="champagne">ENTERPRISE</Badge>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-xs font-medium text-[#64748B]">24h Threat Events</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">1,482</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#10B981]">99.4% auto-triaged</p>
                  </div>
                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5">
                    <p className="text-xs font-medium text-[#B91C1C]">Critical Open</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#B91C1C]">3</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#991B1B]">MTTA: 4.2 min</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    { title: 'Credential Stuffing Burst', ep: '/api/v1/auth/token', sev: 'Critical' },
                    { title: 'SQL Predicate Probe', ep: '/api/v2/payments/settlement', sev: 'High' },
                    { title: 'Cross-Region IAM Escalation', ep: '/api/v1/admin/iam/roles', sev: 'Medium' },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">{item.title}</p>
                        <p className="text-[11px] text-[#64748B]">{item.ep}</p>
                      </div>
                      <Badge variant="severity" value={item.sev}>
                        {item.sev}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#64748B]">
            Engineered to International Compliance Benchmarks
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {['SOC 2 Type II Ready', 'ISO 27001 Aligned', 'PCI-DSS v4.0 Telemetry', 'GDPR PII Masking', 'OWASP ASVS L2'].map(
              (badge) => (
                <span
                  key={badge}
                  className="rounded-full border border-[#E2E8F0] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F172A] shadow-sm"
                >
                  {badge}
                </span>
              )
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="sapphire">Platform Capabilities</Badge>
          <h2 className="mt-3 text-3xl font-extrabold text-[#0F172A] sm:text-4xl">
            Precision Security Operations Without the Noise
          </h2>
          <p className="mt-3 text-base text-[#475569]">
            Every workflow is built for speed, auditability, and calm executive visibility.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} hover className="p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-[#0F172A]">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">{f.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-y border-[#E2E8F0] bg-[#F8FAFC] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="champagne">Transparent Licensing</Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-[#0F172A] sm:text-4xl">
              Built to Scale With Your Security Posture
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PRICING.map((plan) => (
              <Card
                key={plan.name}
                className={`flex flex-col justify-between p-7 ${
                  plan.highlight ? 'border-2 border-[#1D4ED8] ring-4 ring-[#EFF6FF]' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#0F172A]">{plan.name}</h3>
                    <Badge variant={plan.highlight ? 'champagne' : 'sapphire'}>{plan.badge}</Badge>
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-[#0F172A]">{plan.price}</span>
                    <span className="text-sm text-[#64748B]">{plan.period}</span>
                  </div>
                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-[#475569]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-8">
                  <Link to={plan.name === 'Global Institution' ? '/contact' : '/register'}>
                    <Button
                      variant={plan.highlight ? 'primary' : 'secondary'}
                      className="w-full"
                    >
                      {plan.name === 'Global Institution' ? 'Contact Security Sales' : 'Get Started'}
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-[#0F172A]">Frequently Asked Questions</h2>
          <p className="mt-2 text-sm text-[#475569]">
            Architecture, security controls, and deployment details.
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left"
                >
                  <span className="text-sm font-bold text-[#0F172A]">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#64748B] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#F1F5F9] px-6 py-4 text-sm leading-relaxed text-[#475569]">
                    {item.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      <Footer />
    </div>
  );
};
