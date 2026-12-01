import "server-only";
import { Resend } from "resend";
import { isEmailConfigured } from "@/lib/env";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function layout(title: string, paragraphs: string[]): string {
  const body = paragraphs.map((p) => `<p style="margin:0 0 12px;line-height:1.6">${escapeHtml(p)}</p>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#F4F7F5;font-family:Inter,Arial,sans-serif;color:#111C17">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<div style="font-weight:700;font-size:18px;margin-bottom:24px">LocalPulse</div>
<div style="background:#fff;border:1px solid #E2E8E4;border-radius:8px;padding:24px">
<h1 style="font-size:18px;margin:0 0 16px">${escapeHtml(title)}</h1>${body}</div>
<p style="font-size:12px;color:#64748B;margin-top:16px">LocalPulse — Jūsų reputacija. Jūsų augimas.</p>
</div></body></html>`;
}

export async function sendEmail(opts: { to: string; subject: string; title: string; paragraphs: string[]; replyTo?: string }) {
  if (!isEmailConfigured()) {
    console.info(`[email] Resend not configured — skipped "${opts.subject}"`);
    return { sent: false as const };
  }
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM!,
      to: opts.to,
      subject: opts.subject,
      html: layout(opts.title, opts.paragraphs),
      text: [opts.title, ...opts.paragraphs].join("\n\n"),
      replyTo: opts.replyTo,
    });
    if (error) {
      console.error("[email] send failed", error.name);
      return { sent: false as const };
    }
    return { sent: true as const };
  } catch (e) {
    console.error("[email] send failed", (e as Error).message);
    return { sent: false as const };
  }
}

export function adminNotificationEmail(): string | null {
  return process.env.ADMIN_NOTIFICATION_EMAIL || null;
}
