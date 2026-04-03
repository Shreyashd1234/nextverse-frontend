"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Copy, Check, ArrowRight } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

interface ConversionSuccessModalProps {
  isOpen: boolean;
  clientCode: string;
  email: string;
  password: string;
  onClose: () => void;
  onGoDashboard: () => void;
}

export default function ConversionSuccessModal({
  isOpen,
  clientCode,
  email,
  password,
  onClose,
  onGoDashboard,
}: ConversionSuccessModalProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      toast.success(`${fieldName} copied!`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const copyAll = async () => {
    const text = `Client Code: ${clientCode}\nEmail: ${email}\nPassword: ${password}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("All credentials copied!");
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="w-full max-w-md rounded-2xl bg-gradient-to-br from-[#111] to-[#0a0a0a] p-6 shadow-2xl border border-emerald-500/20"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="mb-3 text-4xl"
                >
                  🎉
                </motion.div>
                <h2 className="text-2xl font-semibold tracking-[0.025em] text-white">
                  Client Created Successfully
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Here are the login credentials for the new client account.
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200"
              >
                <X size={20} />
              </button>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-4 mb-6"
            >
              {/* Client Code */}
              <div className="rounded-lg bg-slate-900/40 p-4 border border-slate-700/50">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                  Client Code
                </p>
                <div className="flex items-center justify-between">
                  <code className="text-lg font-mono font-semibold text-emerald-400">
                    {clientCode}
                  </code>
                  <button
                    onClick={() => copyToClipboard(clientCode, "Client Code")}
                    className="flex items-center gap-2 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-sm text-emerald-300 transition-all hover:bg-emerald-500/30"
                  >
                    {copiedField === "Client Code" ? (
                      <>
                        <Check size={14} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Email */}
              <div className="rounded-lg bg-slate-900/40 p-4 border border-slate-700/50">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                  Email
                </p>
                <div className="flex items-center justify-between">
                  <code className="text-base font-mono text-indigo-300">
                    {email}
                  </code>
                  <button
                    onClick={() => copyToClipboard(email, "Email")}
                    className="flex items-center gap-2 rounded-lg bg-indigo-500/20 px-3 py-1.5 text-sm text-indigo-300 transition-all hover:bg-indigo-500/30"
                  >
                    {copiedField === "Email" ? (
                      <>
                        <Check size={14} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Password */}
              <div className="rounded-lg bg-slate-900/40 p-4 border border-slate-700/50">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                  Temporary Password
                </p>
                <div className="flex items-center justify-between">
                  <code className="text-base font-mono text-amber-300">
                    {password}
                  </code>
                  <button
                    onClick={() => copyToClipboard(password, "Password")}
                    className="flex items-center gap-2 rounded-lg bg-amber-500/20 px-3 py-1.5 text-sm text-amber-300 transition-all hover:bg-amber-500/30"
                  >
                    {copiedField === "Password" ? (
                      <>
                        <Check size={14} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-col gap-3"
            >
              <button
                onClick={copyAll}
                className="flex items-center justify-center gap-2 rounded-lg bg-slate-700/50 px-4 py-2.5 text-sm font-medium text-slate-200 transition-all hover:bg-slate-700/70 border border-slate-600/50"
              >
                <Copy size={16} />
                Copy All Credentials
              </button>

              <button
                onClick={onGoDashboard}
                className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-all hover:from-emerald-600 hover:to-emerald-700 shadow-lg hover:shadow-emerald-500/25"
              >
                Go to Client Dashboard
                <ArrowRight size={16} />
              </button>
            </motion.div>

            <p className="mt-4 text-xs text-slate-500 text-center">
              💡 Save these credentials in a secure location. The password will not be shown again.
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
