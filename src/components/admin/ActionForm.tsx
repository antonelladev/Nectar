"use client";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

export type ActionResult = { ok: boolean; message: string; redirectTo?: string } | undefined;
type Action = (prev: ActionResult, formData: FormData) => Promise<ActionResult>;

/** Form bound to a server action, with inline success/error feedback. */
export function ActionForm({ action, children, className = "", resetOnSuccess = false, confirm }: { action: Action; children: React.ReactNode; className?: string; resetOnSuccess?: boolean; confirm?: string }) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
    >
      {children}
      {state && (
        <p role={state.ok ? "status" : "alert"} className={`mt-3 text-sm font-semibold ${state.ok ? "text-forest-600" : "text-red-700"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}

export function Submit({ children, variant = "dark", className = "" }: { children: React.ReactNode; variant?: "dark" | "ghost" | "danger"; className?: string }) {
  const { pending } = useFormStatus();
  const styles = { dark: "bg-forest text-cream hover:bg-forest-600", ghost: "ring-1 ring-ink/15 hover:ring-ink/40", danger: "bg-red-700 text-white hover:bg-red-800" }[variant];
  return (
    <button type="submit" disabled={pending} className={`inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-[0.14em] transition disabled:opacity-50 ${styles} ${className}`}>
      {pending ? "Saving…" : children}
    </button>
  );
}
