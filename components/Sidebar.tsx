"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  LogOut,
  X,
  LayoutDashboard,
  Users,
  Calendar,
  MessageSquare,
  Building2,
  Briefcase,
  StickyNote,
} from "lucide-react";

const adminMenuItems = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: Users },
  { label: "Clients", href: "/clients", icon: Building2 },
  { label: "Meetings", href: "/meetings", icon: Calendar },
  { label: "Notes", href: "/notes", icon: StickyNote },
  { label: "Chat", href: "/chat", icon: MessageSquare },
];

const growthMenuItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: Users },
  { label: "Meetings", href: "/meetings", icon: Calendar },
  { label: "Notes", href: "/notes", icon: StickyNote },
  { label: "Chat", href: "/chat", icon: MessageSquare },
];

const clientMenuItems = [
  { label: "Dashboard", href: "/client/dashboard", icon: LayoutDashboard },
  { label: "My Project", href: "/client/services", icon: Briefcase },
  { label: "Progress", href: "/client/meetings", icon: Calendar },
  { label: "Chat", href: "/client/chat", icon: MessageSquare },
];

type SidebarProps = {
  onLogout?: () => void;
  role?: string;
  mobileOpen?: boolean;
  onClose?: () => void;
};

function SidebarInner({
  pathname,
  menuItems,
  onLogout,
  onClose,
}: {
  pathname: string;
  menuItems: Array<{ label: string; href: string; icon: React.ComponentType<{ size?: number }> }>;
  onLogout?: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-12 flex shrink-0 items-center justify-between">
        <motion.div whileHover={{ scale: 1.04 }} transition={{ duration: 0.25, ease: "easeOut" }} className="relative">
          <div className="pointer-events-none absolute -inset-4 -z-10 rounded-full bg-gradient-to-r from-[#4338CA]/70 via-[#6366F1]/70 to-[#8B5CF6]/60 blur-2xl" />
          <Image src="/logo.svg" alt="Nextverse logo" width={52} height={52} priority style={{ width: "auto", height: "auto" }} />
        </motion.div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-600/40 p-2 text-slate-300 md:hidden"
          aria-label="Close navigation"
        >
          <X size={16} />
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-2 overflow-y-auto pr-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link key={item.href} href={item.href} onClick={onClose}>
              <motion.div
                whileHover={{ x: 4 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className={`rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-250 ease-out flex items-center gap-3 cursor-pointer ${
                  isActive
                    ? "bg-indigo-500/20 text-indigo-100 shadow-[0_0_18px_rgba(99,102,241,0.28)]"
                    : "text-slate-300/95 hover:bg-indigo-500/10 hover:text-slate-100 hover:shadow-[0_0_14px_rgba(99,102,241,0.14)]"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 shrink-0">
        <motion.button
          type="button"
          onClick={onLogout}
          whileHover={{ x: 4, scale: 1.02 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-slate-300/95 transition-all duration-250 ease-out hover:bg-rose-500/10 hover:text-rose-200 hover:shadow-[0_0_14px_rgba(220,38,38,0.14)]"
        >
          <LogOut size={18} />
          Logout
        </motion.button>
      </div>
    </div>
  );
}

export default function Sidebar({ onLogout, role, mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const menuItems =
    role === "client" ? clientMenuItems : role === "growth" ? growthMenuItems : adminMenuItems;

  return (
    <>
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 overflow-hidden border-r border-slate-700/10 bg-gradient-to-b from-[#080C16]/96 to-[#111827]/90 px-6 py-8 backdrop-blur-xl md:block">
        <SidebarInner pathname={pathname} menuItems={menuItems} onLogout={onLogout} />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu overlay"
            onClick={onClose}
            className="absolute inset-0 bg-black/55"
          />
          <aside className="absolute left-0 top-0 h-screen w-72 overflow-hidden border-r border-slate-700/10 bg-gradient-to-b from-[#080C16]/96 to-[#111827]/90 px-6 py-8 backdrop-blur-xl">
            <SidebarInner pathname={pathname} menuItems={menuItems} onLogout={onLogout} onClose={onClose} />
          </aside>
        </div>
      ) : null}
    </>
  );
}