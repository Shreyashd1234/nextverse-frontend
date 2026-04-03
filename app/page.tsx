"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppContext } from "@/context/AppContext";

export default function Home() {
  const router = useRouter();
  const { defaultRoute } = useAppContext();

  useEffect(() => {
    router.push(defaultRoute);
  }, [defaultRoute, router]);

  return (
    <div className="min-h-screen px-6 py-12">
      <div className="animate-pulse space-y-3">
        <div className="h-7 w-44 rounded bg-gray-800" />
        <div className="h-4 w-72 rounded bg-gray-800" />
      </div>
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-28 rounded-xl bg-gray-800/80 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
