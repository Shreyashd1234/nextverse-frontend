"use client";

import { useCallback, useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Toaster } from "react-hot-toast";
import IntroScreen from "../components/IntroScreen";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { AppProvider, useAppContext } from "@/context/AppContext";
import { ui } from "@/lib/ui";
import "./globals.css";

function LayoutShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, initialized, logout, user, defaultRoute } = useAppContext();
  const [showIntro, setShowIntro] = useState(true);
  const [cursor, setCursor] = useState({ x: -200, y: -200 });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (!initialized) {
      return;
    }

    let targetPath: string | null = null;

    if (pathname !== "/login" && !isAuthenticated) {
      targetPath = "/login";
    } else if (isAuthenticated && user?.role === "client" && !pathname.startsWith("/client")) {
      targetPath = defaultRoute;
    } else if (isAuthenticated && user?.role === "growth") {
      if (pathname.startsWith("/admin") || pathname.startsWith("/client") || pathname.startsWith("/growth")) {
        targetPath = "/dashboard";
      }
    } else if (isAuthenticated && user?.role === "admin") {
      if (pathname.startsWith("/client") || pathname.startsWith("/growth") || pathname === "/dashboard") {
        targetPath = "/admin/dashboard";
      }
    }

    if (targetPath && pathname !== targetPath) {
      router.replace(targetPath);
    }
  }, [defaultRoute, initialized, isAuthenticated, pathname, router, user?.role]);

  const redirecting =
    initialized &&
    pathname !== "/login" &&
    (!isAuthenticated ||
      (isAuthenticated && user?.role === "client" && !pathname.startsWith("/client")) ||
      (isAuthenticated && user?.role === "growth" && (pathname.startsWith("/admin") || pathname.startsWith("/client") || pathname.startsWith("/growth"))) ||
      (isAuthenticated && user?.role === "admin" && (pathname.startsWith("/client") || pathname.startsWith("/growth") || pathname === "/dashboard")));
  const shellLoading = !initialized || !isAuthenticated || redirecting;

  const handleIntroFinish = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleLogout = useCallback(() => {
    logout().finally(() => {
      router.push("/login");
    });
  }, [logout, router]);

  const handlePointerMove = useCallback((event: React.MouseEvent<HTMLBodyElement>) => {
    setCursor({ x: event.clientX, y: event.clientY });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMobileSidebarOpen(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  if (pathname === "/login") {
    return (
      <html lang="en" className="h-full antialiased">
        <body className="min-h-full bg-[#0B0F19] text-slate-100">
          {children}
        </body>
      </html>
    );
  }

  return (
    <html lang="en" className="h-full antialiased">
      <body onMouseMove={handlePointerMove} className="min-h-full bg-[#0B0F19] text-slate-100">
        {showIntro ? <IntroScreen onFinish={handleIntroFinish} /> : null}

        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed z-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.16)_0%,rgba(99,102,241,0)_68%)] blur-2xl"
          animate={{ x: cursor.x - 112, y: cursor.y - 112 }}
          transition={{ type: "spring", stiffness: 90, damping: 18, mass: 0.7 }}
        />

        <Sidebar
          onLogout={handleLogout}
          role={user?.role}
          mobileOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
        />

        <main className="min-h-screen pl-0 md:pl-64">
          <Header onLogout={handleLogout} onMenuToggle={() => setMobileSidebarOpen((prev) => !prev)} />

          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className={`min-h-[calc(100vh-65px)] ${ui.layout}`}
          >
            {shellLoading ? (
              <div className="space-y-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-7 w-52 rounded bg-gray-800" />
                  <div className="h-4 w-72 rounded bg-gray-800" />
                </div>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="h-32 rounded-xl bg-gray-800/80 animate-pulse" />
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {Array.from({ length: 2 }).map((_, idx) => (
                    <div key={idx} className="h-52 rounded-xl bg-gray-800/80 animate-pulse" />
                  ))}
                </div>
              </div>
            ) : (
              children
            )}
          </motion.div>

          <footer className="py-4 text-center text-xs text-slate-400/80">
            Powered by Nextverse
          </footer>

          <Toaster
            position="top-right"
            toastOptions={{
              className: "bg-[#111] text-white border border-gray-800",
              duration: 3000,
            }}
          />
        </main>
      </body>
    </html>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AppProvider>
      <LayoutShell>{children}</LayoutShell>
    </AppProvider>
  );
}
