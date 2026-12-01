"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { authorizeBusiness } from "@/lib/auth";
import { competitorSchema, fieldErrors, formToObject } from "@/lib/validation";
import { hasCompetitorAnalysis } from "@/lib/plans";
import { logActivity } from "@/lib/activity";
import { isUuid } from "@/lib/utils";

export async function addCompetitor(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    if (!hasCompetitorAnalysis(ctx.tier)) return fail("plan_required");
    const parsed = competitorSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const v = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase.from("competitors").insert({
      business_id: ctx.business.id,
      name: v.name,
      google_profile_url: v.googleProfileUrl,
      rating: v.rating,
      review_count: v.reviewCount,
      observed_on: v.observedOn,
      notes: v.notes,
      created_by: ctx.user.id,
    });
    if (error) return fail("server_error");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "competitor.added" });
    revalidatePath("/[locale]/dashboard/competitors", "page");
    return ok("created");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function deleteCompetitor(formData: FormData): Promise<void> {
  const ctx = await authorizeBusiness({ edit: true });
  const id = formData.get("id");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("competitors").delete().eq("id", id).eq("business_id", ctx.business.id);
  revalidatePath("/[locale]/dashboard/competitors", "page");
}
