import React from 'react';
import { severityBadgeClass, statusBadgeClass } from '../../lib/format';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'severity' | 'status' | 'champagne' | 'sapphire' | 'neutral';
  value?: string;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  value,
  className = '',
}) => {
  let colorClasses = 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]';
  if (variant === 'severity') {
    colorClasses = severityBadgeClass(value || String(children));
  } else if (variant === 'status') {
    colorClasses = statusBadgeClass(value || String(children));
  } else if (variant === 'champagne') {
    colorClasses = 'bg-[#FDF8EC] text-[#9A7422] border-[#E8D5A3]';
  } else if (variant === 'sapphire') {
    colorClasses = 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${colorClasses} ${className}`}
    >
      {children}
    </span>
  );
};
