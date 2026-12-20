import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const controlClasses = cn(
  "block min-h-touch w-full rounded-md border border-border-strong bg-bg px-3 py-2 text-base text-fg",
  "placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface",
  "aria-invalid:border-danger",
);

export function fieldIds(id: string, hint?: ReactNode, error?: ReactNode) {
  const hintId = hint ? `${id}-ipucu` : undefined;
  const errorId = error ? `${id}-hata` : undefined;
  return {
    hintId,
    errorId,
    describedBy: [hintId, errorId].filter(Boolean).join(" ") || undefined,
  };
}

export function Field({
  id,
  label,
  hint,
  error,
  required,
  hintId,
  errorId,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  hintId?: string;
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
        {required && (
          <span className="text-muted font-normal">
            {" "}
            <span aria-hidden="true">*</span>
            <span className="sr-only">(zorunlu)</span>
          </span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="text-muted text-sm">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={errorId} className="text-danger text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}
