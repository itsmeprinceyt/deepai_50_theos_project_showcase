import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
        <p>
          <span className="font-medium text-gold-400">Theos</span> · Project Showcase
        </p>
        <p className="flex items-center gap-4">
          <Link href="/" className="transition-colors hover:text-zinc-300">
            Home
          </Link>
          <Link href="/dashboard" className="transition-colors hover:text-zinc-300">
            Dashboard
          </Link>
          <span>© Theos</span>
        </p>
      </div>
    </footer>
  );
}
