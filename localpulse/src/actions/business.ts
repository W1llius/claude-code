"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { businessSchema, fieldErrors, formToObject, HEALTHCARE_CATEGORIES, locationSchema } from "@/lib/validation";
import { AuthError, authorizeBusiness, BUSINESS_COOKIE, getBusinessContext, getRequestLocale, getSessionUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { isPlanId, locationLimitFor } from "@/lib/plans";
import { isSupabaseConfigured } from "@/lib/env";
import { logActivity } from "@/lib/activity";
import { createCheckoutUrl, cancelBusinessSubscriptions } from "@/lib/billing";
import { localePath } from "@/i18n/config";
import { isUuid } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";

async function setBusinessCookie(id: string) {
  (await cookies()).set(BUSINESS_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

export async function createBusiness(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    if (!isSupabaseConfigured()) return fail("not_configured");
    const user = await getSessionUser();
    if (!user) return fail("unauthenticated");
    const raw = formToObject(formData);
    const parsed = businessSchema.safeParse(raw);
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    if (!(await rateLimit("create-business", user.id, 10, 3600))) return fail("rate_limited");
    const v = parsed.data;
    const supabase = await createClient();
    const { data: business, error } = await supabase
      .from("businesses")
      .insert({
        name: v.name,
        category: v.category,
        city: v.city,
        website: v.website,
        contact_email: v.contactEmail,
        google_profile_url: v.googleProfileUrl,
        google_review_url: v.googleReviewUrl,
        is_healthcare: HEALTHCARE_CATEGORIES.has(v.category),
        onboarding_completed: true,
        created_by: user.id,
      })
      .select("*")
      .single();
    if (error || !business) return fail("server_error");
    await supabase.from("business_locations").insert({
      business_id: business.id,
      name: v.name,
      city: v.city,
      google_profile_url: v.googleProfileUrl,
      google_review_url: v.googleReviewUrl,
      is_primary: true,
    });
    await setBusinessCookie(business.id);
    await logActivity({ actorId: user.id, businessId: business.id, action: "business.created", entityType: "business", entityId: business.id });

    const locale = await getRequestLocale();
    const plan = raw.plan;
    if (isPlanId(plan)) {
      let url: string | null = null;
      try {
        url = await createCheckoutUrl({ business, email: user.email!, plan, locale });
      } catch {
        // Payments unavailable: onboarding still completes; the subscription page explains why.
      }
      redirect(url ?? `${localePath(locale, "/dashboard/subscription")}?plan=${plan}`);
    }
    redirect(localePath(locale, "/dashboard"));
  } catch (e) {
    return handleActionError(e);
  }
}

export async function updateBusiness(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    const raw = formToObject(formData);
    const parsed = businessSchema.safeParse(raw);
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const v = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase
      .from("businesses")
      .update({
        name: v.name,
        category: v.category,
        city: v.city,
        website: v.website,
        contact_email: v.contactEmail,
        google_profile_url: v.googleProfileUrl,
        google_review_url: v.googleReviewUrl,
        is_healthcare: raw.isHealthcare === "on" || HEALTHCARE_CATEGORIES.has(v.category),
      })
      .eq("id", ctx.business.id);
    if (error) return fail("server_error");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "business.updated", entityType: "business", entityId: ctx.business.id });
    revalidatePath("/", "layout");
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function addLocation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    const parsed = locationSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const supabase = await createClient();
    const { count } = await supabase.from("business_locations").select("id", { count: "exact", head: true }).eq("business_id", ctx.business.id);
    if ((count ?? 0) >= locationLimitFor(ctx.tier)) return fail("location_limit");
    const v = parsed.data;
    const { error } = await supabase.from("business_locations").insert({
      business_id: ctx.business.id,
      name: v.name,
      address: v.address,
      city: v.city,
      google_profile_url: v.googleProfileUrl,
      google_review_url: v.googleReviewUrl,
      is_primary: (count ?? 0) === 0,
    });
    if (error) return fail("server_error");
    revalidatePath("/", "layout");
    return ok("created");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function deleteLocation(formData: FormData): Promise<void> {
  const ctx = await authorizeBusiness({ edit: true });
  const id = formData.get("id");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("business_locations").delete().eq("id", id).eq("business_id", ctx.business.id).eq("is_primary", false);
  revalidatePath("/", "layout");
}

export async function switchBusiness(formData: FormData): Promise<void> {
  const id = formData.get("businessId");
  const locale = await getRequestLocale();
  const ctx = await getBusinessContext();
  if (ctx && isUuid(id) && ctx.businesses.some((b) => b.id === id)) await setBusinessCookie(id);
  redirect(localePath(locale, "/dashboard"));
}

export async function deleteBusiness(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    if (ctx.role !== "owner") throw new AuthError("forbidden");
    const locale = await getRequestLocale();
    const word = z.string().parse(formData.get("confirm") ?? "");
    if (word.trim() !== (locale === "lt" ? "IŠTRINTI" : "DELETE")) return fail("confirm_mismatch", { confirm: "confirm_mismatch" });
    await cancelBusinessSubscriptions(ctx.business.stripe_customer_id);
    const supabase = await createClient();
    await logActivity({ actorId: ctx.user.id, businessId: null, action: "business.deleted", entityType: "business", entityId: ctx.business.id });
    // Google tokens are removed by FK cascade; use the service role for the delete
    // only after the ownership check above, so cascades are not blocked by RLS.
    const client = process.env.SUPABASE_SERVICE_ROLE_KEY ? createAdminClient() : supabase;
    const { error } = await client.from("businesses").delete().eq("id", ctx.business.id);
    if (error) return fail("server_error");
    (await cookies()).delete(BUSINESS_COOKIE);
    redirect(localePath(locale, "/onboarding"));
  } catch (e) {
    return handleActionError(e);
  }
}
