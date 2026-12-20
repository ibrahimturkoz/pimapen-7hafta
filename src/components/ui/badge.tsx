import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-surface text-fg border-border",
  info: "bg-info-bg text-info-fg border-info-fg",
  success: "bg-success-bg text-success-fg border-success-fg",
  warning: "bg-warning-bg text-warning-fg border-warning-fg",
  danger: "bg-danger-bg text-danger-fg border-danger-fg",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-semibold",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
