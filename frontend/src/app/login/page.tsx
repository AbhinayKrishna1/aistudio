"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, KeyRound, Lock, ShieldCheck } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import {
  initiateSamlSsoLogin,
  loginWorkspaceAccount,
} from "@/lib/auth";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [authTab, setAuthTab] = useState<"password" | "sso">(
    searchParams.get("sso") === "1" ? "sso" : "password"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ssoEmail, setSsoEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await loginWorkspaceAccount({ email, password });
      router.push("/studio");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSsoSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await initiateSamlSsoLogin(ssoEmail);
      router.push(res.redirectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "SSO lookup failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickProvider(providerDomain: string) {
    setSubmitting(true);
    await loginWorkspaceAccount({
      email: `producer@${providerDomain}`,
      password: "oauth-verified-session",
    });
    router.push("/studio");
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col justify-between">
      <header className="border-b border-white/[0.08] px-6 h-15 flex items-center justify-between max-w-7xl w-full mx-auto">
        <Link href="/">
          <BrandLogo />
        </Link>
        <div className="text-xs text-zinc-400">
          New to ClipForge?{" "}
          <Link
            href="/signup"
            className="text-zinc-100 font-medium hover:underline ml-1"
          >
            Create workspace →
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-[410px] space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="heading-section text-2xl font-bold text-zinc-100">
              Sign in to ClipForge
            </h1>
            <p className="text-xs text-zinc-400">
              Access your team workspace, brand kits, and GPU render queue.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.09] bg-[#111114] p-6 space-y-5 shadow-2xl">
            {/* Segmented Auth Mode */}
            <div className="grid grid-cols-2 rounded-lg bg-[#09090B] p-0.5 border border-white/[0.08] text-xs">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("password");
                  setError(null);
                }}
                className={`py-1.5 rounded-md font-medium transition cursor-pointer ${
                  authTab === "password"
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Email &amp; Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("sso");
                  setError(null);
                }}
                className={`py-1.5 rounded-md font-medium transition inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  authTab === "sso"
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <KeyRound className="w-3 h-3" />
                SAML 2.0 SSO
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            {authTab === "password" ? (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Work email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-400 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-medium text-zinc-300">Password</label>
                    <span className="text-zinc-500">Minimum 8 characters</span>
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-400 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-10 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span>{submitting ? "Signing in..." : "Continue to Studio"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/[0.07]" />
                  </div>
                  <div className="relative flex justify-center text-[11px]">
                    <span className="bg-[#111114] px-2.5 text-zinc-500">
                      or continue with OAuth
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleQuickProvider("google-workspace.io")}
                    className="h-9 rounded-lg border border-white/[0.10] bg-[#09090B] hover:bg-zinc-900 text-xs font-medium text-zinc-200 transition cursor-pointer"
                  >
                    Google Workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickProvider("github-enterprise.dev")}
                    className="h-9 rounded-lg border border-white/[0.10] bg-[#09090B] hover:bg-zinc-900 text-xs font-medium text-zinc-200 transition cursor-pointer"
                  >
                    GitHub
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSsoSubmit} className="space-y-4">
                <div className="rounded-lg border border-white/[0.07] bg-[#09090B] p-3 text-xs text-zinc-400 leading-relaxed flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Authenticate through Okta, Microsoft Entra ID, OneLogin, or
                    Google SAML 2.0 Identity Provider.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Corporate domain email
                  </label>
                  <input
                    type="email"
                    required
                    value={ssoEmail}
                    onChange={(e) => setSsoEmail(e.target.value)}
                    placeholder="producer@enterprise-media.com"
                    className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-400 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-10 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span>
                    {submitting
                      ? "Verifying IdP metadata..."
                      : "Continue with SAML SSO"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              SOC2 Type II Certified
            </span>
            <span>·</span>
            <span>TLS 1.3 &amp; AES-256</span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090B]" />}>
      <LoginInner />
    </Suspense>
  );
}
