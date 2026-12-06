import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  FileBarChart2,
  LogOut,
  Menu,
  Server,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0]/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#3B82F6] text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-[#0F172A]">
                  {SITE_CONFIG.brandName}
                </span>
                <span className="rounded-full border border-[#E8D5A3] bg-[#FDF8EC] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9A7422]">
                  SOC
                </span>
              </div>
              <p className="hidden text-[11px] font-medium text-[#64748B] sm:block">
                {SITE_CONFIG.brandTagline}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary Navigation">
            {user ? (
              <>
                <NavLink to="/dashboard" className={navLinkClass}>
                  <Activity className="h-4 w-4" />
                  Dashboard
                </NavLink>
                <NavLink to="/alerts" className={navLinkClass}>
                  <Bell className="h-4 w-4" />
                  Alerts
                </NavLink>
                <NavLink to="/assets" className={navLinkClass}>
                  <Server className="h-4 w-4" />
                  Assets
                </NavLink>
                <NavLink to="/reports" className={navLinkClass}>
                  <FileBarChart2 className="h-4 w-4" />
                  Reports
                </NavLink>
                <NavLink to="/settings" className={navLinkClass}>
                  <Settings className="h-4 w-4" />
                  Settings
                </NavLink>
              </>
            ) : (
              <>
                <NavLink to="/security" className={navLinkClass}>
                  Security
                </NavLink>
                <NavLink to="/docs" className={navLinkClass}>
                  Docs
                </NavLink>
                <NavLink to="/status" className={navLinkClass}>
                  Status
                </NavLink>
                <NavLink to="/contact" className={navLinkClass}>
                  Contact
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">{user.full_name}</span>
                <Badge variant="champagne">{user.role.toUpperCase()}</Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Sign out">
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Start Monitoring
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-[#475569] hover:bg-[#F8FAFC] md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {user ? (
              <>
                <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Dashboard
                </NavLink>
                <NavLink to="/alerts" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Alerts
                </NavLink>
                <NavLink to="/assets" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Assets
                </NavLink>
                <NavLink to="/reports" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Reports
                </NavLink>
                <NavLink to="/settings" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Settings
                </NavLink>
                <Button variant="secondary" size="sm" onClick={handleLogout} className="mt-2">
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <NavLink to="/security" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Security
                </NavLink>
                <NavLink to="/docs" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Docs
                </NavLink>
                <NavLink to="/status" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Status
                </NavLink>
                <NavLink to="/contact" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  Contact
                </NavLink>
                <div className="mt-2 flex gap-2">
                  <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" size="sm" className="w-full">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" size="sm" className="w-full">
                      Register
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
