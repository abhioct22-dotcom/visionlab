import { useState } from 'react';

export interface Point {
  label: string;
  value: number | null;
}

interface ChartProps {
  data: Point[];
  unit: string;
  title: string;
  /** Optional fixed y maximum. */
  yMax?: number;
  format?: (v: number) => string;
}

const W = 340;
const H = 150;
const PAD = { l: 34, r: 8, t: 10, b: 22 };

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Single-series bar chart. Tap a bar to read its value. Includes a screen-reader table. */
export function BarChart({ data, unit, title, yMax, format = (v) => v.toFixed(0) }: ChartProps) {
  const [sel, setSel] = useState<number | null>(null);
  const max = yMax ?? niceMax(Math.max(0, ...data.map((d) => d.value ?? 0)));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const bw = iw / data.length;
  const y = (v: number) => PAD.t + ih - (v / max) * ih;
  const selected = sel !== null ? data[sel] : null;
  return (
    <figure className="chart">
      <figcaption>
        <span>{title}</span>
        <span className="chart-readout" aria-live="polite">
          {selected ? `${selected.label}: ${selected.value === null ? '–' : format(selected.value)} ${unit}` : 'Tap a bar for its value'}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" aria-hidden="true">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(max * f)} y2={y(max * f)} className="grid" />
            <text x={PAD.l - 4} y={y(max * f) + 4} className="axis" textAnchor="end">
              {format(max * f)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const v = d.value ?? 0;
          const x = PAD.l + i * bw + 1;
          const h = Math.max(0, y(0) - y(v));
          const r = Math.min(4, (bw - 2) / 2, h);
          const w = Math.max(1, bw - 2);
          const top = y(v);
          return (
            <g key={i} onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} style={{ cursor: 'pointer' }}>
              <rect x={PAD.l + i * bw} y={PAD.t} width={bw} height={ih} fill="transparent" />
              {h > 0 && (
                <path
                  className={'bar' + (sel === i ? ' on' : '')}
                  d={`M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${y(0)} Z`}
                />
              )}
            </g>
          );
        })}
        <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} className="baseline" />
        {data.map((d, i) =>
          i === 0 || i === data.length - 1 || (data.length > 8 && i === Math.floor(data.length / 2)) ? (
            <text key={i} x={PAD.l + i * bw + bw / 2} y={H - 6} className="axis" textAnchor="middle">
              {d.label}
            </text>
          ) : null,
        )}
      </svg>
      <DataTable data={data} unit={unit} format={format} />
    </figure>
  );
}

/** Single-series line chart with markers. Tap a point to read its value. */
export function LineChart({ data, unit, title, yMax, format = (v) => v.toFixed(0) }: ChartProps) {
  const [sel, setSel] = useState<number | null>(null);
  const max = yMax ?? niceMax(Math.max(0, ...data.map((d) => d.value ?? 0)));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const step = data.length > 1 ? iw / (data.length - 1) : 0;
  const x = (i: number) => PAD.l + (data.length > 1 ? i * step : iw / 2);
  const y = (v: number) => PAD.t + ih - (v / max) * ih;
  const pts = data.map((d, i) => (d.value === null ? null : ([x(i), y(d.value)] as const)));
  let path = '';
  pts.forEach((p, i) => {
    if (!p) return;
    path += `${path && pts[i - 1] ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)} `;
  });
  const selected = sel !== null ? data[sel] : null;
  return (
    <figure className="chart">
      <figcaption>
        <span>{title}</span>
        <span className="chart-readout" aria-live="polite">
          {selected ? `${selected.label}: ${selected.value === null ? '–' : format(selected.value)} ${unit}` : 'Tap a point for its value'}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" aria-hidden="true">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(max * f)} y2={y(max * f)} className="grid" />
            <text x={PAD.l - 4} y={y(max * f) + 4} className="axis" textAnchor="end">
              {format(max * f)}
            </text>
          </g>
        ))}
        <path d={path} className="line" />
        {sel !== null && pts[sel] && <line x1={pts[sel]![0]} x2={pts[sel]![0]} y1={PAD.t} y2={y(0)} className="crosshair" />}
        {pts.map((p, i) =>
          p ? (
            <g key={i} onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} style={{ cursor: 'pointer' }}>
              <circle cx={p[0]} cy={p[1]} r={14} fill="transparent" />
              <circle cx={p[0]} cy={p[1]} r={sel === i ? 5 : 4} className="dot" />
            </g>
          ) : null,
        )}
        {data.length > 0 && (
          <>
            <text x={x(0)} y={H - 6} className="axis" textAnchor="start">
              {data[0].label}
            </text>
            {data.length > 1 && (
              <text x={x(data.length - 1)} y={H - 6} className="axis" textAnchor="end">
                {data[data.length - 1].label}
              </text>
            )}
          </>
        )}
      </svg>
      <DataTable data={data} unit={unit} format={format} />
    </figure>
  );
}

function DataTable({ data, unit, format }: { data: Point[]; unit: string; format: (v: number) => string }) {
  return (
    <details className="chart-table">
      <summary>Show as table</summary>
      <table>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <th scope="row">{d.label}</th>
              <td>
                {d.value === null ? '–' : format(d.value)} {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="tile">
      <div className="tile-label">{label}</div>
      <div className="tile-value">{value}</div>
      {sub && <div className="tile-sub">{sub}</div>}
    </div>
  );
}
