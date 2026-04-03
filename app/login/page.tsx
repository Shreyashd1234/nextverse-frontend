"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Image from "next/image";
import { useAppContext } from "@/context/AppContext";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, defaultRoute } = useAppContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login({
        email,
        password,
      });

      router.push(defaultRoute);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message === "Invalid credentials" ? "Invalid credentials" : err.message);
      } else if (err instanceof Error && err.message) {
        setError(err.message);
      } else {
        setError("An error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      router.push(defaultRoute);
    }
  }, [defaultRoute, isAuthenticated, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4">
      <motion.div
        className="pointer-events-none fixed z-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.16)_0%,rgba(99,102,241,0)_68%)] blur-2xl"
        animate={{ x: -112, y: -112 }}
        transition={{ type: "spring", stiffness: 90, damping: 18, mass: 0.7 }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md rounded-3xl bg-[rgba(17,24,39,0.6)] p-8 backdrop-blur-xl shadow-[0_20px_60px_rgba(2,6,23,0.4)]"
      >
        <div className="mb-8 flex justify-center">
          <Image src="/logo.svg" alt="Nextverse" width={56} height={56} priority style={{ width: "auto", height: "auto" }} />
        </div>

        <h1 className="mb-2 text-center text-2xl font-semibold text-white">Welcome Back</h1>
        <p className="mb-8 text-center text-sm text-slate-300/85">Sign in to your account</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-200">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 transition-all duration-250 focus:border-indigo-500/50 focus:bg-slate-900/40 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-200">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-600/30 bg-slate-900/20 px-4 py-2.5 text-slate-100 placeholder-slate-400/60 transition-all duration-250 focus:border-indigo-500/50 focus:bg-slate-900/40 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl bg-rose-500/15 px-4 py-3 text-sm text-rose-200 border border-rose-500/30"
            >
              {error}
            </motion.div>
          )}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            whileHover={{ scale: 1.02 }}
            className="mt-8 w-full rounded-2xl bg-gradient-to-r from-[#1E2440] to-[#6366F1] px-4 py-2.5 text-sm font-medium text-indigo-50 shadow-[0_10px_24px_rgba(10,14,28,0.35)] transition-all duration-250 ease-out hover:shadow-[0_0_20px_rgba(99,102,241,0.42)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Signing in..." : "Sign In"}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
