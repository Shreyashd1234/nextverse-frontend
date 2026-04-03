"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Clock3, Receipt, ServerCrash, Sparkles, TrendingUp, MessageCircle, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { api, type PaymentTrackingData, type ProjectStatusData, type ServiceItem } from "@/lib/api";
import { useAppContext } from "@/context/AppContext";

export default function ClientDashboardPage() {
  const router = useRouter();
  const { initialized, isAuthenticated } = useAppContext();
  const [data, setData] = useState<ProjectStatusData | null>(null);
  const [payments, setPayments] = useState<PaymentTrackingData | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const cardClass = "bg-[#111] rounded-xl p-4 shadow-md border border-gray-800";
  const progress = Math.max(0, Math.min(100, data?.progress ?? 0));

  const getRelativeTime = (input: string | null | undefined) => {
    if (!input) {
      return "Not updated yet";
    }

    const timestamp = new Date(input);
    if (Number.isNaN(timestamp.getTime())) {
      return "Not updated yet";
    }

    const diffMs = Date.now() - timestamp.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    if (diffMinutes < 1) {
      return "just now";
    }
    if (diffMinutes < 60) {
      return `${diffMinutes} min ago`;
    }

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
    }

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
  };

  const getPaymentStatusColor = (status?: string) => {
    switch (status) {
      case "paid":
        return "text-emerald-300 bg-emerald-500/15 border border-emerald-500/30";
      case "pending":
        return "text-amber-300 bg-amber-500/15 border border-amber-500/30";
      case "overdue":
        return "text-rose-300 bg-rose-500/15 border border-rose-500/30";
      default:
        return "text-slate-300 bg-slate-500/15 border border-slate-500/30";
    }
  };

  useEffect(() => {
    if (!initialized || !isAuthenticated) {
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const [statusResponse, paymentResponse, serviceResponse] = await Promise.all([
          api.getClientProjectStatus(),
          api.getClientPayments(),
          api.getClientServices(),
        ]);
        setData(statusResponse);
        setPayments(paymentResponse);
        setServices(serviceResponse);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load project status.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [initialized, isAuthenticated]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="space-y-6 px-4 md:px-8"
    >
      <section className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-[0.025em] text-white md:text-4xl">Client Transparency</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-gray-400">
          Live project visibility with status, delivery progress, and website health.
        </p>
      </section>

      {loading ? (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className={`${cardClass} h-44 animate-pulse bg-[#161616]`} />
          ))}
        </section>
      ) : !data?.has_project ? (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={cardClass}
        >
          <h2 className="text-lg font-semibold text-white">No Active Project Yet</h2>
          <p className="mt-2 text-sm text-gray-400">
            Your dashboard will automatically show project progress and website health once your project is created.
          </p>
        </motion.section>
      ) : (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className={`${cardClass} md:col-span-2`}
          >
            <div className="mb-3 flex items-center gap-2">
              <TrendingUp size={18} className="text-emerald-300" />
              <h2 className="text-lg font-semibold text-white">Project Overview</h2>
            </div>

            <p className="text-sm text-gray-400">Project name</p>
            <p className="text-xl font-semibold text-white">{data?.project_name || "Untitled Project"}</p>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-gray-400">Current stage</p>
                <p className="text-lg font-semibold text-white">{data?.status_label || "Planning"}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400">Completion</p>
                <p className="text-3xl font-semibold text-white">{progress}%</p>
              </div>
            </div>

            <div className="mt-4 h-3 overflow-hidden rounded-full bg-neutral-800">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
            className={cardClass}
          >
            <div className="mb-3 flex items-center gap-2">
              <motion.span
                animate={{ scale: [1, 1.18, 1], opacity: [0.85, 1, 0.85] }}
                transition={{ duration: 1.8, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
                className={`h-2.5 w-2.5 rounded-full ${data.is_live ? "bg-emerald-400" : "bg-rose-400"}`}
              />
              <h2 className="text-lg font-semibold text-white">Website Status</h2>
            </div>

            <p className="text-sm text-gray-400">Current health</p>
            <p className={`mt-3 text-2xl font-semibold ${data.is_live ? "text-emerald-300" : "text-rose-300"}`}>
              {data.is_live ? "Live" : "Down"}
            </p>
            <p className="mt-2 text-sm text-gray-400">
              {data.is_live ? "Your website is serving visitors normally." : "Temporary downtime detected."}
            </p>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.14, ease: "easeOut" }}
            className={cardClass}
          >
            <div className="mb-3 flex items-center gap-2">
              <ServerCrash size={18} className="text-amber-300" />
              <h2 className="text-lg font-semibold text-white">Maintenance</h2>
            </div>

            <p className="text-sm text-gray-400">Current note</p>
            <p className="mt-3 text-sm text-white">
              {data?.is_live
                ? "Everything running smoothly"
                : data?.downtime_reason?.trim() || "Website is currently down. We are working to restore service."}
            </p>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.2, ease: "easeOut" }}
            className={cardClass}
          >
            <div className="mb-2 flex items-center gap-2">
              <Clock3 size={17} className="text-cyan-300" />
              <h2 className="text-lg font-semibold text-white">Last Updated</h2>
            </div>
            <p className="text-sm text-gray-400">Delivery status freshness</p>
            <p className="mt-2 text-sm text-white">Last updated: {getRelativeTime(data?.last_updated_at)}</p>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.24, ease: "easeOut" }}
            className={`${cardClass} md:col-span-2`}
          >
            <div className="mb-3 flex items-center gap-2">
              <Receipt size={18} className="text-emerald-300" />
              <h2 className="text-lg font-semibold text-white">Payments & Billing</h2>
            </div>
            <p className="text-sm text-gray-400">Payment milestones and status</p>
            <div className="mt-4 space-y-3">
              {payments?.advance && (
                <div className="rounded-lg bg-white/5 p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">Advance Payment</p>
                    <p className="text-xs text-gray-400">Due: {payments.advance.due_date || "Not set"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-semibold text-white">${Number(payments.advance.amount ?? 0).toFixed(2)}</span>
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${getPaymentStatusColor(
                        payments.advance.status
                      )}`}
                    >
                      {payments.advance.status?.charAt(0).toUpperCase() + payments.advance.status?.slice(1)}
                    </span>
                  </div>
                </div>
              )}

              {payments?.final && (
                <div className="rounded-lg bg-white/5 p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">Final Payment</p>
                    <p className="text-xs text-gray-400">Due: {payments.final.due_date || "Not set"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-semibold text-white">${Number(payments.final.amount ?? 0).toFixed(2)}</span>
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${getPaymentStatusColor(
                        payments.final.status
                      )}`}
                    >
                      {payments.final.status?.charAt(0).toUpperCase() + payments.final.status?.slice(1)}
                    </span>
                  </div>
                </div>
              )}

              {payments?.renewals && payments.renewals.length > 0 && (
                <div className="rounded-lg bg-white/5 p-3">
                  <p className="text-sm font-medium text-white mb-2">Renewal Payments</p>
                  <div className="space-y-2">
                    {payments.renewals.map((renewal, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <span className="text-gray-400">Year {idx + 1}</span>
                        <span className="text-white">${Number(renewal.amount ?? 0).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.28, ease: "easeOut" }}
            className={`${cardClass} md:col-span-2`}
          >
            <div className="mb-2 flex items-center gap-2">
              <Sparkles size={17} className="text-indigo-300" />
              <h2 className="text-lg font-semibold text-white">Services</h2>
            </div>
            <p className="text-sm text-gray-400">Active delivery stack</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {services.length > 0 ? (
                services.map((service) => (
                  <div key={service.id} className="rounded-lg bg-white/5 px-3 py-2 text-sm text-white">
                    <p className="font-medium">{service.name}</p>
                    <p className="text-xs text-gray-400">{service.status}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-400">No active services available.</p>
              )}
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.32, ease: "easeOut" }}
            className={cardClass}
          >
            <div className="mb-2 flex items-center gap-2">
              <MessageCircle size={18} className="text-blue-300" />
              <h2 className="text-lg font-semibold text-white">Team Chat</h2>
            </div>
            <p className="text-sm text-gray-400">Direct communication with Nextverse team</p>
            <button
              onClick={() => router.push("/client/chat")}
              className="mt-4 flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-4 py-2 text-sm font-medium text-white transition-all hover:from-blue-600 hover:to-blue-700"
            >
              Go to Chat
              <ArrowRight size={16} />
            </button>
          </motion.article>
        </section>
      )}
    </motion.div>
  );
}
