import type { ReactNode } from "react";

export function ErrorState({
  title = "Bir şeyler ters gitti",
  description = "Tekrar deneyin; sorun sürerse sayfayı yenileyin ya da biraz sonra yeniden gelin.",
  action,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="bg-danger-bg border-danger-fg text-fg flex flex-col items-center gap-3 rounded-lg border p-6 text-center"
    >
      <h2>{title}</h2>
      <p className="max-w-prose">{description}</p>
      {action && <div className="flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
