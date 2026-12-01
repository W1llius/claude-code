import Link from "next/link";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Stars } from "@/components/stars";
import { FreeformAssistant } from "@/components/forms/review-forms";
import { formMsgs, fmt } from "@/i18n";
import { localePath } from "@/i18n/config";
import { aiLimitFor } from "@/lib/plans";
import { currentPeriod, formatDate } from "@/lib/utils";
import { isAiConfigured } from "@/lib/env";

export default async function AssistantPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const a = d.dash.assistant;
  const rv = d.dash.review;
  const supabase = await createClient();
  const [{ data: pending }, { data: usage }] = await Promise.all([
    supabase.from("reviews").select("id, rating, content, review_date").eq("business_id", ctx.business.id).eq("response_status", "pending").order("review_date", { ascending: false }).limit(10),
    supabase.from("usage_limits").select("ai_drafts_used").eq("business_id", ctx.business.id).eq("period", currentPeriod()).maybeSingle(),
  ]);
  return (
    <>
      <PageHeader title={a.title} subtitle={a.subtitle} />
      <div className="mb-6 space-y-3">
        {!isAiConfigured() && <Alert tone="warn">{d.errors.ai_not_configured}</Alert>}
        <Alert>{a.rules}</Alert>
        <p className="text-sm text-muted">{fmt(rv.usage, { used: usage?.ai_drafts_used ?? 0, limit: aiLimitFor(ctx.tier) })}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{a.pick}</CardTitle></CardHeader>
          <CardContent>
            {!pending?.length ? (
              <p className="text-sm text-muted">{a.noPending}</p>
            ) : (
              <ul className="divide-y divide-line">
                {pending.map((r) => (
                  <li key={r.id}>
                    <Link href={localePath(locale, `/dashboard/reviews/${r.id}`)} className="block py-3 hover:bg-surface">
                      <div className="flex items-center gap-3">
                        <Stars rating={r.rating} />
                        <span className="text-xs text-muted">{formatDate(r.review_date, locale)}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm">{r.content || d.dash.reviews.noText}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{a.freeform}</CardTitle>
            <p className="text-xs text-muted">{a.freeformHint}</p>
          </CardHeader>
          <CardContent>
            {ctx.canEdit ? (
              <FreeformAssistant
                msgs={formMsgs(d)}
                defaultLanguage={locale}
                l={rv}
                labels={{ review: d.dash.reviews.text, rating: d.dash.reviews.rating, result: a.result, copy: d.common.copy, copied: d.common.copied }}
              />
            ) : (
              <p className="text-sm text-muted">{d.dash.readOnly}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
