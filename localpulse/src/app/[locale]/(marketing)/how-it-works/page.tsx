import Link from "next/link";
import { PageHero, Section } from "@/components/marketing/section";
import { buttonVariants } from "@/components/ui/button";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { getDictionary } from "@/i18n";
import { isLocale, localePath } from "@/i18n/config";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return pageMetadata(locale, "/how-it-works", d.howPage.title, d.howPage.subtitle);
}

export default async function HowPage({ params }: LocaleParams) {
  const { locale, dict: d } = await resolveLocale(params);
  return (
    <>
      <PageHero title={d.howPage.title} subtitle={d.howPage.subtitle} />
      <Section>
        <ol className="relative mx-auto max-w-3xl space-y-10 border-l border-line pl-8">
          {d.howPage.steps.map((s) => (
            <li key={s.title} className="relative">
              <span className="absolute -left-[37px] top-1.5 size-3 rounded-full border-2 border-white bg-forest ring-1 ring-line" aria-hidden />
              <h2 className="text-lg font-semibold">{s.title}</h2>
              <p className="mt-2 leading-7 text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="mx-auto mt-14 flex max-w-3xl flex-col gap-3 sm:flex-row">
          <Link href={localePath(locale, "/register")} className={buttonVariants({ size: "lg" })}>
            {d.nav.register}
          </Link>
          <Link href={localePath(locale, "/audit")} className={buttonVariants({ size: "lg", variant: "outline" })}>
            {d.home.hero.cta}
          </Link>
        </div>
      </Section>
    </>
  );
}
