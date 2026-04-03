"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppContext } from "@/context/AppContext";
import GrowthDashboardPage from "../growth/dashboard/page";

export default function DashboardPage() {
  const router = useRouter();
  const { initialized, isAuthenticated, user } = useAppContext();

  useEffect(() => {
    if (!initialized || !isAuthenticated) {
      return;
    }

    if (user?.role === "admin") {
      router.replace("/admin/dashboard");
      return;
    }

    if (user?.role === "client") {
      router.replace("/client/dashboard");
    }
  }, [initialized, isAuthenticated, router, user?.role]);

  if (initialized && isAuthenticated && user?.role === "growth") {
    return <GrowthDashboardPage />;
  }

  return (
    <div className="space-y-6">
      <div className="animate-pulse space-y-3">
        <div className="h-7 w-52 rounded bg-gray-800" />
        <div className="h-4 w-72 rounded bg-gray-800" />
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-32 rounded-xl bg-gray-800/80 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
