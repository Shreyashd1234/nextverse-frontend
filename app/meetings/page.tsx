"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Plus,
  Calendar,
  Clock,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileText,
  X,
} from "lucide-react";
import { api, type Lead, type Meeting, type MoMItem } from "@/lib/api";
import { useAppContext } from "@/context/AppContext";
import { ui } from "@/lib/ui";

const statusColors = {
  scheduled: "bg-blue-500/15 text-blue-200 border-blue-500/30",
  completed: "bg-green-500/15 text-green-200 border-green-500/30",
  cancelled: "bg-rose-500/15 text-rose-200 border-rose-500/30",
};

export default function MeetingsPage() {
  const { user } = useAppContext();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    scheduled_at: "",
    status: "scheduled",
    lead_id: "",
    remarks: "",
  });
  const [showMoMModal, setShowMoMModal] = useState(false);
  const [minutesMeeting, setMinutesMeeting] = useState<Meeting | null>(null);
  const [momUrl, setMomUrl] = useState<string | null>(null);
  const [momHistory, setMomHistory] = useState<MoMItem[]>([]);
  const [selectedHistory, setSelectedHistory] = useState<MoMItem | null>(null);
  const [generatingMoM, setGeneratingMoM] = useState(false);
  const [minutesForm, setMinutesForm] = useState({
    title: "",
    agenda: "",
    discussion: "",
    decisions: "",
    action_items: "",
  });

  useEffect(() => {
    if (!showMoMModal) {
      return;
    }

    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowMoMModal(false);
        setMomUrl(null);
      }
    };

    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [showMoMModal]);

  const loadMeetings = async () => {
    setLoading(true);
    setError(null);
    try {
      const [meetingsData, leadsData] = await Promise.all([api.getMeetings(), api.getLeads()]);
      setMeetings(meetingsData);
      setLeads(leadsData);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load meetings.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeetings();
  }, []);

  const upcomingIds = useMemo(
    () => {
      const nowTime = Date.now();

      return new Set(
        meetings
          .filter((m) => m.status === "scheduled" && new Date(m.scheduled_at).getTime() >= nowTime)
          .map((m) => m.id)
      );
    },
    [meetings]
  );

  const missedIds = useMemo(
    () => {
      const nowTime = Date.now();

      return new Set(
        meetings
          .filter((m) => m.status === "scheduled" && new Date(m.scheduled_at).getTime() < nowTime)
          .map((m) => m.id)
      );
    },
    [meetings]
  );

  const handleCreateMeeting = async () => {
    if (!form.title || !form.scheduled_at || !form.lead_id) {
      setError("Title, schedule, and lead are required.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.createMeeting({
        title: form.title,
        scheduled_at: new Date(form.scheduled_at).toISOString(),
        status: form.status,
        lead_id: Number(form.lead_id),
        remarks: form.remarks || undefined,
      });

      setForm({
        title: "",
        scheduled_at: "",
        status: "scheduled",
        lead_id: "",
        remarks: "",
      });
      await loadMeetings();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create meeting.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const markCompleted = async (meeting: Meeting) => {
    try {
      await api.updateMeeting(meeting.id, {
        title: meeting.title,
        scheduled_at: meeting.scheduled_at,
        status: "completed",
        remarks: meeting.remarks ?? "",
      });
      await loadMeetings();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update meeting.";
      setError(message);
      toast.error(message);
    }
  };

  const deleteMeeting = async (meetingId: number) => {
    if (!window.confirm("Delete this meeting?")) {
      return;
    }
    try {
      await api.deleteMeeting(meetingId);
      await loadMeetings();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete meeting.";
      setError(message);
      toast.error(message);
    }
  };

  const openMinutes = (meeting: Meeting) => {
    setMinutesMeeting(meeting);
    setMomUrl(null);
    setSelectedHistory(null);
    setMinutesForm({
      title: `${meeting.title} - Minutes`,
      agenda: "",
      discussion: "",
      decisions: "",
      action_items: "",
    });
    setShowMoMModal(true);

    api
      .getMeetingMoMHistory()
      .then((history) => setMomHistory(history))
      .catch(() => setMomHistory([]));
  };

  const canGenerate = user?.role === "growth" || user?.role === "admin";
  const selectedClient = leads.find((lead) => lead.id === minutesMeeting?.lead_id) ?? null;

  const handleGenerateMoM = async (
    e?: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>
  ) => {
    e?.preventDefault();

    const meeting_title = minutesForm.title;
    const client_name = selectedClient?.business_name ?? "";
    const date = minutesMeeting?.scheduled_at ?? "";
    const agenda = minutesForm.agenda;
    const discussion_points = minutesForm.discussion;
    const decisions = minutesForm.decisions;
    const actions = minutesForm.action_items;

    if (!meeting_title || !client_name || !agenda || !discussion_points || !decisions || !actions) {
      alert("Fill all fields");
      return;
    }

    try {
      setGeneratingMoM(true);

      const data = await api.generateMeetingMoM({
        meeting_title,
        client_name,
        date,
        discussion_points,
        decisions,
      });

      if (minutesMeeting?.id && data?.formatted_text) {
        const saveRes = await api.saveMeetingMoM({
          meeting_id: minutesMeeting.id,
          title: data.title ?? meeting_title,
          client_name,
          agenda,
          discussion: discussion_points,
          decisions,
          actions,
        });

        if (saveRes.file_url) {
          setMomUrl(saveRes.file_url);
        }

        const history = await api.getMeetingMoMHistory();
        setMomHistory(history);
        toast.success("MoM Generated Successfully");
      }
    } catch (err) {
      toast.error("Failed to generate MoM");
    } finally {
      setGeneratingMoM(false);
    }
  };

  return (
    <div className={`${ui.layout} text-sm md:text-base`}>
      <section className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <h1 className={`${ui.title} text-3xl md:text-4xl`}>Meetings</h1>
          <p className={`${ui.subtext} max-w-2xl leading-relaxed`}>
            Schedule, track, and manage all your meetings.
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] transition-all duration-250 ease-out hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(99,102,241,0.42)] md:w-auto"
        >
          <Plus size={18} />
          Schedule Meeting
        </motion.button>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}
      <section className={ui.card}>
        <h2 className="mb-4 text-base font-semibold text-white">Schedule Meeting</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <input
            placeholder="Meeting title"
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            className="rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
          />
          <input
            type="datetime-local"
            value={form.scheduled_at}
            onChange={(e) => setForm((prev) => ({ ...prev, scheduled_at: e.target.value }))}
            className="rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 outline-none focus:border-indigo-500/40"
          />
          <select
            value={form.lead_id}
            onChange={(e) => setForm((prev) => ({ ...prev, lead_id: e.target.value }))}
            className="rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 outline-none focus:border-indigo-500/40"
          >
            <option value="">Select lead</option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.business_name}
              </option>
            ))}
          </select>
          <input
            placeholder="Remarks"
            value={form.remarks}
            onChange={(e) => setForm((prev) => ({ ...prev, remarks: e.target.value }))}
            className="rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
          />
        </div>
        <div className="mt-4">
          <button
            type="button"
            onClick={handleCreateMeeting}
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] transition-all duration-250 ease-out hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(99,102,241,0.42)] disabled:opacity-60 md:w-auto"
          >
            <Plus size={18} />
            {submitting ? "Scheduling..." : "Schedule Meeting"}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl bg-[rgba(17,24,39,0.5)] p-6 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(148,163,184,0.07),0_14px_34px_rgba(2,6,23,0.28)]"
              >
                <div className="h-5 w-48 animate-pulse rounded bg-slate-700/40" />
                <div className="mt-4 h-4 w-32 animate-pulse rounded bg-slate-700/40" />
                <div className="mt-2 h-4 w-24 animate-pulse rounded bg-slate-700/40" />
              </div>
            ))
          : null}
        {meetings.map((meeting, index) => (
          <motion.article
            key={meeting.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -4, scale: 1.02 }}
            className={`rounded-2xl bg-[rgba(17,24,39,0.5)] p-6 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(148,163,184,0.07),0_14px_34px_rgba(2,6,23,0.28)] transition-all duration-250 ease-out hover:shadow-[inset_0_1px_0_rgba(148,163,184,0.1),0_0_24px_rgba(99,102,241,0.28)] ${
              upcomingIds.has(meeting.id)
                ? "ring-1 ring-indigo-400/30"
                : missedIds.has(meeting.id)
                  ? "ring-1 ring-rose-400/25"
                  : ""
            }`}
          >
            <div className="mb-4 flex items-start justify-between">
              <h3 className="max-w-xs text-lg font-semibold text-white">{meeting.title}</h3>
              <span
                className={`inline-flex rounded-lg px-3 py-1 text-xs font-medium border ${
                  statusColors[meeting.status as keyof typeof statusColors] ||
                  "bg-slate-500/15 text-slate-200 border-slate-500/30"
                }`}
              >
                {meeting.status.charAt(0).toUpperCase() + meeting.status.slice(1)}
              </span>
            </div>

            <div className="space-y-3 text-sm text-slate-300/85">
              <div className="flex items-center gap-3">
                <Calendar size={16} className="text-indigo-400" />
                {new Date(meeting.scheduled_at).toLocaleDateString()}
              </div>
              <div className="flex items-center gap-3">
                <Clock size={16} className="text-indigo-400" />
                {new Date(meeting.scheduled_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
              <div className="flex items-center gap-3 text-xs">
                {upcomingIds.has(meeting.id) ? (
                  <span className="inline-flex items-center gap-1 text-indigo-200">
                    <Clock size={14} /> Upcoming
                  </span>
                ) : null}
                {missedIds.has(meeting.id) ? (
                  <span className="inline-flex items-center gap-1 text-rose-200">
                    <AlertTriangle size={14} /> Missed
                  </span>
                ) : null}
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                {meeting.status !== "completed" ? (
                  <button
                    type="button"
                    onClick={() => markCompleted(meeting)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-500/30 px-3 py-1.5 text-xs text-slate-200 hover:border-emerald-400/50 hover:text-emerald-200"
                  >
                    <CheckCircle2 size={14} /> Complete
                  </button>
                ) : null}
                {meeting.status === "completed" && (user?.role === "growth" || user?.role === "admin") ? (
                  <button
                    type="button"
                    onClick={() => openMinutes(meeting)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-500/30 px-3 py-1.5 text-xs text-slate-200 hover:border-indigo-400/50 hover:text-indigo-200"
                  >
                    <FileText size={14} /> Minutes
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => deleteMeeting(meeting.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-500/30 px-3 py-1.5 text-xs text-slate-200 hover:border-rose-400/50 hover:text-rose-200"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      {!loading && meetings.length === 0 && (
        <div className="rounded-2xl bg-[rgba(17,24,39,0.5)] p-12 text-center backdrop-blur-xl">
          <p className="text-sm text-slate-400">No meetings scheduled.</p>
        </div>
      )}

      {showMoMModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-xl bg-[#111] p-4 shadow-md"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Minutes of Meeting</h2>
              <button
                type="button"
                onClick={() => setShowMoMModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleGenerateMoM}>
              <div className="mx-auto max-w-xl space-y-4">
                <div className="space-y-3">
                  <input
                    value={minutesForm.title}
                    onChange={(e) => setMinutesForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Title"
                    className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
                  />
                  <textarea
                    value={minutesForm.agenda}
                    onChange={(e) => setMinutesForm((prev) => ({ ...prev, agenda: e.target.value }))}
                    placeholder="Agenda"
                    rows={2}
                    className="h-20 w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
                  />
                  <textarea
                    value={minutesForm.discussion}
                    onChange={(e) => setMinutesForm((prev) => ({ ...prev, discussion: e.target.value }))}
                    placeholder="Discussion"
                    rows={3}
                    className="h-20 w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
                  />
                  <textarea
                    value={minutesForm.decisions}
                    onChange={(e) => setMinutesForm((prev) => ({ ...prev, decisions: e.target.value }))}
                    placeholder="Decisions"
                    rows={3}
                    className="h-20 w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
                  />
                  <textarea
                    value={minutesForm.action_items}
                    onChange={(e) => setMinutesForm((prev) => ({ ...prev, action_items: e.target.value }))}
                    placeholder="Action items"
                    rows={3}
                    className="h-20 w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
                  />
                </div>
              </div>

              {momUrl ? (
                <div className="mt-4 space-y-3">
                  <a
                    href={momUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={`block w-full text-center ${ui.buttonSecondary}`}
                  >
                    View PDF
                  </a>

                  <a
                    href={momUrl}
                    download
                    className={`block w-full text-center ${ui.buttonPrimary}`}
                  >
                    Download PDF
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      const phone = (selectedClient?.phone ?? "").replace(/\D/g, "");

                      if (!phone) {
                        toast.error("Client phone number is missing");
                        return;
                      }

                      const message = "Hi, please find your Minutes of Meeting attached.";
                      const whatsapp = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
                      window.open(whatsapp, "_blank");
                    }}
                    className="w-full rounded-lg bg-green-600 px-4 py-2 text-white transition hover:bg-green-500"
                  >
                    Open WhatsApp
                  </button>

                  <p className="text-center text-xs text-gray-400">
                    Download the PDF and attach it manually in WhatsApp
                  </p>
                </div>
              ) : null}

              <div className="mt-5 rounded-2xl border border-slate-600/30 bg-slate-900/30 p-4">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-indigo-200">MoM History</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {momHistory.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedHistory(item)}
                        className="w-full rounded-xl bg-white/5 px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/10"
                      >
                        <p className="font-medium">{item.title}</p>
                        <p className="text-xs text-slate-400">{new Date(item.created_at).toLocaleString()}</p>
                      </button>
                    ))}
                    {momHistory.length === 0 ? <p className="text-sm text-slate-400">No MoM history found.</p> : null}
                  </div>
                  <div className="rounded-xl bg-white/5 p-3">
                    <h4 className="text-sm font-medium text-slate-100">{selectedHistory?.title ?? "Select history item"}</h4>
                    <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                      {selectedHistory?.content ?? "Choose a MoM entry to view full content."}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowMoMModal(false);
                    setMomUrl(null);
                  }}
                  className="w-full rounded-xl border border-slate-600/30 px-4 py-2 text-sm text-slate-200 hover:bg-white/10 md:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGenerateMoM}
                  disabled={generatingMoM || !canGenerate}
                  className="w-full rounded-xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] hover:shadow-[0_0_20px_rgba(99,102,241,0.42)] disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
                >
                  {generatingMoM ? "Generating..." : "Generate MoM"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      ) : null}
    </div>
  );
}
