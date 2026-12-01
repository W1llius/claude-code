import Link from "next/link";
import { LoginForm } from "@/components/forms/auth-forms";
import { GoogleButton } from "@/components/forms/google-button";
import { Alert } from "@/components/ui/alert";
import { resolveLocale } from "@/lib/page-locale";
import { pageMetadata } from "@/lib/seo";
import { formMsgs, getDictionary } from "@/i18n";
import { isLocale, localePath } from "@/i18n/config";
import { isGoogleOAuthLoginEnabled } from "@/lib/env";
import { safeNextPath } from "@/lib/utils";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; error?: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(locale, "/login", getDictionary(locale).auth.login.title, undefined, { noindex: true });
}

export default async function LoginPage({ params, searchParams }: Props) {
  const { locale, dict: d } = await resolveLocale(params);
  const sp = await searchParams;
  const next = sp.next ? safeNextPath(sp.next) : undefined;
  return (
    <>
      <h1 className="text-2xl font-semibold">{d.auth.login.title}</h1>
      <p className="mt-1 text-sm text-muted">{d.auth.login.subtitle}</p>
      {sp.error && <Alert tone="error" className="mt-4">{d.auth.callbackError}</Alert>}
      <div className="mt-6">
        <LoginForm
          msgs={formMsgs(d)}
          next={next}
          l={{ email: d.common.email, password: d.auth.login.password, submit: d.auth.login.submit, forgot: d.auth.login.forgot, forgotHref: localePath(locale, "/forgot-password"), sending: d.common.sending }}
        />
      </div>
      {isGoogleOAuthLoginEnabled() && <GoogleButton label={d.auth.login.google} or={d.auth.login.or} next={next} />}
      <p className="mt-6 text-center text-sm text-muted">
        {d.auth.login.noAccount} <Link href={localePath(locale, "/register")} className="font-medium text-forest underline-offset-2 hover:underline">{d.nav.register}</Link>
      </p>
    </>
  );
}
