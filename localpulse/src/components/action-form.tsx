"use client";

import * as React from "react";
import { useActionState, useEffect, useRef, startTransition, createContext, useContext } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/action";
import { Alert } from "@/components/ui/alert";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Messages = Record<string, string>;
const FormCtx = createContext<{ state: ActionState; msgs: Messages; pending: boolean }>({ state: null, msgs: {}, pending: false });

export function ActionForm({
  action,
  msgs,
  children,
  className,
  resetOnSuccess = false,
  showSuccess = true,
  onSuccess,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  msgs: Messages;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  showSuccess?: boolean;
  onSuccess?: (state: NonNullable<ActionState>) => void;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <FormCtx.Provider value={{ state, msgs, pending }}>
      <form
        ref={ref}
        noValidate
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => formAction(fd));
        }}
      >
        {children}
        <FormMessage show={showSuccess} />
      </form>
    </FormCtx.Provider>
  );
}

function FormMessage({ show }: { show: boolean }) {
  const { state, msgs } = useContext(FormCtx);
  if (!state?.message) return null;
  if (state.ok && !show) return null;
  return (
    <Alert tone={state.ok ? "success" : "error"} className="mt-4">
      {msgs[state.message] ?? state.message}
    </Alert>
  );
}

export function useFieldError(name: string): string | undefined {
  const { state, msgs } = useContext(FormCtx);
  const code = state?.errors?.[name];
  return code ? (msgs[code] ?? msgs.invalid ?? code) : undefined;
}

export function FieldError({ name }: { name: string }) {
  const err = useFieldError(name);
  if (!err) return null;
  return (
    <p id={`${name}-error`} className="mt-1 text-xs text-red-600">
      {err}
    </p>
  );
}

/** Wraps a single input: label + control + error, sets aria attributes. */
export function Field({
  name,
  label,
  hint,
  children,
  className,
}: {
  name: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactElement<any>;
  className?: string;
}) {
  const err = useFieldError(name);
  const control = React.cloneElement(children, {
    id: children.props.id ?? `f-${name}`,
    name: children.props.name ?? name,
    "aria-invalid": err ? true : undefined,
    "aria-describedby": err ? `${name}-error` : undefined,
  });
  return (
    <div className={className}>
      <label htmlFor={children.props.id ?? `f-${name}`} className="mb-1.5 block text-sm font-medium text-forest">
        {label}
      </label>
      {control}
      {hint && !err ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
      <FieldError name={name} />
    </div>
  );
}

export function SubmitButton({ children, pendingText, className, ...props }: ButtonProps & { pendingText?: string }) {
  const { pending } = useContext(FormCtx);
  const status = useFormStatus();
  const busy = pending || status.pending;
  return (
    <Button type="submit" disabled={busy || props.disabled} aria-busy={busy} className={cn(className)} {...props}>
      {busy && pendingText ? pendingText : children}
    </Button>
  );
}

export function useFormState() {
  return useContext(FormCtx);
}
