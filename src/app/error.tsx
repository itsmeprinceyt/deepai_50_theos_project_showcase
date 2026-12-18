"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <AlertTriangle className="h-9 w-9 text-gold-400" />
      <h1 className="mt-4 text-2xl font-semibold text-zinc-50">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-zinc-400">
        An unexpected error occurred while loading this page.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className="btn-primary">
          <RotateCcw className="h-4 w-4" />
          Try again
        </button>
        <Link href="/" className="btn-outline">
          Home
        </Link>
      </div>
    </section>
  );
}
