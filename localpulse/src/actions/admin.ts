"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionState } from "@/lib/action";
import { handleActionError } from "@/lib/action-auth";
import { authorizeAdmin } from "@/lib/auth";
import { fieldErrors, formToObject, leadSchema, manualReportSchema, suppressionSchema, taskSchema } from "@/lib/validation";
import { buildReportData } from "@/lib/report";
import { loadReportInputs } from "@/lib/report-inputs";
import { sendEmail } from "@/lib/email";
import { isUuid } from "@/lib/utils";

const idSchema = z.string().uuid();

async function log(actorId: string, action: string, entityType: string, entityId?: string, metadata: Record<string, unknown> = {}) {
  const supabase = await createClient();
  await supabase.from("activity_logs").insert({ actor_id: actorId, action, entity_type: entityType, entity_id: entityId ?? null, metadata });
}

function refresh() {
  revalidatePath("/[locale]/admin", "layout");
}

export async function updateAuditRequest(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user } = await authorizeAdmin();
    const parsed = z
      .object({ id: idSchema, status: z.enum(["new", "in_progress", "completed", "rejected"]), adminNotes: z.string().trim().max(5000).optional() })
      .safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const supabase = await createClient();
    const { error } = await supabase.from("audit_requests").update({ status: parsed.data.status, admin_notes: parsed.data.adminNotes || null }).eq("id", parsed.data.id);
    if (error) return fail("server_error");
    await log(user.id, "admin.audit_request.updated", "audit_request", parsed.data.id, { status: parsed.data.status });
    refresh();
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function updateTicket(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user } = await authorizeAdmin();
    const parsed = z
      .object({
        id: idSchema,
        status: z.enum(["open", "in_progress", "resolved", "closed"]),
        adminReply: z.string().trim().max(5000).optional(),
        notify: z.literal("on").optional(),
      })
      .safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const supabase = await createClient();
    const { data: ticket, error } = await supabase
      .from("support_tickets")
      .update({ status: parsed.data.status, admin_reply: parsed.data.adminReply || null })
      .eq("id", parsed.data.id)
      .select("email, subject")
      .single();
    if (error) return fail("server_error");
    if (parsed.data.notify && parsed.data.adminReply && ticket?.email) {
      // A single transactional reply to the person who opened the ticket.
      await sendEmail({ to: ticket.email, subject: `Re: ${ticket.subject}`, title: ticket.subject, paragraphs: [parsed.data.adminReply] });
    }
    await log(user.id, "admin.ticket.updated", "support_ticket", parsed.data.id, { status: parsed.data.status });
    refresh();
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function saveLead(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user } = await authorizeAdmin();
    const raw = formToObject(formData);
    const parsed = leadSchema.safeParse(raw);
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const v = parsed.data;
    const supabase = await createClient();
    if (v.publicEmail) {
      const { data: suppressed } = await supabase.from("outreach_suppression").select("id").eq("email", v.publicEmail).maybeSingle();
      const contacting = !["not_contacted", "not_interested"].includes(v.outreachStatus);
      if (suppressed && contacting && !v.optedOut) return fail("suppressed_email", { publicEmail: "suppressed_email" });
    }
    const row = {
      business_name: v.businessName,
      city: v.city,
      industry: v.industry,
      public_email: v.publicEmail,
      website: v.website,
      source_url: v.sourceUrl,
      legal_entity_status: v.legalEntityStatus,
      outreach_status: v.outreachStatus,
      opted_out: v.optedOut,
      follow_up_date: v.optedOut ? null : v.followUpDate,
      notes: v.notes,
    };
    const { error } = isUuid(raw.id)
      ? await supabase.from("sales_leads").update(row).eq("id", raw.id)
      : await supabase.from("sales_leads").insert({ ...row, created_by: user.id });
    if (error) return fail("server_error");
    if (v.optedOut && v.publicEmail) {
      await supabase.from("outreach_suppression").upsert({ email: v.publicEmail, reason: "lead_opt_out", created_by: user.id }, { onConflict: "email", ignoreDuplicates: true });
    }
    await log(user.id, isUuid(raw.id) ? "admin.lead.updated" : "admin.lead.created", "sales_lead", isUuid(raw.id) ? raw.id : undefined);
    refresh();
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function deleteLead(formData: FormData): Promise<void> {
  const { user } = await authorizeAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("sales_leads").delete().eq("id", id);
  await log(user.id, "admin.lead.deleted", "sales_lead", id);
  refresh();
}

export async function addSuppression(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user } = await authorizeAdmin();
    const parsed = suppressionSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const supabase = await createClient();
    const { error } = await supabase.from("outreach_suppression").upsert({ ...parsed.data, created_by: user.id }, { onConflict: "email" });
    if (error) return fail("server_error");
    await supabase.from("sales_leads").update({ opted_out: true, follow_up_date: null }).eq("public_email", parsed.data.email);
    await log(user.id, "admin.suppression.added", "outreach_suppression");
    refresh();
    return ok("saved");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function removeSuppression(formData: FormData): Promise<void> {
  const { user } = await authorizeAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return;
  const supabase = await createClient();
  await supabase.from("outreach_suppression").delete().eq("id", id);
  await log(user.id, "admin.suppression.removed", "outreach_suppression", id);
  refresh();
}

export async function createTask(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user } = await authorizeAdmin();
    const parsed = taskSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const v = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase.from("service_tasks").insert({
      title: v.title,
      description: v.description,
      kind: v.kind,
      business_id: v.businessId,
      due_date: v.dueDate,
      assigned_to: user.id,
    });
    if (error) return fail("server_error");
    await log(user.id, "admin.task.created", "service_task");
    refresh();
    return ok("created");
  } catch (e) {
    return handleActionError(e);
  }
}

export async function setTaskStatus(formData: FormData): Promise<void> {
  const { user } = await authorizeAdmin();
  const id = formData.get("id");
  const status = z.enum(["todo", "in_progress", "done"]).safeParse(formData.get("status"));
  if (!isUuid(id) || !status.success) return;
  const supabase = await createClient();
  await supabase.from("service_tasks").update({ status: status.data }).eq("id", id);
  await log(user.id, "admin.task.updated", "service_task", id, { status: status.data });
  refresh();
}

export async function createManualReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user } = await authorizeAdmin();
    const parsed = manualReportSchema.safeParse(formToObject(formData));
    if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
    const v = parsed.data;
    const supabase = await createClient();
    const inputs = await loadReportInputs(supabase, v.businessId);
    const data = buildReportData(inputs.reviews, { start: v.periodStart, end: v.periodEnd }, { hasReviewLink: inputs.hasReviewLink, qrCount: inputs.qrCount });
    const { error } = await supabase.from("reports").insert({
      business_id: v.businessId,
      period_start: v.periodStart,
      period_end: v.periodEnd,
      kind: "manual",
      data,
      notes: v.notes,
      recommendations: v.recommendations,
      created_by: user.id,
    });
    if (error) return fail("server_error");
    await log(user.id, "admin.report.created", "report", undefined, { business_id: v.businessId });
    refresh();
    return ok("report_created");
  } catch (e) {
    return handleActionError(e);
  }
}
