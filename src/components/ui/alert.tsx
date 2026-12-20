import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type AlertTone = "info" | "success" | "warning" | "danger";

const tones: Record<AlertTone, string> = {
  info: "bg-info-bg border-info-fg",
  success: "bg-success-bg border-success-fg",
  warning: "bg-warning-bg border-warning-fg",
  danger: "bg-danger-bg border-danger-fg",
};

export function Alert({
  tone = "info",
  title,
  action,
  className,
  children,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  const urgent = tone === "danger" || tone === "warning";
  return (
    <div
      role={urgent ? "alert" : "status"}
      className={cn(
        "text-fg flex flex-col gap-2 rounded-md border-l-4 p-4",
        tones[tone],
        className,
      )}
    >
      {title && <p className="font-semibold">{title}</p>}
      {children && <div>{children}</div>}
      {action && <div className="flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}
