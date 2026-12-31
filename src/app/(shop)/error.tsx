"use client";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap flex min-h-[80svh] flex-col items-start justify-center gap-6 pt-24">
      <h1 className="display-lg">This page didn’t load</h1>
      <p className="max-w-lg">The shop could not be reached. Your bag is safe on this device. Try again, or come back in a few minutes.</p>
      <button className="btn btn-ink" onClick={reset}>Try again</button>
    </div>
  );
}
