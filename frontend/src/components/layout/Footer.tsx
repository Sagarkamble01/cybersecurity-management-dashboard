import React from 'react';
import { Link } from 'react-router-dom';
import { Github, Linkedin, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="text-base font-bold text-[#0F172A]">{SITE_CONFIG.brandName}</span>
            </div>
            <p className="text-sm leading-relaxed text-[#475569]">
              Enterprise cybersecurity telemetry, real-time threat triage, and cryptographic auditability engineered for regulated global institutions.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href={SITE_CONFIG.social.linkedin}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:border-[#3B82F6] hover:text-[#1D4ED8]"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href={SITE_CONFIG.social.github}
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:border-[#3B82F6] hover:text-[#1D4ED8]"
              >
                <Github className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Platform</h3>
            <ul className="mt-4 space-y-2.5">
              {SITE_CONFIG.footerLinks.platform.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm text-[#475569] transition-colors hover:text-[#1D4ED8]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Trust & Docs</h3>
            <ul className="mt-4 space-y-2.5">
              {SITE_CONFIG.footerLinks.trustAndDocs.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm text-[#475569] transition-colors hover:text-[#1D4ED8]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Governance & Legal</h3>
            <ul className="mt-4 space-y-2.5">
              {SITE_CONFIG.footerLinks.legal.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm text-[#475569] transition-colors hover:text-[#1D4ED8]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-[#64748B]">
              {SITE_CONFIG.headquarters} • {SITE_CONFIG.supportEmail}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6 sm:flex-row">
          <p className="text-xs text-[#64748B]">
            © {new Date().getFullYear()} {SITE_CONFIG.brandName} Security AG. All demo telemetry uses synthetic data.
          </p>
          <div className="flex items-center gap-2 text-xs font-medium text-[#047857]">
            <span className="h-2 w-2 rounded-full bg-[#10B981] animate-pulse-soft" />
            All Security Regions Operational
          </div>
        </div>
      </div>
    </footer>
  );
};
