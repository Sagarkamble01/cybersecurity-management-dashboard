import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'champagne' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] shadow-sm hover:shadow-md active:scale-[0.99]',
    secondary:
      'bg-white text-[#0F172A] border border-[#E2E8F0] hover:border-[#3B82F6] hover:bg-[#F8FAFC] shadow-sm',
    champagne:
      'bg-gradient-to-r from-[#C9A24B] to-[#B68E36] text-white hover:brightness-105 shadow-sm hover:shadow-md',
    ghost: 'bg-transparent text-[#475569] hover:text-[#1D4ED8] hover:bg-[#EFF6FF]',
    danger: 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEE2E2]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
};
