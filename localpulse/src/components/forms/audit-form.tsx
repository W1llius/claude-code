"use client";

import Link from "next/link";
import { ActionForm, Field, FieldError, SubmitButton } from "@/components/action-form";
import { Input, Textarea } from "@/components/ui/input";
import { submitAuditRequest } from "@/actions/public";

type Labels = {
  businessName: string; contactName: string; email: string; phone: string; city: string; website: string;
  googleProfile: string; message: string; consent: string; submit: string; optional: string; sending: string; privacy: string;
};

export function AuditForm({ labels: l, msgs, privacyHref }: { labels: Labels; msgs: Record<string, string>; privacyHref: string }) {
  const opt = (s: string) => `${s} (${l.optional})`;
  return (
    <ActionForm action={submitAuditRequest} msgs={msgs} resetOnSuccess className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="businessName" label={l.businessName}><Input required maxLength={120} autoComplete="organization" /></Field>
        <Field name="contactName" label={l.contactName}><Input required maxLength={120} autoComplete="name" /></Field>
        <Field name="email" label={l.email}><Input type="email" required maxLength={200} autoComplete="email" /></Field>
        <Field name="phone" label={opt(l.phone)}><Input type="tel" maxLength={40} autoComplete="tel" /></Field>
        <Field name="city" label={opt(l.city)}><Input maxLength={80} /></Field>
        <Field name="website" label={opt(l.website)}><Input inputMode="url" maxLength={300} placeholder="www.example.lt" /></Field>
      </div>
      <Field name="googleProfileUrl" label={opt(l.googleProfile)}><Input inputMode="url" maxLength={500} placeholder="https://maps.app.goo.gl/…" /></Field>
      <Field name="message" label={opt(l.message)}><Textarea maxLength={2000} rows={4} /></Field>
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div>
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="consent" className="mt-1 size-4 accent-forest" required />
          <span>
            {l.consent} <Link href={privacyHref} className="underline">{l.privacy}</Link>
          </span>
        </label>
        <FieldError name="consent" />
      </div>
      <SubmitButton size="lg" pendingText={l.sending} className="w-full sm:w-auto">{l.submit}</SubmitButton>
    </ActionForm>
  );
}
