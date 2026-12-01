import { PageHero, Section } from "@/components/marketing/section";
import { PricingTable } from "@/components/marketing/pricing-table";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { isPrelaunch } from "@/config/site";
import { Alert } from "@/components/ui/alert";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return pageMetadata(locale, "/pricing", d.pricing.title, d.pricing.subtitle);
}

export default async function PricingPage({ params }: LocaleParams) {
  const { locale, dict: d } = await resolveLocale(params);
  return (
    <>
      <PageHero title={d.pricing.title} subtitle={d.pricing.subtitle} />
      <Section>
        {isPrelaunch() && <Alert className="mb-8">{d.prelaunch.pricingNote}</Alert>}
        <PricingTable locale={locale} dict={d} />
        <ul className="mx-auto mt-10 max-w-2xl space-y-2 text-sm text-muted">
          {d.pricing.notes.map((n) => (
            <li key={n}>• {n}</li>
          ))}
        </ul>
      </Section>
    </>
  );
}
