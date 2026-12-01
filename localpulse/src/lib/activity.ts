import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function logActivity(entry: {
  actorId: string;
  businessId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    const supabase = await createClient();
    await supabase.from("activity_logs").insert({
      actor_id: entry.actorId,
      business_id: entry.businessId ?? null,
      action: entry.action,
      entity_type: entry.entityType ?? null,
      entity_id: entry.entityId ?? null,
      metadata: entry.metadata ?? {},
    });
  } catch {
    // Logging must never break the user action.
  }
}
