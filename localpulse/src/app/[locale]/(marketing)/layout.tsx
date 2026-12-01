import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CookieBanner } from "@/components/cookie-banner";
import { isLocale, localePath } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { notFound } from "next/navigation";
import { PrelaunchBanner } from "@/components/prelaunch-banner";

export default async function MarketingLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  return (
    <>
      <PrelaunchBanner text={dict.prelaunch.banner} />
      <SiteHeader locale={locale} dict={dict} />
      <main id="main">{children}</main>
      <SiteFooter locale={locale} dict={dict} />
      <CookieBanner text={dict.cookieBanner.text} more={dict.cookieBanner.more} ok={dict.cookieBanner.ok} href={localePath(locale, "/cookies")} />
    </>
  );
}
