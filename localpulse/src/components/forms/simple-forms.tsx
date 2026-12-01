"use client";

import { ActionForm, SubmitButton } from "@/components/action-form";
import type { ActionState } from "@/lib/action";

/** A form whose only inputs are hidden fields/selects passed as children plus a submit button. */
export function SimpleActionForm({
  action,
  msgs,
  children,
  submit,
  pending,
  className,
  variant,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  msgs: Record<string, string>;
  children?: React.ReactNode;
  submit: string;
  pending: string;
  className?: string;
  variant?: "default" | "outline" | "destructive" | "mint";
}) {
  return (
    <ActionForm action={action} msgs={msgs} className={className}>
      <div className="flex flex-wrap items-end gap-3">
        {children}
        <SubmitButton pendingText={pending} variant={variant}>{submit}</SubmitButton>
      </div>
    </ActionForm>
  );
}
