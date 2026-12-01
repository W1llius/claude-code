import Link from "next/link";
import { Logo } from "@/components/logo";
import { LangSwitcher } from "@/components/lang-switcher";
import { Alert } from "@/components/ui/alert";
import { resolveLocale } from "@/lib/page-locale";
import { localePath } from "@/i18n/config";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale, dict } = await resolveLocale(params);
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="container-page flex h-16 items-center justify-between">
        <Link href={localePath(locale, "/")} aria-label="LocalPulse"><Logo /></Link>
        <LangSwitcher label={dict.nav.language} />
      </header>
      <main id="main" className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:pt-14">
        <div className="w-full max-w-md">
          {!isSupabaseConfigured() && (
            <Alert tone="warn" className="mb-4">
              <strong className="block">{dict.common.notConfiguredTitle}</strong>
              {dict.common.notConfiguredText}
            </Alert>
          )}
          <div className="rounded-lg border border-line bg-white p-6 sm:p-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
