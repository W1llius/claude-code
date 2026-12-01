"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { authorizeBusiness, AuthError } from "@/lib/auth";
import { isGoogleBusinessEnabled } from "@/lib/env";
import { decryptSecret } from "@/lib/crypto";
import { listReviews, publishReply, refreshAccessToken, starToNumber } from "@/lib/google-business";
import { logActivity } from "@/lib/activity";
import { rateLimit } from "@/lib/rate-limit";
import { isUuid } from "@/lib/utils";

async function connection(businessId: string) {
  const { data } = await createAdminClient()
    .from("google_connections")
    .select("google_location_name, refresh_token_encrypted, status")
    .eq("business_id", businessId)
    .maybeSingle();
  if (!data?.refresh_token_encrypted || data.status !== "connected") return null;
  return data;
}

export async function setGoogleLocation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    if (!isGoogleBusinessEnabled()) return fail("google_disabled");
    const ctx = await authorizeBusiness({ edit: true });
    if (ctx.role !== "owner") throw new AuthError("forbidden");
    const parsed = z.string().regex(/^accounts\/\d+\/locations\/\d+$/).safeParse(String(formData.get("locationName") ?? "").trim());
    if (!parsed.success) return fail("invalid", { locationName: "invalid" });
    const { error } = await createAdminClient().from("google_connections").update({ google_location_name: parsed.data }).eq("business_id", ctx.business.id);
    if (error) return fail("server_error");
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function syncGoogleReviews(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  try {
    if (!isGoogleBusinessEnabled()) return fail("google_disabled");
    const ctx = await authorizeBusiness({ edit: true });
    if (!(await rateLimit("gbp-sync", ctx.business.id, 6, 3600))) return fail("rate_limited");
    const conn = await connection(ctx.business.id);
    if (!conn?.google_location_name) return fail("google_disabled");
    const token = await refreshAccessToken(decryptSecret(conn.refresh_token_encrypted!));
    const reviews = await listReviews(token, conn.google_location_name);
    const rows = reviews
      .map((r) => ({ r, rating: starToNumber(r.starRating) }))
      .filter((x) => x.rating !== null)
      .map(({ r, rating }) => ({
        business_id: ctx.business.id,
        source: "google",
        external_id: r.reviewId,
        author_name: r.reviewer?.displayName?.slice(0, 120) ?? null,
        rating: rating!,
        content: r.comment?.slice(0, 5000) ?? null,
        review_date: (r.createTime ?? new Date().toISOString()).slice(0, 10),
        created_by: ctx.user.id,
      }));
    const supabase = await createClient();
    const { data, error } = await supabase.from("reviews").upsert(rows, { onConflict: "business_id,source,external_id", ignoreDuplicates: true }).select("id");
    if (error) return fail("server_error");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "reviews.imported", metadata: { source: "google", imported: data?.length ?? 0 } });
    revalidatePath("/[locale]/dashboard", "layout");
    return ok("imported", { imported: data?.length ?? 0, skipped: rows.length - (data?.length ?? 0) });
  } catch (e) {
    if (e instanceof Error && /Google/.test(e.message)) return fail("server_error");
    return handleActionError(e);
  }
}

/** Publishes an already-approved reply through the official API. */
export async function publishToGoogle(formData: FormData): Promise<void> {
  if (!isGoogleBusinessEnabled()) return;
  const ctx = await authorizeBusiness({ edit: true });
  const id = formData.get("responseId");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  const { data: resp } = await supabase
    .from("review_responses")
    .select("id, content, status, approved_at, review_id, reviews(source, external_id)")
    .eq("id", id)
    .eq("business_id", ctx.business.id)
    .maybeSingle();
  const review = (resp as any)?.reviews as { source: string; external_id: string | null } | undefined;
  if (!resp || resp.status !== "approved" || !resp.approved_at || review?.source !== "google" || !review.external_id) return;
  const conn = await connection(ctx.business.id);
  if (!conn?.google_location_name) return;
  const token = await refreshAccessToken(decryptSecret(conn.refresh_token_encrypted!));
  await publishReply(token, conn.google_location_name, review.external_id, resp.content);
  await supabase.from("review_responses").update({ status: "published", published_at: new Date().toISOString() }).eq("id", resp.id);
  await supabase.from("reviews").update({ response_status: "responded" }).eq("id", resp.review_id);
  await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "response.published", entityType: "review", entityId: resp.review_id, metadata: { via: "google_api" } });
  revalidatePath("/[locale]/dashboard", "layout");
}
