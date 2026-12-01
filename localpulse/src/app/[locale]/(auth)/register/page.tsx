import Link from "next/link";
import { RegisterForm } from "@/components/forms/auth-forms";
import { GoogleButton } from "@/components/forms/google-button";
import { resolveLocale } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { formMsgs, getDictionary } from "@/i18n";
import { isLocale, localePath } from "@/i18n/config";
import { isGoogleOAuthLoginEnabled } from "@/lib/env";
import { isPlanId } from "@/lib/plans";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ plan?: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return pageMetadata(locale, "/register", d.auth.register.title, d.auth.register.subtitle);
}

export default async function RegisterPage({ params, searchParams }: Props) {
  const { locale, dict: d } = await resolveLocale(params);
  const { plan } = await searchParams;
  const r = d.auth.register;
  const validPlan = isPlanId(plan) ? plan : undefined;
  return (
    <>
      <h1 className="text-2xl font-semibold">{r.title}</h1>
      <p className="mt-1 text-sm text-muted">{r.subtitle}</p>
      <div className="mt-6">
        <RegisterForm
          msgs={formMsgs(d)}
          plan={validPlan}
          l={{ ...r, email: d.common.email, termsHref: localePath(locale, "/terms"), privacyHref: localePath(locale, "/privacy"), sending: d.common.sending }}
        />
      </div>
      {isGoogleOAuthLoginEnabled() && (
        <GoogleButton label={d.auth.login.google} or={d.auth.login.or} next={localePath(locale, "/onboarding") + (validPlan ? `?plan=${validPlan}` : "")} />
      )}
      <p className="mt-6 text-center text-sm text-muted">
        {r.haveAccount} <Link href={localePath(locale, "/login")} className="font-medium text-forest underline-offset-2 hover:underline">{d.nav.login}</Link>
      </p>
    </>
  );
}
