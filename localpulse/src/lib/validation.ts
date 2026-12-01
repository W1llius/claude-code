import { z } from "zod";

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const emailSchema = z.string().trim().toLowerCase().max(200).pipe(z.email({ message: "invalid_email" }));
const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(200)
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || z.email().safeParse(v).success, { message: "invalid_email" });

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, { message: "invalid_url" });

/** Accepts "example.lt" and normalizes it to "https://example.lt". */
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => (v ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : null))
  .refine((v) => v === null || httpUrl.safeParse(v).success, { message: "invalid_url" });

const GOOGLE_HOSTS = ["google.com", "google.lt", "g.page", "goo.gl", "maps.app.goo.gl", "g.co", "business.google.com", "search.google.com"];
export function isGoogleUrl(value: string): boolean {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    return (
      GOOGLE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`)) ||
      /(^|\.)google\.(com|lt|lv|ee|pl|de|fr|es|it|nl|ie|co\.uk|com\.[a-z]{2})$/.test(host)
    );
  } catch {
    return false;
  }
}
const optionalGoogleUrl = optionalUrl.refine((v) => v === null || isGoogleUrl(v), { message: "google_url" });

export const passwordSchema = z
  .string()
  .min(10, { message: "password_short" })
  .max(128)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), { message: "password_weak" });

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });

export const registerSchema = z
  .object({
    fullName: trimmed(120).min(2),
    email: emailSchema,
    password: passwordSchema,
    terms: z.literal("on", { message: "terms_required" }),
  });

export const forgotSchema = z.object({ email: emailSchema });
export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: "password_mismatch", path: ["confirm"] });

export const BUSINESS_CATEGORIES = [
  "restaurant", "cafe", "beauty", "health", "dental", "auto", "retail", "hotel", "fitness", "services", "construction", "education", "other",
] as const;
export const HEALTHCARE_CATEGORIES = new Set(["health", "dental"]);

export const businessSchema = z.object({
  name: trimmed(120).min(2),
  category: z.enum(BUSINESS_CATEGORIES),
  city: trimmed(80).min(2),
  website: optionalUrl,
  contactEmail: optionalEmail,
  googleProfileUrl: optionalGoogleUrl,
  googleReviewUrl: optionalGoogleUrl,
});

export const locationSchema = z.object({
  name: trimmed(120).min(2),
  address: optionalText(200),
  city: optionalText(80),
  googleProfileUrl: optionalGoogleUrl,
  googleReviewUrl: optionalGoogleUrl,
});

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "invalid_date" })
  .refine((v) => !Number.isNaN(Date.parse(v)), { message: "invalid_date" })
  .refine((v) => new Date(v).getTime() <= Date.now() + 86_400_000, { message: "future_date" });

export const reviewSchema = z.object({
  authorName: optionalText(120),
  rating: z.coerce.number().int().min(1).max(5),
  content: optionalText(5000),
  reviewDate: isoDate,
  locationId: z.string().uuid().optional().or(z.literal("")).transform((v) => v || null),
});

export const TONES = ["professional", "friendly", "formal", "concise", "apologetic"] as const;
export type Tone = (typeof TONES)[number];
export const LANGUAGES = ["lt", "en"] as const;

export const aiReplyRequestSchema = z.object({
  reviewId: z.string().uuid(),
  tone: z.enum(TONES),
  language: z.enum(LANGUAGES),
  instructions: optionalText(500),
});

export const responseSchema = z.object({
  reviewId: z.string().uuid(),
  content: trimmed(4000).min(1),
  tone: z.enum(TONES).default("professional"),
  language: z.enum(LANGUAGES).default("lt"),
  generatedBy: z.enum(["ai", "human"]).default("human"),
});

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, { message: "invalid_color" });
export const QR_TEMPLATES = ["table", "counter", "minimal", "sticker"] as const;
export const qrSchema = z.object({
  name: trimmed(80).min(1),
  targetUrl: httpUrl,
  template: z.enum(QR_TEMPLATES),
  fgColor: hexColor,
  bgColor: hexColor,
  accentColor: hexColor,
  headline: optionalText(80),
  subheadline: optionalText(160),
  logoDataUrl: z
    .string()
    .max(200_000, { message: "logo_too_large" })
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v), { message: "invalid_logo" }),
});

export const auditRequestSchema = z.object({
  businessName: trimmed(120).min(2),
  contactName: trimmed(120).min(2),
  email: emailSchema,
  phone: optionalText(40).refine((v) => v === null || /^[+\d\s()-]{6,40}$/.test(v), { message: "invalid_phone" }),
  city: optionalText(80),
  website: optionalUrl,
  googleProfileUrl: optionalGoogleUrl,
  message: optionalText(2000),
  consent: z.literal("on", { message: "consent_required" }),
  company: z.string().max(0).optional(), // honeypot
});

export const contactSchema = z.object({
  name: trimmed(120).min(2),
  email: emailSchema,
  subject: trimmed(160).min(3),
  message: trimmed(5000).min(10),
  consent: z.literal("on", { message: "consent_required" }),
  company: z.string().max(0).optional(), // honeypot
});

export const ticketSchema = z.object({
  subject: trimmed(160).min(3),
  message: trimmed(5000).min(10),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
});

export const competitorSchema = z.object({
  name: trimmed(120).min(1),
  googleProfileUrl: optionalGoogleUrl,
  rating: z.coerce.number().min(1).max(5).optional().or(z.literal("")).transform((v) => (v === "" || v === undefined ? null : v)),
  reviewCount: z.coerce.number().int().min(0).max(1_000_000).optional().or(z.literal("")).transform((v) => (v === "" || v === undefined ? null : v)),
  observedOn: isoDate,
  notes: optionalText(1000),
});

export const LEAD_OUTREACH = ["not_contacted", "contacted", "replied", "interested", "not_interested", "converted"] as const;
export const LEAD_LEGAL = ["unverified", "verified", "not_found"] as const;
export const leadSchema = z.object({
  businessName: trimmed(120).min(2),
  city: optionalText(80),
  industry: optionalText(80),
  publicEmail: optionalEmail,
  website: optionalUrl,
  sourceUrl: optionalUrl,
  legalEntityStatus: z.enum(LEAD_LEGAL),
  outreachStatus: z.enum(LEAD_OUTREACH),
  optedOut: z.union([z.literal("on"), z.undefined()]).transform((v) => v === "on"),
  followUpDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")).transform((v) => v || null),
  notes: optionalText(5000),
});

export const suppressionSchema = z.object({ email: emailSchema, reason: optionalText(300) });

export const taskSchema = z.object({
  title: trimmed(200).min(2),
  description: optionalText(2000),
  kind: z.enum(["review_responses", "profile_optimization", "report", "onboarding", "other"]),
  businessId: z.string().uuid().optional().or(z.literal("")).transform((v) => v || null),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")).transform((v) => v || null),
});

export const manualReportSchema = z
  .object({
    businessId: z.string().uuid(),
    periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    notes: optionalText(5000),
    recommendations: optionalText(5000),
  })
  .refine((d) => d.periodEnd >= d.periodStart, { message: "invalid_period", path: ["periodEnd"] });

export type FieldErrors = Record<string, string>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (out[key]) continue;
    if (/^[a-z_]+$/.test(issue.message)) out[key] = issue.message;
    else if (issue.code === "too_small") out[key] = "too_short";
    else if (issue.code === "too_big") out[key] = "too_long";
    else out[key] = "invalid";
  }
  return out;
}

export function formToObject(formData: FormData): Record<string, string> {
  const obj: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === "string" && !key.startsWith("$ACTION")) obj[key] = value;
  });
  return obj;
}

export const aiFreeformSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  reviewText: trimmed(5000).min(1),
  tone: z.enum(TONES),
  language: z.enum(LANGUAGES),
  instructions: optionalText(500),
});
