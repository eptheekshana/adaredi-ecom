"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, showToast } = useStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not create account.", "error");
        return;
      }
      await refreshUser();
      showToast("Welcome to Adaredi! Your account is ready.");
      router.push("/account");
    } catch {
      showToast("Network error registering account.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14 lg:py-20">
      <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card space-y-6">
        <div className="text-center space-y-1.5">
          <span className="text-xs uppercase tracking-[0.22em] font-semibold text-sage-dark">
            Join Adaredi
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Create Your Account
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Track orders faster and enjoy member-only seasonal drops.
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kavindi Perera"
              className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Email Address *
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
              Mobile Number (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="077 123 4567"
              className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Password (min 6 characters) *
            </label>
            <input
              type="password"
              required
              minLength={6}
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
            <UserPlus className="w-4 h-4" />
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-xs text-muted pt-2 border-t border-sand">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-sage-dark hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
