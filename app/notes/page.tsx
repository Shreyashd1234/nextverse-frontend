"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Trash2, StickyNote } from "lucide-react";
import { api, type Note } from "@/lib/api";
import { useAppContext } from "@/context/AppContext";
import { ui } from "@/lib/ui";

export default function NotesPage() {
  const router = useRouter();
  const { user, initialized, isAuthenticated } = useAppContext();
  const [notes, setNotes] = useState<Note[]>([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canAccess = useMemo(() => user?.role === "admin" || user?.role === "growth", [user?.role]);

  const loadNotes = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await api.getNotes();
      setNotes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notes.");
      setNotes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialized || !isAuthenticated) {
      return;
    }

    if (user?.role === "client") {
      router.push("/client/dashboard");
      return;
    }

    if (canAccess) {
      loadNotes();
    }
  }, [initialized, isAuthenticated, canAccess, router, user?.role]);

  const createNote = async () => {
    if (!content.trim()) {
      setError("Add internal note content before saving.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await api.createNote({ content: content.trim(), title: "Internal Note" });

      setContent("");
      await loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create note");
    } finally {
      setSaving(false);
    }
  };

  const deleteNote = async (note: Note) => {
    const canDelete =
      user?.role === "admin" ||
      note.user_id === user?.id ||
      note.growth_user_id === user?.id;

    if (!canDelete) {
      return;
    }

    setDeletingId(note.id);
    setError(null);

    try {
      await api.deleteNote(note.id);
      setNotes((prev) => prev.filter((item) => item.id !== note.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete note.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!canAccess) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse space-y-3">
          <div className="h-7 w-40 rounded bg-gray-800" />
          <div className="h-4 w-64 rounded bg-gray-800" />
        </div>
        <div className="h-24 rounded-xl bg-gray-800/80 animate-pulse" />
      </div>
    );
  }

  return (
    <div className={`${ui.layout} text-sm md:text-base`}>
      <section className="space-y-2">
        <h1 className={`${ui.title} text-3xl md:text-4xl`}>Notes</h1>
        <p className={`${ui.subtext} max-w-2xl leading-relaxed`}>
          Internal notes for delivery coordination and team context.
        </p>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      <section className={ui.card}>
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            type="text"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                createNote();
              }
            }}
            placeholder="Add internal note"
            className="flex-1 rounded-xl border border-slate-600/30 bg-slate-900/25 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400/60 outline-none transition-all duration-200 focus:border-indigo-500/45 focus:ring-1 focus:ring-indigo-500/30"
          />
          <button
            type="button"
            onClick={createNote}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2.5 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] transition-all duration-200 hover:shadow-[0_0_22px_rgba(99,102,241,0.4)] disabled:opacity-60"
          >
            <Plus size={14} /> {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-2xl bg-[rgba(17,24,39,0.5)] backdrop-blur-xl"
              />
            ))
          : null}

        {!loading && notes.length === 0 ? (
          <article className={ui.card}>
            <p className="text-sm text-slate-300/90">No notes yet</p>
          </article>
        ) : null}

        {notes.map((note, index) => {
          const canDelete =
            user?.role === "admin" ||
            note.user_id === user?.id ||
            note.growth_user_id === user?.id;

          return (
            <motion.article
              key={note.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.04 }}
              whileHover={{ y: -3, scale: 1.01 }}
              className={`${ui.card} p-5 transition-all duration-200 hover:shadow-[inset_0_1px_0_rgba(148,163,184,0.12),0_0_20px_rgba(99,102,241,0.24)]`}
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-indigo-200">
                  <StickyNote size={14} />
                  <span className="text-xs uppercase tracking-[0.12em]">Internal</span>
                </div>
                {canDelete ? (
                  <button
                    type="button"
                    onClick={() => deleteNote(note)}
                    disabled={deletingId === note.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 px-2 py-1 text-xs text-rose-200 transition hover:bg-rose-500/15 disabled:opacity-60"
                  >
                    <Trash2 size={12} />
                    {deletingId === note.id ? "Deleting..." : "Delete"}
                  </button>
                ) : null}
              </div>

              <p className="text-sm leading-relaxed text-slate-200">{note.content}</p>
              <p className="mt-4 text-xs text-slate-400">
                {new Date(note.created_at).toLocaleString()}
              </p>
            </motion.article>
          );
        })}
      </section>
    </div>
  );
}
