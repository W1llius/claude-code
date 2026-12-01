import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isGoogleBusinessEnabled } from "@/lib/env";
import { encryptSecret, verifyState } from "@/lib/crypto";
import { exchangeCode } from "@/lib/google-business";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const back = new URL("/dashboard/settings", request.url);
  if (!isGoogleBusinessEnabled()) return NextResponse.redirect(back);
  const state = verifyState(request.nextUrl.searchParams.get("state") ?? "");
  const code = request.nextUrl.searchParams.get("code");
  const user = await getSessionUser();
  if (!state || !code || !user || user.id !== state.userId) {
    back.searchParams.set("google", "error");
    return NextResponse.redirect(back);
  }
  try {
    const admin = createAdminClient();
    const { data: member } = await admin
      .from("business_members")
      .select("role")
      .eq("business_id", state.businessId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (member?.role !== "owner") throw new Error("not owner");
    const tokens = await exchangeCode(code);
    if (!tokens.refresh_token) throw new Error("no refresh token");
    await admin.from("google_connections").upsert({
      business_id: state.businessId,
      refresh_token_encrypted: encryptSecret(tokens.refresh_token),
      status: "connected",
      connected_by: user.id,
    });
    await admin.from("activity_logs").insert({ actor_id: user.id, business_id: state.businessId, action: "google.connected" });
    back.searchParams.set("google", "connected");
  } catch (e) {
    console.error("[google] oauth callback failed", (e as Error).message);
    back.searchParams.set("google", "error");
  }
  return NextResponse.redirect(back);
}
