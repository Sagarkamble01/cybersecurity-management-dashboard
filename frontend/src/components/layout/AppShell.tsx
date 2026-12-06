import React from 'react';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface AppShellProps {
  children: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  maxWidthClass?: string;
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  breadcrumbs,
  maxWidthClass = 'max-w-7xl',
}) => {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 lg:px-8 ${maxWidthClass}`}>
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
        {children}
      </main>
      <Footer />
    </div>
  );
};
