import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { renderReportPdf } from "@/lib/report-pdf";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { isUuid } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";
import type { ReportData } from "@/lib/report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  if (!(await rateLimit("pdf", user.id, 30, 60))) return NextResponse.json({ error: "rate limited" }, { status: 429 });
  const supabase = await createClient();
  // RLS restricts this to reports of businesses the user belongs to (or admins).
  const { data: report } = await supabase
    .from("reports")
    .select("id, kind, data, notes, recommendations, created_at, period_end, businesses(name)")
    .eq("id", id)
    .maybeSingle();
  if (!report) return NextResponse.json({ error: "not found" }, { status: 404 });
  const lang = request.nextUrl.searchParams.get("lang");
  const locale = isLocale(lang) ? lang : "lt";
  const bytes = await renderReportPdf({
    data: report.data as ReportData,
    businessName: (report as any).businesses?.name ?? "",
    kind: report.kind as "generated" | "manual",
    notes: report.notes,
    recommendationsText: report.recommendations,
    createdAt: report.created_at,
    locale,
    dict: getDictionary(locale),
  });
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="localpulse-report-${report.period_end}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
