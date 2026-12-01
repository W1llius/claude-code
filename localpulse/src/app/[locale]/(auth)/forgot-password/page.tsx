import Link from "next/link";
import { ForgotForm } from "@/components/forms/auth-forms";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { formMsgs, getDictionary } from "@/i18n";
import { isLocale, localePath } from "@/i18n/config";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(locale, "/forgot-password", getDictionary(locale).auth.forgot.title, undefined, { noindex: true });
}

export default async function ForgotPage({ params }: LocaleParams) {
  const { locale, dict: d } = await resolveLocale(params);
  return (
    <>
      <h1 className="text-2xl font-semibold">{d.auth.forgot.title}</h1>
      <p className="mt-1 text-sm text-muted">{d.auth.forgot.subtitle}</p>
      <div className="mt-6">
        <ForgotForm msgs={formMsgs(d)} l={{ email: d.common.email, submit: d.auth.forgot.submit, sending: d.common.sending }} />
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href={localePath(locale, "/login")} className="text-muted underline-offset-2 hover:underline">{d.auth.forgot.back}</Link>
      </p>
    </>
  );
}
