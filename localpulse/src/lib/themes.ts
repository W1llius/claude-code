/**
 * Lightweight keyword-based feedback theme detection (Lithuanian + English).
 * The output is an ESTIMATE and is always labelled as such in the UI/PDF.
 */
export const THEMES = {
  service: ["aptarnav", "paslaug", "service", "served", "helpful", "paslaugus", "malon"],
  staff: ["personal", "darbuotoj", "padavėj", "meistr", "gydytoj", "staff", "employee", "waiter", "team"],
  price: ["kain", "brang", "pigu", "pigi", "vert", "price", "expensive", "cheap", "value"],
  quality: ["kokyb", "profesional", "quality", "professional", "excellent"],
  cleanliness: ["švar", "nešvar", "tvarking", "clean", "dirty", "hygien"],
  waiting: ["lauk", "eil", "vėlav", "greit", "wait", "queue", "slow", "late", "fast", "quick"],
  food: ["maist", "skan", "patiekal", "kava", "food", "tasty", "delicious", "meal", "coffee", "dish"],
  atmosphere: ["atmosfer", "aplink", "jauk", "interjer", "atmosphere", "cozy", "cosy", "ambience"],
  location: ["parking", "stovėjim", "vieta", "rasti", "location", "find"],
  communication: ["bendrav", "atsakė", "skambin", "communication", "respond", "call", "answer"],
} as const;

export type ThemeKey = keyof typeof THEMES;

export interface ThemeCount {
  theme: ThemeKey;
  count: number;
}

export function detectThemes(text: string): ThemeKey[] {
  const t = text.toLowerCase();
  return (Object.keys(THEMES) as ThemeKey[]).filter((k) => THEMES[k].some((kw) => t.includes(kw)));
}

export function themeSummary(reviews: { rating: number; content?: string | null }[], top = 4) {
  const pos = new Map<ThemeKey, number>();
  const neg = new Map<ThemeKey, number>();
  for (const r of reviews) {
    if (!r.content) continue;
    const target = r.rating >= 4 ? pos : r.rating <= 2 ? neg : null;
    if (!target) continue;
    for (const th of detectThemes(r.content)) target.set(th, (target.get(th) ?? 0) + 1);
  }
  const sort = (m: Map<ThemeKey, number>): ThemeCount[] =>
    [...m.entries()].map(([theme, count]) => ({ theme, count })).sort((a, b) => b.count - a.count).slice(0, top);
  return { positive: sort(pos), negative: sort(neg) };
}
