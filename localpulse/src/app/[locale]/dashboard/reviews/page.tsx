import Link from "next/link";
import { Inbox } from "lucide-react";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyState } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Label } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Stars } from "@/components/stars";
import { AddReviewForm, CsvImportForm } from "@/components/forms/review-forms";
import { formMsgs } from "@/i18n";
import { localePath } from "@/i18n/config";
import { formatDate } from "@/lib/utils";
import { isGoogleBusinessEnabled } from "@/lib/env";

const PAGE_SIZE = 50;
type SP = { rating?: string; from?: string; to?: string; status?: string; q?: string; page?: string };
const STATUS_TONE = { pending: "warn", drafted: "neutral", approved: "mint", responded: "dark" } as const;

export default async function ReviewsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const ctx = await requireBusiness(locale);
  const sp = await searchParams;
  const r = d.dash.reviews;
  const supabase = await createClient();
  const page = Math.max(1, Number(sp.page) || 1);

  let query = supabase
    .from("reviews")
    .select("id, rating, content, author_name, review_date, response_status, source", { count: "exact" })
    .eq("business_id", ctx.business.id);
  const rating = Number(sp.rating);
  if (Number.isInteger(rating) && rating >= 1 && rating <= 5) query = query.eq("rating", rating);
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) query = query.gte("review_date", sp.from);
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) query = query.lte("review_date", sp.to);
  if (sp.status && ["pending", "drafted", "approved", "responded"].includes(sp.status)) query = query.eq("response_status", sp.status);
  const q = (sp.q ?? "").trim().slice(0, 100);
  if (q) {
    const safe = q.replace(/[%_\\,()]/g, " ");
    query = query.or(`content.ilike.%${safe}%,author_name.ilike.%${safe}%`);
  }
  const { data: reviews, count } = await query
    .order("review_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const { count: totalAll } = await supabase.from("reviews").select("id", { count: "exact", head: true }).eq("business_id", ctx.business.id);
  const { data: locations } = await supabase.from("business_locations").select("id, name").eq("business_id", ctx.business.id);
  const filtered = Boolean(sp.rating || sp.from || sp.to || sp.status || q);
  const msgs = formMsgs(d);
  const base = localePath(locale, "/dashboard/reviews");
  const pages = Math.ceil((count ?? 0) / PAGE_SIZE);
  const qs = (n: number) => {
    const u = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]);
    u.set("page", String(n));
    return `${base}?${u}`;
  };

  return (
    <>
      <PageHeader title={r.title} subtitle={r.subtitle} />
      {ctx.canEdit && (
        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>{r.add}</CardTitle></CardHeader>
            <CardContent>
              <AddReviewForm msgs={msgs} locations={locations ?? []} l={{ author: r.author, rating: r.rating, date: r.date, text: r.text, location: r.location, submit: d.common.add, optional: d.common.optional, saving: d.common.saving }} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{r.importCsv}</CardTitle></CardHeader>
            <CardContent>
              <CsvImportForm msgs={msgs} l={{ help: r.csvHelp, placeholder: r.csvPlaceholder, submit: r.importCsv, result: r.csvResult, saving: d.common.saving }} />
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="mb-6">
        <CardHeader><CardTitle>{r.googleTitle}</CardTitle></CardHeader>
        <CardContent>
          {isGoogleBusinessEnabled() ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted">{r.googleEnabled}</p>
              {ctx.role === "owner" && (
                <form action="/api/google/oauth/start" method="post">
                  <Button type="submit" variant="outline">{r.googleConnect}</Button>
                </form>
              )}
            </div>
          ) : (
            <Alert>{r.googleDisabled}</Alert>
          )}
        </CardContent>
      </Card>

      <form method="get" action={base} className="mb-4 grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,1fr)_2fr_auto]">
        <div>
          <Label htmlFor="f-rating">{r.filters.rating}</Label>
          <Select id="f-rating" name="rating" defaultValue={sp.rating ?? ""}>
            <option value="">{d.common.all}</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="f-status">{r.filters.status}</Label>
          <Select id="f-status" name="status" defaultValue={sp.status ?? ""}>
            <option value="">{d.common.all}</option>
            {Object.entries(r.statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="f-from">{r.filters.from}</Label>
          <Input id="f-from" type="date" name="from" defaultValue={sp.from} />
        </div>
        <div>
          <Label htmlFor="f-to">{r.filters.to}</Label>
          <Input id="f-to" type="date" name="to" defaultValue={sp.to} />
        </div>
        <div>
          <Label htmlFor="f-q">{r.filters.search}</Label>
          <Input id="f-q" name="q" defaultValue={q} maxLength={100} />
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit">{d.common.filter}</Button>
          {filtered && <Link href={base} className={buttonVariants({ variant: "ghost" })}>{d.common.reset}</Link>}
        </div>
      </form>

      {!reviews?.length ? (
        <EmptyState icon={<Inbox className="size-5" />} title={(totalAll ?? 0) === 0 ? r.empty : r.noResults} />
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-white">
          {reviews.map((rev) => (
            <li key={rev.id}>
              <Link href={`${base}/${rev.id}`} className="flex flex-col gap-2 p-4 transition-colors hover:bg-surface sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <Stars rating={rev.rating} />
                    <span className="text-sm font-medium">{rev.author_name ?? "—"}</span>
                    <time className="text-xs text-muted" dateTime={rev.review_date}>{formatDate(rev.review_date, locale)}</time>
                    <span className="text-xs text-muted">· {r.sourceLabels[rev.source as "manual"]}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm text-forest/80">{rev.content || r.noText}</p>
                </div>
                <Badge tone={STATUS_TONE[rev.response_status as keyof typeof STATUS_TONE]} className="shrink-0 self-start">
                  {r.statusLabels[rev.response_status as keyof typeof r.statusLabels]}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav className="mt-4 flex justify-center gap-2" aria-label="Pagination">
          {page > 1 && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={qs(page - 1)}>←</Link>}
          <span className="px-2 py-1.5 text-sm text-muted">{page} / {pages}</span>
          {page < pages && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={qs(page + 1)}>→</Link>}
        </nav>
      )}
    </>
  );
}
