export type QrTemplate = "table" | "counter" | "minimal" | "sticker";

export interface QrCardOptions {
  template: QrTemplate;
  modules: boolean[][]; // QR matrix (true = dark)
  fg: string;
  bg: string;
  accent: string;
  headline: string;
  subheadline: string;
  footer: string;
  logoDataUrl?: string | null;
}

export const TEMPLATE_SIZE: Record<QrTemplate, { w: number; h: number; mm: [number, number] }> = {
  table: { w: 600, h: 848, mm: [105, 148] }, // A6 portrait
  counter: { w: 848, h: 600, mm: [210, 148] }, // A5 landscape
  minimal: { w: 600, h: 600, mm: [100, 100] },
  sticker: { w: 600, h: 600, mm: [80, 80] },
};

export function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const safeColor = (c: string, fallback: string) => (HEX.test(c) ? c : fallback);
const SAFE_LOGO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

/** Greedy word wrap by approximate character width. */
export function wrapText(text: string, maxChars: number, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (!line) line = w;
    else if ((line + " " + w).length <= maxChars) line += " " + w;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/.{0,1}$/, "…");
    return kept;
  }
  return lines;
}

function qrGroup(modules: boolean[][], x: number, y: number, size: number, fg: string, bg: string, logo?: string | null): string {
  const n = modules.length;
  const quiet = 2;
  const cell = size / (n + quiet * 2);
  let path = "";
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (modules[r][c]) path += `M${(c + quiet) * cell} ${(r + quiet) * cell}h${cell}v${cell}h-${cell}z`;
  let logoSvg = "";
  if (logo && SAFE_LOGO.test(logo)) {
    const ls = size * 0.22;
    const lp = (size - ls) / 2;
    logoSvg = `<rect x="${lp - cell}" y="${lp - cell}" width="${ls + cell * 2}" height="${ls + cell * 2}" rx="${cell * 1.5}" fill="${bg}"/><image href="${logo}" x="${lp}" y="${lp}" width="${ls}" height="${ls}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  return `<g transform="translate(${x} ${y})"><rect width="${size}" height="${size}" rx="${cell * 2}" fill="${bg}"/><path d="${path}" fill="${fg}" shape-rendering="crispEdges"/>${logoSvg}</g>`;
}

function textLines(lines: string[], x: number, y: number, size: number, lh: number, color: string, weight: number, anchor: "middle" | "start") {
  return lines
    .map((l, i) => `<text x="${x}" y="${y + i * lh}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" font-family="Inter, Arial, sans-serif">${escapeXml(l)}</text>`)
    .join("");
}

export function buildQrCardSvg(o: QrCardOptions): string {
  const { w, h } = TEMPLATE_SIZE[o.template];
  const fg = safeColor(o.fg, "#111C17");
  const bg = safeColor(o.bg, "#FFFFFF");
  const accent = safeColor(o.accent, "#A4F5BC");
  let body = "";

  if (o.template === "table") {
    body += `<rect width="${w}" height="${h}" fill="${bg}"/><rect width="${w}" height="14" fill="${accent}"/>`;
    body += textLines(wrapText(o.headline, 22, 2), w / 2, 112, 42, 52, fg, 700, "middle");
    body += qrGroup(o.modules, 130, 220, 340, fg, "#FFFFFF", o.logoDataUrl);
    body += textLines(wrapText(o.subheadline, 40, 3), w / 2, 625, 21, 30, fg, 400, "middle");
    body += `<line x1="200" x2="400" y1="742" y2="742" stroke="${accent}" stroke-width="3"/>`;
    body += textLines([o.footer], w / 2, 790, 20, 24, fg, 600, "middle");
  } else if (o.template === "counter") {
    body += `<rect width="${w}" height="${h}" fill="${bg}"/><rect width="16" height="${h}" fill="${accent}"/>`;
    body += textLines(wrapText(o.headline, 16, 3), 70, 160, 48, 58, fg, 700, "start");
    body += textLines(wrapText(o.subheadline, 30, 4), 70, 360, 21, 30, fg, 400, "start");
    body += textLines([o.footer], 70, 540, 20, 24, fg, 600, "start");
    body += qrGroup(o.modules, 478, 130, 320, fg, "#FFFFFF", o.logoDataUrl);
  } else if (o.template === "minimal") {
    body += `<rect width="${w}" height="${h}" fill="${bg}"/>`;
    body += qrGroup(o.modules, 150, 70, 300, fg, "#FFFFFF", o.logoDataUrl);
    body += textLines(wrapText(o.headline, 26, 2), w / 2, 430, 32, 40, fg, 700, "middle");
    body += textLines([o.footer], w / 2, 540, 18, 22, fg, 500, "middle");
  } else {
    body += `<rect width="${w}" height="${h}" rx="64" fill="${accent}"/><rect x="24" y="24" width="${w - 48}" height="${h - 48}" rx="48" fill="${bg}"/>`;
    body += textLines(wrapText(o.headline, 24, 2), w / 2, 100, 32, 40, fg, 700, "middle");
    body += qrGroup(o.modules, 170, 170, 260, fg, "#FFFFFF", o.logoDataUrl);
    body += textLines([o.footer], w / 2, 500, 20, 24, fg, 600, "middle");
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  if (!HEX.test(a) || !HEX.test(b)) return 21;
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
