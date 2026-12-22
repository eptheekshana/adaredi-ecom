"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, UserCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type { PublicUser } from "@/server/types";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/account";

  const { refreshUser, showToast } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        showToast(data.error || "Sign-in failed.", "error");
        return;
      }
      await refreshUser();
      showToast(`Welcome back, ${data.user.name}!`);
      router.push(
        data.user.role === "admin" && nextPath === "/account"
          ? "/admin"
          : nextPath
      );
    } catch {
      showToast("Network error signing in.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14 lg:py-20">
      <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card space-y-6">
        <div className="text-center space-y-1.5">
          <span className="text-xs uppercase tracking-[0.22em] font-semibold text-sage-dark">
            Adaredi Account
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Welcome Back
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Sign in to view your Sri Lanka orders or manage the store.
          </p>
        </div>

        {/* Quick Customer Demo Fill */}
        <div className="p-3.5 rounded-2xl bg-oat border border-sand space-y-2">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-muted">
            Quick Customer Demo
          </p>
          <button
            type="button"
            onClick={() => {
              setEmail("customer@adaredi.com");
              setPassword("Customer@123");
            }}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white border border-sand text-xs font-semibold text-ink hover:border-sage transition"
          >
            <UserCheck className="w-3.5 h-3.5 text-sage-dark" />
            Fill Demo Customer Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.lk"
              className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-ink text-cream py-3.5 text-sm font-semibold hover:bg-sage-dark transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <KeyRound className="w-4 h-4" />
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-xs text-muted pt-2 border-t border-sand">
          New to Adaredi?{" "}
          <Link
            href="/register"
            className="font-semibold text-sage-dark hover:underline"
          >
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-20 text-center text-muted">
          Welcome Back — Loading sign-in...
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
