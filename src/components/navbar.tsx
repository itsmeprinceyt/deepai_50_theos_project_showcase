import Link from "next/link";
import { Home, UserRound } from "lucide-react";

// Deliberately does not read the session: the proxy (src/proxy.ts) sends guests
// from /profile to /login, so the layout can stay static.
export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/85 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <Link
          href="/"
          aria-label="Home"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-gold-300"
        >
          <Home className="h-[18px] w-[18px]" />
        </Link>

        <Link
          href="/profile"
          aria-label="Profile"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-zinc-300 transition-colors hover:border-gold-500/50 hover:text-gold-300"
        >
          <UserRound className="h-[18px] w-[18px]" />
        </Link>
      </nav>
    </header>
  );
}
