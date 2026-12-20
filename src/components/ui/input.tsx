import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { controlClasses, Field, fieldIds } from "./field";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "children"> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
};

export function Input({ id, label, hint, error, required, className, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const { hintId, errorId, describedBy } = fieldIds(inputId, hint, error);

  return (
    <Field
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      hintId={hintId}
      errorId={errorId}
    >
      <input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(controlClasses, className)}
        {...props}
      />
    </Field>
  );
}
