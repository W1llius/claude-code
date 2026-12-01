"use server";

import { redirect } from "next/navigation";
import { fail, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { authorizeBusiness, AuthError, getRequestLocale } from "@/lib/auth";
import { createCheckoutUrl, createPortalUrl } from "@/lib/billing";
import { isPlanId } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";

export async function startCheckout(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let url: string;
  try {
    const ctx = await authorizeBusiness({ edit: true });
    if (ctx.role !== "owner") throw new AuthError("forbidden");
    const plan = formData.get("plan");
    if (!isPlanId(plan)) return fail("invalid");
    if (!(await rateLimit("checkout", ctx.user.id, 10, 600))) return fail("rate_limited");
    const locale = await getRequestLocale();
    // Existing subscribers change plans in the portal (proration handled by Stripe).
    url =
      ctx.tier !== "none"
        ? await createPortalUrl({ business: ctx.business, email: ctx.user.email!, locale })
        : await createCheckoutUrl({ business: ctx.business, email: ctx.user.email!, plan, locale });
  } catch (e) {
    return handleActionError(e);
  }
  redirect(url);
}

export async function openPortal(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  let url: string;
  try {
    const ctx = await authorizeBusiness({ edit: true });
    if (ctx.role !== "owner") throw new AuthError("forbidden");
    if (!(await rateLimit("portal", ctx.user.id, 20, 600))) return fail("rate_limited");
    url = await createPortalUrl({ business: ctx.business, email: ctx.user.email!, locale: await getRequestLocale() });
  } catch (e) {
    return handleActionError(e);
  }
  redirect(url);
}
