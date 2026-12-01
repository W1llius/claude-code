import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { ReportData } from "@/lib/report";
import type { Dictionary } from "@/i18n";
import { fmt } from "@/i18n";
import { formatDate } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

const FOREST = rgb(0x11 / 255, 0x1c / 255, 0x17 / 255);
const MINT = rgb(0xa4 / 255, 0xf5 / 255, 0xbc / 255);
const MUTED = rgb(0x64 / 255, 0x74 / 255, 0x8b / 255);
const LINE = rgb(0xe2 / 255, 0xe8 / 255, 0xe4 / 255);
const AMBER = rgb(0.98, 0.93, 0.8);

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
        out.push(line);
        line = word;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

export async function renderReportPdf(opts: {
  data: ReportData;
  businessName: string;
  kind: "generated" | "manual";
  notes: string | null;
  recommendationsText: string | null;
  createdAt: string;
  locale: Locale;
  dict: Dictionary;
}): Promise<Uint8Array> {
  const { data, dict: d, locale } = opts;
  const r = d.dash.report;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const dir = path.join(process.cwd(), "assets", "fonts");
  const regular = await doc.embedFont(await readFile(path.join(dir, "DejaVuSans.ttf")), { subset: true });
  const bold = await doc.embedFont(await readFile(path.join(dir, "DejaVuSans-Bold.ttf")), { subset: true });
  doc.setTitle(`${r.title} — ${opts.businessName}`);
  doc.setProducer("LocalPulse");
  doc.setCreator("LocalPulse");

  const W = 595.28;
  const H = 841.89;
  const M = 48;
  let page: PDFPage = doc.addPage([W, H]);
  let y = H;

  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
  };
  const ensure = (h: number) => {
    if (y - h < M + 30) newPage();
  };
  const text = (s: string, x: number, size = 10, font = regular, color = FOREST) => page.drawText(s, { x, y, size, font, color });
  const para = (s: string, size = 10, color = FOREST, x = M, width = W - 2 * M) => {
    for (const line of wrap(s, regular, size, width)) {
      ensure(size + 4);
      page.drawText(line, { x, y, size, font: regular, color });
      y -= size + 4;
    }
  };
  const heading = (s: string, tag?: { label: string; bg: typeof MINT }) => {
    ensure(40);
    y -= 14;
    page.drawText(s, { x: M, y, size: 13, font: bold, color: FOREST });
    if (tag) {
      const tw = bold.widthOfTextAtSize(tag.label, 7);
      const tx = M + bold.widthOfTextAtSize(s, 13) + 10;
      page.drawRectangle({ x: tx, y: y - 2, width: tw + 10, height: 12, color: tag.bg });
      page.drawText(tag.label, { x: tx + 5, y: y + 1, size: 7, font: bold, color: FOREST });
    }
    y -= 8;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE });
    y -= 16;
  };

  // Header band
  page.drawRectangle({ x: 0, y: H - 110, width: W, height: 110, color: FOREST });
  page.drawRectangle({ x: 0, y: H - 114, width: W, height: 4, color: MINT });
  page.drawText("LocalPulse", { x: M, y: H - 46, size: 16, font: bold, color: rgb(1, 1, 1) });
  page.drawText(r.title, { x: M, y: H - 72, size: 11, font: regular, color: MINT });
  page.drawText(opts.businessName.slice(0, 70), { x: M, y: H - 92, size: 11, font: regular, color: rgb(1, 1, 1) });
  y = H - 145;

  text(`${r.period}: ${formatDate(data.period.start, locale)} – ${formatDate(data.period.end, locale)}`, M, 10);
  y -= 14;
  text(`${r.generatedAt}: ${formatDate(data.generatedAt, locale)} · ${d.dash.reports.kind[opts.kind]}`, M, 9, regular, MUTED);
  y -= 10;

  const sources = data.dataSources.map((s) => `${d.dash.reviews.sourceLabels[s as "manual"] ?? s} (${data.reviewCountBySource[s]})`).join(", ") || r.noData;
  const num = (v: number | null, suffix = "") => (v === null ? "—" : `${v.toLocaleString(locale === "lt" ? "lt-LT" : "en-GB")}${suffix}`);
  const change = data.actual.ratingChange;

  heading(locale === "lt" ? "Rodikliai" : "Metrics", { label: r.actualLabel, bg: MINT });
  const kpis: [string, string][] = [
    [r.currentRating, num(data.actual.averageRatingAllTime, " / 5")],
    [r.totalReviews, num(data.actual.totalReviewsAllTime)],
    [r.reviewsInPeriod, num(data.actual.reviewsInPeriod)],
    [r.avgInPeriod, num(data.actual.averageInPeriod, " / 5")],
    [r.ratingChange, change === null ? "—" : `${change > 0 ? "+" : ""}${num(change)}`],
    [r.responseRate, num(data.actual.responseRateInPeriod, " %")],
  ];
  const colW = (W - 2 * M - 20) / 3;
  for (let i = 0; i < kpis.length; i += 3) {
    ensure(58);
    kpis.slice(i, i + 3).forEach(([label, value], j) => {
      const x = M + j * (colW + 10);
      page.drawRectangle({ x, y: y - 44, width: colW, height: 52, borderColor: LINE, borderWidth: 0.8 });
      const lines = wrap(label, regular, 7.5, colW - 16).slice(0, 2);
      lines.forEach((ln, k) => page.drawText(ln, { x: x + 8, y: y - 2 - k * 9, size: 7.5, font: regular, color: MUTED }));
      page.drawText(value, { x: x + 8, y: y - 36, size: 15, font: bold, color: FOREST });
    });
    y -= 62;
  }
  para(fmt(r.actualNote, { sources }), 8, MUTED);
  y -= 6;

  // Distribution
  heading(r.distribution, { label: r.actualLabel, bg: MINT });
  const total = data.actual.distributionInPeriod.reduce((a, b) => a + b, 0);
  for (let star = 5; star >= 1; star--) {
    ensure(16);
    const count = data.actual.distributionInPeriod[star - 1] ?? 0;
    text(`${star} ★`.replace("★", "*"), M, 9);
    const barW = W - 2 * M - 90;
    page.drawRectangle({ x: M + 40, y: y - 1, width: barW, height: 8, color: LINE });
    if (total) page.drawRectangle({ x: M + 40, y: y - 1, width: (barW * count) / total, height: 8, color: FOREST });
    text(String(count), W - M - 30, 9);
    y -= 15;
  }

  // Themes (estimate)
  heading(`${r.themesPositive} / ${r.themesNegative}`, { label: r.estimateLabel, bg: AMBER });
  const themeLine = (list: { theme: string; count: number }[]) =>
    list.length ? list.map((t) => `${r.themes[t.theme as keyof typeof r.themes] ?? t.theme} (${t.count})`).join(", ") : r.themesNone;
  ensure(14);
  text(`${r.themesPositive}:`, M, 10, bold);
  y -= 14;
  para(themeLine(data.estimates.positiveThemes));
  y -= 4;
  ensure(14);
  text(`${r.themesNegative}:`, M, 10, bold);
  y -= 14;
  para(themeLine(data.estimates.negativeThemes));
  y -= 4;
  para(r.estimateNote, 8, MUTED);

  // Recommendations
  heading(r.recommendations);
  const recs = data.recommendations.map((k) => fmt(d.dash.overview.rec[k], { count: "" }).replace(/\s{2,}/g, " "));
  if (opts.recommendationsText) recs.unshift(...opts.recommendationsText.split(/\n+/).filter(Boolean));
  if (!recs.length) para(d.dash.overview.noRecommendations);
  for (const rec of recs) {
    ensure(14);
    page.drawCircle({ x: M + 3, y: y + 3, size: 2, color: FOREST });
    para(rec, 10, FOREST, M + 12, W - 2 * M - 12);
    y -= 2;
  }

  if (opts.notes) {
    heading(r.notes);
    para(opts.notes);
  }

  // Footer on every page
  const footer = fmt(r.sourceLine, { sources, date: formatDate(data.period.end, locale) });
  doc.getPages().forEach((p, i, all) => {
    p.drawLine({ start: { x: M, y: 36 }, end: { x: W - M, y: 36 }, thickness: 0.5, color: LINE });
    p.drawText(footer.slice(0, 120), { x: M, y: 24, size: 7, font: regular, color: MUTED });
    p.drawText(`${i + 1} / ${all.length}`, { x: W - M - 20, y: 24, size: 7, font: regular, color: MUTED });
  });

  return doc.save();
}
