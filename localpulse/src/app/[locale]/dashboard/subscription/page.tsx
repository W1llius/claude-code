import { Check } from "lucide-react";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { SimpleActionForm } from "@/components/forms/simple-forms";
import { startCheckout, openPortal } from "@/actions/billing";
import { formMsgs, fmt } from "@/i18n";
import { PLANS, PLAN_ORDER, aiLimitFor, isPlanId } from "@/lib/plans";
import { paymentsBlockedReason, isStripeLiveKey, isStripeConfigured } from "@/lib/env";
import { currentPeriod, formatCurrency, formatDate, cn } from "@/lib/utils";

type SP = { checkout?: string; plan?: string };

export default async function SubscriptionPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const sp = await searchParams;
  const s = d.dash.subscription;
  const supabase = await createClient();
  const [{ data: subs }, { data: usage }] = await Promise.all([
    supabase.from("subscriptions").select("*").eq("business_id", ctx.business.id).order("updated_at", { ascending: false }),
    supabase.from("usage_limits").select("ai_drafts_used").eq("business_id", ctx.business.id).eq("period", currentPeriod()).maybeSingle(),
  ]);
  const sub = subs?.[0];
  const blocked = paymentsBlockedReason();
  const msgs = formMsgs(d);
  const isOwner = ctx.role === "owner";

  return (
    <>
      <PageHeader title={s.title} />
      <div className="mb-6 space-y-3">
        {sp.checkout === "success" && <Alert tone="success">{s.success}</Alert>}
        {sp.checkout === "cancelled" && <Alert>{s.canceled}</Alert>}
        {blocked === "not_configured" && <Alert tone="warn">{d.errors.payments_not_configured}</Alert>}
        {blocked === "live_not_enabled" && <Alert tone="warn">{d.errors.payments_live_blocked}</Alert>}
        {isStripeConfigured() && !isStripeLiveKey() && <Alert>{s.testMode}</Alert>}
      </div>

      <Card className="mb-6">
        <CardHeader><CardTitle>{s.current}</CardTitle></CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-sm text-muted">{s.current}</p>
            <p className="mt-1 text-xl font-semibold">{d.dash.plan[ctx.tier]}</p>
          </div>
          <div>
            <p className="text-sm text-muted">{s.status}</p>
            <p className="mt-1">{sub ? <Badge tone={sub.status === "active" ? "mint" : "warn"}>{s.statuses[sub.status as keyof typeof s.statuses] ?? sub.status}</Badge> : "—"}</p>
          </div>
          <div>
            <p className="text-sm text-muted">{sub?.cancel_at_period_end ? s.cancelsAt : s.renews}</p>
            <p className="mt-1">{formatDate(sub?.current_period_end, locale)}</p>
          </div>
          <div>
            <p className="text-sm text-muted">{s.usage}</p>
            <p className="mt-1">{usage?.ai_drafts_used ?? 0} / {aiLimitFor(ctx.tier)}</p>
          </div>
          {isOwner && ctx.business.stripe_customer_id && !blocked && (
            <div className="sm:col-span-2 lg:col-span-4">
              <SimpleActionForm action={openPortal} msgs={msgs} submit={s.manage} pending={d.common.sending} variant="outline" />
              <p className="mt-2 text-xs text-muted">{s.manageHint}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <h2 className="mb-4 text-lg font-semibold">{s.choose}</h2>
      <div className="grid gap-4 lg:grid-cols-3">
        {PLAN_ORDER.map((id) => {
          const copy = d.pricing.plans[id];
          const current = ctx.tier === id;
          const highlighted = isPlanId(sp.plan) && sp.plan === id;
          return (
            <div key={id} className={cn("flex flex-col rounded-lg border bg-white p-6", current || highlighted ? "border-forest" : "border-line")}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{copy.name}</h3>
                {current && <Badge tone="mint">{d.pricing.current}</Badge>}
              </div>
              <p className="mt-3 text-2xl font-semibold">
                {formatCurrency(PLANS[id].priceCents, locale)} <span className="text-sm font-normal text-muted">{d.common.perMonth}</span>
              </p>
              <ul className="mt-4 flex-1 space-y-2">
                {copy.features.map((f) => (
                  <li key={f} className="flex gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0" aria-hidden />{f}</li>
                ))}
              </ul>
              {isOwner && !current && !blocked && (
                <SimpleActionForm action={startCheckout} msgs={msgs} submit={d.pricing.choose} pending={d.common.sending} className="mt-6">
                  <input type="hidden" name="plan" value={id} />
                </SimpleActionForm>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-muted">{fmt("{a} {b}", { a: d.common.vatNote, b: d.pricing.notes[1] })}</p>
    </>
  );
}
