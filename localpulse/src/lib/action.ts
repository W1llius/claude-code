import type { FieldErrors } from "@/lib/validation";

export type ActionState = {
  ok: boolean;
  /** Translation key from `dict.messages` or `dict.errors`. */
  message?: string;
  errors?: FieldErrors;
  data?: Record<string, unknown>;
} | null;

export const ok = (message = "saved", data?: Record<string, unknown>): ActionState => ({ ok: true, message, data });
export const fail = (message = "server_error", errors?: FieldErrors): ActionState => ({ ok: false, message, errors });
