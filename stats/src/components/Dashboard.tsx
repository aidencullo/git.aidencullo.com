import { useEffect, useRef, useState } from 'react';
import '../App.css';
import { useCommits, type SourceStats } from '../hooks/useCommits';
import TrendChart from './TrendChart';
import VisitorCard from './VisitorCard';

const FACTS = [
  'Git was created by Linus Torvalds in 2005 to manage Linux kernel development.',
  'The first commit in the Git project was made by Linus Torvalds in April 2005.',
  'GitHub was founded in 2008 and was acquired by Microsoft in 2018.',
  'The name "Git" is British slang for an unpleasant person — Torvalds joked he names projects after himself.',
  'A Git SHA-1 commit hash is 40 hex characters long.',
  'Git stores snapshots of your project, not just diffs between files.',
  'The "octocat" is GitHub\'s mascot, created by designer Simon Oxley.',
  'You can use `git reflog` to recover commits that seem lost after a reset.',
  'The Linux kernel was the original reason Git was built to be fast and distributed.',
  'GitHub launched Pull Requests as a core collaboration feature in 2008.',
  'A Git branch is just a lightweight pointer to a commit.',
  'The default branch name on GitHub changed from "master" to "main" in 2020.',
];

function pickFact() {
  return FACTS[Math.floor(Math.random() * FACTS.length)];
}

function RobotIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="4" y="7" width="16" height="12" rx="3" />
      <path d="M12 7V4M9 4h6" />
      <circle cx="9" cy="13" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="13" r="1" fill="currentColor" stroke="none" />
      <path d="M9 16h6" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
    </svg>
  );
}

type Theme = 'dark' | 'light';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem('git-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';
}

function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('git-theme', theme);
  }, [theme]);

  return {
    theme,
    toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
  };
}

function formatDay(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function githubDayUrl(date: string) {
  return `https://github.com/aidencullo?tab=overview&from=${date}&to=${date}`;
}

const LOADING_LINES = [
  'The koi are counting your commits…',
  'Just keep swimming through your GitHub history…',
  'Fishing for commits…',
  'These fish have seen 55 commits in a day. Impressive.',
  'No koi were harmed fetching these commits.',
  'Koi pond loading… please hold your applause.',
  "Aiden's doing laps while GitHub catches up…",
  'The koi have a new lane mate…',
];

function KoiFish({
  body = '#f97316',
  patch = '#fff7ed',
  tail = '#fb923c',
}: {
  body?: string;
  patch?: string;
  tail?: string;
}) {
  return (
    <svg viewBox="0 0 120 48" width="96" height="38" aria-hidden="true">
      <path d="M30 24 L4 8 L12 24 L4 40 Z" fill={tail} />
      <ellipse cx="64" cy="24" rx="36" ry="15" fill={body} />
      <ellipse cx="56" cy="22" rx="13" ry="8" fill={patch} />
      <ellipse cx="80" cy="28" rx="8" ry="5" fill={patch} opacity="0.85" />
      <path d="M56 11 Q64 2 72 11 Z" fill={tail} />
      <circle cx="88" cy="20" r="2.5" fill="#0d1117" />
      <path d="M92 28 Q96 30 98 26" stroke="#0d1117" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

function Swimmer() {
  return (
    <svg viewBox="0 0 120 48" width="84" height="34" aria-hidden="true">
      <line x1="34" y1="26" x2="12" y2="18" stroke="#f2c89b" strokeWidth="5" strokeLinecap="round" />
      <line x1="34" y1="28" x2="14" y2="36" stroke="#f2c89b" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="58" cy="24" rx="28" ry="9" fill="#f2c89b" />
      <ellipse cx="48" cy="24" rx="14" ry="9" fill="#238636" />
      <line x1="76" y1="22" x2="104" y2="10" stroke="#f2c89b" strokeWidth="5" strokeLinecap="round" />
      <line x1="62" y1="26" x2="44" y2="38" stroke="#f2c89b" strokeWidth="5" strokeLinecap="round" />
      <circle cx="88" cy="16" r="8" fill="#f2c89b" />
      <path d="M80 14 a8 8 0 0 1 16 -1 l-1 -3 a8 8 0 0 0 -14 1 z" fill="#39d353" />
      <circle cx="91" cy="15" r="1.4" fill="#0d1117" />
      <path d="M104 6 q6 -2 8 3" stroke="#bae6fd" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M108 12 q5 0 6 4" stroke="#bae6fd" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function LoadingScreen({ fact }: { fact: string }) {
  const [line, setLine] = useState(() =>
    Math.floor(Math.random() * LOADING_LINES.length),
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setLine((v) => (v + 1) % LOADING_LINES.length);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="container fade-in">
      <div className="loading-screen" role="status" aria-live="polite">
        <div className="koi-pond" aria-hidden="true">
          <span className="koi koi-one">
            <KoiFish />
          </span>
          <span className="koi koi-two">
            <KoiFish body="#fff7ed" patch="#f97316" tail="#fda4af" />
          </span>
          <span className="swimmer">
            <Swimmer />
          </span>
          <span className="bubble bubble-one" />
          <span className="bubble bubble-two" />
          <span className="bubble bubble-three" />
        </div>
        <p className="loading-text">{LOADING_LINES[line]}</p>
        <div className="fact-card loading-fact" aria-label="Random software fact">
          <p className="fact-label">Random Git/GitHub fact</p>
          <p className="fact-text">{fact}</p>
        </div>
      </div>
    </div>
  );
}

function SourceChart({ title, stats }: { title: string; stats: SourceStats }) {
  const max = Math.max(...stats.daily.map(d => d.count), 1);
  const [activeDate, setActiveDate] = useState<string | null>(null);
  const pointerRef = useRef<string | null>(null);

  return (
    <section className="section">
      <h2>{title}</h2>

      <div className="today-count">
        <span>{stats.today}</span> commit{stats.today !== 1 ? 's' : ''} today
      </div>

      <div className="chart">
        {stats.daily.map(({ date, count }) => {
          const label = formatDay(date);
          const countLabel = `${count} commit${count !== 1 ? 's' : ''}`;
          const isActive = activeDate === date;
          return (
            <div
              key={date}
              className="bar-wrap"
              role="button"
              tabIndex={0}
              aria-label={`${label}: ${countLabel} — view on GitHub`}
              aria-expanded={isActive}
              onPointerDown={(e) => {
                pointerRef.current = e.pointerType;
              }}
              onMouseEnter={() => setActiveDate(date)}
              onMouseLeave={() => setActiveDate(null)}
              onFocus={() => setActiveDate(date)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setActiveDate(null);
                }
              }}
              onClick={() => {
                if (pointerRef.current === 'mouse') {
                  window.open(githubDayUrl(date), '_blank', 'noopener,noreferrer');
                } else {
                  setActiveDate(isActive ? null : date);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveDate(isActive ? null : date);
                }
              }}
            >
              <div
                className={[
                  'bar',
                  count === 0 ? 'empty' : '',
                  date === stats.todayDate ? 'today' : '',
                ].join(' ')}
                style={{ height: count === 0 ? '3px' : `${(count / max) * 100}%` }}
              />
              {isActive && (
                <span className="tooltip" role="tooltip">
                  <span>{label} — {countLabel}</span>
                  <a
                    href={githubDayUrl(date)}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    View on GitHub ↗
                  </a>
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="divider" />

      <div className="stats-row">
        <div className="stat">
          <span className="stat-value">{stats.thisWeek}</span>
          <span className="stat-label">this week</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.thisMonth}</span>
          <span className="stat-label">this month</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.streak}</span>
          <span className="stat-label">day streak</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.avgPerDay.toFixed(1)}</span>
          <span className="stat-label">avg / day</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.longestStreak}</span>
          <span className="stat-label">longest streak</span>
        </div>
      </div>

      <div className="fun-facts">
        <h3>Fun facts</h3>
        <p className="fun-fact">
          {stats.weekChangePct === null ? (
            <>
              <strong>Fresh start</strong> — no commits the previous 7 days,{' '}
              {stats.thisWeek} in the last 7.
            </>
          ) : stats.weekChangePct === 0 ? (
            <>
              <strong>Steady</strong> — exactly the same as the previous 7 days
              ({stats.thisWeek} commits).
            </>
          ) : (
            <>
              <strong>
                {stats.weekChangePct > 0 ? '↑' : '↓'}{' '}
                {Math.abs(Math.round(stats.weekChangePct))}%
              </strong>{' '}
              {stats.weekChangePct > 0 ? 'up' : 'down'} vs the previous 7 days
              ({stats.lastWeek} commits).
            </>
          )}
        </p>
        {stats.busiestDate && (
          <p className="fun-fact">
            <strong>Biggest day: {formatDay(stats.busiestDate)}</strong> —{' '}
            {stats.busiestCount} commit{stats.busiestCount !== 1 ? 's' : ''} in
            one day.
          </p>
        )}
        <p className="fun-fact">
          <strong>{stats.total30} commits in 30 days</strong> — about{' '}
          {stats.avgPerDay.toFixed(1)} a day.
        </p>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { github, loading, error } = useCommits();
  const { theme, toggle } = useTheme();
  const [fact] = useState(pickFact);

  if (loading) return <LoadingScreen fact={fact} />;
  if (error) return <div className="container fade-in"><div className="error">{error}</div></div>;

  const dateLabel = github.todayDate
    ? new Date(`${github.todayDate}T00:00:00Z`).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '';

  return (
    <div className="container fade-in">
      <VisitorCard />
      <header className="profile-card">
        <div className="avatar"><RobotIcon /></div>
        <div className="profile-info">
          <span className="field-label">Identity</span>
          <h1>Aiden</h1>
          <div className="handle-row">
            <GithubIcon />
            <span className="field-label">GitHub username</span>
            <a
              className="username"
              href="https://github.com/aidencullo"
              target="_blank"
              rel="noreferrer"
            >
              aidencullo <span aria-hidden="true">↗</span>
            </a>
          </div>
          {dateLabel && (
            <p className="date"><CalendarIcon /> {dateLabel}</p>
          )}
        </div>
        <span className="live-badge"><span className="live-dot" /> Live</span>
        <button
          type="button"
          className="theme-toggle"
          onClick={toggle}
          aria-label={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </header>
      <SourceChart title="GitHub" stats={github} />
      <TrendChart daily={github.daily} />
    </div>
  );
}
