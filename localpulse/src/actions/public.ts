"use server";

import { auditRequestSchema, contactSchema, fieldErrors, formToObject } from "@/lib/validation";
import { fail, ok, type ActionState } from "@/lib/action";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isServiceRoleConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminNotificationEmail, sendEmail } from "@/lib/email";
import { getRequestLocale } from "@/lib/auth";

export async function submitAuditRequest(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = formToObject(formData);
  if (raw.company) return ok("audit_sent"); // honeypot: silently accept bots
  const parsed = auditRequestSchema.safeParse(raw);
  if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
  if (!(await rateLimit("audit", await clientIp(), 5, 3600))) return fail("rate_limited");
  if (!isServiceRoleConfigured()) return fail("not_configured");
  const locale = await getRequestLocale();
  const v = parsed.data;
  const { error } = await createAdminClient().from("audit_requests").insert({
    business_name: v.businessName,
    contact_name: v.contactName,
    email: v.email,
    phone: v.phone,
    city: v.city,
    website: v.website,
    google_profile_url: v.googleProfileUrl,
    message: v.message,
    consent: true,
    locale,
  });
  if (error) return fail("server_error");

  await sendEmail({
    to: v.email,
    subject: locale === "lt" ? "Gavome jūsų reputacijos audito užklausą" : "We received your reputation audit request",
    title: locale === "lt" ? `Ačiū, ${v.contactName}!` : `Thank you, ${v.contactName}!`,
    paragraphs:
      locale === "lt"
        ? [`Gavome užklausą verslui „${v.businessName}“.`, "Peržiūrėsime jūsų viešą Google profilį ir per 2 darbo dienas atsiųsime rekomendacijas."]
        : [`We received your request for “${v.businessName}”.`, "We will review your public Google profile and send recommendations within 2 business days."],
  });
  const admin = adminNotificationEmail();
  if (admin) {
    await sendEmail({
      to: admin,
      subject: `New audit request: ${v.businessName}`,
      title: "New reputation audit request",
      paragraphs: [`${v.businessName} (${v.city ?? "-"})`, `${v.contactName} <${v.email}>`, v.message ?? ""],
      replyTo: v.email,
    });
  }
  return ok("audit_sent");
}

export async function submitContact(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = formToObject(formData);
  if (raw.company) return ok("contact_sent");
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return fail("invalid", fieldErrors(parsed.error));
  if (!(await rateLimit("contact", await clientIp(), 5, 3600))) return fail("rate_limited");
  if (!isServiceRoleConfigured()) return fail("not_configured");
  const v = parsed.data;
  const { error } = await createAdminClient().from("support_tickets").insert({
    name: v.name,
    email: v.email,
    subject: v.subject,
    message: v.message,
    source: "contact",
  });
  if (error) return fail("server_error");
  const admin = adminNotificationEmail();
  if (admin) {
    await sendEmail({ to: admin, subject: `Contact form: ${v.subject}`, title: v.subject, paragraphs: [`${v.name} <${v.email}>`, v.message], replyTo: v.email });
  }
  return ok("contact_sent");
}
