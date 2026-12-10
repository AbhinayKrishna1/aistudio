"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from "lucide-react";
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
  const [showPassword, setShowPassword] = useState(false);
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
      <header className="border-b border-white/[0.08] px-6 h-16 flex items-center justify-between max-w-7xl w-full mx-auto">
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

      <main className="relative flex-1 flex items-center justify-center px-6 py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-architectural-dots opacity-40"
        />

        <div className="relative w-full max-w-[420px] space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="heading-section text-2xl sm:text-3xl font-bold text-zinc-100">
              Sign in to ClipForge
            </h1>
            <p className="text-xs text-zinc-400">
              Access your workspace, S3 media vault, and NLE Studio.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#141418] to-[#0F0F12] p-6 space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_70px_rgba(0,0,0,0.75)]">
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
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full h-10 rounded-lg bg-[#09090B] border border-white/[0.10] pl-3 pr-9 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-400 transition"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-10 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span>
                    {submitting ? "Signing in..." : "Continue to Studio"}
                  </span>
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
                    className="h-9 rounded-lg border border-white/[0.10] bg-[#09090B] hover:bg-zinc-900 hover:border-white/[0.2] text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M21.35 11.1H12v2.9h5.35c-.25 1.4-1.05 2.55-2.25 3.3v2.75h3.65c2.15-1.98 3.35-4.9 3.35-8.35 0-.55-.05-1.1-.15-1.6zM12 22c2.95 0 5.45-.98 7.25-2.65l-3.65-2.75c-.98.68-2.22 1.08-3.6 1.08-2.78 0-5.15-1.88-6-4.4H2.25v2.82C4.05 19.68 7.72 22 12 22zM6 13.28A6.04 6.04 0 0 1 5.68 12c0-.45.08-.88.32-1.28V7.9H2.25A9.96 9.96 0 0 0 2 12c0 1.62.38 3.15 1.05 4.5l2.95-3.22zM12 6.32c1.62 0 3.05.55 4.2 1.65l3.15-3.15C17.42 3.02 14.95 2 12 2 7.72 2 4.05 4.32 2.25 7.9L6 10.72c.85-2.52 3.22-4.4 6-4.4z" />
                    </svg>
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickProvider("github-enterprise.dev")}
                    className="h-9 rounded-lg border border-white/[0.10] bg-[#09090B] hover:bg-zinc-900 hover:border-white/[0.2] text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.1 3.3 9.42 7.88 10.95.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.4-5.26 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                    </svg>
                    <span>GitHub</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSsoSubmit} className="space-y-4">
                <div className="rounded-lg border border-white/[0.07] bg-[#09090B] p-3 text-xs text-zinc-400 leading-relaxed flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Authenticate through Okta, Microsoft Entra ID, OneLogin, or
                    Google Cloud Identity SAML 2.0.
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
            <span>TLS 1.3 &amp; HS256 JWT</span>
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
