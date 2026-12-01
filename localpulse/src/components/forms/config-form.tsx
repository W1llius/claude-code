"use client";

import { ActionForm, Field, FieldError, SubmitButton } from "@/components/action-form";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { ActionState } from "@/lib/action";
import { cn } from "@/lib/utils";

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "email" | "url" | "date" | "number" | "textarea" | "select" | "checkbox" | "hidden" | "password";
  options?: { value: string; label: string }[];
  defaultValue?: string | number | boolean | null;
  required?: boolean;
  hint?: string;
  maxLength?: number;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  rows?: number;
  span?: 1 | 2;
  placeholder?: string;
};

/** Declarative form: field definitions come from server components. */
export function ConfigForm({
  action,
  msgs,
  fields,
  submit,
  pending,
  columns = 2,
  resetOnSuccess = false,
  variant,
  disabled = false,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  msgs: Record<string, string>;
  fields: FieldDef[];
  submit: string;
  pending: string;
  columns?: 1 | 2;
  resetOnSuccess?: boolean;
  variant?: "default" | "outline" | "destructive";
  disabled?: boolean;
}) {
  return (
    <ActionForm action={action} msgs={msgs} resetOnSuccess={resetOnSuccess} className="space-y-4">
      <fieldset disabled={disabled} className={cn("grid gap-4", columns === 2 && "sm:grid-cols-2")}>
        {fields.map((f) => {
          const dv = f.defaultValue === null || f.defaultValue === undefined ? undefined : String(f.defaultValue);
          if (f.type === "hidden") return <input key={f.name} type="hidden" name={f.name} value={dv ?? ""} />;
          if (f.type === "checkbox")
            return (
              <div key={f.name} className={cn(f.span === 2 && "sm:col-span-2")}>
                <label className="flex items-start gap-2.5 text-sm">
                  <input type="checkbox" name={f.name} defaultChecked={Boolean(f.defaultValue)} className="mt-0.5 size-4 accent-forest" />
                  <span>
                    {f.label}
                    {f.hint && <span className="block text-xs text-muted">{f.hint}</span>}
                  </span>
                </label>
                <FieldError name={f.name} />
              </div>
            );
          const common = { required: f.required, defaultValue: dv, maxLength: f.maxLength, placeholder: f.placeholder };
          const control =
            f.type === "textarea" ? (
              <Textarea {...common} rows={f.rows ?? 4} />
            ) : f.type === "select" ? (
              <Select required={f.required} defaultValue={dv ?? ""}>
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            ) : (
              <Input {...common} type={f.type ?? "text"} min={f.min} max={f.max} step={f.step} inputMode={f.type === "url" ? "url" : undefined} />
            );
          return (
            <Field key={f.name} name={f.name} label={f.label} hint={f.hint} className={cn((f.span === 2 || f.type === "textarea") && "sm:col-span-2")}>
              {f.type === "url" ? <Input {...common} type="text" inputMode="url" /> : control}
            </Field>
          );
        })}
      </fieldset>
      {!disabled && <SubmitButton pendingText={pending} variant={variant}>{submit}</SubmitButton>}
    </ActionForm>
  );
}
