"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { api, type ServiceItem } from "@/lib/api";
import { ui } from "@/lib/ui";

export default function ClientServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.getClientServices();
        setServices(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load services.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <div className={`${ui.layout} text-sm md:text-base`}>
      <section className="space-y-2">
        <h1 className={`${ui.title} text-3xl md:text-4xl`}>Services</h1>
        <p className={`${ui.subtext} max-w-2xl leading-relaxed`}>
          Services included in your engagement with Nextverse.
        </p>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-44 animate-pulse rounded-2xl bg-[rgba(17,24,39,0.5)]" />
            ))
          : services.map((service, idx) => (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                className={`${ui.card} p-6 transition-all duration-250 hover:shadow-[0_0_24px_rgba(99,102,241,0.28)]`}
              >
                <div className="mb-4 inline-flex rounded-lg bg-indigo-500/15 p-2 text-indigo-200">
                  <Sparkles size={16} />
                </div>
                <h2 className="text-lg font-semibold text-white">{service.name}</h2>
                <p className="mt-2 text-sm text-slate-300/85">{service.description}</p>
                <p className="mt-1 text-xs text-slate-400">
                  Price: ${Number(service.price ?? 0).toFixed(2)}
                </p>
                <span className="mt-4 inline-flex rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-200">
                  {service.status}
                </span>
              </motion.article>
            ))}
      </section>
    </div>
  );
}
