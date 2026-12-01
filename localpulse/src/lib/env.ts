import { legalDetailsComplete } from "@/config/site";

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function isStripeLiveKey(key = process.env.STRIPE_SECRET_KEY || ""): boolean {
  return key.startsWith("sk_live_") || key.startsWith("rk_live_");
}

/**
 * Live payments stay blocked until the operator explicitly enables them AND
 * the legal entity details are filled in.
 */
export function paymentsBlockedReason(): "not_configured" | "live_not_enabled" | null {
  if (!isStripeConfigured()) return "not_configured";
  if (isStripeLiveKey()) {
    const enabled = process.env.STRIPE_LIVE_PAYMENTS_ENABLED === "true";
    if (!enabled || !legalDetailsComplete()) return "live_not_enabled";
  }
  return null;
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function isGoogleOAuthLoginEnabled(): boolean {
  return process.env.NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED === "true";
}

/**
 * Google Business Profile API integration. Enable only after Google has
 * granted API access and OAuth credentials + verified scopes exist.
 */
export function isGoogleBusinessEnabled(): boolean {
  return (
    process.env.FEATURE_GOOGLE_BUSINESS_PROFILE === "true" &&
    Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.TOKEN_ENCRYPTION_KEY)
  );
}
