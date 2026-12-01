import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

export function pageMetadata(locale: Locale, path: string, title?: string, description?: string, opts: { noindex?: boolean } = {}): Metadata {
  const dict = getDictionary(locale);
  const fullTitle = title ? `${title} | LocalPulse` : dict.meta.title;
  const desc = description ?? dict.meta.description;
  const url = `${siteConfig.url}${localePath(locale, path)}`;
  return {
    title: fullTitle,
    description: desc,
    alternates: {
      canonical: url,
      languages: {
        lt: `${siteConfig.url}${localePath("lt", path)}`,
        en: `${siteConfig.url}${localePath("en", path)}`,
        "x-default": `${siteConfig.url}${localePath("lt", path)}`,
      },
    },
    openGraph: {
      type: "website",
      siteName: "LocalPulse",
      title: fullTitle,
      description: desc,
      url,
      locale: locale === "lt" ? "lt_LT" : "en_GB",
      alternateLocale: locale === "lt" ? ["en_GB"] : ["lt_LT"],
      images: [{ url: `${siteConfig.url}/og.png`, width: 1200, height: 630, alt: "LocalPulse" }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: desc, images: [`${siteConfig.url}/og.png`] },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
  };
}
