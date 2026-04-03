"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield, Users, Briefcase, Calendar, LineChart, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { api, type AdminDashboardData, type Note, type PaymentItem, type Project } from "@/lib/api";
import { useAppContext } from "@/context/AppContext";

type ProjectStatusEditor = {
  progress: number;
  status_label: string;
  is_live: boolean;
  downtime_reason: string;
};

type PaymentDraft = {
  project_id: string;
  type: "advance" | "final" | "renewal";
  amount: string;
  due_date: string;
  status: "pending" | "paid";
};

export default function AdminDashboardPage() {
  const { initialized, isAuthenticated } = useAppContext();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteContent, setNoteContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submittingNote, setSubmittingNote] = useState(false);
  const [updatingProjectId, setUpdatingProjectId] = useState<number | null>(null);
  const [projectStatusDrafts, setProjectStatusDrafts] = useState<Record<number, ProjectStatusEditor>>({});
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentDraft, setPaymentDraft] = useState<PaymentDraft>({
    project_id: "",
    type: "advance",
    amount: "",
    due_date: "",
    status: "pending",
  });
  const [error, setError] = useState<string | null>(null);
  const cardClass = "bg-[#111] rounded-xl p-4 shadow-md";

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashboard, noteData, paymentData] = await Promise.all([api.getAdminDashboard(), api.getNotes(), api.getPayments()]);
      setData(dashboard);
      setNotes(Array.isArray(noteData) ? noteData : []);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load admin dashboard.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialized || !isAuthenticated) {
      return;
    }

    load();
  }, [initialized, isAuthenticated]);

  useEffect(() => {
    const projects = data?.all_projects ?? [];

    setProjectStatusDrafts((prev) => {
      const next: Record<number, ProjectStatusEditor> = {};

      for (const project of projects) {
        next[project.id] = prev[project.id] ?? {
          progress: Number(project.progress ?? 0),
          status_label: project.status_label ?? "Planning",
          is_live: Boolean(project.is_live ?? true),
          downtime_reason: project.downtime_reason ?? "",
        };
      }

      return next;
    });
  }, [data?.all_projects]);

  const createNote = async () => {
    if (!noteContent.trim()) {
      setError("Note content is required.");
      toast.error("Note content is required.");
      return;
    }

    setSubmittingNote(true);
    try {
      await api.createNote({ title: "Admin Note", content: noteContent.trim() });
      setNoteContent("");
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create note.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmittingNote(false);
    }
  };

  const deleteNote = async (id: number) => {
    try {
      await api.deleteNote(id);
      setNotes((prev) => prev.filter((note) => note.id !== id));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete note.";
      setError(message);
      toast.error(message);
    }
  };

  const reassignGrowth = async (project: Project, nextGrowthId: number | null) => {
    setUpdatingProjectId(project.id);
    setError(null);

    try {
      const updated = await api.updateProject(project.id, { growth_id: nextGrowthId });
      setData((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          all_projects: prev.all_projects.map((item) => (item.id === updated.id ? updated : item)),
        };
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to reassign growth user.";
      setError(message);
      toast.error(message);
    } finally {
      setUpdatingProjectId(null);
    }
  };

  const updateProjectStatusDraft = (projectId: number, patch: Partial<ProjectStatusEditor>) => {
    setProjectStatusDrafts((prev) => {
      const current = prev[projectId] ?? { progress: 0, status_label: "Planning", is_live: true, downtime_reason: "" };

      return {
        ...prev,
        [projectId]: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const saveProjectStatus = async (projectId: number) => {
    const draft = projectStatusDrafts[projectId];
    if (!draft) {
      return;
    }

    setUpdatingProjectId(projectId);
    setError(null);

    try {
      const response = await api.updateProjectStatus(projectId, {
        progress: Math.max(0, Math.min(100, Math.round(draft.progress))),
        status_label: draft.status_label.trim() || "Planning",
        is_live: draft.is_live,
        downtime_reason: draft.is_live ? null : draft.downtime_reason,
      });

      setData((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          all_projects: prev.all_projects.map((item) =>
            item.id === projectId
              ? {
                  ...item,
                  progress: response.data.progress,
                      status_label: response.data.status_label,
                  is_live: response.data.is_live,
                  downtime_reason: response.data.downtime_reason,
                      last_updated_at: response.data.last_updated_at,
                }
              : item
          ),
        };
      });

      setProjectStatusDrafts((prev) => ({
        ...prev,
        [projectId]: {
          progress: response.data.progress,
          status_label: response.data.status_label,
          is_live: response.data.is_live,
          downtime_reason: response.data.downtime_reason ?? "",
        },
      }));
      toast.success("Project status updated.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update project status.";
      setError(message);
      toast.error(message);
    } finally {
      setUpdatingProjectId(null);
    }
  };

  const createPayment = async () => {
    if (!paymentDraft.project_id || !paymentDraft.amount) {
      toast.error("Project and amount are required.");
      return;
    }

    setSubmittingPayment(true);
    try {
      const created = await api.createPayment({
        project_id: Number(paymentDraft.project_id),
        type: paymentDraft.type,
        amount: Number(paymentDraft.amount),
        status: paymentDraft.status,
        due_date: paymentDraft.due_date || null,
      });

      setPayments((prev) => [created, ...prev]);
      setPaymentDraft({ project_id: "", type: "advance", amount: "", due_date: "", status: "pending" });
      toast.success("Payment entry created.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create payment.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmittingPayment(false);
    }
  };

  const updatePaymentStatus = async (paymentId: number, status: "pending" | "paid") => {
    try {
      const updated = await api.updatePayment(paymentId, { status });
      setPayments((prev) => prev.map((item) => (item.id === paymentId ? updated : item)));
      toast.success("Payment status updated.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update payment.";
      setError(message);
      toast.error(message);
    }
  };

  const cards = [
    { title: "Total Leads", value: data?.stats.leads ?? 0, icon: LineChart },
    { title: "Total Clients", value: data?.stats.clients ?? 0, icon: Briefcase },
    { title: "Total Meetings", value: data?.stats.meetings ?? 0, icon: Calendar },
    { title: "Total Users", value: data?.stats.users ?? 0, icon: Users },
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-[0.025em] text-white md:text-4xl">Admin Control Center</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300/85">
          Full-system visibility across users, projects, and performance metrics.
        </p>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {(loading ? Array.from({ length: 4 }).map((_, i) => ({ title: String(i), value: "...", icon: Shield })) : cards).map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.article
              key={card.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              className={cardClass}
            >
              <div className="mb-3 inline-flex rounded-lg bg-indigo-500/15 p-2 text-indigo-200"><Icon size={16} /></div>
              <p className="text-sm text-gray-400">{card.title}</p>
              <p className="mt-2 text-2xl font-semibold text-white">{card.value}</p>
            </motion.article>
          );
        })}
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className={cardClass}>
          <h2 className="mb-4 text-lg font-semibold">Recent Users</h2>
          <div className="space-y-2">
            {(data?.recent_users ?? []).map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm">
                <span className="text-slate-100">{u.name}</span>
                <span className="text-slate-300/85">{u.role}</span>
              </div>
            ))}
            {(data?.recent_users ?? []).length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
          </div>
        </article>

        <article className={cardClass}>
          <h2 className="mb-4 text-lg font-semibold">Recent Projects</h2>
          <div className="space-y-2">
            {(data?.recent_projects ?? []).map((project) => (
              <div key={project.id} className="rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
                {project.name} <span className="text-xs text-slate-400">({project.type})</span>
              </div>
            ))}
            {(data?.recent_projects ?? []).length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className={cardClass}>
          <h2 className="mb-4 text-lg font-semibold">All Projects</h2>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {(data?.all_projects ?? []).map((project) => {
              const statusDraft = projectStatusDrafts[project.id] ?? {
                progress: Number(project.progress ?? 0),
                status_label: project.status_label ?? "Planning",
                is_live: Boolean(project.is_live ?? true),
                downtime_reason: project.downtime_reason ?? "",
              };

              return (
              <div key={project.id} className="rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
                <p className="font-medium">{project.name}</p>
                <p className="text-xs text-slate-400">{project.status_label || project.status} • {project.progress}% • Client {project.client?.client_code ?? project.client_id}</p>
                <p className="mt-1 text-xs text-slate-500">Last updated: {project.last_updated_at ? new Date(project.last_updated_at).toLocaleString() : "Not updated yet"}</p>
                <div className="mt-2 flex items-center gap-2">
                  <label className="text-xs text-slate-400">Growth:</label>
                  <select
                    className="rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1 text-xs text-slate-100"
                    value={project.growth_id ?? ""}
                    disabled={updatingProjectId === project.id}
                    onChange={(event) => {
                      const value = event.target.value;
                      reassignGrowth(project, value ? Number(value) : null);
                    }}
                  >
                    <option value="">Unassigned</option>
                    {(data?.growth_users ?? []).map((growthUser) => (
                      <option key={growthUser.id} value={growthUser.id}>
                        {growthUser.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-3 grid gap-2 rounded-lg border border-slate-700/50 bg-slate-900/20 p-3">
                  <div className="grid gap-2 md:grid-cols-2">
                    <label className="text-xs text-slate-300">
                      Progress (%)
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={statusDraft.progress}
                        onChange={(event) =>
                          updateProjectStatusDraft(project.id, {
                            progress: Number(event.target.value || 0),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>

                    <label className="text-xs text-slate-300">
                      Status Label
                      <input
                        type="text"
                        value={statusDraft.status_label}
                        onChange={(event) =>
                          updateProjectStatusDraft(project.id, {
                            status_label: event.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>

                    <label className="text-xs text-slate-300">
                      Website Status
                      <select
                        value={statusDraft.is_live ? "live" : "down"}
                        onChange={(event) =>
                          updateProjectStatusDraft(project.id, {
                            is_live: event.target.value === "live",
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1.5 text-xs text-slate-100"
                      >
                        <option value="live">Live</option>
                        <option value="down">Down</option>
                      </select>
                    </label>
                  </div>

                  <label className="text-xs text-slate-300">
                    Downtime Reason
                    <textarea
                      rows={2}
                      value={statusDraft.downtime_reason}
                      onChange={(event) =>
                        updateProjectStatusDraft(project.id, {
                          downtime_reason: event.target.value,
                        })
                      }
                      placeholder="Optional if website is live"
                      className="mt-1 w-full resize-none rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1.5 text-xs text-slate-100"
                    />
                  </label>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    disabled={updatingProjectId === project.id}
                    onClick={() => saveProjectStatus(project.id)}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {updatingProjectId === project.id ? "Saving..." : "Save Status"}
                  </motion.button>
                </div>
              </div>
            )})}
            {(data?.all_projects ?? []).length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
          </div>
        </article>

        <article className={cardClass}>
          <h2 className="mb-4 text-lg font-semibold">All Clients</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {(data?.all_clients ?? []).map((client) => (
              <div key={client.id} className="rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
                <p className="font-medium">{client.client_code}</p>
                <p className="text-xs text-slate-400">{client.service_type} • stage {client.stage} • growth {client.assigned_growth_id ?? "unassigned"}</p>
              </div>
            ))}
            {(data?.all_clients ?? []).length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
          </div>
        </article>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-lg font-semibold">Payment Control</h2>
        <div className="grid gap-2 md:grid-cols-5">
          <select
            value={paymentDraft.project_id}
            onChange={(event) => setPaymentDraft((prev) => ({ ...prev, project_id: event.target.value }))}
            className="rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1.5 text-xs text-slate-100"
          >
            <option value="">Select Project</option>
            {(data?.all_projects ?? []).map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          <select
            value={paymentDraft.type}
            onChange={(event) =>
              setPaymentDraft((prev) => ({ ...prev, type: event.target.value as PaymentDraft["type"] }))
            }
            className="rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1.5 text-xs text-slate-100"
          >
            <option value="advance">Advance</option>
            <option value="final">Final</option>
            <option value="renewal">Renewal</option>
          </select>
          <input
            type="number"
            min={0}
            placeholder="Amount"
            value={paymentDraft.amount}
            onChange={(event) => setPaymentDraft((prev) => ({ ...prev, amount: event.target.value }))}
            className="rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1.5 text-xs text-slate-100"
          />
          <input
            type="date"
            value={paymentDraft.due_date}
            onChange={(event) => setPaymentDraft((prev) => ({ ...prev, due_date: event.target.value }))}
            className="rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1.5 text-xs text-slate-100"
          />
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={createPayment}
            disabled={submittingPayment}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {submittingPayment ? "Saving..." : "Create Payment"}
          </motion.button>
        </div>

        <div className="mt-4 space-y-2 max-h-72 overflow-y-auto pr-1">
          {payments.map((payment) => (
            <div key={payment.id} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
              <div>
                <p className="font-medium">{payment.type} • ${Number(payment.amount).toFixed(2)}</p>
                <p className="text-xs text-slate-400">Due: {payment.due_date ?? "Not set"}</p>
              </div>
              <select
                value={payment.status}
                onChange={(event) => updatePaymentStatus(payment.id, event.target.value as "pending" | "paid")}
                className="rounded-lg border border-slate-600/30 bg-slate-900/20 px-2 py-1 text-xs text-slate-100"
              >
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          ))}
          {payments.length === 0 && !loading ? <p className="text-sm text-slate-400">No payment entries available</p> : null}
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-4 text-lg font-semibold">Notes</h2>
        <div className="mb-4 flex gap-3">
          <input
            value={noteContent}
            onChange={(event) => setNoteContent(event.target.value)}
            placeholder="Add internal note"
            className="flex-1 rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
          />
          <button
            type="button"
            onClick={createNote}
            disabled={submittingNote}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500 disabled:opacity-60 md:w-auto"
          >
            {submittingNote ? "Saving..." : "Save"}
          </button>
        </div>
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {notes.map((note) => (
            <div key={note.id} className="flex items-start justify-between gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
              <div>
                <p className="text-xs text-slate-400">{new Date(note.created_at).toLocaleString()}</p>
                <p className="mt-1">{note.content}</p>
              </div>
              <button
                type="button"
                onClick={() => deleteNote(note.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 px-2 py-1 text-xs text-rose-200 hover:bg-rose-500/15"
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
          ))}
          {notes.length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
        </div>
      </section>
    </div>
  );
}
