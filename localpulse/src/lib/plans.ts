export type PlanId = "starter" | "growth" | "pro";
export type PlanTier = PlanId | "none";

export interface Plan {
  id: PlanId;
  priceCents: number;
  locations: number;
  aiDraftsPerMonth: number;
  competitorAnalysis: boolean;
  managedResponses: boolean;
  profileOptimization: boolean;
  prioritySupport: boolean;
}

export const PLANS: Record<PlanId, Plan> = {
  starter: { id: "starter", priceCents: 1900, locations: 1, aiDraftsPerMonth: 30, competitorAnalysis: false, managedResponses: false, profileOptimization: false, prioritySupport: false },
  growth: { id: "growth", priceCents: 4900, locations: 1, aiDraftsPerMonth: 200, competitorAnalysis: false, managedResponses: true, profileOptimization: true, prioritySupport: false },
  pro: { id: "pro", priceCents: 9900, locations: 3, aiDraftsPerMonth: 600, competitorAnalysis: true, managedResponses: true, profileOptimization: true, prioritySupport: true },
};

export const PLAN_ORDER: PlanId[] = ["starter", "growth", "pro"];

/** Accounts without a paid plan may try a handful of AI drafts per month. */
export const FREE_AI_DRAFTS_PER_MONTH = 3;
export const FREE_LOCATIONS = 1;

export function isPlanId(v: unknown): v is PlanId {
  return v === "starter" || v === "growth" || v === "pro";
}

export function aiLimitFor(tier: PlanTier): number {
  return tier === "none" ? FREE_AI_DRAFTS_PER_MONTH : PLANS[tier].aiDraftsPerMonth;
}

export function locationLimitFor(tier: PlanTier): number {
  return tier === "none" ? FREE_LOCATIONS : PLANS[tier].locations;
}

export function hasCompetitorAnalysis(tier: PlanTier): boolean {
  return tier !== "none" && PLANS[tier].competitorAnalysis;
}

export const ACTIVE_SUBSCRIPTION_STATUSES = ["active", "trialing", "past_due"];

export function priceIdFor(plan: PlanId): string | undefined {
  const map: Record<PlanId, string | undefined> = {
    starter: process.env.STRIPE_PRICE_STARTER,
    growth: process.env.STRIPE_PRICE_GROWTH,
    pro: process.env.STRIPE_PRICE_PRO,
  };
  return map[plan];
}

export function planForPriceId(priceId: string | null | undefined): PlanId | null {
  if (!priceId) return null;
  for (const id of PLAN_ORDER) if (priceIdFor(id) === priceId) return id;
  return null;
}

/** Highest active plan wins when a business somehow has several subscriptions. */
export function resolveTier(subs: { plan: string; status: string }[]): PlanTier {
  let best: PlanTier = "none";
  for (const s of subs) {
    if (!ACTIVE_SUBSCRIPTION_STATUSES.includes(s.status) || !isPlanId(s.plan)) continue;
    if (best === "none" || PLAN_ORDER.indexOf(s.plan) > PLAN_ORDER.indexOf(best)) best = s.plan;
  }
  return best;
}
