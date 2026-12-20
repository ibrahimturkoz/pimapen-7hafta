"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState title="Sayfa yüklenemedi" action={<Button onClick={reset}>Tekrar dene</Button>} />
  );
}
