import { useId, type ReactNode, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { controlClasses, Field, fieldIds } from "./field";

export type SelectOption = { value: string; label: string; disabled?: boolean };

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  label: ReactNode;
  options: SelectOption[];
  placeholder?: string;
  hint?: ReactNode;
  error?: ReactNode;
};

export function Select({
  id,
  label,
  options,
  placeholder,
  hint,
  error,
  required,
  className,
  value,
  defaultValue,
  ...props
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const { hintId, errorId, describedBy } = fieldIds(selectId, hint, error);

  return (
    <Field
      id={selectId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      hintId={hintId}
      errorId={errorId}
    >
      <select
        id={selectId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(controlClasses, className)}
        value={value}
        defaultValue={
          value === undefined && defaultValue === undefined && placeholder !== undefined
            ? ""
            : defaultValue
        }
        {...props}
      >
        {placeholder !== undefined && (
          <option value="" disabled={required}>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
