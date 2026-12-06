/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          white: '#FFFFFF',
          pearl: '#F8FAFC',
          tint: '#EFF6FF',
        },
        sapphire: {
          DEFAULT: '#1D4ED8',
          light: '#3B82F6',
          soft: '#DBEAFE',
        },
        champagne: {
          DEFAULT: '#C9A24B',
          soft: '#FDF8EC',
          border: '#E8D5A3',
        },
        status: {
          success: '#10B981',
          warning: '#F59E0B',
          critical: '#EF4444',
        },
        ink: {
          heading: '#0F172A',
          body: '#475569',
          muted: '#64748B',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 4px 24px -4px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)',
        'luxury-hover': '0 12px 32px -6px rgba(29, 78, 216, 0.12), 0 2px 6px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
