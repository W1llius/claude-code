import { describe, expect, it } from "vitest";
import { computeMetrics, recommendations } from "@/lib/metrics";
import { parseReviewCsv, csvFingerprint } from "@/lib/csv";
import { themeSummary } from "@/lib/themes";
import { buildReportData, previousMonthPeriod } from "@/lib/report";

const now = new Date("2026-11-15T12:00:00Z");
const reviews = [
  { rating: 5, review_date: "2026-11-10", response_status: "responded", content: "Puikus aptarnavimas, skanus maistas", source: "manual" },
  { rating: 4, review_date: "2026-10-20", response_status: "pending", content: "Malonus personalas", source: "csv" },
  { rating: 2, review_date: "2026-10-05", response_status: "pending", content: "Ilgai teko laukti, brangu", source: "csv" },
  { rating: 1, review_date: "2026-09-01", response_status: "responded", content: "Nešvaru", source: "manual" },
];

describe("metrics", () => {
  it("computes averages, response rate and history", () => {
    const m = computeMetrics(reviews, now);
    expect(m.total).toBe(4);
    expect(m.average).toBe(3);
    expect(m.responseRate).toBe(50);
    expect(m.newLast30).toBe(2);
    expect(m.distribution).toEqual([1, 1, 0, 1, 1]);
    expect(m.monthly).toHaveLength(12);
    expect(m.monthly.at(-1)).toEqual({ month: "2026-11", average: 5, count: 1 });
    expect(m.pendingNegative).toBe(1);
  });
  it("returns nulls with no data (never invents numbers)", () => {
    const m = computeMetrics([], now);
    expect(m.average).toBeNull();
    expect(m.responseRate).toBeNull();
    expect(recommendations(m, { hasReviewLink: false, qrCount: 0 })).toEqual(["add_review_link", "import_reviews", "create_qr"]);
  });
  it("recommends responding to negative reviews", () => {
    const recs = recommendations(computeMetrics(reviews, now), { hasReviewLink: true, qrCount: 1 });
    expect(recs).toContain("respond_negative");
    expect(recs).toContain("improve_response_rate");
    expect(recs).toContain("address_themes");
  });
});

describe("csv import", () => {
  it("parses quoted fields, semicolons and Lithuanian headers", () => {
    const csv = 'autorius;įvertinimas;data;tekstas\n"Jonas, J.";5;2026-11-02;"Labai ""gerai"""\nOna;7;2026-11-02;x\nPetras;3;02.11.2026;Vidutiniškai';
    const { rows, errors } = parseReviewCsv(csv, now);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ authorName: "Jonas, J.", rating: 5, content: 'Labai "gerai"' });
    expect(rows[1].reviewDate).toBe("2026-11-02");
    expect(errors).toEqual([{ line: 3, reason: "invalid_rating" }]);
  });
  it("reports missing columns", () => {
    expect(parseReviewCsv("name,text\na,b", now).errors[0].reason).toBe("missing_columns");
  });
  it("fingerprints are stable", () => {
    const r = { authorName: "A", rating: 5, reviewDate: "2026-01-01", content: "x", externalId: null };
    expect(csvFingerprint(r)).toBe(csvFingerprint({ ...r }));
    expect(csvFingerprint(r)).not.toBe(csvFingerprint({ ...r, content: "y" }));
  });
});

describe("themes and reports", () => {
  it("detects positive and negative themes", () => {
    const t = themeSummary(reviews);
    expect(t.positive.map((x) => x.theme)).toEqual(expect.arrayContaining(["service", "food", "staff"]));
    expect(t.negative.map((x) => x.theme)).toEqual(expect.arrayContaining(["waiting", "price", "cleanliness"]));
  });
  it("builds a report that separates actual data from estimates", () => {
    const data = buildReportData(reviews, { start: "2026-10-01", end: "2026-10-31" }, { hasReviewLink: true, qrCount: 1 }, now);
    expect(data.actual.reviewsInPeriod).toBe(2);
    expect(data.actual.averageInPeriod).toBe(3);
    expect(data.actual.averagePreviousPeriod).toBe(1);
    expect(data.actual.ratingChange).toBe(2);
    expect(data.actual.totalReviewsAllTime).toBe(3); // reviews after period end are excluded
    expect(data.dataSources).toEqual(["csv", "manual"]);
    expect(data.estimates.method).toBe("keyword_analysis");
  });
  it("computes previous month period", () => {
    expect(previousMonthPeriod(new Date("2026-03-10T00:00:00Z"))).toEqual({ start: "2026-02-01", end: "2026-02-28" });
  });
});
