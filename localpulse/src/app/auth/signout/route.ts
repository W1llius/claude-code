import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { localePath, isLocale } from "@/i18n/config";

/** POST only: prevents logout CSRF via simple links/images. */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const l = form?.get("locale");
  const locale = isLocale(l) ? l : "lt";
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL(localePath(locale, "/login"), request.url), { status: 303 });
}
