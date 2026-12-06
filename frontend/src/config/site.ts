export const SITE_CONFIG = {
  brandName: 'AegisVault',
  brandTagline: 'Sovereign Security Telemetry',
  domain: 'aegisvault.demo',
  supportEmail: 'security@aegisvault.demo',
  headquarters: 'Zurich & New York',
  social: {
    linkedin: 'https://linkedin.com/company/aegisvault-security-placeholder',
    github: 'https://github.com/aegisvault-security-placeholder',
  },
  footerLinks: {
    platform: [
      { label: 'Live Dashboard', to: '/dashboard' },
      { label: 'Alert Triage', to: '/alerts' },
      { label: 'Assets & Log Sources', to: '/assets' },
      { label: 'Executive Reports', to: '/reports' },
    ],
    trustAndDocs: [
      { label: 'Documentation', to: '/docs' },
      { label: 'System Status', to: '/status' },
      { label: 'Security Architecture', to: '/security' },
      { label: 'Contact Security Team', to: '/contact' },
    ],
    legal: [
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Service', to: '/terms' },
    ],
  },
} as const;
