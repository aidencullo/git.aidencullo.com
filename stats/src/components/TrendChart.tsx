import { useState } from 'react';
import type { DailyCount } from '../hooks/useCommits';

const PROJECTION_DAYS = 7;

function shortDay(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function TrendChart({ daily }: { daily: DailyCount[] }) {
  const [open, setOpen] = useState(false);
  if (daily.length < 2) return null;

  const n = daily.length;
  const counts = daily.map((d) => d.count);

  // Least-squares trend line over the last 30 days: y = intercept + slope * x
  const sumX = ((n - 1) * n) / 2;
  const sumY = counts.reduce((s, c) => s + c, 0);
  const sumXY = counts.reduce((s, c, i) => s + i * c, 0);
  const sumXX = counts.reduce((s, _c, i) => s + i * i, 0);
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  const projected = Array.from({ length: PROJECTION_DAYS }, (_, k) =>
    Math.max(0, intercept + slope * (n + k)),
  );
  const projectedTotal = Math.round(
    projected.reduce((s, v) => s + v, 0),
  );
  const projectedDates = Array.from({ length: PROJECTION_DAYS }, (_, k) =>
    addDays(daily[n - 1].date, k + 1),
  );

  const avg7 = counts.map((_, i) => {
    const window = counts.slice(Math.max(0, i - 6), i + 1);
    return window.reduce((s, c) => s + c, 0) / window.length;
  });

  const W = 560;
  const H = 240;
  const padL = 30;
  const padR = 10;
  const padT = 16;
  const padB = 24;
  const total = n + PROJECTION_DAYS;
  const step = (W - padL - padR) / (total - 1);
  const yMax =
    Math.max(
      10,
      ...counts,
      ...projected,
      intercept + slope * (n + PROJECTION_DAYS - 1),
    ) * 1.1;

  const xPos = (i: number) => padL + i * step;
  const yPos = (v: number) =>
    padT + (1 - Math.max(0, v) / yMax) * (H - padT - padB);

  const trendStart = yPos(intercept);
  const trendEnd = yPos(intercept + slope * (n - 1));
  const trendProjEnd = yPos(intercept + slope * (n + PROJECTION_DAYS - 1));
  const avgPoints = avg7
    .map((v, i) => `${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`)
    .join(' ');

  const slopeText =
    slope > 0.05
      ? `+${slope.toFixed(1)} commits a day`
      : slope < -0.05
        ? `${slope.toFixed(1)} commits a day`
        : 'flat';

  return (
    <section className="trend-chart">
      <button
        type="button"
        className="trend-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="trend-chart-body"
      >
        <span className="trend-chevron" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
        Trend &amp; forecast
      </button>
      {open && (
        <div className="trend-chart-body" id="trend-chart-body">
      <svg
        className="trend-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Daily commits over the last 30 days with a trend line and a 7-day forecast"
      >
        {[0, yMax / 2, yMax].map((v) => (
          <g key={v}>
            <line
              x1={padL}
              x2={W - padR}
              y1={yPos(v)}
              y2={yPos(v)}
              stroke="var(--border)"
              strokeWidth="1"
            />
            <text x={padL - 5} y={yPos(v) + 3} textAnchor="end">
              {Math.round(v)}
            </text>
          </g>
        ))}

        {counts.map((c, i) => (
          <rect
            key={daily[i].date}
            x={xPos(i) - step * 0.3}
            y={yPos(c)}
            width={step * 0.6}
            height={Math.max(0, H - padB - yPos(c))}
            fill={i === n - 1 ? 'var(--green)' : 'var(--green-dim)'}
            rx="1"
          />
        ))}

        {projected.map((v, k) => (
          <rect
            key={projectedDates[k]}
            x={xPos(n + k) - step * 0.3}
            y={yPos(v)}
            width={step * 0.6}
            height={Math.max(0, H - padB - yPos(v))}
            fill="none"
            stroke="var(--green)"
            strokeDasharray="3 2"
            opacity="0.7"
            rx="1"
          />
        ))}

        <polyline
          points={avgPoints}
          fill="none"
          stroke="#f0883e"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        <line
          x1={xPos(0)}
          y1={trendStart}
          x2={xPos(n - 1)}
          y2={trendEnd}
          stroke="var(--green-bright)"
          strokeWidth="2"
        />
        <line
          x1={xPos(n - 1)}
          y1={trendEnd}
          x2={xPos(n + PROJECTION_DAYS - 1)}
          y2={trendProjEnd}
          stroke="var(--green-bright)"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        <line
          x1={xPos(n - 1) + step / 2}
          y1={padT}
          x2={xPos(n - 1) + step / 2}
          y2={H - padB}
          stroke="var(--border-strong)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <text
          x={xPos(n + 3)}
          y={padT - 4}
          textAnchor="middle"
          fill="var(--green)"
        >
          projected →
        </text>

        <text x={xPos(0)} y={H - 6} textAnchor="middle">
          {shortDay(daily[0].date)}
        </text>
        <text x={xPos(n - 1)} y={H - 6} textAnchor="middle">
          {shortDay(daily[n - 1].date)}
        </text>
        <text x={xPos(total - 1)} y={H - 6} textAnchor="middle">
          {shortDay(projectedDates[PROJECTION_DAYS - 1])}
        </text>
      </svg>

      <div className="trend-legend">
        <span className="legend-item">
          <span className="swatch-bar" /> daily commits
        </span>
        <span className="legend-item">
          <span className="swatch-avg" /> 7-day average
        </span>
        <span className="legend-item">
          <span className="swatch-trend" /> trend line
        </span>
        <span className="legend-item">
          <span className="swatch-proj" /> projected
        </span>
      </div>

      <p className="trend-note">
        Trend: <strong>{slopeText}</strong>. At this rate, roughly{' '}
        <strong>{projectedTotal} commits</strong> over the next 7 days — an
        estimate, not a promise. Commits are spiky, so take it with a grain
        of salt.
      </p>
        </div>
      )}
    </section>
  );
}
