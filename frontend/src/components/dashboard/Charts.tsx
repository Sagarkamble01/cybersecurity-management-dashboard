import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#EF4444',
  High: '#F59E0B',
  Medium: '#3B82F6',
  Low: '#10B981',
};

export const SeverityDonutChart: React.FC<{
  data: { severity: string; count: number }[];
}> = ({ data }) => {
  const total = data.reduce((acc, item) => acc + item.count, 0);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-52 w-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={180} minHeight={180}>
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="severity"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={3}
              strokeWidth={2}
              stroke="#FFFFFF"
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.severity}
                  fill={SEVERITY_COLORS[entry.severity] || '#1D4ED8'}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderRadius: '12px',
                boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                color: '#0F172A',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-full space-y-2.5">
        {data.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          return (
            <div key={item.severity} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: SEVERITY_COLORS[item.severity] || '#1D4ED8' }}
                />
                <span className="font-medium text-[#0F172A]">{item.severity}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#0F172A]">{item.count}</span>
                <span className="w-10 text-right text-xs text-[#64748B]">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AlertsOverTimeChart: React.FC<{
  data: {
    bucket: string;
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
  }[];
}> = ({ data }) => {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="sapphireFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="criticalFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#EF4444" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#EF4444" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="bucket"
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E2E8F0',
              borderRadius: '12px',
              boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
              color: '#0F172A',
            }}
          />
          <Area
            type="monotone"
            dataKey="total"
            name="All Alerts"
            stroke="#1D4ED8"
            strokeWidth={2.5}
            fill="url(#sapphireFill)"
          />
          <Area
            type="monotone"
            dataKey="critical"
            name="Critical"
            stroke="#EF4444"
            strokeWidth={2}
            fill="url(#criticalFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
