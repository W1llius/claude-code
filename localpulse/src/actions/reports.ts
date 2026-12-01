"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { authorizeBusiness } from "@/lib/auth";
import { buildReportData, currentMonthPeriod, previousMonthPeriod } from "@/lib/report";
import { logActivity } from "@/lib/activity";
import { rateLimit } from "@/lib/rate-limit";
import { isUuid } from "@/lib/utils";
import { loadReportInputs } from "@/lib/report-inputs";

export async function generateReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await authorizeBusiness({ edit: true });
    if (!(await rateLimit("report", ctx.business.id, 20, 3600))) return fail("rate_limited");
    const period = formData.get("period") === "current" ? currentMonthPeriod() : previousMonthPeriod();
    const supabase = await createClient();
    const inputs = await loadReportInputs(supabase, ctx.business.id);
    const data = buildReportData(inputs.reviews, period, { hasReviewLink: inputs.hasReviewLink, qrCount: inputs.qrCount });
    const { error } = await supabase.from("reports").insert({
      business_id: ctx.business.id,
      period_start: period.start,
      period_end: period.end,
      kind: "generated",
      data,
      created_by: ctx.user.id,
    });
    if (error) return fail("server_error");
    await logActivity({ actorId: ctx.user.id, businessId: ctx.business.id, action: "report.created" });
    revalidatePath("/[locale]/dashboard/reports", "page");
    return ok("report_created");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function deleteReport(formData: FormData): Promise<void> {
  const ctx = await authorizeBusiness({ edit: true });
  const id = formData.get("id");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("reports").delete().eq("id", id).eq("business_id", ctx.business.id).eq("kind", "generated");
  revalidatePath("/[locale]/dashboard/reports", "page");
}
