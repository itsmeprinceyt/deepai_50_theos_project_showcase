import { redirect } from "next/navigation";
import Link from "next/link";
import { getSignedInUserId } from "@/lib/auth";
import { sanitizeNextPath } from "@/lib/redirect";
import { LoginForm } from "./login-form";

type Props = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export const metadata = { title: "Sign in · Theos" };

// Renders per request (reads the session to bounce signed-in users onward).
export const instant = false;

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = sanitizeNextPath(params.next);

  const userId = await getSignedInUserId();
  if (userId) redirect(next);

  return (
    <section className="flex flex-1 items-center justify-center px-4 py-14 sm:px-6">
      <div className="surface w-full max-w-sm p-6 sm:p-8">
        <h1 className="text-xl font-semibold text-zinc-50">Welcome back</h1>
        <p className="mt-1 text-sm text-zinc-400">Sign in with your username and password.</p>
        <LoginForm next={next} />
        <p className="mt-6 text-center text-sm text-zinc-400">
          No account?{" "}
          <Link href="/register" className="link-gold font-medium">
            Create one
          </Link>
        </p>
      </div>
    </section>
  );
}
