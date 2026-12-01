import Link from "next/link";
import { Logo } from "@/components/logo";
import { OnboardingWizard } from "@/components/forms/onboarding-wizard";
import { Alert } from "@/components/ui/alert";
import { resolveLocale } from "@/lib/page-locale";
import { requireUser } from "@/lib/auth";
import { formMsgs, getDictionary } from "@/i18n";
import { isLocale, localePath } from "@/i18n/config";
import { PLANS, PLAN_ORDER, isPlanId } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/env";
import { ConfigForm } from "@/components/forms/config-form";
import { deleteAccount } from "@/actions/account";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ plan?: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(locale, "/onboarding", getDictionary(locale).onboarding.title, undefined, { noindex: true });
}

export default async function OnboardingPage({ params, searchParams }: Props) {
  const { locale, dict: d } = await resolveLocale(params);
  if (!isSupabaseConfigured()) {
    return (
      <main id="main" className="container-page py-16">
        <Alert tone="warn">{d.common.notConfiguredText}</Alert>
      </main>
    );
  }
  await requireUser(locale);
  const { plan } = await searchParams;
  const o = d.onboarding;
  return (
    <div className="min-h-dvh bg-surface">
      <header className="container-page flex h-16 items-center justify-between">
        <Link href={localePath(locale, "/")}><Logo /></Link>
        <form action="/auth/signout" method="post">
          <input type="hidden" name="locale" value={locale} />
          <button className="text-sm text-muted hover:text-forest">{d.auth.logout}</button>
        </form>
      </header>
      <main id="main" className="px-4 pb-16 pt-6">
        <div className="mx-auto max-w-lg">
          <h1 className="text-2xl font-semibold">{o.title}</h1>
          <div className="mt-6 rounded-lg border border-line bg-white p-6 sm:p-8">
            <OnboardingWizard
              msgs={formMsgs(d)}
              initialPlan={isPlanId(plan) ? plan : undefined}
              copy={{
                stepOf: o.stepOf,
                steps: o.steps,
                categories: o.categories,
                plans: PLAN_ORDER.map((id) => ({
                  id,
                  name: d.pricing.plans[id].name,
                  description: d.pricing.plans[id].description,
                  price: `${formatCurrency(PLANS[id].priceCents, locale)} ${d.common.perMonth}`,
                })),
                skipPlan: o.skipPlan,
                finish: o.finish,
                finishAndPay: o.finishAndPay,
                back: d.common.back,
                next: d.common.next,
                summary: o.summary,
                noPlan: o.noPlan,
                required: d.errors.required,
                sending: d.common.saving,
              }}
            />
          </div>
          <details className="mt-8 text-sm text-muted">
            <summary className="cursor-pointer">{d.dash.account.deleteTitle}</summary>
            <div className="mt-3 rounded-lg border border-red-200 bg-white p-5">
              <p className="mb-4">{d.dash.account.deleteText}</p>
              <ConfigForm
                action={deleteAccount}
                msgs={formMsgs(d)}
                submit={d.dash.account.deleteButton}
                pending={d.common.saving}
                variant="destructive"
                columns={1}
                fields={[{ name: "confirm", label: d.dash.settings.confirmLabel, required: true, placeholder: d.dash.settings.confirmWord }]}
              />
            </div>
          </details>
        </div>
      </main>
    </div>
  );
}
