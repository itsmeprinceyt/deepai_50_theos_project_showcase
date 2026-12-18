import { Suspense } from "react";
import { DashboardContent } from "./dashboard-content";

export const metadata = { title: "Dashboard · Theos" };

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl animate-pulse px-4 py-8 sm:px-6 sm:py-10" aria-hidden>
      <div className="h-4 w-24 rounded bg-white/[0.06]" />
      <div className="mt-3 h-8 w-64 rounded bg-white/[0.07]" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="surface h-44 p-4" />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
