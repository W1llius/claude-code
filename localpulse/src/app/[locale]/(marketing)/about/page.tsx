import { PageHero, Section } from "@/components/marketing/section";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return pageMetadata(locale, "/about", d.about.title, d.about.intro);
}

export default async function AboutPage({ params }: LocaleParams) {
  const { dict: d } = await resolveLocale(params);
  return (
    <>
      <PageHero title={d.about.title} subtitle={d.about.intro} />
      <Section>
        <div className="grid gap-14 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5 text-[17px] leading-8 text-forest/85">
            {d.about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div>
            <h2 className="text-lg font-semibold">{d.about.valuesTitle}</h2>
            <dl className="mt-5 space-y-5">
              {d.about.values.map((v) => (
                <div key={v.title} className="border-l-2 border-mint pl-4">
                  <dt className="font-medium">{v.title}</dt>
                  <dd className="mt-1 text-sm leading-6 text-muted">{v.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Section>
    </>
  );
}
