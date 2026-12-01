export interface ReviewLite {
  rating: number;
  review_date: string;
  response_status: string;
  content?: string | null;
}

export interface MonthlyPoint {
  month: string; // YYYY-MM
  average: number | null;
  count: number;
}

export interface Metrics {
  total: number;
  average: number | null;
  newLast30: number;
  responded: number;
  responseRate: number | null;
  distribution: [number, number, number, number, number];
  monthly: MonthlyPoint[];
  pendingNegative: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function monthKey(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function computeMetrics(reviews: ReviewLite[], now = new Date(), months = 12): Metrics {
  const total = reviews.length;
  const sum = reviews.reduce((a, r) => a + r.rating, 0);
  const since = now.getTime() - 30 * 86_400_000;
  const newLast30 = reviews.filter((r) => new Date(r.review_date).getTime() >= since).length;
  const responded = reviews.filter((r) => r.response_status === "responded").length;
  const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const r of reviews) if (r.rating >= 1 && r.rating <= 5) distribution[r.rating - 1]++;

  const buckets = new Map<string, { sum: number; count: number }>();
  for (const r of reviews) {
    const k = r.review_date.slice(0, 7);
    const b = buckets.get(k) ?? { sum: 0, count: 0 };
    b.sum += r.rating;
    b.count++;
    buckets.set(k, b);
  }
  const monthly: MonthlyPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const k = monthKey(d);
    const b = buckets.get(k);
    monthly.push({ month: k, average: b ? round1(b.sum / b.count) : null, count: b?.count ?? 0 });
  }

  return {
    total,
    average: total ? round1(sum / total) : null,
    newLast30,
    responded,
    responseRate: total ? Math.round((responded / total) * 100) : null,
    distribution,
    monthly,
    pendingNegative: reviews.filter((r) => r.rating <= 3 && r.response_status !== "responded").length,
  };
}

/** Metrics restricted to reviews dated within [start, end] (inclusive, YYYY-MM-DD). */
export function filterPeriod<T extends ReviewLite>(reviews: T[], start: string, end: string): T[] {
  return reviews.filter((r) => r.review_date >= start && r.review_date <= end);
}

export type RecommendationKey =
  | "import_reviews"
  | "respond_negative"
  | "improve_response_rate"
  | "add_review_link"
  | "create_qr"
  | "ask_for_reviews"
  | "address_themes";

export function recommendations(
  m: Metrics,
  opts: { hasReviewLink: boolean; qrCount: number },
): RecommendationKey[] {
  const out: RecommendationKey[] = [];
  if (!opts.hasReviewLink) out.push("add_review_link");
  if (m.total === 0) {
    out.push("import_reviews");
    if (opts.qrCount === 0) out.push("create_qr");
    return out;
  }
  if (m.pendingNegative > 0) out.push("respond_negative");
  if (m.responseRate !== null && m.responseRate < 80) out.push("improve_response_rate");
  if (opts.qrCount === 0) out.push("create_qr");
  if (m.newLast30 === 0) out.push("ask_for_reviews");
  if (m.average !== null && m.average < 4) out.push("address_themes");
  return out;
}
