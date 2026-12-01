import "server-only";
import { AuthError } from "@/lib/auth";
import { fail, type ActionState } from "@/lib/action";
import { BillingError } from "@/lib/billing";

/** Converts known errors thrown inside server actions to user-facing codes. */
export function handleActionError(e: unknown): ActionState {
  if (e && typeof e === "object" && "digest" in e && String((e as { digest?: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
  if (e instanceof AuthError) return fail(e.code);
  if (e instanceof BillingError) return fail(e.code);
  console.error("[action] unexpected error", (e as Error)?.message);
  return fail("server_error");
}
