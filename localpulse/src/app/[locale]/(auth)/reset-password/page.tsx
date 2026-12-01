import { redirect } from "next/navigation";
import Link from "next/link";
import { PasswordForm } from "@/components/forms/auth-forms";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { formMsgs, getDictionary } from "@/i18n";
import { isLocale, localePath } from "@/i18n/config";
import { getSessionUser } from "@/lib/auth";

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(locale, "/reset-password", getDictionary(locale).auth.reset.title, undefined, { noindex: true });
}

export default async function ResetPage({ params }: LocaleParams) {
  const { locale, dict: d } = await resolveLocale(params);
  // The recovery link signs the user in via /auth/callback before landing here.
  if (!(await getSessionUser())) redirect(`${localePath(locale, "/login")}?error=callback`);
  return (
    <>
      <h1 className="text-2xl font-semibold">{d.auth.reset.title}</h1>
      <div className="mt-6">
        <PasswordForm msgs={formMsgs(d)} l={{ ...d.auth.reset, hint: d.auth.register.passwordHint, sending: d.common.saving }} />
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href={localePath(locale, "/dashboard")} className="text-muted underline-offset-2 hover:underline">{d.nav.dashboard}</Link>
      </p>
    </>
  );
}
