export interface ParsedReviewRow {
  authorName: string | null;
  rating: number;
  reviewDate: string;
  content: string | null;
  externalId: string | null;
}

export interface CsvParseResult {
  rows: ParsedReviewRow[];
  errors: { line: number; reason: string }[];
}

export const MAX_CSV_ROWS = 500;

/** RFC 4180-ish CSV parser supporting quoted fields, commas and semicolons. */
export function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

const HEADER_ALIASES: Record<string, keyof ParsedReviewRow | "rating"> = {
  author: "authorName", autorius: "authorName", name: "authorName", vardas: "authorName",
  rating: "rating", "įvertinimas": "rating", ivertinimas: "rating", stars: "rating", "žvaigždutės": "rating",
  date: "reviewDate", data: "reviewDate",
  text: "content", tekstas: "content", review: "content", atsiliepimas: "content", comment: "content",
  id: "externalId", external_id: "externalId",
};

function normalizeDate(v: string): string | null {
  const s = v.trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{4})\.(\d{2})\.(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

export function parseReviewCsv(text: string, now = new Date()): CsvParseResult {
  const table = parseCsv(text.replace(/^﻿/, ""));
  const errors: CsvParseResult["errors"] = [];
  if (table.length < 2) return { rows: [], errors: [{ line: 1, reason: "empty" }] };
  const header = table[0].map((h) => HEADER_ALIASES[h.trim().toLowerCase()]);
  if (!header.includes("rating") || !header.includes("reviewDate")) {
    return { rows: [], errors: [{ line: 1, reason: "missing_columns" }] };
  }
  const rows: ParsedReviewRow[] = [];
  const body = table.slice(1);
  if (body.length > MAX_CSV_ROWS) errors.push({ line: MAX_CSV_ROWS + 2, reason: "too_many_rows" });
  body.slice(0, MAX_CSV_ROWS).forEach((cells, idx) => {
    const line = idx + 2;
    const rec: Record<string, string> = {};
    header.forEach((key, i) => {
      if (key) rec[key] = (cells[i] ?? "").trim();
    });
    const rating = Number(rec.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return errors.push({ line, reason: "invalid_rating" });
    const date = normalizeDate(rec.reviewDate ?? "");
    if (!date || Number.isNaN(Date.parse(date))) return errors.push({ line, reason: "invalid_date" });
    if (new Date(date).getTime() > now.getTime() + 86_400_000) return errors.push({ line, reason: "future_date" });
    rows.push({
      authorName: rec.authorName ? rec.authorName.slice(0, 120) : null,
      rating,
      reviewDate: date,
      content: rec.content ? rec.content.slice(0, 5000) : null,
      externalId: rec.externalId ? rec.externalId.slice(0, 200) : null,
    });
  });
  return { rows, errors };
}

/** Stable identifier for a CSV row without an id, so re-imports are idempotent. */
export function csvFingerprint(r: ParsedReviewRow): string {
  const s = `${r.reviewDate}|${r.rating}|${r.authorName ?? ""}|${r.content ?? ""}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `csv-${r.reviewDate}-${h.toString(36)}`;
}
