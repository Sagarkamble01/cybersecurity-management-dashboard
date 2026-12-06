import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', hover = false }) => {
  return (
    <div
      className={`rounded-xl border border-[#E2E8F0]/90 bg-white shadow-luxury ${
        hover ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-luxury-hover' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
