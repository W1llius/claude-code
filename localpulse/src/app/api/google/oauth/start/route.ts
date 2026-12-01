import { NextResponse, type NextRequest } from "next/server";
import { getBusinessContext } from "@/lib/auth";
import { isGoogleBusinessEnabled } from "@/lib/env";
import { signState } from "@/lib/crypto";
import { buildGoogleAuthUrl } from "@/lib/google-business";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isGoogleBusinessEnabled()) return NextResponse.json({ error: "Google Business Profile integration is disabled" }, { status: 404 });
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const ctx = await getBusinessContext();
  if (!ctx || ctx.role !== "owner") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const state = signState({ businessId: ctx.business.id, userId: ctx.user.id });
  return NextResponse.redirect(buildGoogleAuthUrl(state), { status: 303 });
}
