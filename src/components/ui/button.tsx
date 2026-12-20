import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border border-border-strong bg-bg text-fg hover:bg-surface",
  ghost: "text-primary hover:bg-surface",
  danger: "bg-danger text-on-danger hover:bg-danger-hover",
};

export function buttonClasses({
  variant = "primary",
  fullWidth = false,
  className,
}: { variant?: ButtonVariant; fullWidth?: boolean; className?: string } = {}): string {
  return cn(
    "inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-md px-4 py-2",
    "font-semibold no-underline transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-60",
    variants[variant],
    fullWidth && "w-full",
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  loading?: boolean;
};

export function Button({
  variant,
  fullWidth,
  loading = false,
  className,
  type = "button",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
}
