"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { ActionForm, SubmitButton, useFormState } from "@/components/action-form";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createBusiness } from "@/actions/business";
import { cn } from "@/lib/utils";

type StepKey = "name" | "category" | "city" | "website" | "contactEmail" | "googleProfile" | "googleReview" | "plan" | "done";
const STEPS: StepKey[] = ["name", "category", "city", "website", "contactEmail", "googleProfile", "googleReview", "plan", "done"];
const FIELD_FOR: Partial<Record<StepKey, string>> = {
  name: "name",
  category: "category",
  city: "city",
  website: "website",
  contactEmail: "contactEmail",
  googleProfile: "googleProfileUrl",
  googleReview: "googleReviewUrl",
};

export interface WizardCopy {
  stepOf: string;
  steps: Record<StepKey, { title: string; hint: string }>;
  categories: Record<string, string>;
  plans: { id: string; name: string; price: string; description: string }[];
  skipPlan: string;
  finish: string;
  finishAndPay: string;
  back: string;
  next: string;
  summary: string;
  noPlan: string;
  required: string;
  sending: string;
}

export function OnboardingWizard({ copy, msgs, initialPlan }: { copy: WizardCopy; msgs: Record<string, string>; initialPlan?: string }) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({ category: "", plan: initialPlan ?? "" });
  const [localError, setLocalError] = useState<string | null>(null);
  const key = STEPS[step];
  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));

  const goNext = () => {
    const req = key === "name" || key === "category" || key === "city";
    const field = FIELD_FOR[key];
    if (req && field && !(values[field] ?? "").trim()) {
      setLocalError(copy.required);
      return;
    }
    setLocalError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  return (
    <ActionForm action={createBusiness} msgs={msgs}>
      {/* All values are always submitted, regardless of the visible step. */}
      {Object.entries(values).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <ServerErrorJump onJump={(i) => setStep(i)} />
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {copy.stepOf.replace("{current}", String(step + 1)).replace("{total}", String(STEPS.length))}
      </p>
      <div className="mt-2 flex gap-1" aria-hidden>
        {STEPS.map((s, i) => (
          <span key={s} className={cn("h-1 flex-1 rounded", i <= step ? "bg-forest" : "bg-line")} />
        ))}
      </div>
      <h2 className="mt-6 text-xl font-semibold">{copy.steps[key].title}</h2>
      <p className="mt-1 text-sm text-muted">{copy.steps[key].hint}</p>

      <div className="mt-5">
        {key === "category" ? (
          <Select aria-label={copy.steps.category.title} value={values.category} onChange={(e) => set("category", e.target.value)}>
            <option value="">—</option>
            {Object.entries(copy.categories).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </Select>
        ) : key === "plan" ? (
          <div className="grid gap-3">
            {copy.plans.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => set("plan", values.plan === p.id ? "" : p.id)}
                aria-pressed={values.plan === p.id}
                className={cn("flex items-center justify-between rounded-md border p-4 text-left transition-colors", values.plan === p.id ? "border-forest bg-mint/20" : "border-line hover:bg-surface")}
              >
                <span>
                  <span className="block font-medium">{p.name}</span>
                  <span className="block text-sm text-muted">{p.description}</span>
                </span>
                <span className="flex items-center gap-3 text-sm font-medium">
                  {p.price}
                  {values.plan === p.id && <Check className="size-4" aria-hidden />}
                </span>
              </button>
            ))}
            <button type="button" className="text-left text-sm text-muted underline" onClick={() => { set("plan", ""); setStep(STEPS.length - 1); }}>
              {copy.skipPlan}
            </button>
          </div>
        ) : key === "done" ? (
          <dl className="divide-y divide-line rounded-md border border-line text-sm">
            {(["name", "category", "city", "website", "contactEmail", "googleProfileUrl", "googleReviewUrl", "plan"] as const).map((f) => (
              <div key={f} className="grid grid-cols-[140px_1fr] gap-3 px-3 py-2">
                <dt className="text-muted">{labelFor(copy, f)}</dt>
                <dd className="break-all">
                  {f === "category"
                    ? copy.categories[values.category] ?? "—"
                    : f === "plan"
                      ? copy.plans.find((p) => p.id === values.plan)?.name ?? copy.noPlan
                      : values[f] || "—"}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <Input
            aria-label={copy.steps[key].title}
            autoFocus
            value={values[FIELD_FOR[key]!] ?? ""}
            onChange={(e) => set(FIELD_FOR[key]!, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                goNext();
              }
            }}
            type={key === "contactEmail" ? "email" : "text"}
            inputMode={key === "website" || key.startsWith("google") ? "url" : undefined}
            maxLength={key === "name" ? 120 : 500}
          />
        )}
        <StepFieldError field={FIELD_FOR[key]} msgs={msgs} />
        {localError && <p className="mt-1 text-xs text-red-600">{localError}</p>}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
          {copy.back}
        </Button>
        {key === "done" ? (
          <SubmitButton pendingText={copy.sending}>{values.plan ? copy.finishAndPay : copy.finish}</SubmitButton>
        ) : (
          <Button type="button" onClick={goNext}>{copy.next}</Button>
        )}
      </div>
    </ActionForm>
  );
}

function labelFor(copy: WizardCopy, f: string) {
  const map: Record<string, StepKey> = { name: "name", category: "category", city: "city", website: "website", contactEmail: "contactEmail", googleProfileUrl: "googleProfile", googleReviewUrl: "googleReview", plan: "plan" };
  return copy.steps[map[f]].title;
}

function StepFieldError({ field, msgs }: { field?: string; msgs: Record<string, string> }) {
  const { state } = useFormState();
  const code = field ? state?.errors?.[field] : undefined;
  if (!code) return null;
  return <p className="mt-1 text-xs text-red-600">{msgs[code] ?? msgs.invalid}</p>;
}

/** When the server rejects a field, jump back to the step that owns it. */
function ServerErrorJump({ onJump }: { onJump: (i: number) => void }) {
  const { state } = useFormState();
  useEffect(() => {
    if (!state?.errors) return;
    const first = Object.keys(state.errors)[0];
    const idx = STEPS.findIndex((s) => FIELD_FOR[s] === first);
    if (idx >= 0) onJump(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return null;
}
