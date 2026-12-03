import { useEffect, useState } from 'react';

const DAYS = 30;

interface ContributionData {
  generatedAt: string;
  github: Record<string, number>;
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface SourceStats {
  daily: DailyCount[];
  today: number;
  todayDate: string;
  thisWeek: number;
  thisMonth: number;
  streak: number;
  lastWeek: number;
  weekChangePct: number | null;
  total30: number;
  avgPerDay: number;
  activeDays: number;
  longestStreak: number;
  busiestDate: string;
  busiestCount: number;
}

export interface CommitStats {
  github: SourceStats;
  loading: boolean;
  error: string | null;
}

const EMPTY_STATS: SourceStats = {
  daily: [],
  today: 0,
  todayDate: '',
  thisWeek: 0,
  thisMonth: 0,
  streak: 0,
  lastWeek: 0,
  weekChangePct: null,
  total30: 0,
  avgPerDay: 0,
  activeDays: 0,
  longestStreak: 0,
  busiestDate: '',
  busiestCount: 0,
};

const LIVE_API_URL = import.meta.env.VITE_CONTRIBUTIONS_API_URL as string | undefined;

async function getJson(url: string): Promise<ContributionData> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Contribution data returned ${res.status}`);
  return res.json();
}

async function fetchContributions(): Promise<ContributionData> {
  if (LIVE_API_URL) {
    try {
      return await getJson(LIVE_API_URL);
    } catch (err) {
      console.warn('Live contribution API failed; falling back to snapshot.', err);
    }
  }
  return getJson('/contributions.json');
}

function summarize(counts: Record<string, number> | undefined): SourceStats {
  if (!counts || Object.keys(counts).length === 0) return EMPTY_STATS;

  const map = new Map(Object.entries(counts));
  const dates = [...map.keys()].sort().slice(-DAYS);
  const daily = dates.map(date => ({ date, count: map.get(date) ?? 0 }));
  // GitHub counts contributions by UTC day, so after 7pm EST "today" is
  // already tomorrow in UTC. Use Aiden's timezone (America/New_York) so
  // the headline day matches his local day.
  const nyToday = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const todayDate =
    [...dates].reverse().find(d => d <= nyToday) ?? dates[dates.length - 1];
  const today = map.get(todayDate) ?? 0;
  const thisWeek = daily.slice(-7).reduce((s, d) => s + d.count, 0);
  const lastWeek = daily.slice(-14, -7).reduce((s, d) => s + d.count, 0);
  const weekChangePct =
    lastWeek > 0 ? ((thisWeek - lastWeek) / lastWeek) * 100 : null;
  const currentMonth = todayDate.slice(0, 7);
  const thisMonth = daily
    .filter(d => d.date.startsWith(currentMonth))
    .reduce((s, d) => s + d.count, 0);

  let streak = 0;
  const todayIdx = daily.findIndex(d => d.date === todayDate);
  let i = todayIdx;
  if (i >= 0 && daily[i].count === 0) i--;
  for (; i >= 0; i--) {
    if (daily[i].count > 0) streak++;
    else break;
  }

  const total30 = daily.reduce((s, d) => s + d.count, 0);
  const avgPerDay = daily.length > 0 ? total30 / daily.length : 0;
  const activeDays = daily.filter(d => d.count > 0).length;

  let longestStreak = 0;
  let run = 0;
  for (const d of daily) {
    run = d.count > 0 ? run + 1 : 0;
    if (run > longestStreak) longestStreak = run;
  }

  const busiest = daily.reduce(
    (best, d) => (d.count > best.count ? d : best),
    daily[0],
  );

  return {
    daily,
    today,
    todayDate,
    thisWeek,
    thisMonth,
    streak,
    lastWeek,
    weekChangePct,
    total30,
    avgPerDay,
    activeDays,
    longestStreak,
    busiestDate: busiest.date,
    busiestCount: busiest.count,
  };
}

export function useCommits(): CommitStats {
  const [stats, setStats] = useState<CommitStats>({
    github: EMPTY_STATS,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function fetch_() {
      try {
        const data = await fetchContributions();
        if (!data.github) throw new Error('No contribution data available');

        if (!cancelled) {
          setStats({
            github: summarize(data.github),
            loading: false,
            error: null,
          });
        }
      } catch (err) {
        if (!cancelled) setStats(s => ({ ...s, loading: false, error: String(err) }));
      }
    }

    fetch_();
    return () => { cancelled = true; };
  }, []);

  return stats;
}
