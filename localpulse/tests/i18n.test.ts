import { describe, expect, it } from "vitest";
import lt from "@/i18n/dictionaries/lt";
import en from "@/i18n/dictionaries/en";
import { fmt, errorMessage } from "@/i18n";
import { localePath, splitLocale } from "@/i18n/config";

function shape(o: unknown, prefix = ""): string[] {
  if (Array.isArray(o)) return [`${prefix}[${o.length}]`, ...o.flatMap((v, i) => shape(v, `${prefix}[${i}]`))];
  if (o && typeof o === "object") return Object.entries(o).flatMap(([k, v]) => shape(v, prefix ? `${prefix}.${k}` : k));
  return [prefix];
}

describe("dictionaries", () => {
  it("Lithuanian and English have identical keys", () => {
    expect(shape(en).sort()).toEqual(shape(lt).sort());
  });
  it("contains the required Lithuanian copy", () => {
    expect(lt.home.hero.title).toBe("Geresnė reputacija. Daugiau pasitikėjimo. Daugiau klientų.");
    expect(lt.home.hero.cta).toBe("Gauti nemokamą reputacijos auditą");
    expect(lt.dash.qr.defaultHeadline).toBe("Pasidalinkite savo patirtimi!");
    expect(lt.common.slogan).toBe("Jūsų reputacija. Jūsų augimas.");
  });
  it("no empty strings", () => {
    const empty = (o: unknown): boolean =>
      typeof o === "string" ? o.trim() === "" : o && typeof o === "object" ? Object.values(o).some(empty) : false;
    expect(empty(lt)).toBe(false);
    expect(empty(en)).toBe(false);
  });
  it("formats placeholders and errors", () => {
    expect(fmt("A {x} B {y}", { x: 1, y: "z" })).toBe("A 1 B z");
    expect(errorMessage(lt, "rate_limited")).toBe(lt.errors.rate_limited);
    expect(errorMessage(lt, "nope")).toBe(lt.errors.invalid);
  });
});

describe("locale routing", () => {
  it("keeps Lithuanian at the root", () => {
    expect(localePath("lt", "/pricing")).toBe("/pricing");
    expect(localePath("en", "/pricing")).toBe("/en/pricing");
    expect(localePath("en", "/")).toBe("/en");
  });
  it("splits locale prefixes", () => {
    expect(splitLocale("/en/dashboard")).toEqual({ locale: "en", path: "/dashboard" });
    expect(splitLocale("/en")).toEqual({ locale: "en", path: "/" });
    expect(splitLocale("/english")).toEqual({ locale: "lt", path: "/english" });
    expect(splitLocale("/dashboard")).toEqual({ locale: "lt", path: "/dashboard" });
  });
});
