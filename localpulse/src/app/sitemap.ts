import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { localePath } from "@/i18n/config";

const PUBLIC_PATHS = ["/", "/features", "/pricing", "/how-it-works", "/audit", "/about", "/contact", "/register", "/privacy", "/terms", "/cookies", "/subscription-policy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({
    url: `${siteConfig.url}${localePath("lt", path)}`,
    lastModified: new Date(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
    alternates: { languages: { lt: `${siteConfig.url}${localePath("lt", path)}`, en: `${siteConfig.url}${localePath("en", path)}` } },
  }));
}
