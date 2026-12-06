import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export const Breadcrumbs: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
      <Link to="/" className="inline-flex items-center gap-1 hover:text-[#1D4ED8]">
        <Home className="h-3.5 w-3.5" />
        <span>Home</span>
      </Link>
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" />
          {item.to ? (
            <Link to={item.to} className="hover:text-[#1D4ED8]">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-[#0F172A]">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};
