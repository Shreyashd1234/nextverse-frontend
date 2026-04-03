"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FileText, Send, Users } from "lucide-react";
import toast from "react-hot-toast";
import { api, type Conversation, type ConversationMessage } from "@/lib/api";
import { useAppContext } from "@/context/AppContext";
import { ui } from "@/lib/ui";

export default function ClientChatPage() {
  const { user } = useAppContext();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messageContainerRef = useRef<HTMLDivElement | null>(null);
  const conversationPollingLock = useRef(false);
  const messagePollingLock = useRef(false);
  const selectedConversationRef = useRef<number | null>(null);
  const cardClass = ui.card;

  const parseMoMPayload = (raw: string): { title: string; url: string } | null => {
    try {
      const parsed = JSON.parse(raw) as { title?: string; url?: string };
      if (!parsed?.url) {
        return null;
      }
      return {
        title: parsed.title || "Minutes of Meeting",
        url: parsed.url,
      };
    } catch {
      return null;
    }
  };

  const loadConversations = useCallback(async (showLoader = false) => {
    if (conversationPollingLock.current) {
      return;
    }

    conversationPollingLock.current = true;
    if (showLoader) {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await api.getConversations();
      const visibleConversations = data.slice(0, 1);
      setConversations(visibleConversations);
      if (visibleConversations.length > 0) {
        setSelected((prev) => prev ?? visibleConversations[0]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load conversations.";
      setError(msg);
      toast.error(msg);
    } finally {
      if (showLoader) {
        setLoading(false);
      }
      conversationPollingLock.current = false;
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: number) => {
    if (messagePollingLock.current) {
      return;
    }

    messagePollingLock.current = true;
    try {
      const data = await api.getConversationMessages(conversationId);
      setMessages((prev) => {
        const prevLast = prev[prev.length - 1];
        const nextLast = data[data.length - 1];
        const unchanged =
          prev.length === data.length &&
          prevLast?.id === nextLast?.id &&
          prevLast?.updated_at === nextLast?.updated_at;

        return unchanged ? prev : data;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load messages.";
      setError(msg);
    } finally {
      messagePollingLock.current = false;
    }
  }, []);

  useEffect(() => {
    selectedConversationRef.current = selected?.id ?? null;
    if (selectedConversationRef.current) {
      loadMessages(selectedConversationRef.current);
    }
  }, [loadMessages, selected]);

  useEffect(() => {
    loadConversations(true);

    const intervalId = window.setInterval(() => {
      loadConversations(false);
      if (selectedConversationRef.current) {
        loadMessages(selectedConversationRef.current);
      }
    }, 4000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [loadConversations, loadMessages]);

  useEffect(() => {
    if (messageContainerRef.current) {
      messageContainerRef.current.scrollTop = messageContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const title = useMemo(() => selected?.name || "Group Chat", [selected]);

  const send = async () => {
    if (!selected || !messageInput.trim()) {
      return;
    }

    try {
      setSending(true);
      const saved = await api.sendConversationMessage(selected.id, messageInput.trim());
      setMessages((prev) => [...prev, saved]);
      setMessageInput("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to send message.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 text-sm md:text-base">
      <section className="space-y-2">
        <h1 className={`${ui.title} text-3xl md:text-4xl`}>Group Chat</h1>
        <p className={`${ui.subtext} max-w-2xl leading-relaxed`}>
          Collaborate with your growth manager and admin support team.
        </p>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      <div className="flex h-[620px] flex-col gap-6 md:flex-row">
        <section className={`w-full md:w-80 ${cardClass}`}>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-indigo-200">Conversations</h2>
          <div className="space-y-2 overflow-y-auto">
            {loading
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-700/35" />
                ))
              : conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => setSelected(conversation)}
                    className={`w-full rounded-xl px-3 py-3 text-left transition ${
                      selected?.id === conversation.id
                        ? "bg-indigo-500/20 text-indigo-100"
                        : "text-slate-200 hover:bg-indigo-500/10"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <Users size={15} />
                      <span>{conversation.name}</span>
                    </div>
                  </button>
                ))}
            {!loading && conversations.length === 0 ? (
              <p className="px-2 py-3 text-sm text-slate-400">No conversations yet</p>
            ) : null}
          </div>
        </section>

        <section className={`flex-1 ${cardClass}`}>
          <div className="mb-4 border-b border-slate-600/20 pb-3">
            <h3 className="text-base font-semibold text-white">{title}</h3>
          </div>

          <div ref={messageContainerRef} className="h-[460px] space-y-3 overflow-y-auto pr-1">
            {messages.map((message, idx) => {
              const previous = idx > 0 ? messages[idx - 1] : null;
              const compact = previous?.sender_id === message.sender_id;

              return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.03 }}
                className={`flex ${compact ? "mt-1" : "mt-3"} ${message.sender_id === user?.id ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-xs rounded-2xl px-4 py-2 text-sm ${
                    message.sender_id === user?.id
                      ? "bg-indigo-500/20 text-indigo-100"
                      : "bg-white/10 text-slate-200"
                  }`}
                >
                  {!compact ? (
                    <p className="mb-1 text-[11px] font-semibold text-slate-300/85">
                      {message.sender?.name || `User #${message.sender_id}`}
                    </p>
                  ) : null}
                  {message.type === "mom_pdf" ? (
                    (() => {
                      const payload = parseMoMPayload(message.message);
                      return (
                        <div className="rounded-lg bg-gray-800 p-3">
                          <p className="inline-flex items-center gap-2 font-medium">
                            <FileText size={14} />
                            {payload?.title || "Minutes of Meeting"}
                          </p>
                          {payload?.url ? (
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-xs text-gray-300">Minutes of Meeting</span>
                              <a
                                href={payload.url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-500"
                              >
                                View PDF
                              </a>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-300">PDF unavailable</p>
                          )}
                        </div>
                      );
                    })()
                  ) : message.type === "link" ? (
                    <a
                      href={message.message}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      {message.message}
                    </a>
                  ) : (
                    <p>{message.message}</p>
                  )}
                  <p className="mt-1 text-[10px] opacity-70">
                    {new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </motion.div>
            );})}
            {messageInput.trim() ? <p className="text-xs text-gray-400">Typing...</p> : null}
            {messages.length === 0 ? <p className="text-sm text-slate-400">No messages yet</p> : null}
          </div>

          <div className="mt-4 flex gap-3">
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  send();
                }
              }}
              placeholder="Type your message..."
              className="flex-1 rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
            />
            <button
              type="button"
              onClick={send}
              disabled={!messageInput.trim() || sending}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
