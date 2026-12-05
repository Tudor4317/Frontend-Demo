import cx from './cx.js';

const BAR_COLORS = ['#15803d', '#34d399', '#ef4444', '#0ea5e9', '#f59e0b'];

function niceMax(value) {
  if (!value || value <= 0) return 4;
  const power = Math.pow(10, Math.floor(Math.log10(value)));
  const scaled = value / power;
  const step = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
  return step * power;
}

function truncate(label, max = 16) {
  const text = String(label ?? '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * A dependency-free SVG bar chart for the comparison report.
 * `chart` is { labels, values } as returned by the backend.
 */
export function CompareBarChart({ chart, height = 300 }) {
  const labels = chart?.labels?.length ? chart.labels : ['Past', 'Current', 'Missing', 'Plantable'];
  const values = chart?.values?.length ? chart.values.map((v) => Number(v) || 0) : [0, 0, 0, 0];

  const width = 760;
  const margin = { top: 30, right: 22, bottom: 54, left: 48 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const rawMax = Math.max(...values, 1);
  const top = niceMax(rawMax * 1.12);
  const ticks = 4;
  const groupW = plotW / labels.length;
  const barW = Math.min(64, groupW * 0.5);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Tree counts by year, missing trees, new trees and plantable spots"
        className="h-auto w-full"
      >
        <defs>
          {BAR_COLORS.map((color, index) => (
            <linearGradient key={color} id={`bar-grad-${index}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.95" />
              <stop offset="100%" stopColor={color} stopOpacity="0.65" />
            </linearGradient>
          ))}
        </defs>

        {Array.from({ length: ticks + 1 }).map((_, index) => {
          const value = (top / ticks) * index;
          const y = margin.top + plotH - (index / ticks) * plotH;
          return (
            <g key={index}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={y}
                y2={y}
                stroke="#e5e7eb"
                strokeDasharray={index === 0 ? '0' : '3 5'}
              />
              <text x={margin.left - 10} y={y + 4} textAnchor="end" fontSize="11" fill="#9ca3af">
                {Math.round(value)}
              </text>
            </g>
          );
        })}

        {labels.map((label, index) => {
          const value = values[index] ?? 0;
          const barH = top > 0 ? (value / top) * plotH : 0;
          const x = margin.left + index * groupW + (groupW - barW) / 2;
          const y = margin.top + plotH - barH;
          const color = BAR_COLORS[index % BAR_COLORS.length];
          return (
            <g key={`${label}-${index}`}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(barH, 2)}
                rx={8}
                fill={`url(#bar-grad-${index % BAR_COLORS.length})`}
                stroke={color}
                strokeOpacity="0.35"
              >
                <title>{`${label}: ${value}`}</title>
              </rect>
              <text
                x={x + barW / 2}
                y={y - 8}
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill="#1f2937"
              >
                {value}
              </text>
              <text
                x={margin.left + index * groupW + groupW / 2}
                y={height - 22}
                textAnchor="middle"
                fontSize="11.5"
                fill="#4b5563"
              >
                {truncate(label, 18)}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-neutral-500">
        {labels.map((label, index) => (
          <span key={`legend-${label}-${index}`} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: BAR_COLORS[index % BAR_COLORS.length] }}
            />
            {truncate(label, 24)}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Donut showing how many of last year's trees are still present.
 */
export function SurvivalRing({ rate, matched, total, size = 148 }) {
  const pct = rate == null ? 0 : Math.max(0, Math.min(1, rate));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * pct;
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <svg width={size} height={size} viewBox="0 0 148 148" role="img" aria-label="Tree survival rate">
        <circle cx="74" cy="74" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="14" />
        <circle
          cx="74"
          cy="74"
          r={radius}
          fill="none"
          stroke="#10b981"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform="rotate(-90 74 74)"
        />
        <text x="74" y="70" textAnchor="middle" fontSize="26" fontWeight="800" fill="#111827">
          {Math.round(pct * 100)}%
        </text>
        <text x="74" y="92" textAnchor="middle" fontSize="11" fill="#6b7280">
          survived
        </text>
      </svg>
      <p className="text-xs text-neutral-500">
        {matched ?? 0} of {total ?? 0} matched
      </p>
    </div>
  );
}

/**
 * Compact past-vs-current bars for every image pair in a dataset comparison.
 */
export function PairBars({ pairs }) {
  if (!pairs?.length) return null;
  const max = Math.max(...pairs.flatMap((pair) => [pair.treesPast, pair.treesCurrent]), 1);
  return (
    <div className="space-y-3">
      {pairs.map((pair, index) => {
        const pastPct = (pair.treesPast / max) * 100;
        const currentPct = (pair.treesCurrent / max) * 100;
        const missing = pair.missingCount ?? Math.max(0, pair.treesPast - pair.treesCurrent);
        return (
          <div key={`${pair.past?.name}-${pair.current?.name}-${index}`} className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate text-neutral-600">
                {truncate(pair.past?.name || pair.past?.label || `Pair ${index + 1}`, 34)}
              </span>
              <span
                className={cx(
                  'shrink-0 rounded-full px-2 py-0.5 font-semibold',
                  missing > 0 ? 'bg-red-50 text-red-600' : 'bg-primary-50 text-primary-700',
                )}
              >
                {missing > 0 ? `${missing} missing` : 'no loss'}
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-12 shrink-0 text-[10px] uppercase tracking-wide text-neutral-400">
                  past
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                  <div className="h-full rounded-full bg-primary-700" style={{ width: `${pastPct}%` }} />
                </div>
                <span className="w-8 shrink-0 text-right text-[11px] font-semibold text-neutral-600">
                  {pair.treesPast}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-12 shrink-0 text-[10px] uppercase tracking-wide text-neutral-400">
                  now
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                  <div className="h-full rounded-full bg-primary-400" style={{ width: `${currentPct}%` }} />
                </div>
                <span className="w-8 shrink-0 text-right text-[11px] font-semibold text-neutral-600">
                  {pair.treesCurrent}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
