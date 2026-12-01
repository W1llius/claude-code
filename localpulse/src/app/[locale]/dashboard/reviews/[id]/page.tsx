import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { resolveLocale } from "@/lib/page-locale";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Stars } from "@/components/stars";
import { CopyButton } from "@/components/copy-button";
import { ConfirmButton } from "@/components/confirm-button";
import { GenerateDraftForm, ResponseEditor } from "@/components/forms/review-forms";
import { approveResponse, deleteResponse, deleteReview, markResponsePublished } from "@/actions/reviews";
import { publishToGoogle } from "@/actions/google";
import { formMsgs } from "@/i18n";
import { localePath } from "@/i18n/config";
import { formatDate, isUuid } from "@/lib/utils";
import { isGoogleBusinessEnabled } from "@/lib/env";

export default async function ReviewDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, dict: d } = await resolveLocale(params);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const ctx = await requireBusiness(locale);
  const supabase = await createClient();
  const { data: review } = await supabase.from("reviews").select("*").eq("id", id).eq("business_id", ctx.business.id).maybeSingle();
  if (!review) notFound();
  const { data: responses } = await supabase.from("review_responses").select("*").eq("review_id", id).order("created_at", { ascending: false });
  const r = d.dash.reviews;
  const rv = d.dash.review;
  const msgs = formMsgs(d);
  const canPublishGoogle = isGoogleBusinessEnabled() && review.source === "google" && review.external_id;

  return (
    <>
      <Link href={localePath(locale, "/dashboard/reviews")} className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-forest">
        <ArrowLeft className="size-4" aria-hidden /> {r.title}
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <Card>
            <CardContent>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Stars rating={review.rating} size="size-5" />
                <Badge>{r.statusLabels[review.response_status as keyof typeof r.statusLabels]}</Badge>
              </div>
              <p className="mt-3 text-sm font-medium">{review.author_name ?? "—"}</p>
              <p className="text-xs text-muted">
                {formatDate(review.review_date, locale)} · {d.common.source}: {r.sourceLabels[review.source as "manual"]}
              </p>
              <p className="mt-4 whitespace-pre-wrap leading-7">{review.content || r.noText}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {ctx.business.google_profile_url && (
                  <a href={ctx.business.google_profile_url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <ExternalLink aria-hidden /> {rv.openGoogle}
                  </a>
                )}
                {ctx.canEdit && (
                  <form action={deleteReview}>
                    <input type="hidden" name="id" value={review.id} />
                    <ConfirmButton message={d.common.confirmDelete} variant="ghost" size="sm" className="text-red-700">{r.deleteReview}</ConfirmButton>
                  </form>
                )}
              </div>
            </CardContent>
          </Card>
          {ctx.canEdit && (
            <Card>
              <CardHeader><CardTitle>{rv.generate}</CardTitle></CardHeader>
              <CardContent>
                <GenerateDraftForm msgs={msgs} reviewId={review.id} defaultLanguage={locale} l={{ ...rv, generate: rv.generate }} />
              </CardContent>
            </Card>
          )}
          {ctx.canEdit && (
            <Card>
              <CardHeader><CardTitle>{rv.writeOwn}</CardTitle></CardHeader>
              <CardContent>
                <ResponseEditor msgs={msgs} reviewId={review.id} l={{ draft: rv.draft, save: rv.saveDraft, saving: d.common.saving }} />
              </CardContent>
            </Card>
          )}
        </div>
        <Card className="self-start">
          <CardHeader><CardTitle>{rv.responses}</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <Alert tone="warn">{rv.approvalNote}</Alert>
            {!responses?.length && <p className="text-sm text-muted">{rv.noResponses}</p>}
            {responses?.map((resp) => (
              <div key={resp.id} className="rounded-md border border-line p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone={resp.status === "published" ? "dark" : resp.status === "approved" ? "mint" : "neutral"}>{rv.statusLabels[resp.status as "draft"]}</Badge>
                  <span className="text-muted">{rv.generatedBy[resp.generated_by as "ai"]} · {rv.tones[resp.tone as "professional"]} · {resp.language.toUpperCase()}</span>
                  <span className="text-muted">· {formatDate(resp.created_at, locale)}</span>
                </div>
                {resp.status === "draft" && ctx.canEdit ? (
                  <ResponseEditor msgs={msgs} reviewId={review.id} responseId={resp.id} initial={resp.content} l={{ draft: rv.draft, save: d.common.save, saving: d.common.saving }} />
                ) : (
                  <p className="whitespace-pre-wrap text-sm leading-6">{resp.content}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <CopyButton text={resp.content} label={d.common.copy} copiedLabel={d.common.copied} />
                  {ctx.canEdit && resp.status === "draft" && (
                    <form action={approveResponse}>
                      <input type="hidden" name="responseId" value={resp.id} />
                      <Button size="sm">{rv.approve}</Button>
                    </form>
                  )}
                  {ctx.canEdit && resp.status === "approved" && (
                    <form action={markResponsePublished}>
                      <input type="hidden" name="responseId" value={resp.id} />
                      <Button size="sm" variant="mint">{rv.markPublished}</Button>
                    </form>
                  )}
                  {ctx.canEdit && resp.status === "approved" && canPublishGoogle && (
                    <form action={publishToGoogle}>
                      <input type="hidden" name="responseId" value={resp.id} />
                      <Button size="sm" variant="outline">{rv.publishGoogle}</Button>
                    </form>
                  )}
                  {ctx.canEdit && resp.status !== "published" && (
                    <form action={deleteResponse}>
                      <input type="hidden" name="responseId" value={resp.id} />
                      <ConfirmButton message={d.common.confirmDelete} size="sm" variant="ghost">{d.common.delete}</ConfirmButton>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
