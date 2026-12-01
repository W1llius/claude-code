import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlanId, planForPriceId } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function businessIdFor(sub: Stripe.Subscription, admin: ReturnType<typeof createAdminClient>): Promise<string | null> {
  const fromMeta = sub.metadata?.business_id;
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const { data } = await admin.from("businesses").select("id").eq("stripe_customer_id", customerId).maybeSingle();
  // Trust the customer mapping (set server-side) over metadata; metadata must match if both exist.
  if (data?.id) return fromMeta && fromMeta !== data.id ? null : data.id;
  return null;
}

function periodEnd(sub: Stripe.Subscription): string | null {
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  const item = sub.items?.data?.[0] as unknown as { current_period_end?: number } | undefined;
  const ts = item?.current_period_end ?? legacy;
  return ts ? new Date(ts * 1000).toISOString() : null;
}

async function syncSubscription(sub: Stripe.Subscription) {
  const admin = createAdminClient();
  const businessId = await businessIdFor(sub, admin);
  if (!businessId) {
    console.warn("[stripe] subscription without known business", sub.id);
    return;
  }
  const priceId = sub.items?.data?.[0]?.price?.id ?? null;
  const plan = planForPriceId(priceId) ?? (isPlanId(sub.metadata?.plan) ? sub.metadata.plan : null);
  if (!plan) {
    console.warn("[stripe] unknown price", priceId);
    return;
  }
  const { error } = await admin.from("subscriptions").upsert(
    {
      business_id: businessId,
      stripe_subscription_id: sub.id,
      stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
      stripe_price_id: priceId,
      plan,
      status: sub.status,
      current_period_end: periodEnd(sub),
      cancel_at_period_end: sub.cancel_at_period_end,
    },
    { onConflict: "stripe_subscription_id" },
  );
  if (error) throw new Error(`subscription upsert failed: ${error.message}`);
  await admin.from("activity_logs").insert({
    business_id: businessId,
    action: "subscription.synced",
    entity_type: "subscription",
    entity_id: sub.id,
    metadata: { status: sub.status, plan },
  });
}

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing signature" }, { status: 400 });

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  const admin = createAdminClient();
  // Idempotency: skip events we've already processed.
  const { data: seen } = await admin.from("stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seen) return NextResponse.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.subscription) {
          const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
          await syncSubscription(await getStripe().subscriptions.retrieve(subId));
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
      case "customer.subscription.paused":
      case "customer.subscription.resumed":
        await syncSubscription(event.data.object as Stripe.Subscription);
        break;
      case "invoice.payment_failed":
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice & { subscription?: string | { id: string } | null };
        const raw = invoice.subscription ?? (invoice as any).parent?.subscription_details?.subscription;
        const subId = typeof raw === "string" ? raw : raw?.id;
        if (subId) await syncSubscription(await getStripe().subscriptions.retrieve(subId));
        break;
      }
      default:
        break;
    }
  } catch (e) {
    console.error("[stripe] webhook handling failed", event.type, (e as Error).message);
    return NextResponse.json({ error: "handler failed" }, { status: 500 }); // Stripe will retry
  }

  await admin.from("stripe_events").insert({ id: event.id, type: event.type });
  return NextResponse.json({ received: true });
}
