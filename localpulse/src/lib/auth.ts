import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { isLocale, localePath, type Locale } from "@/i18n/config";
import { resolveTier, type PlanTier } from "@/lib/plans";
import { isUuid } from "@/lib/utils";

export const BUSINESS_COOKIE = "lp_business";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: "customer" | "admin";
  locale: Locale;
}

export interface Business {
  id: string;
  name: string;
  category: string;
  city: string;
  website: string | null;
  contact_email: string | null;
  google_profile_url: string | null;
  google_review_url: string | null;
  is_healthcare: boolean;
  stripe_customer_id: string | null;
  onboarding_completed: boolean;
  created_at: string;
}

export type MemberRole = "owner" | "manager" | "viewer";

export interface BusinessContext {
  user: User;
  profile: Profile;
  business: Business;
  role: MemberRole;
  tier: PlanTier;
  businesses: { id: string; name: string }[];
  canEdit: boolean;
}

export async function getRequestLocale(): Promise<Locale> {
  const h = await headers();
  const l = h.get("x-locale");
  return isLocale(l) ? l : "lt";
}

export const getSessionUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id,email,full_name,role,locale").eq("id", user.id).maybeSingle();
  return (data as Profile | null) ?? null;
});

export async function requireUser(locale: Locale): Promise<{ user: User; profile: Profile }> {
  const user = await getSessionUser();
  if (!user) redirect(localePath(locale, "/login"));
  const profile = await getProfile();
  if (!profile) redirect(localePath(locale, "/login"));
  return { user, profile };
}

export async function requireAdmin(locale: Locale) {
  const ctx = await requireUser(locale);
  if (ctx.profile.role !== "admin") redirect(localePath(locale, "/dashboard"));
  return ctx;
}

export const getBusinessContext = cache(async (): Promise<BusinessContext | null> => {
  const user = await getSessionUser();
  const profile = await getProfile();
  if (!user || !profile) return null;
  const supabase = await createClient();
  const { data: memberships } = await supabase
    .from("business_members")
    .select("role, businesses(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  const rows = (memberships ?? []).filter((m: any) => m.businesses) as unknown as { role: MemberRole; businesses: Business }[];
  if (rows.length === 0) return null;
  const selectedId = (await cookies()).get(BUSINESS_COOKIE)?.value;
  const current = rows.find((r) => isUuid(selectedId) && r.businesses.id === selectedId) ?? rows[0];
  const { data: subs } = await supabase.from("subscriptions").select("plan,status").eq("business_id", current.businesses.id);
  return {
    user,
    profile,
    business: current.businesses,
    role: current.role,
    tier: resolveTier(subs ?? []),
    businesses: rows.map((r) => ({ id: r.businesses.id, name: r.businesses.name })),
    canEdit: current.role === "owner" || current.role === "manager",
  };
});

/** For dashboard pages: signed-in user with a business, otherwise redirect. */
export async function requireBusiness(locale: Locale): Promise<BusinessContext> {
  await requireUser(locale);
  const ctx = await getBusinessContext();
  if (!ctx) redirect(localePath(locale, "/onboarding"));
  return ctx;
}

export class AuthError extends Error {
  constructor(public code: "unauthenticated" | "forbidden" | "no_business" | "not_configured") {
    super(code);
  }
}

/** For server actions / route handlers. Throws AuthError instead of redirecting. */
export async function authorizeBusiness(opts: { edit?: boolean } = {}): Promise<BusinessContext> {
  if (!isSupabaseConfigured()) throw new AuthError("not_configured");
  const user = await getSessionUser();
  if (!user) throw new AuthError("unauthenticated");
  const ctx = await getBusinessContext();
  if (!ctx) throw new AuthError("no_business");
  if (opts.edit && !ctx.canEdit) throw new AuthError("forbidden");
  return ctx;
}

export async function authorizeAdmin(): Promise<{ user: User; profile: Profile }> {
  if (!isSupabaseConfigured()) throw new AuthError("not_configured");
  const user = await getSessionUser();
  const profile = await getProfile();
  if (!user || !profile) throw new AuthError("unauthenticated");
  if (profile.role !== "admin") throw new AuthError("forbidden");
  return { user, profile };
}
