import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProfileData } from "@/lib/queries";
import { ProfileView } from "./profile-view";

export const metadata = { title: "Profile · Theos" };

function ProfileSkeleton() {
  return (
    <div className="mx-auto w-full max-w-2xl animate-pulse px-4 py-8 sm:px-6 sm:py-10" aria-hidden>
      <div className="h-4 w-24 rounded bg-white/[0.06]" />
      <div className="surface mt-4 h-40" />
      <div className="surface mt-4 h-32" />
    </div>
  );
}

async function ProfileContent() {
  const user = await requireUser("/profile");
  const data = await getProfileData(user.id);
  if (!data) notFound();
  return <ProfileView user={data.user} stats={data.stats} />;
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
