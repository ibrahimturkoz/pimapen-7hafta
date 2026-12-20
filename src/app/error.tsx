"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main>
      <h1>Bir şeyler ters gitti</h1>
      <p role="alert">
        Sayfa yüklenemedi. Tekrar deneyin; sorun sürerse sayfayı yenileyin ya da biraz sonra yeniden
        gelin.
      </p>
      <button type="button" onClick={reset} style={{ minHeight: 44, minWidth: 44 }}>
        Tekrar dene
      </button>
    </main>
  );
}
