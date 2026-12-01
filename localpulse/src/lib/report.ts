import { computeMetrics, filterPeriod, recommendations, type RecommendationKey, type ReviewLite } from "@/lib/metrics";
import { themeSummary, type ThemeCount } from "@/lib/themes";

export interface ReportData {
  version: 1;
  generatedAt: string;
  period: { start: string; end: string };
  /** Where every metric comes from. */
  dataSources: string[];
  reviewCountBySource: Record<string, number>;
  actual: {
    averageRatingAllTime: number | null;
    totalReviewsAllTime: number;
    reviewsInPeriod: number;
    averageInPeriod: number | null;
    averagePreviousPeriod: number | null;
    ratingChange: number | null;
    responseRateInPeriod: number | null;
    distributionInPeriod: number[];
  };
  estimates: {
    method: "keyword_analysis";
    positiveThemes: ThemeCount[];
    negativeThemes: ThemeCount[];
  };
  recommendations: RecommendationKey[];
}

function shiftDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function buildReportData(
  reviews: (ReviewLite & { source: string })[],
  period: { start: string; end: string },
  opts: { hasReviewLink: boolean; qrCount: number },
  now = new Date(),
): ReportData {
  const upToEnd = reviews.filter((r) => r.review_date <= period.end);
  const inPeriod = filterPeriod(reviews, period.start, period.end);
  const lengthDays = Math.round((Date.parse(period.end) - Date.parse(period.start)) / 86_400_000) + 1;
  const prevEnd = shiftDays(period.start, -1);
  const prevStart = shiftDays(prevEnd, -(lengthDays - 1));
  const prev = filterPeriod(reviews, prevStart, prevEnd);

  const all = computeMetrics(upToEnd, now);
  const cur = computeMetrics(inPeriod, now);
  const previous = computeMetrics(prev, now);
  const bySource: Record<string, number> = {};
  for (const r of upToEnd) bySource[r.source] = (bySource[r.source] ?? 0) + 1;
  const themes = themeSummary(inPeriod);

  return {
    version: 1,
    generatedAt: now.toISOString(),
    period,
    dataSources: Object.keys(bySource).sort(),
    reviewCountBySource: bySource,
    actual: {
      averageRatingAllTime: all.average,
      totalReviewsAllTime: all.total,
      reviewsInPeriod: cur.total,
      averageInPeriod: cur.average,
      averagePreviousPeriod: previous.average,
      ratingChange:
        cur.average !== null && previous.average !== null ? Math.round((cur.average - previous.average) * 10) / 10 : null,
      responseRateInPeriod: cur.responseRate,
      distributionInPeriod: cur.distribution,
    },
    estimates: { method: "keyword_analysis", positiveThemes: themes.positive, negativeThemes: themes.negative },
    recommendations: recommendations(all, opts),
  };
}

export function previousMonthPeriod(now = new Date()): { start: string; end: string } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export function currentMonthPeriod(now = new Date()): { start: string; end: string } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return { start: start.toISOString().slice(0, 10), end: now.toISOString().slice(0, 10) };
}
