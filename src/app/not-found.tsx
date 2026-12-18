import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <Compass className="h-9 w-9 text-gold-400" />
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.25em] text-gold-400">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-zinc-50">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-zinc-400">
        The page you&apos;re looking for doesn&apos;t exist, or you don&apos;t have access to it.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn-outline">
          <ArrowLeft className="h-4 w-4" />
          Home
        </Link>
        <Link href="/dashboard" className="btn-primary">
          Go to dashboard
        </Link>
      </div>
    </section>
  );
}
