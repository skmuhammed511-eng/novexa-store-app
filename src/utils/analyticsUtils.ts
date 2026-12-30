import { AppReview, DailyMetricEntry, StoreApp } from '../types/store';

export type AnalyticsRange = '7d' | '28d' | '90d' | 'all';

export const ANALYTICS_RANGE_OPTIONS: { id: AnalyticsRange; label: string }[] = [
  { id: '7d', label: '7D' },
  { id: '28d', label: '28D' },
  { id: '90d', label: '90D' },
  { id: 'all', label: 'All Time' },
];

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatUsageDuration(totalSeconds: number): string {
  const safeSecs = Math.max(0, Math.round(totalSeconds || 0));
  const totalMinutes = Math.round(safeSecs / 60);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const remMins = totalMinutes % 60;
  return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
}

export function formatShortDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map((part) => Number(part));
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function getRangeStartKey(range: AnalyticsRange): string | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 7 : range === '28d' ? 28 : 90;
  const dt = new Date();
  dt.setDate(dt.getDate() - (days - 1));
  return getTodayDateKey(dt);
}

export interface DailySeriesPoint {
  dateKey: string;
  label: string;
  autoPlays: number;
  usageSeconds: number;
  supports: number;
  joins: number;
  ratingsCount: number;
  ratingsSum: number;
}

export function buildDailyActivitySeries(
  dailyStats: Record<string, DailyMetricEntry> | undefined,
  range: AnalyticsRange
): {
  points: DailySeriesPoint[];
  activeRows: DailySeriesPoint[];
  totals: {
    autoPlays: number;
    usageSeconds: number;
    supports: number;
    joins: number;
    ratingsCount: number;
    ratingsSum: number;
  };
} {
  const map = dailyStats || {};
  const startKey = getRangeStartKey(range);
  const todayKey = getTodayDateKey();

  // Determine ordered date keys for bar chart
  let chartKeys: string[] = [];
  if (range === '7d' || range === '28d' || range === '90d') {
    const days = range === '7d' ? 7 : range === '28d' ? 28 : 90;
    const base = new Date();
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      chartKeys.push(getTodayDateKey(d));
    }
  } else {
    const existingKeys = Object.keys(map)
      .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort();
    chartKeys = existingKeys.length > 0 ? existingKeys : [];
  }

  const normalizeEntry = (dateKey: string): DailySeriesPoint => {
    const raw = map[dateKey] || {};
    return {
      dateKey,
      label: formatShortDateLabel(dateKey),
      autoPlays: Math.max(0, Number(raw.autoPlays || 0)),
      usageSeconds: Math.max(0, Number(raw.usageSeconds || 0)),
      supports: Math.max(0, Number(raw.supports || 0)),
      joins: Math.max(0, Number(raw.joins || 0)),
      ratingsCount: Math.max(0, Number(raw.ratingsCount || 0)),
      ratingsSum: Math.max(0, Number(raw.ratingsSum || 0)),
    };
  };

  const points = chartKeys.map(normalizeEntry);

  // Active rows from all recorded keys inside range, newest first
  const activeRows = Object.keys(map)
    .filter((k) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
      if (startKey && k < startKey) return false;
      if (k > todayKey) return false;
      return true;
    })
    .sort((a, b) => b.localeCompare(a))
    .map(normalizeEntry)
    .filter(
      (p) =>
        p.autoPlays > 0 ||
        p.usageSeconds > 0 ||
        p.supports > 0 ||
        p.joins > 0 ||
        p.ratingsCount > 0
    );

  const totals = activeRows.reduce(
    (acc, row) => ({
      autoPlays: acc.autoPlays + row.autoPlays,
      usageSeconds: acc.usageSeconds + row.usageSeconds,
      supports: acc.supports + row.supports,
      joins: acc.joins + row.joins,
      ratingsCount: acc.ratingsCount + row.ratingsCount,
      ratingsSum: acc.ratingsSum + row.ratingsSum,
    }),
    { autoPlays: 0, usageSeconds: 0, supports: 0, joins: 0, ratingsCount: 0, ratingsSum: 0 }
  );

  return { points, activeRows, totals };
}

export function getAppRatingSummary(app: Pick<StoreApp, 'ratings' | 'reviews'>): {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  writtenReviews: AppReview[];
} {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const ratingsMap = app.ratings || {};
  const reviewsMap = app.reviews || {};

  // Merge scores (ratingsMap is canonical per-user 1-5 score)
  const mergedScores: Record<string, number> = {};
  Object.entries(ratingsMap).forEach(([uid, val]) => {
    if (typeof val === 'number' && val >= 1 && val <= 5) {
      mergedScores[uid] = Math.round(val);
    }
  });
  Object.entries(reviewsMap).forEach(([uid, rev]) => {
    if (!(uid in mergedScores) && rev && rev.stars >= 1 && rev.stars <= 5) {
      mergedScores[uid] = Math.round(rev.stars);
    }
  });

  const vals = Object.values(mergedScores);
  vals.forEach((star) => {
    const s = Math.min(5, Math.max(1, star)) as 1 | 2 | 3 | 4 | 5;
    distribution[s] += 1;
  });

  const count = vals.length;
  const average = count > 0 ? vals.reduce((s, v) => s + v, 0) / count : 0;

  const writtenReviews = Object.values(reviewsMap)
    .filter((r) => Boolean(r && r.stars >= 1 && r.stars <= 5))
    .sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));

  return { average, count, distribution, writtenReviews };
}
