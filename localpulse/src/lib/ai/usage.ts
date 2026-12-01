import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/env";
import { aiLimitFor, type PlanTier } from "@/lib/plans";
import { currentPeriod } from "@/lib/utils";

/** Atomically reserves one AI draft for the business. Enforced server-side in Postgres. */
export async function consumeAiDraft(businessId: string, tier: PlanTier): Promise<{ allowed: boolean; used: number; limit: number } | null> {
  if (!isServiceRoleConfigured()) return null;
  const limit = aiLimitFor(tier);
  const { data, error } = await createAdminClient().rpc("consume_ai_draft", { p_business_id: businessId, p_period: currentPeriod(), p_limit: limit });
  if (error || !data?.[0]) return null;
  return { allowed: data[0].allowed, used: data[0].used, limit };
}

export async function refundAiDraft(businessId: string) {
  if (!isServiceRoleConfigured()) return;
  await createAdminClient().rpc("refund_ai_draft", { p_business_id: businessId, p_period: currentPeriod() });
}
