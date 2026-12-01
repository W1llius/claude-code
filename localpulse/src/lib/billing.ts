import "server-only";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { paymentsBlockedReason, isServiceRoleConfigured } from "@/lib/env";
import { priceIdFor, type PlanId } from "@/lib/plans";
import { siteConfig } from "@/config/site";
import { localePath, type Locale } from "@/i18n/config";

export class BillingError extends Error {
  constructor(public code: "payments_not_configured" | "payments_live_blocked" | "stripe_error" | "not_configured") {
    super(code);
  }
}

function assertPaymentsAllowed() {
  const blocked = paymentsBlockedReason();
  if (blocked === "not_configured") throw new BillingError("payments_not_configured");
  if (blocked === "live_not_enabled") throw new BillingError("payments_live_blocked");
  if (!isServiceRoleConfigured()) throw new BillingError("not_configured");
}

async function ensureCustomer(business: { id: string; name: string; stripe_customer_id: string | null }, email: string): Promise<string> {
  if (business.stripe_customer_id) return business.stripe_customer_id;
  const stripe = getStripe();
  const customer = await stripe.customers.create(
    { email, name: business.name, metadata: { business_id: business.id } },
    { idempotencyKey: `customer-${business.id}` },
  );
  const { error } = await createAdminClient().from("businesses").update({ stripe_customer_id: customer.id }).eq("id", business.id);
  if (error) throw new BillingError("stripe_error");
  return customer.id;
}

export async function createCheckoutUrl(opts: {
  business: { id: string; name: string; stripe_customer_id: string | null };
  email: string;
  plan: PlanId;
  locale: Locale;
}): Promise<string> {
  assertPaymentsAllowed();
  const price = priceIdFor(opts.plan);
  if (!price) throw new BillingError("payments_not_configured");
  try {
    const customer = await ensureCustomer(opts.business, opts.email);
    const base = `${siteConfig.url}${localePath(opts.locale, "/dashboard/subscription")}`;
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: opts.business.id,
      line_items: [{ price, quantity: 1 }],
      success_url: `${base}?checkout=success`,
      cancel_url: `${base}?checkout=cancelled`,
      locale: opts.locale === "lt" ? "lt" : "en",
      billing_address_collection: "required",
      tax_id_collection: { enabled: true },
      customer_update: { name: "auto", address: "auto" },
      metadata: { business_id: opts.business.id, plan: opts.plan },
      subscription_data: { metadata: { business_id: opts.business.id, plan: opts.plan } },
    });
    if (!session.url) throw new BillingError("stripe_error");
    return session.url;
  } catch (e) {
    if (e instanceof BillingError) throw e;
    console.error("[billing] checkout failed", (e as Error).message);
    throw new BillingError("stripe_error");
  }
}

export async function createPortalUrl(opts: { business: { id: string; name: string; stripe_customer_id: string | null }; email: string; locale: Locale }) {
  assertPaymentsAllowed();
  try {
    const customer = await ensureCustomer(opts.business, opts.email);
    const session = await getStripe().billingPortal.sessions.create({
      customer,
      return_url: `${siteConfig.url}${localePath(opts.locale, "/dashboard/subscription")}`,
      locale: opts.locale === "lt" ? "lt" : "en",
    });
    return session.url;
  } catch (e) {
    if (e instanceof BillingError) throw e;
    console.error("[billing] portal failed", (e as Error).message);
    throw new BillingError("stripe_error");
  }
}

/** Cancels every active Stripe subscription of a business immediately (used on deletion). */
export async function cancelBusinessSubscriptions(stripeCustomerId: string | null) {
  if (!stripeCustomerId || !process.env.STRIPE_SECRET_KEY) return;
  const stripe = getStripe();
  const subs = await stripe.subscriptions.list({ customer: stripeCustomerId, status: "all", limit: 20 });
  for (const s of subs.data) {
    if (["active", "trialing", "past_due", "unpaid", "incomplete"].includes(s.status)) await stripe.subscriptions.cancel(s.id);
  }
}
