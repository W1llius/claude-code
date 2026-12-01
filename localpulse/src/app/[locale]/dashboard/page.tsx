import Link from "next/link";
import { Inbox, ArrowRight } from "lucide-react";
import { resolveLocale, type LocaleParams } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { computeMetrics, recommendations } from "@/lib/metrics";
import { PageHeader, EmptyState, StatCard } from "@/components/dashboard/page-header";
import { RatingChart } from "@/components/dashboard/rating-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { fmt } from "@/i18n";
import { localePath } from "@/i18n/config";
import { formatDate } from "@/lib/utils";

export default async function OverviewPage({ params }: LocaleParams) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const o = d.dash.overview;
  const supabase = await createClient();
  const [{ data: reviews }, { count: qrCount }, { data: activity }] = await Promise.all([
    supabase.from("reviews").select("rating, review_date, response_status, source, created_at").eq("business_id", ctx.business.id),
    supabase.from("qr_codes").select("id", { count: "exact", head: true }).eq("business_id", ctx.business.id),
    supabase.from("activity_logs").select("id, action, created_at").eq("business_id", ctx.business.id).order("created_at", { ascending: false }).limit(8),
  ]);
  const rows = reviews ?? [];
  const m = computeMetrics(rows);
  const recs = recommendations(m, { hasReviewLink: Boolean(ctx.business.google_review_url), qrCount: qrCount ?? 0 });
  const sources = [...new Set(rows.map((r) => d.dash.reviews.sourceLabels[r.source as "manual"]))].join(", ");
  const lastUpdate = rows.reduce((a, r) => (r.created_at > a ? r.created_at : a), "");
  const fmtNum = (n: number) => n.toLocaleString(locale === "lt" ? "lt-LT" : "en-GB", { maximumFractionDigits: 1 });

  return (
    <>
      <PageHeader title={o.title} subtitle={ctx.business.name} />
      {m.total === 0 ? (
        <EmptyState
          icon={<Inbox className="size-5" />}
          title={o.emptyTitle}
          text={o.emptyText}
          action={<Link href={localePath(locale, "/dashboard/reviews")} className={buttonVariants()}>{o.emptyCta}</Link>}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={o.avgRating} value={m.average !== null ? fmtNum(m.average) : "—"} hint="/ 5" />
            <StatCard label={o.totalReviews} value={m.total} />
            <StatCard label={o.newReviews} value={m.newLast30} hint={o.last30} />
            <StatCard label={o.responseRate} value={m.responseRate !== null ? `${m.responseRate} %` : "—"} hint={`${m.responded} / ${m.total}`} />
          </div>
          <p className="mt-3 text-xs text-muted">{fmt(o.dataSource, { sources, date: formatDate(lastUpdate, locale) })}</p>
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>{o.ratingHistory}</CardTitle>
              <p className="text-xs text-muted">{o.ratingHistoryHint}</p>
            </CardHeader>
            <CardContent>
              <RatingChart data={m.monthly} labels={{ average: o.average, count: o.count }} />
            </CardContent>
          </Card>
        </>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{o.recommended}</CardTitle></CardHeader>
          <CardContent>
            {recs.length === 0 ? (
              <p className="text-sm text-muted">{o.noRecommendations}</p>
            ) : (
              <ul className="space-y-3">
                {recs.map((r) => (
                  <li key={r} className="flex gap-3 text-sm">
                    <ArrowRight className="mt-0.5 size-4 shrink-0 text-forest/60" aria-hidden />
                    {fmt(o.rec[r], { count: m.pendingNegative })}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{o.recentActivity}</CardTitle></CardHeader>
          <CardContent>
            {!activity?.length ? (
              <p className="text-sm text-muted">{o.noActivity}</p>
            ) : (
              <ul className="divide-y divide-line">
                {activity.map((a) => (
                  <li key={a.id} className="flex justify-between gap-4 py-2.5 text-sm">
                    <span>{d.dash.activity[a.action] ?? a.action}</span>
                    <time className="shrink-0 text-muted" dateTime={a.created_at}>{formatDate(a.created_at, locale)}</time>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
