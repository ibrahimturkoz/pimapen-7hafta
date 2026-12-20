import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="border-border-strong flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center">
      <h2>{title}</h2>
      {description && <p className="text-muted max-w-prose">{description}</p>}
      {action && <div className="flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
