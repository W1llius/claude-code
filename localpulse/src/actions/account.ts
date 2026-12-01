"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { AuthError, BUSINESS_COOKIE, getRequestLocale, getSessionUser } from "@/lib/auth";
import { fieldErrors, formToObject, ticketSchema } from "@/lib/validation";
import { isServiceRoleConfigured } from "@/lib/env";
import { cancelBusinessSubscriptions } from "@/lib/billing";
import { rateLimit } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";
import { adminNotificationEmail, sendEmail } from "@/lib/email";
import { authorizeBusiness } from "@/lib/auth";
import { localePath } from "@/i18n/config";
import { revalidatePath } from "next/cache";

const profileSchema = z.object({ fullName: z.string().trim().min(2).max(120), locale: z.enum(["lt", "en"]) });

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await getSessionUser();
    if (!user) throw new AuthError("unauthenticated");
    const parsed = profileSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const supabase = await createClient();
    const { error } = await supabase.from("profiles").update({ full_name: parsed.data.fullName, locale: parsed.data.locale }).eq("id", user.id);
    if (error) return fail("server_error");
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

/**
 * Secure account deletion: cancels subscriptions and deletes every business the
 * user solely owns (cascading all tenant data), then deletes the auth user
 * (cascading the profile and memberships).
 */
export async function deleteAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const user = await getSessionUser();
    if (!user) throw new AuthError("unauthenticated");
    if (!isServiceRoleConfigured()) return fail("not_configured");
    const locale = await getRequestLocale();
    if (String(formData.get("confirm") ?? "").trim() !== (locale === "lt" ? "IŠTRINTI" : "DELETE")) return fail("confirm_mismatch", { confirm: "confirm_mismatch" });
    if (!(await rateLimit("delete-account", user.id, 3, 3600))) return fail("rate_limited");
    const admin = createAdminClient();
    const { data: owned } = await admin.from("business_members").select("business_id").eq("user_id", user.id).eq("role", "owner");
    for (const { business_id } of owned ?? []) {
      const { count } = await admin.from("business_members").select("user_id", { count: "exact", head: true }).eq("business_id", business_id).eq("role", "owner");
      if ((count ?? 0) > 1) continue; // co-owned businesses stay with the other owner
      const { data: biz } = await admin.from("businesses").select("stripe_customer_id").eq("id", business_id).maybeSingle();
      await cancelBusinessSubscriptions(biz?.stripe_customer_id ?? null);
      await admin.from("businesses").delete().eq("id", business_id);
    }
    await admin.from("activity_logs").insert({ actor_id: null, action: "account.deleted", metadata: { businesses_deleted: owned?.length ?? 0 } });
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return fail("server_error");
    const supabase = await createClient();
    await supabase.auth.signOut();
    (await cookies()).delete(BUSINESS_COOKIE);
    redirect(localePath(locale, "/"));
  } catch (e) {
    return handleActionError(e);
  }
}

export async function createTicket(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness();
    const parsed = ticketSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    if (!(await rateLimit("ticket", ctx.user.id, 10, 3600))) return fail("rate_limited");
    const supabase = await createClient();
    const priority = ctx.tier === "pro" && parsed.data.priority === "normal" ? "high" : parsed.data.priority;
    const { error } = await supabase.from("support_tickets").insert({
      business_id: ctx.business.id,
      user_id: ctx.user.id,
      email: ctx.user.email,
      name: ctx.profile.full_name,
      subject: parsed.data.subject,
      message: parsed.data.message,
      priority,
      source: "app",
    });
    if (error) return fail("server_error");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "ticket.created" });
    const adminEmail = adminNotificationEmail();
    if (adminEmail) {
      await sendEmail({
        to: adminEmail,
        subject: `[${priority}] Support: ${parsed.data.subject}`,
        title: parsed.data.subject,
        paragraphs: [`${ctx.business.name} — ${ctx.user.email}`, parsed.data.message],
        replyTo: ctx.user.email ?? undefined,
      });
    }
    revalidatePath("/[locale]/dashboard/support", "page");
    return ok("ticket_created");
  } catch (e) {
    return handleActionError(e);
  }
}
