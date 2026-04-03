"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ClipboardList, Users, Calendar, FileText, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { api, type GrowthDashboardData, type Project, type Client } from "@/lib/api";
import { useAppContext } from "@/context/AppContext";

type ProjectStatusEditor = {
  progress: number;
  status_label: string;
  is_live: boolean;
  downtime_reason: string;
};

export default function GrowthDashboardPage() {
  const { initialized, isAuthenticated } = useAppContext();
  const [data, setData] = useState<GrowthDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingProjectId, setUpdatingProjectId] = useState<number | null>(null);
  const [projectStatusDrafts, setProjectStatusDrafts] = useState<Record<number, ProjectStatusEditor>>({});
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const cardClass = "bg-[#111] rounded-xl p-4 shadow-md border border-gray-800";

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getGrowthDashboard();
      setData(response);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load growth dashboard.";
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
    const projects = data?.my_projects ?? [];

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
  }, [data?.my_projects]);

  const createNote = async () => {
    if (!noteContent.trim()) {
      setError("Content is required.");
      toast.error("Content is required.");
      return;
    }

    try {
      await api.createNote({ title: noteTitle || "Growth Note", content: noteContent.trim() });
      setNoteTitle("");
      setNoteContent("");
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create note.";
      setError(message);
      toast.error(message);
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
          my_projects: prev.my_projects.map((item) =>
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

  const cards = [
    { title: "Assigned Leads", value: data?.stats.assigned_leads ?? 0, icon: Users },
    { title: "Assigned Clients", value: data?.stats.assigned_clients ?? 0, icon: ClipboardList },
    { title: "Meetings", value: data?.stats.meetings ?? 0, icon: Calendar },
    { title: "Projects", value: data?.stats.projects ?? 0, icon: FileText },
  ];

  const myClients: Client[] = data?.my_clients ?? [];
  const myProjects: Project[] = data?.my_projects ?? [];

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-[0.025em] text-white md:text-4xl">Growth Operations</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300/85">
          Manage assigned clients, meetings, tasks, and private delivery notes.
        </p>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {(loading ? Array.from({ length: 4 }).map((_, i) => ({ title: String(i), value: "...", icon: ClipboardList })) : cards).map((card, idx) => {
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
          <h2 className="mb-4 text-lg font-semibold">Upcoming Meetings</h2>
          <div className="space-y-2">
            {(data?.upcoming_meetings ?? []).map((meeting) => (
              <div key={meeting.id} className="rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
                <p className="font-medium">{meeting.title}</p>
                <p className="text-xs text-slate-400">{new Date(meeting.scheduled_at).toLocaleString()}</p>
              </div>
            ))}
            {(data?.upcoming_meetings ?? []).length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
          </div>
        </article>

        <article className={cardClass}>
          <h2 className="mb-4 text-lg font-semibold">Private Notes</h2>
          <div className="mb-4 space-y-2">
            <input
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title"
              className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
            />
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write internal note"
              rows={3}
              className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
            />
            <button
              type="button"
              onClick={createNote}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500 md:w-auto"
            >
              <Plus size={14} /> Add Note
            </button>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {(data?.notes ?? []).map((note) => (
              <div key={note.id} className="rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
                <p className="font-medium">{note.title}</p>
                <p className="mt-1 text-xs text-slate-400">{note.content}</p>
              </div>
            ))}
            {(data?.notes ?? []).length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className={cardClass}>
          <h2 className="mb-4 text-lg font-semibold">My Clients</h2>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {myClients.map((client) => (
              <div key={client.id} className="rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
                <p className="font-medium">{client.client_code}</p>
                <p className="text-xs text-slate-400">{client.service_type} • {client.stage}</p>
              </div>
            ))}
            {myClients.length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
          </div>
        </article>

        <article className={cardClass}>
          <h2 className="mb-4 text-lg font-semibold">My Projects</h2>
          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {myProjects.map((project) => (
              <div key={project.id} className="rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
                <p className="font-medium">{project.name}</p>
                <p className="mt-1 text-xs text-slate-400">{project.status_label || project.status} • {project.progress}%</p>
                <p className="mt-1 text-xs text-slate-500">Last updated: {project.last_updated_at ? new Date(project.last_updated_at).toLocaleString() : "Not updated yet"}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-700/50">
                  <div className="h-full rounded-full bg-indigo-400" style={{ width: `${project.progress}%` }} />
                </div>

                <div className="mt-3 grid gap-2 rounded-lg border border-slate-700/50 bg-slate-900/20 p-3">
                  <label className="text-xs text-slate-300">
                    Progress (%)
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={projectStatusDrafts[project.id]?.progress ?? project.progress}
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
                      value={projectStatusDrafts[project.id]?.status_label ?? project.status_label ?? "Planning"}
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
                      value={(projectStatusDrafts[project.id]?.is_live ?? project.is_live) ? "live" : "down"}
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

                  <label className="text-xs text-slate-300">
                    Downtime Reason
                    <textarea
                      rows={2}
                      value={projectStatusDrafts[project.id]?.downtime_reason ?? project.downtime_reason ?? ""}
                      onChange={(event) =>
                        updateProjectStatusDraft(project.id, {
                          downtime_reason: event.target.value,
                        })
                      }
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
            ))}
            {myProjects.length === 0 && !loading ? <p className="text-sm text-slate-400">No data available</p> : null}
          </div>
        </article>
      </section>
    </div>
  );
}
