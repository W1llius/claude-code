import { describe, expect, it } from "vitest";
import { auditRequestSchema, businessSchema, fieldErrors, isGoogleUrl, leadSchema, passwordSchema, qrSchema, registerSchema, reviewSchema } from "@/lib/validation";
import { safeNextPath, isUuid } from "@/lib/utils";

describe("validation", () => {
  it("normalizes websites and requires Google links", () => {
    const r = businessSchema.safeParse({ name: "Kavinė Ąžuolas", category: "cafe", city: "Vilnius", website: "azuolas.lt", googleReviewUrl: "https://g.page/r/abc/review" });
    expect(r.success && r.data.website).toBe("https://azuolas.lt");
    const bad = businessSchema.safeParse({ name: "X Co", category: "cafe", city: "Kaunas", googleReviewUrl: "https://evil.example.com/google.com" });
    expect(bad.success).toBe(false);
    if (!bad.success) expect(fieldErrors(bad.error).googleReviewUrl).toBe("google_url");
  });
  it("recognizes Google hosts only", () => {
    expect(isGoogleUrl("https://maps.app.goo.gl/xyz")).toBe(true);
    expect(isGoogleUrl("https://www.google.lt/maps/place/x")).toBe(true);
    expect(isGoogleUrl("https://google.com.evil.io/")).toBe(false);
    expect(isGoogleUrl("javascript:alert(1)")).toBe(false);
  });
  it("enforces password strength", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("onlyletterslong").success).toBe(false);
    expect(passwordSchema.safeParse("Saugus12345").success).toBe(true);
  });
  it("requires terms on registration", () => {
    const r = registerSchema.safeParse({ fullName: "Jonas", email: "jonas@example.lt", password: "Saugus12345" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).terms).toBe("terms_required");
  });
  it("rejects out-of-range ratings and future dates", () => {
    expect(reviewSchema.safeParse({ rating: "6", reviewDate: "2026-01-01" }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: "4", reviewDate: "2999-01-01" }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: "4", reviewDate: "2025-01-01" }).success).toBe(true);
  });
  it("blocks honeypot and requires consent", () => {
    const base = { businessName: "Test UAB", contactName: "Ona", email: "ona@example.lt" };
    expect(auditRequestSchema.safeParse(base).success).toBe(false);
    expect(auditRequestSchema.safeParse({ ...base, consent: "on" }).success).toBe(true);
    expect(auditRequestSchema.safeParse({ ...base, consent: "on", company: "bot" }).success).toBe(false);
  });
  it("only accepts safe logo data URLs", () => {
    const base = { name: "Kortelė", targetUrl: "https://g.page/r/x/review", template: "table", fgColor: "#111C17", bgColor: "#FFFFFF", accentColor: "#A4F5BC" };
    expect(qrSchema.safeParse({ ...base, logoDataUrl: "data:image/svg+xml;base64,PHN2Zz4=" }).success).toBe(false);
    expect(qrSchema.safeParse({ ...base, logoDataUrl: "data:image/png;base64,iVBORw0KGgo=" }).success).toBe(true);
    expect(qrSchema.safeParse({ ...base, fgColor: "red" }).success).toBe(false);
  });
  it("parses lead opt-out checkbox", () => {
    const r = leadSchema.safeParse({ businessName: "Salonas", legalEntityStatus: "verified", outreachStatus: "contacted", optedOut: "on" });
    expect(r.success && r.data.optedOut).toBe(true);
  });
  it("prevents open redirects", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("//evil.com")).toBe("/dashboard");
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.com")).toBe("/dashboard");
    expect(isUuid("1e7b3c1a-5d2f-4c3a-9b1e-2a3b4c5d6e7f")).toBe(true);
    expect(isUuid("1; drop table")).toBe(false);
  });
});
