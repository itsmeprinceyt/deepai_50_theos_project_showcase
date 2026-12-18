import { redirect } from "next/navigation";
import Link from "next/link";
import { getSignedInUserId } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Create account · Theos" };

// Renders per request (reads the session to bounce signed-in users to the dashboard).
export const instant = false;

export default async function RegisterPage() {
  const userId = await getSignedInUserId();
  if (userId) redirect("/dashboard");

  return (
    <section className="flex flex-1 items-center justify-center px-4 py-14 sm:px-6">
      <div className="surface w-full max-w-sm p-6 sm:p-8">
        <h1 className="text-xl font-semibold text-zinc-50">Create your account</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Pick a unique username and a password to get started.
        </p>
        <RegisterForm />
        <p className="mt-6 text-center text-sm text-zinc-400">
          Already have an account?{" "}
          <Link href="/login" className="link-gold font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
