"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionState } from "@/lib/action";
import { fieldErrors, forgotSchema, formToObject, loginSchema, registerSchema, resetSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isGoogleOAuthLoginEnabled, isSupabaseConfigured } from "@/lib/env";
import { getRequestLocale, getSessionUser } from "@/lib/auth";
import { localePath } from "@/i18n/config";
import { siteConfig } from "@/config/site";
import { safeNextPath } from "@/lib/utils";
import { isPlanId } from "@/lib/plans";

function callbackUrl(next: string) {
  return `${siteConfig.url}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return fail("not_configured");
  const raw = formToObject(formData);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
  const ip = await clientIp();
  if (!(await rateLimit("login", `${ip}:${parsed.data.email}`, 10, 900))) return fail("rate_limited");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed" || /confirm/i.test(error.message)) return fail("email_not_confirmed");
    return fail("invalid_credentials");
  }
  const locale = await getRequestLocale();
  redirect(safeNextPath(raw.next, localePath(locale, "/dashboard")));
}

export async function register(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return fail("not_configured");
  const raw = formToObject(formData);
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
  if (!(await rateLimit("register", await clientIp(), 5, 3600))) return fail("rate_limited");
  const locale = await getRequestLocale();
  const plan = isPlanId(raw.plan) ? raw.plan : null;
  const next = localePath(locale, "/onboarding") + (plan ? `?plan=${plan}` : "");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { emailRedirectTo: callbackUrl(next), data: { full_name: parsed.data.fullName, locale } },
  });
  if (error) {
    if (/registered|exists/i.test(error.message)) return fail("email_taken");
    if (error.status === 429) return fail("rate_limited");
    return fail("server_error");
  }
  // Supabase returns a user with no identities when the email already exists.
  if (data.user && data.user.identities && data.user.identities.length === 0) return fail("email_taken");
  if (data.session) redirect(next); // email confirmation disabled in project settings
  return ok("registered");
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  const locale = await getRequestLocale();
  if (!isSupabaseConfigured() || !isGoogleOAuthLoginEnabled()) redirect(localePath(locale, "/login"));
  const next = safeNextPath(formData.get("next")?.toString(), localePath(locale, "/dashboard"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl(next) } });
  if (error || !data.url) redirect(`${localePath(locale, "/login")}?error=oauth`);
  redirect(data.url);
}

export async function forgotPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return fail("not_configured");
  const parsed = forgotSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
  if (!(await rateLimit("forgot", await clientIp(), 5, 3600))) return fail("rate_limited");
  const locale = await getRequestLocale();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: callbackUrl(localePath(locale, "/reset-password")) });
  return ok("reset_sent"); // never reveal whether the account exists
}

export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return fail("not_configured");
  const user = await getSessionUser();
  if (!user) return fail("unauthenticated");
  const parsed = resetSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
  if (!(await rateLimit("password", user.id, 5, 3600))) return fail("rate_limited");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail(/weak|short/i.test(error.message) ? "password_weak" : "server_error");
  return ok("password_updated");
}
