import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import { Badge } from '../ui/Badge';

interface GeoPoint {
  country: string;
  lat: number;
  lon: number;
  count: number;
  severity: string;
}

const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States',
  DE: 'Germany',
  GB: 'United Kingdom',
  SG: 'Singapore',
  JP: 'Japan',
  BR: 'Brazil',
  IN: 'India',
  FR: 'France',
  CA: 'Canada',
  AU: 'Australia',
};

function project(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon + 180) / 360) * 640;
  const y = ((90 - lat) / 180) * 320;
  return { x, y };
}

export const GeoIpMap: React.FC<{ origins: GeoPoint[] }> = ({ origins }) => {
  const [selected, setSelected] = useState<GeoPoint | null>(origins[0] || null);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-gradient-to-br from-[#F8FAFC] to-[#EFF6FF]/60 p-3 lg:col-span-2">
        <svg viewBox="0 0 640 320" className="h-56 w-full sm:h-64" role="img" aria-label="Global Threat Origin Map">
          {/* Latitude & Longitude Grid */}
          {[64, 128, 192, 256].map((y) => (
            <line key={`lat-${y}`} x1="0" y1={y} x2="640" y2={y} stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="0.8" />
          ))}
          {[128, 256, 384, 512].map((x) => (
            <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2="320" stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="0.8" />
          ))}

          {/* Simplified clean light-theme continental silhouettes */}
          <g fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1">
            {/* North America */}
            <path d="M55,55 L180,45 L210,85 L175,135 L130,150 L90,120 Z" />
            {/* South America */}
            <path d="M165,175 L220,185 L235,235 L195,285 L170,245 Z" />
            {/* Europe */}
            <path d="M290,55 L365,50 L380,95 L335,112 L292,98 Z" />
            {/* Africa */}
            <path d="M295,125 L370,125 L395,185 L350,255 L310,220 Z" />
            {/* Asia */}
            <path d="M385,52 L545,58 L565,125 L495,158 L410,145 L385,102 Z" />
            {/* Australia */}
            <path d="M495,205 L565,205 L575,255 L515,262 Z" />
          </g>

          {/* Animated threat nodes */}
          {origins.map((pt) => {
            const { x, y } = project(pt.lat, pt.lon);
            const isCrit = pt.severity === 'Critical';
            const fill = isCrit ? '#EF4444' : pt.severity === 'High' ? '#F59E0B' : '#1D4ED8';
            const isSelected = selected?.country === pt.country;
            return (
              <g
                key={pt.country}
                className="cursor-pointer"
                onClick={() => setSelected(pt)}
              >
                <circle cx={x} cy={y} r={isSelected ? 14 : 10} fill={fill} opacity={0.18} />
                <circle
                  cx={x}
                  cy={y}
                  r={Math.min(8, Math.max(4, 3 + pt.count * 0.25))}
                  fill={fill}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                <text
                  x={x}
                  y={y - 10}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill="#0F172A"
                >
                  {pt.country}
                </text>
              </g>
            );
          })}
        </svg>

        {selected && (
          <div className="mt-2 flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-white/95 px-3 py-2 text-xs">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#1D4ED8]" />
              <span className="font-semibold text-[#0F172A]">
                {COUNTRY_NAMES[selected.country] || selected.country}
              </span>
              <span className="text-[#64748B]">({selected.count} telemetry events)</span>
            </div>
            <Badge variant="severity" value={selected.severity}>
              {selected.severity}
            </Badge>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
          Top Origin Jurisdictions
        </p>
        <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
          {origins.map((item) => (
            <button
              key={item.country}
              type="button"
              onClick={() => setSelected(item)}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                selected?.country === item.country
                  ? 'border-[#3B82F6] bg-[#EFF6FF]'
                  : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div>
                <p className="font-semibold text-[#0F172A]">
                  {COUNTRY_NAMES[item.country] || item.country}
                </p>
                <p className="text-[11px] text-[#64748B]">{item.count} events (24h)</p>
              </div>
              <Badge variant="severity" value={item.severity}>
                {item.severity}
              </Badge>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
