"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm, Field, FieldError, SubmitButton } from "@/components/action-form";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { login, register, forgotPassword, updatePassword } from "@/actions/auth";

type Msgs = Record<string, string>;

export function LoginForm({ msgs, next, l }: { msgs: Msgs; next?: string; l: { email: string; password: string; submit: string; forgot: string; forgotHref: string; sending: string } }) {
  return (
    <ActionForm action={login} msgs={msgs} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field name="email" label={l.email}><Input type="email" autoComplete="email" required /></Field>
      <Field name="password" label={l.password}><Input type="password" autoComplete="current-password" required /></Field>
      <div className="flex justify-end">
        <Link href={l.forgotHref} className="text-sm text-muted underline-offset-2 hover:underline">{l.forgot}</Link>
      </div>
      <SubmitButton className="w-full" pendingText={l.sending}>{l.submit}</SubmitButton>
    </ActionForm>
  );
}

export function RegisterForm({
  msgs,
  plan,
  l,
}: {
  msgs: Msgs;
  plan?: string;
  l: { fullName: string; email: string; password: string; passwordHint: string; termsPrefix: string; termsLink: string; termsHref: string; and: string; privacyLink: string; privacyHref: string; submit: string; sending: string; checkEmailTitle: string; checkEmailText: string };
}) {
  const [done, setDone] = useState(false);
  if (done)
    return (
      <Alert tone="success">
        <strong className="block">{l.checkEmailTitle}</strong>
        {l.checkEmailText}
      </Alert>
    );
  return (
    <ActionForm action={register} msgs={msgs} className="space-y-4" onSuccess={() => setDone(true)}>
      {plan && <input type="hidden" name="plan" value={plan} />}
      <Field name="fullName" label={l.fullName}><Input autoComplete="name" required maxLength={120} /></Field>
      <Field name="email" label={l.email}><Input type="email" autoComplete="email" required /></Field>
      <Field name="password" label={l.password} hint={l.passwordHint}><Input type="password" autoComplete="new-password" required minLength={10} maxLength={128} /></Field>
      <div>
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="terms" className="mt-1 size-4 accent-forest" required />
          <span>
            {l.termsPrefix} <Link href={l.termsHref} className="underline" target="_blank">{l.termsLink}</Link> {l.and}{" "}
            <Link href={l.privacyHref} className="underline" target="_blank">{l.privacyLink}</Link>.
          </span>
        </label>
        <FieldError name="terms" />
      </div>
      <SubmitButton className="w-full" pendingText={l.sending}>{l.submit}</SubmitButton>
    </ActionForm>
  );
}

export function ForgotForm({ msgs, l }: { msgs: Msgs; l: { email: string; submit: string; sending: string } }) {
  return (
    <ActionForm action={forgotPassword} msgs={msgs} className="space-y-4" resetOnSuccess>
      <Field name="email" label={l.email}><Input type="email" autoComplete="email" required /></Field>
      <SubmitButton className="w-full" pendingText={l.sending}>{l.submit}</SubmitButton>
    </ActionForm>
  );
}

export function PasswordForm({ msgs, l }: { msgs: Msgs; l: { password: string; confirm: string; submit: string; hint: string; sending: string } }) {
  return (
    <ActionForm action={updatePassword} msgs={msgs} className="space-y-4" resetOnSuccess>
      <Field name="password" label={l.password} hint={l.hint}><Input type="password" autoComplete="new-password" required minLength={10} /></Field>
      <Field name="confirm" label={l.confirm}><Input type="password" autoComplete="new-password" required /></Field>
      <SubmitButton pendingText={l.sending}>{l.submit}</SubmitButton>
    </ActionForm>
  );
}
