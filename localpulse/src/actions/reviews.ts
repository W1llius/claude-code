"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { authorizeBusiness, getRequestLocale } from "@/lib/auth";
import { aiFreeformSchema, aiReplyRequestSchema, fieldErrors, formToObject, responseSchema, reviewSchema } from "@/lib/validation";
import { csvFingerprint, parseReviewCsv } from "@/lib/csv";
import { rateLimit } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";
import { consumeAiDraft, refundAiDraft } from "@/lib/ai/usage";
import { AiError, generateReviewReply } from "@/lib/ai/reply";
import { reviewDraftWarnings } from "@/lib/ai/prompt";
import { isAiConfigured } from "@/lib/env";
import { isUuid } from "@/lib/utils";
import { localePath } from "@/i18n/config";
import type { BusinessContext } from "@/lib/auth";

function revalidateReviews() {
  revalidatePath("/[locale]/dashboard", "layout");
}

export async function addReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    const parsed = reviewSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const v = parsed.data;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reviews")
      .insert({
        business_id: ctx.business.id,
        location_id: v.locationId,
        source: "manual",
        author_name: v.authorName,
        rating: v.rating,
        content: v.content,
        review_date: v.reviewDate,
        created_by: ctx.user.id,
      })
      .select("id")
      .single();
    if (error) return fail("server_error");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "review.created", entityType: "review", entityId: data.id });
    revalidateReviews();
    return ok("created");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function importCsv(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    if (!(await rateLimit("csv", ctx.user.id, 20, 3600))) return fail("rate_limited");
    let text = String(formData.get("csv") ?? "");
    const file = formData.get("file");
    if (file instanceof File && file.size > 0) {
      if (file.size > 1_000_000) return fail("too_long");
      text = await file.text();
    }
    if (text.length > 1_000_000) return fail("too_long");
    const { rows, errors } = parseReviewCsv(text);
    if (rows.length === 0) return fail(errors[0]?.reason === "missing_columns" ? "csv_missing_columns" : "csv_empty");
    const supabase = await createClient();
    const payload = rows.map((r) => ({
      business_id: ctx.business.id,
      source: "csv",
      // Deterministic id so re-importing the same file does not duplicate rows.
      external_id: r.externalId ?? csvFingerprint(r),
      author_name: r.authorName,
      rating: r.rating,
      content: r.content,
      review_date: r.reviewDate,
      created_by: ctx.user.id,
    }));
    const { data, error } = await supabase
      .from("reviews")
      .upsert(payload, { onConflict: "business_id,source,external_id", ignoreDuplicates: true })
      .select("id");
    if (error) return fail("server_error");
    const imported = data?.length ?? 0;
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "reviews.imported", metadata: { imported, skipped: errors.length } });
    revalidateReviews();
    return ok("imported", { imported, skipped: errors.length + (rows.length - imported) });
  } catch (e) {
    return handleActionError(e);
  }
}

export async function deleteReview(formData: FormData): Promise<void> {
  const ctx = await authorizeBusiness({ edit: true });
  const id = formData.get("id");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("reviews").delete().eq("id", id).eq("business_id", ctx.business.id);
  await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "review.deleted", entityType: "review", entityId: id });
  revalidateReviews();
  redirect(localePath(await getRequestLocale(), "/dashboard/reviews"));
}

async function loadReview(ctx: BusinessContext, reviewId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, rating, content, author_name, response_status, source, external_id")
    .eq("id", reviewId)
    .eq("business_id", ctx.business.id)
    .maybeSingle();
  return data;
}

async function setReviewStatus(reviewId: string, businessId: string, status: string) {
  const supabase = await createClient();
  await supabase.from("reviews").update({ response_status: status }).eq("id", reviewId).eq("business_id", businessId);
}

async function runAi(ctx: BusinessContext, input: { rating: number; text: string | null; author: string | null; tone: any; language: "lt" | "en"; instructions: string | null }) {
  if (!isAiConfigured()) return { error: "ai_not_configured" as const };
  if (!(await rateLimit("ai", ctx.user.id, 20, 60))) return { error: "rate_limited" as const };
  const usage = await consumeAiDraft(ctx.business.id, ctx.tier);
  if (!usage) return { error: "not_configured" as const };
  if (!usage.allowed) return { error: "ai_limit" as const };
  try {
    const text = await generateReviewReply({
      businessName: ctx.business.name,
      category: ctx.business.category,
      isHealthcare: ctx.business.is_healthcare,
      reviewerName: input.author,
      rating: input.rating,
      reviewText: input.text,
      tone: input.tone,
      language: input.language,
      instructions: input.instructions,
    });
    return { text, usage, warnings: reviewDraftWarnings(text, ctx.business.is_healthcare) };
  } catch (e) {
    await refundAiDraft(ctx.business.id);
    if (e instanceof AiError) {
      if (e.code === "refused") return { error: "ai_refused" as const };
      if (e.code === "rate_limited") return { error: "rate_limited" as const };
      if (e.code === "not_configured") return { error: "ai_not_configured" as const };
    }
    return { error: "ai_failed" as const };
  }
}

/** Generates an AI draft for a stored review and saves it as an unapproved draft. */
export async function generateDraft(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    const parsed = aiReplyRequestSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const review = await loadReview(ctx, parsed.data.reviewId);
    if (!review) return fail("not_found");
    const result = await runAi(ctx, {
      rating: review.rating,
      text: review.content,
      author: review.author_name,
      tone: parsed.data.tone,
      language: parsed.data.language,
      instructions: parsed.data.instructions,
    });
    if ("error" in result) return fail(result.error);
    const supabase = await createClient();
    const { error } = await supabase.from("review_responses").insert({
      review_id: review.id,
      business_id: ctx.business.id,
      content: result.text,
      tone: parsed.data.tone,
      language: parsed.data.language,
      status: "draft",
      generated_by: "ai",
      created_by: ctx.user.id,
    });
    if (error) return fail("server_error");
    if (review.response_status === "pending") await setReviewStatus(review.id, ctx.business.id, "drafted");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "response.ai_generated", entityType: "review", entityId: review.id });
    revalidateReviews();
    return ok("generated", { warnings: result.warnings, used: result.usage.used, limit: result.usage.limit });
  } catch (e) {
    return handleActionError(e);
  }
}

/** AI assistant: draft for pasted text. Nothing is stored except the usage counter. */
export async function generateFreeformDraft(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    const parsed = aiFreeformSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const v = parsed.data;
    const result = await runAi(ctx, { rating: v.rating, text: v.reviewText, author: null, tone: v.tone, language: v.language, instructions: v.instructions });
    if ("error" in result) return fail(result.error);
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "response.ai_generated" });
    return ok("generated", { text: result.text, warnings: result.warnings, used: result.usage.used, limit: result.usage.limit });
  } catch (e) {
    return handleActionError(e);
  }
}

export async function saveResponse(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    const raw = formToObject(formData);
    const parsed = responseSchema.safeParse(raw);
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const review = await loadReview(ctx, parsed.data.reviewId);
    if (!review) return fail("not_found");
    const supabase = await createClient();
    if (isUuid(raw.responseId)) {
      // Editing resets approval: the edited text must be approved again.
      const { error } = await supabase
        .from("review_responses")
        .update({ content: parsed.data.content, status: "draft", approved_at: null, approved_by: null })
        .eq("id", raw.responseId)
        .eq("business_id", ctx.business.id)
        .neq("status", "published");
      if (error) return fail("server_error");
    } else {
      const { error } = await supabase.from("review_responses").insert({
        review_id: review.id,
        business_id: ctx.business.id,
        content: parsed.data.content,
        tone: parsed.data.tone,
        language: parsed.data.language,
        status: "draft",
        generated_by: "human",
        created_by: ctx.user.id,
      });
      if (error) return fail("server_error");
    }
    if (review.response_status === "pending" || review.response_status === "approved") await setReviewStatus(review.id, ctx.business.id, "drafted");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "response.saved", entityType: "review", entityId: review.id });
    revalidateReviews();
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

async function responseAction(formData: FormData, kind: "approve" | "publish" | "delete") {
  const ctx = await authorizeBusiness({ edit: true });
  const id = formData.get("responseId");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  const { data: resp } = await supabase
    .from("review_responses")
    .select("id, review_id, status, approved_at")
    .eq("id", id)
    .eq("business_id", ctx.business.id)
    .maybeSingle();
  if (!resp) return;
  if (kind === "approve" && resp.status === "draft") {
    await supabase.from("review_responses").update({ status: "approved", approved_at: new Date().toISOString(), approved_by: ctx.user.id }).eq("id", id);
    await setReviewStatus(resp.review_id, ctx.business.id, "approved");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "response.approved", entityType: "review", entityId: resp.review_id });
  }
  if (kind === "publish" && resp.status === "approved" && resp.approved_at) {
    await supabase.from("review_responses").update({ status: "published", published_at: new Date().toISOString() }).eq("id", id);
    await setReviewStatus(resp.review_id, ctx.business.id, "responded");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "response.published", entityType: "review", entityId: resp.review_id });
  }
  if (kind === "delete" && resp.status !== "published") {
    await supabase.from("review_responses").delete().eq("id", id);
  }
  revalidateReviews();
}

export async function approveResponse(formData: FormData) {
  await responseAction(formData, "approve");
}
export async function markResponsePublished(formData: FormData) {
  await responseAction(formData, "publish");
}
export async function deleteResponse(formData: FormData) {
  await responseAction(formData, "delete");
}
