"use client";

import { motion } from "framer-motion";
import { Menu } from "lucide-react";
import { useAppContext } from "@/context/AppContext";

type HeaderProps = {
  onLogout: () => void;
  onMenuToggle?: () => void;
};

export default function Header({ onLogout, onMenuToggle }: HeaderProps) {
  const { user } = useAppContext();

  const getInitials = (name: string | undefined): string => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const primaryButtonClass =
    "inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] transition-all duration-250 ease-out hover:scale-[1.02] hover:shadow-[0_0_22px_rgba(99,102,241,0.38)] md:w-auto";

  return (
    <header className="sticky top-0 z-30 bg-[#0F1424]/52 px-4 py-4 shadow-[0_10px_28px_rgba(2,6,23,0.24)] backdrop-blur-xl md:px-8">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-indigo-400/35 to-transparent" />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onMenuToggle}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-600/40 bg-slate-900/40 text-slate-100 md:hidden"
            aria-label="Toggle navigation"
          >
            <Menu size={18} />
          </button>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3 }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-xs font-bold text-white shadow-[0_0_16px_rgba(99,102,241,0.4)]"
          >
            {getInitials(user?.name)}
          </motion.div>
          <div>
            <p className="text-sm font-medium text-slate-100">{user?.name || "User"}</p>
            <p className="text-xs text-slate-400">{user?.role || "User"}</p>
          </div>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          onClick={onLogout}
          className={primaryButtonClass}
        >
          Logout
        </motion.button>
      </div>
    </header>
  );
}
