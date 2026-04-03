"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Calendar, Clock } from "lucide-react";
import { api, type ClientMeetingsData } from "@/lib/api";
import { ui } from "@/lib/ui";

export default function ClientMeetingsPage() {
  const [data, setData] = useState<ClientMeetingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.getClientMeetings();
        setData(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load meetings.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <div className={`${ui.layout} text-sm md:text-base`}>
      <section className="space-y-2">
        <h1 className={`${ui.title} text-3xl md:text-4xl`}>Meetings</h1>
        <p className={`${ui.subtext} max-w-2xl leading-relaxed`}>
          Upcoming calls, past sessions, and meeting summaries.
        </p>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-36 animate-pulse rounded-2xl bg-[rgba(17,24,39,0.5)]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-indigo-200">Upcoming</h2>
            {(data?.upcoming ?? []).map((meeting, idx) => (
              <motion.article
                key={meeting.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className={`${ui.card} p-5`}
              >
                <h3 className="text-base font-semibold text-white">{meeting.title}</h3>
                <div className="mt-3 space-y-2 text-sm text-slate-300/90">
                  <div className="flex items-center gap-2"><Calendar size={15} />{new Date(meeting.scheduled_at).toLocaleDateString()}</div>
                  <div className="flex items-center gap-2"><Clock size={15} />{new Date(meeting.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                </div>
              </motion.article>
            ))}
            {(data?.upcoming ?? []).length === 0 ? <p className="text-sm text-slate-400">No data available</p> : null}
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-indigo-200">Past Meetings</h2>
            {(data?.past ?? []).map((meeting, idx) => (
              <motion.article
                key={meeting.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className={`${ui.card} p-5`}
              >
                <h3 className="text-base font-semibold text-white">{meeting.title}</h3>
                <p className="mt-2 text-sm text-slate-300/85">Status: {meeting.status}</p>
                {meeting.minutes ? <p className="mt-3 text-xs text-slate-300">{meeting.minutes.summary}</p> : null}
                {!meeting.minutes ? <p className="mt-3 text-xs text-slate-400">No data available</p> : null}
              </motion.article>
            ))}
            {(data?.past ?? []).length === 0 ? <p className="text-sm text-slate-400">No data available</p> : null}
          </section>
        </div>
      )}
    </div>
  );
}
