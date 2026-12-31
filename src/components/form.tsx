"use client";
import clsx from "clsx";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { useId } from "react";

type Common = { label: string; error?: string; hint?: string; optional?: boolean; wrapClass?: string };
type FieldProps = Common &
  (
    | ({ as?: "input" } & React.InputHTMLAttributes<HTMLInputElement>)
    | ({ as: "textarea" } & React.TextareaHTMLAttributes<HTMLTextAreaElement>)
    | ({ as: "select" } & React.SelectHTMLAttributes<HTMLSelectElement>)
  );

/** Label, control, hint and error, wired together for screen readers. */
export function Field({ label, error, hint, optional, wrapClass, as = "input", ...props }: FieldProps) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const shared = { ...props, id, className: clsx("field", props.className), "aria-invalid": error ? true : undefined, "aria-describedby": described };
  return (
    <div className={wrapClass}>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}{optional && <span className="font-normal text-ink/75"> (optional)</span>}</label>
      {as === "textarea" ? <textarea {...(shared as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
        : as === "select" ? <select {...(shared as React.SelectHTMLAttributes<HTMLSelectElement>)} />
        : <input {...(shared as React.InputHTMLAttributes<HTMLInputElement>)} />}
      {hint && <p id={`${id}-hint`} className="mt-1 text-[0.95rem] text-ink/75">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-[0.95rem] text-wine">{error}</p>}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "error" | "ok" | "info"; children: React.ReactNode }) {
  const Icon = { error: CircleAlert, ok: CircleCheck, info: Info }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={clsx("flex gap-3 border-l-2 bg-white px-4 py-3 text-ink", tone === "error" ? "border-wine" : tone === "ok" ? "border-ok" : "border-gold")}>
      <Icon size={20} strokeWidth={1.6} aria-hidden className={clsx("mt-1 shrink-0", tone === "error" ? "text-wine" : tone === "ok" ? "text-ok" : "text-gold")} />
      <div>{children}</div>
    </div>
  );
}
