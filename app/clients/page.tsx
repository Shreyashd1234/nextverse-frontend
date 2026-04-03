"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, BadgeDollarSign, CalendarClock, BadgeCheck, Copy } from "lucide-react";
import { api, type Client } from "@/lib/api";
import { ui } from "@/lib/ui";
import toast from "react-hot-toast";

type TemporaryCredentials = {
  leadId: number;
  email: string;
  password: string;
};

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<TemporaryCredentials | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("latest_client_credentials");
    if (stored) {
      try {
        setCredentials(JSON.parse(stored) as TemporaryCredentials);
      } catch {
        sessionStorage.removeItem("latest_client_credentials");
      }
    }
  }, []);

  useEffect(() => {
    const loadClients = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.getClients();
        setClients(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load clients.");
      } finally {
        setLoading(false);
      }
    };

    loadClients();
  }, []);

  const activeCount = useMemo(
    () => clients.filter((c) => (c.stage || "").toLowerCase() !== "inactive").length,
    [clients]
  );

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copied.");
    } catch {
      toast.error("Copy failed.");
    }
  };

  const dismissCredentials = () => {
    sessionStorage.removeItem("latest_client_credentials");
    setCredentials(null);
  };

  return (
    <div className={`${ui.layout} text-sm md:text-base`}>
      <section className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <h1 className={`${ui.title} text-3xl md:text-4xl`}>Clients</h1>
          <p className={`${ui.subtext} max-w-2xl leading-relaxed`}>
            View and manage all your client relationships. {activeCount} active client{activeCount !== 1 ? "s" : ""}.
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] transition-all duration-250 ease-out hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(99,102,241,0.42)]"
        >
          <Plus size={18} />
          Add Client
        </motion.button>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      {credentials ? (
        <section className={`${ui.card} border border-emerald-500/35`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">New Client Credentials (Show Once)</h2>
              <p className="mt-1 text-xs text-slate-400">Share securely with the client, then dismiss.</p>
            </div>
            <button type="button" onClick={dismissCredentials} className="text-xs text-slate-300 hover:text-white">
              Dismiss
            </button>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-200">
              <span className="truncate">{credentials.email}</span>
              <button type="button" onClick={() => copyText(credentials.email)} className="text-slate-300 hover:text-white">
                <Copy size={14} />
              </button>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-200">
              <span>{credentials.password}</span>
              <button type="button" onClick={() => copyText(credentials.password)} className="text-slate-300 hover:text-white">
                <Copy size={14} />
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-1 lg:grid-cols-2">
        {loading
          ? Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className={ui.card}
              >
                <div className="h-5 w-44 animate-pulse rounded bg-slate-700/50" />
                <div className="mt-3 h-4 w-28 animate-pulse rounded bg-slate-700/50" />
                <div className="mt-5 h-4 w-32 animate-pulse rounded bg-slate-700/50" />
              </div>
            ))
          : null}
        {clients.map((client, index) => (
          <motion.article
            key={client.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -4 }}
            className={`${ui.card} transition-all duration-250 ease-out hover:shadow-[inset_0_1px_0_rgba(148,163,184,0.1),0_0_24px_rgba(99,102,241,0.28)]`}
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">{client.client_code}</h3>
                <p className="mt-1 text-sm text-indigo-300">{client.service_type}</p>
              </div>
              <div
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  (client.stage || "").toLowerCase() === "converted"
                    ? "bg-green-500/15 text-green-200"
                    : "bg-slate-500/15 text-slate-300"
                }`}
              >
                {client.stage || "Unknown"}
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-600/20 pt-4 text-sm text-slate-300/85">
              <div className="flex items-center gap-3">
                <BadgeCheck size={16} className="text-indigo-400" />
                Lead #{client.lead_id}
              </div>
              <div className="flex items-center gap-3">
                <BadgeDollarSign size={16} className="text-indigo-400" />
                {client.price ? `$${client.price}` : "Price not set"}
              </div>
              <div className="flex items-center gap-3">
                <CalendarClock size={16} className="text-indigo-400" />
                {client.timeline || "Timeline not set"}
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      {!loading && clients.length === 0 && (
        <div className={`${ui.card} p-12 text-center`}>
          <p className="text-sm text-slate-400">No clients found.</p>
        </div>
      )}
    </div>
  );
}
