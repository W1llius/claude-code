import { Check, ShieldCheck } from "lucide-react";
import { PageHero, Section } from "@/components/marketing/section";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return pageMetadata(locale, "/features", d.features.title, d.features.subtitle);
}

export default async function FeaturesPage({ params }: LocaleParams) {
  const { dict: d } = await resolveLocale(params);
  return (
    <>
      <PageHero title={d.features.title} subtitle={d.features.subtitle} />
      <Section>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {d.features.items.map((f) => (
            <article key={f.title} className="rounded-lg border border-line p-6">
              <h2 className="text-lg font-semibold">{f.title}</h2>
              <p className="mt-1 text-sm text-muted">{f.text}</p>
              <ul className="mt-5 space-y-2.5">
                {f.points.map((pt) => (
                  <li key={pt} className="flex gap-2.5 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
                    {pt}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <div className="mt-10 flex gap-4 rounded-lg border border-mint bg-mint/20 p-6">
          <ShieldCheck className="size-6 shrink-0" aria-hidden />
          <div>
            <h2 className="font-semibold">{d.features.ethics.title}</h2>
            <p className="mt-1 text-sm leading-6 text-forest/80">{d.features.ethics.text}</p>
          </div>
        </div>
      </Section>
    </>
  );
}
