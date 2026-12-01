import "server-only";
import type { createClient } from "@/lib/supabase/server";

export async function loadReportInputs(supabase: Awaited<ReturnType<typeof createClient>>, businessId: string) {
  const [{ data: reviews }, { count: qrCount }, { data: business }] = await Promise.all([
    supabase.from("reviews").select("rating, review_date, response_status, content, source").eq("business_id", businessId),
    supabase.from("qr_codes").select("id", { count: "exact", head: true }).eq("business_id", businessId),
    supabase.from("businesses").select("google_review_url").eq("id", businessId).maybeSingle(),
  ]);
  return { reviews: reviews ?? [], qrCount: qrCount ?? 0, hasReviewLink: Boolean(business?.google_review_url) };
}

