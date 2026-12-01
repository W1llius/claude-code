import { LegalPage, legalMetadataArgs } from "@/components/marketing/legal-page";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { isLocale } from "@/i18n/config";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(...legalMetadataArgs("subscription-policy", locale));
}

export default async function Page({ params }: LocaleParams) {
  const { locale } = await resolveLocale(params);
  return <LegalPage slug="subscription-policy" locale={locale} />;
}
