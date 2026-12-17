import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn, formatNumber } from '../lib/utils';

/**
 * Grafik SVG ringan. Warna memakai CSS variable (--series-1, --series-2, --chart-*)
 * yang punya nilai terpisah untuk mode terang & gelap (lihat index.css).
 */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceTicks(min: number, max: number, count = 4) {
  if (min === max) {
    min = min - 1;
    max = max + 1;
  }
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return { lo, hi, ticks };
}

const fmtTick = (v: number) => (Math.abs(v) >= 10_000 ? `${formatNumber(v / 1000)}K` : formatNumber(v));

function Tooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 70), Math.max(70, width - 70));
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800"
      style={{ left, top: y - 8 }}
    >
      {children}
    </div>
  );
}

export interface LineSeries {
  name: string;
  color: string; // CSS color, contoh: 'var(--series-1)'
  values: (number | null)[];
}

export function LineChart({
  labels,
  series,
  reference,
  height = 240,
  yMin,
  yMax,
  ariaLabel,
}: {
  labels: string[];
  series: LineSeries[];
  reference?: { label: string; value: number };
  height?: number;
  yMin?: number;
  yMax?: number;
  ariaLabel: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  if (reference) all.push(reference.value);
  const dataMin = all.length ? Math.min(...all) : 0;
  const dataMax = all.length ? Math.max(...all) : 1;
  const pad = (dataMax - dataMin) * 0.1 || 10;
  const { lo, hi, ticks } = niceTicks(yMin ?? dataMin - pad, yMax ?? dataMax + pad);

  const m = { top: 16, right: 16, bottom: 28, left: 44 };
  const iw = Math.max(10, width - m.left - m.right);
  const ih = height - m.top - m.bottom;
  const n = labels.length;
  const xAt = (i: number) => m.left + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const yAt = (v: number) => m.top + ih - ((v - lo) / (hi - lo || 1)) * ih;

  const maxLabels = Math.max(2, Math.floor(iw / 64));
  const labelEvery = Math.ceil(n / maxLabels);
  const showMarkers = n <= 16;

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = (e.target as SVGRectElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const i = n <= 1 ? 0 : Math.round((x / rect.width) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <div className="w-full">
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} className="overflow-visible">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.left} x2={width - m.right} y1={yAt(t)} y2={yAt(t)} stroke="var(--chart-grid)" strokeWidth={1} />
              <text x={m.left - 8} y={yAt(t)} dy="0.32em" textAnchor="end" className="tabular-nums" fontSize={11} fill="var(--chart-text-2)">
                {fmtTick(t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) =>
            i % labelEvery === 0 || i === n - 1 ? (
              <text key={i} x={xAt(i)} y={height - 8} textAnchor={n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize={11} fill="var(--chart-text-2)">
                {l}
              </text>
            ) : null,
          )}
          {reference && (
            <g>
              <line x1={m.left} x2={width - m.right} y1={yAt(reference.value)} y2={yAt(reference.value)} stroke="var(--chart-text-2)" strokeWidth={1.5} strokeDasharray="6 4" />
              <text x={width - m.right} y={yAt(reference.value) - 6} textAnchor="end" fontSize={11} fontWeight={600} fill="var(--chart-text-2)">
                {reference.label}: {formatNumber(reference.value)}
              </text>
            </g>
          )}
          {series.map((s) => {
            const pts = s.values.map((v, i) => (v == null ? null : ([xAt(i), yAt(v)] as const)));
            let d = '';
            pts.forEach((p, i) => {
              if (!p) return;
              d += `${d && pts[i - 1] ? 'L' : 'M'}${p[0]},${p[1]}`;
            });
            const lastIdx = s.values.reduce<number>((acc, v, i) => (v != null ? i : acc), -1);
            return (
              <g key={s.name}>
                {series.length === 1 && d && lastIdx > 0 && (
                  <path
                    d={`${d}L${xAt(lastIdx)},${m.top + ih}L${xAt(s.values.findIndex((v) => v != null))},${m.top + ih}Z`}
                    fill={s.color}
                    opacity={0.1}
                  />
                )}
                <path d={d} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {pts.map((p, i) =>
                  p && (showMarkers || i === hover || i === lastIdx) ? (
                    <circle key={i} cx={p[0]} cy={p[1]} r={i === hover ? 5 : 4} fill={s.color} stroke="var(--chart-surface)" strokeWidth={2} />
                  ) : null,
                )}
              </g>
            );
          })}
          {hover != null && <line x1={xAt(hover)} x2={xAt(hover)} y1={m.top} y2={m.top + ih} stroke="var(--chart-axis)" strokeWidth={1} />}
          <rect
            x={m.left - 12}
            y={m.top}
            width={iw + 24}
            height={ih}
            fill="transparent"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
      )}
      {hover != null && width > 0 && (
        <Tooltip x={xAt(hover)} y={m.top + 8} width={width}>
          <div className="mb-1 font-semibold text-slate-500 dark:text-slate-400">{labels[hover]}</div>
          {series.map((s) => (
            <div key={s.name} className="flex items-center gap-2 whitespace-nowrap">
              <span className="inline-block h-0.5 w-3 rounded" style={{ backgroundColor: s.color }} />
              <span className="font-bold text-slate-900 tabular-nums dark:text-white">{s.values[hover] != null ? formatNumber(s.values[hover]!, 1) : '–'}</span>
              <span className="text-slate-500 dark:text-slate-400">{s.name}</span>
            </div>
          ))}
        </Tooltip>
      )}
    </div>
      {series.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-11 text-xs text-slate-600 dark:text-slate-300">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded" style={{ backgroundColor: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ColumnChart({
  data,
  reference,
  height = 200,
  format = (v: number) => formatNumber(v),
  highlightIndex,
  ariaLabel,
}: {
  data: { label: string; value: number; detail?: string }[];
  reference?: { label: string; value: number };
  height?: number;
  format?: (v: number) => string;
  highlightIndex?: number;
  ariaLabel: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value), reference?.value ?? 0);
  const { hi, ticks } = niceTicks(0, max, 3);
  const m = { top: 18, right: 8, bottom: 26, left: 40 };
  const iw = Math.max(10, width - m.left - m.right);
  const ih = height - m.top - m.bottom;
  const band = iw / Math.max(1, data.length);
  const bw = Math.min(24, band * 0.62);
  const yAt = (v: number) => m.top + ih - (v / (hi || 1)) * ih;
  const labelEvery = Math.ceil(data.length / Math.max(2, Math.floor(iw / 34)));

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.left} x2={width - m.right} y1={yAt(t)} y2={yAt(t)} stroke={t === 0 ? 'var(--chart-axis)' : 'var(--chart-grid)'} strokeWidth={1} />
              <text x={m.left - 8} y={yAt(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--chart-text-2)" className="tabular-nums">
                {fmtTick(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = m.left + band * i + (band - bw) / 2;
            const y = yAt(d.value);
            const h = m.top + ih - y;
            const r = Math.min(4, h, bw / 2);
            const path = h > 0 ? `M${x},${y + h}L${x},${y + r}Q${x},${y} ${x + r},${y}L${x + bw - r},${y}Q${x + bw},${y} ${x + bw},${y + r}L${x + bw},${y + h}Z` : '';
            const active = hover === i;
            return (
              <g key={i}>
                {path && <path d={path} fill="var(--series-1)" opacity={hover != null && !active ? 0.55 : 1} />}
                {(i === highlightIndex || active) && d.value > 0 && (
                  <text x={x + bw / 2} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--chart-text)" className="tabular-nums">
                    {format(d.value)}
                  </text>
                )}
                {(i % labelEvery === 0 || i === data.length - 1) && (
                  <text x={x + bw / 2} y={height - 8} textAnchor="middle" fontSize={11} fontWeight={i === highlightIndex ? 700 : 400} fill={i === highlightIndex ? 'var(--chart-text)' : 'var(--chart-text-2)'}>
                    {d.label}
                  </text>
                )}
                <rect
                  x={m.left + band * i}
                  y={m.top}
                  width={band}
                  height={ih}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${d.label}: ${format(d.value)}`}
                  onPointerEnter={() => setHover(i)}
                  onPointerDown={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  className="outline-none"
                />
              </g>
            );
          })}
          {reference && reference.value > 0 && (
            <g pointerEvents="none">
              <line x1={m.left} x2={width - m.right} y1={yAt(reference.value)} y2={yAt(reference.value)} stroke="var(--chart-text-2)" strokeWidth={1.5} strokeDasharray="6 4" />
              <text x={width - m.right} y={yAt(reference.value) - 5} textAnchor="end" fontSize={11} fontWeight={600} fill="var(--chart-text-2)">
                {reference.label}: {format(reference.value)}
              </text>
            </g>
          )}
        </svg>
      )}
      {hover != null && width > 0 && (
        <Tooltip x={m.left + band * hover + band / 2} y={yAt(data[hover].value)} width={width}>
          <div className="font-bold text-slate-900 tabular-nums dark:text-white">{format(data[hover].value)}</div>
          <div className="text-slate-500 dark:text-slate-400">{data[hover].detail ?? data[hover].label}</div>
        </Tooltip>
      )}
    </div>
  );
}

/** Bar horizontal (HTML) — cocok untuk daftar kategori/subtes */
export function BarList({
  rows,
  max,
  reference,
  format = (v: number) => formatNumber(v),
  color = 'var(--series-1)',
}: {
  rows: { key: string; label: string; value: number; hint?: string }[];
  max?: number;
  reference?: { label: string; value: number };
  format?: (v: number) => string;
  color?: string;
}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value), reference?.value ?? 0);
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div className="relative space-y-2.5">
      {rows.map((r) => {
        const pct = Math.max(0, Math.min(100, (r.value / top) * 100));
        return (
          <div
            key={r.key}
            className="group relative grid grid-cols-[minmax(64px,30%)_1fr] items-center gap-3"
            onPointerEnter={() => setHover(r.key)}
            onPointerLeave={() => setHover(null)}
            tabIndex={0}
            onFocus={() => setHover(r.key)}
            onBlur={() => setHover(null)}
            aria-label={`${r.label}: ${format(r.value)}`}
          >
            <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300" title={r.label}>
              {r.label}
            </span>
            <div className="relative flex h-6 items-center">
              <div
                className={cn('h-5 rounded-r transition-all duration-500', hover && hover !== r.key && 'opacity-60')}
                style={{ width: `${pct}%`, backgroundColor: color, minWidth: r.value > 0 ? 3 : 0 }}
              />
              <span className="relative z-[1] ml-1.5 shrink-0 rounded px-0.5 text-xs font-bold text-slate-800 tabular-nums dark:text-slate-100" style={{ backgroundColor: 'var(--chart-surface)' }}>
                {format(r.value)}
              </span>
              {reference && (
                <span
                  className="pointer-events-none absolute top-[-4px] bottom-[-4px] border-l-[1.5px] border-dashed"
                  style={{ left: `${Math.min(100, (reference.value / top) * 100)}%`, borderColor: 'var(--chart-text-2)' }}
                />
              )}
              {hover === r.key && r.hint && (
                <div className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs whitespace-nowrap shadow-lg dark:border-slate-700 dark:bg-slate-800">
                  <span className="font-bold text-slate-900 dark:text-white">{format(r.value)}</span>{' '}
                  <span className="text-slate-500 dark:text-slate-400">{r.hint}</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
      {reference && (
        <p className="flex items-center gap-1.5 pt-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-block w-4 border-t-[1.5px] border-dashed" style={{ borderColor: 'var(--chart-text-2)' }} />
          {reference.label}: {format(reference.value)}
        </p>
      )}
    </div>
  );
}

/** Heatmap aktivitas per hari: kolom = minggu, baris = Senin..Minggu */
export function DayGrid({ days, active, size = 12 }: { days: string[]; active: (d: string) => number; size?: number }) {
  const first = days[0] ? new Date(`${days[0]}T00:00:00`) : new Date();
  const pad = (first.getDay() + 6) % 7;
  return (
    <div className="thin-scroll overflow-x-auto">
      <div className="grid w-max gap-[3px]" style={{ gridTemplateRows: `repeat(7, ${size}px)`, gridAutoFlow: 'column', gridAutoColumns: `${size}px` }}>
        {Array.from({ length: pad }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {days.map((d) => {
          const v = active(d);
          return (
            <span
              key={d}
              title={`${d}${v ? ' ✓' : ''}`}
              className="rounded-[3px]"
              style={{ backgroundColor: v ? `color-mix(in oklab, var(--series-1) ${Math.min(100, 35 + v * 65)}%, transparent)` : 'var(--chart-grid)' }}
            />
          );
        })}
      </div>
    </div>
  );
}
