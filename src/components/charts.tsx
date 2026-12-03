import React from 'react';

export function Donut({
  segments,
  size = 148,
  thickness = 16,
  centerLabel,
  centerSub,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerSub?: string;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(', ')}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1eefb" strokeWidth={thickness} />
        {total > 0 &&
          segments.map((segment) => {
            const length = (segment.value / total) * circumference;
            const dash = `${Math.max(0, length - 3)} ${circumference - Math.max(0, length - 3)}`;
            const element = (
              <circle
                key={segment.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={thickness}
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
            );
            offset += length;
            return element;
          })}
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-bold tracking-tight text-ink">{centerLabel}</p>
        {centerSub ? <p className="text-[11px] font-medium text-muted">{centerSub}</p> : null}
      </div>
    </div>
  );
}

export function Ring({ value, max, size = 120, thickness = 10, label, sub }: { value: number; max: number; size?: number; thickness?: number; label?: string; sub?: string }) {
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#efeafd" strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#6847f1"
          strokeWidth={thickness}
          strokeDasharray={`${circumference * ratio} ${circumference}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-xl font-bold text-ink">{label ?? `${Math.round(ratio * 100)}%`}</p>
        {sub ? <p className="text-[11px] text-muted">{sub}</p> : null}
      </div>
    </div>
  );
}

export function TrendLine({ points, height = 160, color = '#6847f1' }: { points: { label: string; value: number }[]; height?: number; color?: string }) {
  const width = 560;
  const padding = { top: 14, right: 12, bottom: 26, left: 30 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  if (!points.length) {
    return <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-line text-sm text-muted">No assessment data yet</div>;
  }
  const values = points.map((p) => p.value);
  const min = Math.max(0, Math.min(...values) - 10);
  const max = Math.min(100, Math.max(...values) + 10);
  const span = max - min || 1;
  const coords = points.map((point, index) => ({
    x: padding.left + (points.length === 1 ? innerW / 2 : (index / (points.length - 1)) * innerW),
    y: padding.top + innerH - ((point.value - min) / span) * innerH,
    ...point,
  }));
  const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');
  const area = `${line} L${coords[coords.length - 1].x},${padding.top + innerH} L${coords[0].x},${padding.top + innerH} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Assessment score trend">
      <defs>
        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((tick) => {
        const y = padding.top + innerH - ((tick - min) / span) * innerH;
        return (
          <g key={tick}>
            <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="#f1eefb" strokeWidth="1" />
            <text x={4} y={y + 4} fontSize="10" fill="#9b98ad">
              {tick}%
            </text>
          </g>
        );
      })}
      <path d={area} fill="url(#trendFill)" />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((c) => (
        <g key={`${c.label}-${c.x}`}>
          <circle cx={c.x} cy={c.y} r="4" fill="#fff" stroke={color} strokeWidth="2.5" />
          <text x={c.x} y={height - 8} fontSize="10" fill="#9b98ad" textAnchor="middle">
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function BarList({
  items,
  max = 100,
  showValue = true,
}: {
  items: { label: string; value: number | null; tone?: 'brand' | 'emerald' | 'amber' | 'rose' | 'slate'; note?: string }[];
  max?: number;
  showValue?: boolean;
}) {
  const tones = { brand: 'bg-brand-500', emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500', slate: 'bg-slate-300' };
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.label}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-medium text-ink">{item.label}</p>
            {showValue ? <p className="text-xs font-semibold text-muted">{item.value === null ? 'No data' : `${Math.round(item.value)}%`}</p> : null}
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${tones[item.tone ?? 'brand']}`} style={{ width: `${item.value === null ? 0 : Math.max(3, Math.min(100, (item.value / max) * 100))}%` }} />
          </div>
          {item.note ? <p className="mt-1 text-[11px] text-muted">{item.note}</p> : null}
        </div>
      ))}
    </div>
  );
}
