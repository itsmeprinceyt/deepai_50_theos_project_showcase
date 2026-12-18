import Link from "next/link";
import Image from "next/image";
import { ArrowRight, FolderKanban, ListChecks, UsersRound } from "lucide-react";

const highlights = [
  {
    icon: UsersRound,
    title: "Organizations & teams",
    text: "Invite friends, manage roles and collaborate on every project.",
  },
  {
    icon: FolderKanban,
    title: "Projects with your repos",
    text: "Group work by project and link straight to your GitHub repositories.",
  },
  {
    icon: ListChecks,
    title: "Issues with priorities",
    text: "Write issues in markdown, set priorities and track their status.",
  },
];

export default function Home() {
  return (
    <section className="relative mx-auto flex min-h-[calc(100svh-3.5rem)] w-full max-w-6xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      {/* Soft gold glow â€” the only decorative element on the page */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(217,184,92,0.14),transparent_60%)]"
      />
      <div className="mb-5 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.25em] text-gold-400">
        <Image src="/icon.svg" alt="" width={20} height={20} className="h-5 w-5" />
        Theos
      </div>
      <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-zinc-50 sm:text-5xl md:text-6xl">
        Showcase your projects,
        <span className="block text-gold-300">one issue at a time.</span>
      </h1>
      <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
        Create organizations, invite your team, attach GitHub repositories and track every
        issue from a single, focused workspace.
      </p>
      <Link href="/login" className="btn-primary mt-8 px-6 py-2.5 text-base">
        Get Started
        <ArrowRight className="h-4 w-4" />
      </Link>

      <div className="mt-14 grid w-full gap-4 sm:grid-cols-3">
        {highlights.map(({ icon: Icon, title, text }) => (
          <div key={title} className="surface p-5 text-left">
            <Icon className="h-5 w-5 text-gold-400" />
            <h2 className="mt-3 text-sm font-semibold text-zinc-100">{title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
