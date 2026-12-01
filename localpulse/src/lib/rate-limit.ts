import "server-only";
import { headers } from "next/headers";
import { isServiceRoleConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

const memory = new Map<string, { start: number; count: number }>();

/** In-process fallback (per server instance). Exported for tests. */
export function memoryRateLimit(key: string, limit: number, windowSeconds: number, now = Date.now()): boolean {
  const entry = memory.get(key);
  if (!entry || now - entry.start > windowSeconds * 1000) {
    memory.set(key, { start: now, count: 1 });
    if (memory.size > 5000) {
      for (const [k, v] of memory) if (now - v.start > windowSeconds * 1000) memory.delete(k);
    }
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

/**
 * Returns true when the request is allowed. Uses a Postgres-backed counter so
 * limits hold across serverless instances, with an in-memory fallback.
 */
export async function rateLimit(bucket: string, identifier: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${bucket}:${identifier}`.slice(0, 200);
  if (!memoryRateLimit(key, limit, windowSeconds)) return false;
  if (!isServiceRoleConfigured()) return true;
  try {
    const { data, error } = await createAdminClient().rpc("rate_limit_hit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) return true; // fail open on infrastructure errors; memory limit still applies
    return data === true;
  } catch {
    return true;
  }
}
