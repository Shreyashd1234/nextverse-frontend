"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CreditCard, ReceiptText } from "lucide-react";
import { api, type PaymentItem, type PaymentTrackingData } from "@/lib/api";
import { ui } from "@/lib/ui";

export default function ClientPaymentsPage() {
  const [payment, setPayment] = useState<PaymentTrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getBadgeClass = (entry: PaymentItem | null) => {
    if (!entry) {
      return "bg-slate-500/15 text-slate-200";
    }

    if (entry.is_overdue) {
      return "bg-rose-500/20 text-rose-200";
    }

    if (entry.status === "paid") {
      return "bg-emerald-500/20 text-emerald-200";
    }

    return "bg-amber-500/20 text-amber-200";
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.getClientPayments();
        setPayment(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load payments.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const summary = useMemo(() => {
    const entries = [payment?.advance, payment?.final, ...(payment?.renewals ?? [])].filter(Boolean) as PaymentItem[];
    const total = entries.reduce((sum, entry) => sum + Number(entry.amount ?? 0), 0);
    const paid = entries
      .filter((entry) => entry.status === "paid")
      .reduce((sum, entry) => sum + Number(entry.amount ?? 0), 0);

    return {
      total,
      paid,
      pending: Math.max(0, total - paid),
    };
  }, [payment]);

  return (
    <div className={`${ui.layout} text-sm md:text-base`}>
      <section className="space-y-2">
        <h1 className={`${ui.title} text-3xl md:text-4xl`}>Payments</h1>
        <p className={`${ui.subtext} max-w-2xl leading-relaxed`}>
          Billing summary and payment history for your active project.
        </p>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-32 animate-pulse rounded-2xl bg-[rgba(17,24,39,0.5)]" />
          ))}
        </div>
      ) : (
        <section className="grid gap-5 md:grid-cols-3">
          {[
            { label: "Total", value: summary.total, icon: CreditCard },
            { label: "Paid", value: summary.paid, icon: ReceiptText },
            { label: "Remaining", value: summary.pending, icon: CreditCard },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className={`${ui.card} p-6`}
              >
                <div className="mb-3 inline-flex rounded-lg bg-indigo-500/15 p-2 text-indigo-200">
                  <Icon size={16} />
                </div>
                <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{item.label}</p>
                <p className="mt-2 text-2xl font-semibold text-white">${item.value.toFixed(2)}</p>
              </motion.article>
            );
          })}
        </section>
      )}

      <section className={`${ui.card} p-6`}>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.12em] text-indigo-200">Milestones</h2>
        <div className="space-y-3">
          {[
            { label: "Advance Payment", entry: payment?.advance ?? null },
            { label: "Final Payment", entry: payment?.final ?? null },
          ].map(({ label, entry }) => (
            <div key={label} className="rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
              <div className="flex items-center justify-between">
                <p className="font-medium">{label}</p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${getBadgeClass(entry)}`}>
                  {entry?.is_overdue ? "Overdue" : entry?.status ?? "Pending"}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">Amount: ${Number(entry?.amount ?? 0).toFixed(2)}</p>
              <p className="text-xs text-slate-400">Due: {entry?.due_date ?? "Not set"}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={`${ui.card} p-6`}>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.12em] text-indigo-200">Renewal Payments</h2>
        {payment?.renewals && payment.renewals.length > 0 ? (
          <div className="space-y-3">
            {payment.renewals.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-200">
                <div>
                  <p className="font-medium">Renewal #{entry.id}</p>
                  <p className="text-xs text-slate-400">Due: {entry.due_date ?? "Not set"}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">${Number(entry.amount).toFixed(2)}</p>
                  <span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getBadgeClass(entry)}`}>
                    {entry.is_overdue ? "Overdue" : entry.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No renewal payments yet</p>
        )}
      </section>
    </div>
  );
}
