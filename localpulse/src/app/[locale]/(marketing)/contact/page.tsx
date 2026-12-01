import { Mail, Phone } from "lucide-react";
import { PageHero, Section } from "@/components/marketing/section";
import { ContactForm } from "@/components/forms/contact-form";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { formMsgs, getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { legalConfig, siteConfig } from "@/config/site";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return pageMetadata(locale, "/contact", d.contact.title, d.contact.subtitle);
}

export default async function ContactPage({ params }: LocaleParams) {
  const { dict: d } = await resolveLocale(params);
  const email = siteConfig.supportEmail || legalConfig.email;
  return (
    <>
      <PageHero title={d.contact.title} subtitle={d.contact.subtitle} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div className="space-y-4 text-sm">
            {email && (
              <p className="flex items-center gap-3">
                <Mail className="size-4" aria-hidden />
                <span className="sr-only">{d.contact.emailLabel}: </span>
                <a href={`mailto:${email}`} className="underline underline-offset-2">{email}</a>
              </p>
            )}
            {legalConfig.phone && (
              <p className="flex items-center gap-3">
                <Phone className="size-4" aria-hidden />
                <a href={`tel:${legalConfig.phone.replace(/\s/g, "")}`} className="underline underline-offset-2">{legalConfig.phone}</a>
              </p>
            )}
            {legalConfig.companyName && <p className="text-muted">{legalConfig.companyName}{legalConfig.address ? `, ${legalConfig.address}` : ""}</p>}
          </div>
          <div className="rounded-lg border border-line p-6 sm:p-8">
            <ContactForm msgs={formMsgs(d)} labels={{ ...d.contact.form, sending: d.common.sending }} />
          </div>
        </div>
      </Section>
    </>
  );
}
