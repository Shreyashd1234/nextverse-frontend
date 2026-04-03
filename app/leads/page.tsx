"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Search, Pencil, Trash2, X, UserCheck } from "lucide-react";
import toast from "react-hot-toast";
import { api, type Lead } from "@/lib/api";
import ConversionSuccessModal from "@/components/ConversionSuccessModal";

const statusColors = {
  new: "bg-blue-500/15 text-blue-200 border-blue-500/30",
  pending: "bg-amber-500/15 text-amber-200 border-amber-500/30",
  contacted: "bg-cyan-500/15 text-cyan-200 border-cyan-500/30",
  qualified: "bg-purple-500/15 text-purple-200 border-purple-500/30",
  converted: "bg-green-500/15 text-green-200 border-green-500/30",
} as const;

type LeadForm = {
  business_name: string;
  contact_name: string;
  phone: string;
  service_type: string;
  status: string;
};

type ConvertedCredentials = {
  leadId: number;
  email: string;
  password: string;
  clientCode: string;
};

const initialForm: LeadForm = {
  business_name: "",
  contact_name: "",
  phone: "",
  service_type: "General",
  status: "new",
};

export default function LeadsPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [convertingLeadId, setConvertingLeadId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [credentials, setCredentials] = useState<ConvertedCredentials | null>(null);
  const [form, setForm] = useState<LeadForm>(initialForm);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isModalOpen]);

  const loadLeads = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getLeads();
      setLeads(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load leads.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const filteredLeads = useMemo(
    () =>
      leads.filter(
        (lead) =>
          lead.business_name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          lead.contact_name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          lead.phone.includes(debouncedSearchTerm) ||
          lead.status.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
      ),
    [debouncedSearchTerm, leads]
  );

  const openCreate = () => {
    setEditingLead(null);
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditingLead(lead);
    setForm({
      business_name: lead.business_name,
      contact_name: lead.contact_name,
      phone: lead.phone,
      service_type: lead.service_type,
      status: lead.status,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingLead(null);
    setForm(initialForm);
  };

  const handleSave = async () => {
    if (!form.business_name || !form.contact_name || !form.phone) {
      setError("Please fill all required fields.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (editingLead) {
        await api.updateLead(editingLead.id, form);
      } else {
        await api.createLead(form);
      }
      closeModal();
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save lead.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (leadId: number) => {
    if (!window.confirm("Delete this lead?")) {
      return;
    }

    try {
      await api.deleteLead(leadId);
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete lead.");
    }
  };

  const handleConvert = async (lead: Lead) => {
    setConvertingLeadId(lead.id);
    try {
      const response = await api.convertLead(lead.id);
      const generated = {
        leadId: lead.id,
        email: response.client_user.email,
        password: response.client_user.generated_password,
        clientCode: response.client_code,
      };

      sessionStorage.setItem("latest_client_credentials", JSON.stringify(generated));
      setCredentials(generated);
      setSuccessModalOpen(true);
      await loadLeads();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to convert lead.";
      setError(message);
      toast.error(message);
    } finally {
      setConvertingLeadId(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-[0.025em] text-white md:text-4xl">Leads</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-300/85">
            Manage and track all your sales leads in one place.
          </p>
        </div>
        <motion.button
          type="button"
          onClick={openCreate}
          whileTap={{ scale: 0.97 }}
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] transition-all duration-250 ease-out hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(99,102,241,0.42)]"
        >
          <Plus size={18} />
          Add Lead
        </motion.button>
      </section>

      {error ? <p className="text-sm text-rose-300/90">{error}</p> : null}

      <div className="rounded-2xl bg-[rgba(17,24,39,0.5)] p-6 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(148,163,184,0.07),0_14px_34px_rgba(2,6,23,0.28)]">
        <div className="mb-6 flex items-center rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 transition-all duration-250 focus-within:border-indigo-500/50 focus-within:bg-slate-900/40 focus-within:ring-1 focus-within:ring-indigo-500/30">
          <Search size={18} className="text-slate-400" />
          <input
            type="text"
            placeholder="Search leads by name, phone, or assigned..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="ml-3 flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-400/60 outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-600/20">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Phone
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Assigned
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-600/20">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-4">
                      <div className="h-4 w-40 animate-pulse rounded bg-slate-700/50" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-32 animate-pulse rounded bg-slate-700/50" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-6 w-20 animate-pulse rounded-lg bg-slate-700/50" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-24 animate-pulse rounded bg-slate-700/50" />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="ml-auto h-8 w-20 animate-pulse rounded bg-slate-700/50" />
                    </td>
                  </tr>
                ))
              ) : null}

              {filteredLeads.map((lead, index) => (
                <motion.tr
                  key={lead.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="transition-colors duration-200 hover:bg-slate-700/10"
                >
                  <td className="px-4 py-4 text-sm font-medium text-slate-100">{lead.business_name}</td>
                  <td className="px-4 py-4 text-sm text-slate-300/85">{lead.phone}</td>
                  <td className="px-4 py-4 text-sm">
                    <span
                      className={`inline-flex rounded-lg px-3 py-1 text-xs font-medium border ${
                        statusColors[lead.status as keyof typeof statusColors] || "bg-slate-500/15 text-slate-200 border-slate-500/30"
                      }`}
                    >
                      {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-300/85">{lead.contact_name}</td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(lead)}
                        className="rounded-lg border border-slate-500/30 p-2 text-slate-300 transition-all hover:border-indigo-400/50 hover:text-indigo-200"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(lead.id)}
                        className="rounded-lg border border-slate-500/30 p-2 text-slate-300 transition-all hover:border-rose-400/50 hover:text-rose-200"
                      >
                        <Trash2 size={14} />
                      </button>
                      {lead.status !== "converted" ? (
                        <button
                          type="button"
                          onClick={() => handleConvert(lead)}
                          disabled={convertingLeadId === lead.id}
                          className="rounded-lg border border-emerald-500/40 p-2 text-emerald-200 transition-all hover:bg-emerald-500/15 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                        >
                          {convertingLeadId === lead.id ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-400 border-t-emerald-200" />
                          ) : (
                            <UserCheck size={14} />
                          )}
                        </button>
                      ) : null}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && filteredLeads.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-400">No leads found matching your search.</p>
          </div>
        )}
      </div>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-xl bg-[#111] p-4 shadow-md"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editingLead ? "Edit Lead" : "Create Lead"}
              </h2>
              <button type="button" onClick={closeModal} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-slate-200">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <input
                value={form.business_name}
                onChange={(e) => setForm((prev) => ({ ...prev, business_name: e.target.value }))}
                placeholder="Business name"
                className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
              />
              <input
                value={form.contact_name}
                onChange={(e) => setForm((prev) => ({ ...prev, contact_name: e.target.value }))}
                placeholder="Contact name"
                className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
              />
              <input
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="Phone"
                className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 outline-none focus:border-indigo-500/40"
              />
              <select
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 outline-none focus:border-indigo-500/40"
              >
                <option value="new">New</option>
                <option value="pending">Pending</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="converted">Converted</option>
              </select>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl border border-slate-600/30 px-4 py-2 text-sm text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="rounded-xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] hover:shadow-[0_0_20px_rgba(99,102,241,0.42)] disabled:opacity-60"
              >
                {saving ? "Saving..." : editingLead ? "Update Lead" : "Create Lead"}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}

      {credentials ? (
        <ConversionSuccessModal
          isOpen={successModalOpen}
          clientCode={credentials.clientCode}
          email={credentials.email}
          password={credentials.password}
          onClose={() => {
            setSuccessModalOpen(false);
            setCredentials(null);
          }}
          onGoDashboard={() => {
            setSuccessModalOpen(false);
            setCredentials(null);
            router.push("/clients");
          }}
        />
      ) : null}
    </div>
  );
}
