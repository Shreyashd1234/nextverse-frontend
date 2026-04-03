"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FileText, Send, Search, Users } from "lucide-react";
import toast from "react-hot-toast";
import { api, type Conversation, type ConversationMessage } from "@/lib/api";
import { useAppContext } from "@/context/AppContext";
import { ui } from "@/lib/ui";

export default function ChatPage() {
  const { user } = useAppContext();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messageContainerRef = useRef<HTMLDivElement | null>(null);
  const messagePollingLock = useRef(false);
  const conversationPollingLock = useRef(false);
  const selectedConversationRef = useRef<number | null>(null);
  const cardClass = ui.card;

  const parseMoMPayload = (raw: string): { title: string; url: string } | null => {
    try {
      const parsed = JSON.parse(raw) as { title?: string; url?: string };
      if (parsed?.url) {
        return {
          title: parsed.title || "Minutes of Meeting",
          url: parsed.url,
        };
      }
      return null;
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
      setLoadingConversations(true);
    }
    setError(null);
    try {
      const data = await api.getConversations();
      setConversations(data);
      if (data.length > 0) {
        setSelectedConversationId((prev) => prev ?? data[0].id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load conversations.";
      setError(msg);
      toast.error(msg);
    } finally {
      if (showLoader) {
        setLoadingConversations(false);
      }
      conversationPollingLock.current = false;
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: number, showLoader = false) => {
    if (messagePollingLock.current) {
      return;
    }

    messagePollingLock.current = true;
    if (showLoader) {
      setLoadingMessages(true);
    }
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
      if (showLoader) {
        setLoadingMessages(false);
      }
      messagePollingLock.current = false;
    }
  }, []);

  useEffect(() => {
    selectedConversationRef.current = selectedConversationId;

    if (selectedConversationId) {
      loadMessages(selectedConversationId, true);
    }
  }, [loadMessages, selectedConversationId]);

  useEffect(() => {
    loadConversations(true);

    const intervalId = window.setInterval(() => {
      loadConversations(false);
      if (selectedConversationRef.current) {
        loadMessages(selectedConversationRef.current, false);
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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedConversationId) {
      return;
    }

    try {
      setSending(true);
      const newMessage = await api.sendConversationMessage(selectedConversationId, messageInput.trim());
      setMessages((prev) => [...prev, newMessage]);
      setMessageInput("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to send message.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = conversations.filter((conv) =>
    conv.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
  );

  const selectedConversation = conversations.find((c) => c.id === selectedConversationId) || null;

  const initialsFor = (name: string) =>
    name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  return (
    <div className="space-y-6 text-sm md:text-base">
      <div className="space-y-2">
        <h1 className={`${ui.title} text-3xl md:text-4xl`}>Chat</h1>
        <p className={`${ui.subtext} max-w-2xl leading-relaxed`}>
          Stay connected with your team and clients.
        </p>
      </div>

      <div className="flex h-[620px] flex-col gap-6 md:flex-row">
        <div className={`flex w-full flex-col md:w-72 ${cardClass}`}>
          <div className="border-b border-slate-600/20 p-4">
            <div className="flex items-center rounded-xl border border-slate-600/30 bg-slate-900/20 px-3 py-2 transition-all duration-250 focus-within:border-indigo-500/50 focus-within:bg-slate-900/40 focus-within:ring-1 focus-within:ring-indigo-500/30">
              <Search size={16} className="text-slate-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="ml-2 flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-400/60 outline-none"
              />
            </div>
          </div>

          {error ? <p className="px-4 py-2 text-xs text-rose-300/90">{error}</p> : null}

          <div className="flex-1 overflow-y-auto">
            {loadingConversations ? (
              <div className="space-y-3 px-4 py-4">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-700/35" />
                ))}
              </div>
            ) : null}
            {filteredConversations.map((conversation, index) => (
              <motion.button
                key={conversation.id}
                onClick={() => setSelectedConversationId(conversation.id)}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className={`w-full border-b border-slate-600/10 px-4 py-3 text-left transition-all duration-200 hover:bg-slate-700/20 ${
                  selectedConversationId === conversation.id ? "bg-indigo-500/15" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-xs font-bold text-white">
                    {initialsFor(conversation.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white">{conversation.name}</p>
                    <p className="max-w-xs truncate text-xs text-slate-400">Conversation #{conversation.id}</p>
                  </div>
                  <Users size={14} className="text-slate-400" />
                </div>
              </motion.button>
            ))}
            {!loadingConversations && filteredConversations.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-400">No conversations yet</p>
            ) : null}
          </div>
        </div>

        <div className={`flex-1 flex flex-col ${cardClass}`}>
          <div className="flex items-center gap-3 border-b border-slate-600/20 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-xs font-bold text-white">
              {selectedConversation ? initialsFor(selectedConversation.name) : "--"}
            </div>
            <div>
              <p className="text-sm font-medium text-white">{selectedConversation?.name || "Select user"}</p>
              <p className="text-xs text-slate-400">{selectedConversation ? "Conversation" : "No user selected"}</p>
            </div>
          </div>

          <div ref={messageContainerRef} className="flex-1 overflow-y-auto space-y-4 p-6">
            {loadingMessages ? (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="h-10 animate-pulse rounded-xl bg-slate-700/35" />
                ))}
              </div>
            ) : null}
            {messages.map((message, index) => {
              const previous = index > 0 ? messages[index - 1] : null;
              const compact = previous?.sender_id === message.sender_id;

              return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className={`flex ${compact ? "mt-1" : "mt-3"} ${message.sender_id === user?.id ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-xs rounded-2xl px-4 py-2 ${
                    message.sender_id === user?.id
                      ? "bg-indigo-500/20 text-indigo-100"
                      : "bg-slate-700/20 text-slate-200"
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
                          <p className="inline-flex items-center gap-2 text-sm font-medium">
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
                      className="text-sm text-indigo-100 underline underline-offset-2"
                    >
                      {message.message}
                    </a>
                  ) : (
                    <p className="text-sm">{message.message}</p>
                  )}
                  <p className="mt-1 text-xs opacity-70">
                    {new Date(message.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </motion.div>
            );})}
            {messageInput.trim() ? (
              <p className="text-xs text-gray-400">Typing...</p>
            ) : null}
            {!loadingMessages && messages.length === 0 ? (
              <p className="text-sm text-slate-400">No messages yet</p>
            ) : null}
          </div>

          <div className="border-t border-slate-600/20 p-4">
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Type a message..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSendMessage();
                  }
                }}
                className="flex-1 rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400/60 transition-all duration-250 focus:border-indigo-500/50 focus:bg-slate-900/40 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              />
              <motion.button
                type="button"
                onClick={handleSendMessage}
                disabled={!messageInput.trim() || sending}
                whileTap={{ scale: 0.95 }}
                whileHover={{ scale: 1.05 }}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send size={16} />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
