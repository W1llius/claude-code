"use client";

import { ActionForm, Field, FieldError, SubmitButton } from "@/components/action-form";
import { Input, Textarea } from "@/components/ui/input";
import { submitContact } from "@/actions/public";

type Labels = { name: string; email: string; subject: string; message: string; consent: string; submit: string; sending: string };

export function ContactForm({ labels: l, msgs }: { labels: Labels; msgs: Record<string, string> }) {
  return (
    <ActionForm action={submitContact} msgs={msgs} resetOnSuccess className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label={l.name}><Input required maxLength={120} autoComplete="name" /></Field>
        <Field name="email" label={l.email}><Input type="email" required maxLength={200} autoComplete="email" /></Field>
      </div>
      <Field name="subject" label={l.subject}><Input required maxLength={160} /></Field>
      <Field name="message" label={l.message}><Textarea required maxLength={5000} rows={6} /></Field>
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div>
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="consent" className="mt-1 size-4 accent-forest" required />
          <span>{l.consent}</span>
        </label>
        <FieldError name="consent" />
      </div>
      <SubmitButton pendingText={l.sending}>{l.submit}</SubmitButton>
    </ActionForm>
  );
}
