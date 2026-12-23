"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/lib/action";

const VARIANT = { primary: "btn-primary", outline: "btn-outline", danger: "btn-danger" } as const; // full names, so Tailwind can see them

type Props = {
  action: (previous: FormState, data: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submit?: string;
  variant?: "primary" | "outline" | "danger";
  confirm?: string;
  className?: string;
  resetOnSuccess?: boolean;
  hideSubmit?: boolean;
};

export function AdminForm({ action, children, submit = "Save", variant = "primary", confirm, className, resetOnSuccess, hideSubmit }: Props) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      className={className ?? "space-y-4"}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {children}
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-sale">
          {state.error}
        </p>
      )}
      {!hideSubmit && (
        <div className="flex items-center gap-3">
          <button className={VARIANT[variant]} disabled={pending}>
            {pending ? "Please wait…" : submit}
          </button>
          {state.ok && !pending && <span className="text-sm font-medium text-brand">Done ✓</span>}
        </div>
      )}
    </form>
  );
}
