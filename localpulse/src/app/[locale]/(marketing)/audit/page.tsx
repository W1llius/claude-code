import { Check } from "lucide-react";
import { PageHero, Section } from "@/components/marketing/section";
import { AuditForm } from "@/components/forms/audit-form";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { formMsgs, getDictionary } from "@/i18n";
import { isLocale, localePath } from "@/i18n/config";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return pageMetadata(locale, "/audit", d.audit.title, d.audit.subtitle);
}

export default async function AuditPage({ params }: LocaleParams) {
  const { locale, dict: d } = await resolveLocale(params);
  return (
    <>
      <PageHero title={d.audit.title} subtitle={d.audit.subtitle} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <ul className="space-y-4">
            {d.audit.includes.map((i) => (
              <li key={i} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-mint">
                  <Check className="size-3.5" aria-hidden />
                </span>
                <span>{i}</span>
              </li>
            ))}
          </ul>
          <div className="rounded-lg border border-line p-6 sm:p-8">
            <AuditForm
              msgs={formMsgs(d)}
              privacyHref={localePath(locale, "/privacy")}
              labels={{ ...d.audit.form, optional: d.common.optional, sending: d.common.sending, privacy: d.footer.privacy }}
            />
          </div>
        </div>
      </Section>
    </>
  );
}
