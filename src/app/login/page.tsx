"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BrandLogo } from "@/components/workspace/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const supabaseEnabled = isSupabaseConfigured();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  async function handleGoogleLogin() {
    setError(null);
    setStatus(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase credentials are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local (with Google provider enabled in Supabase Auth) to use Google Sign-In."
      );
      return;
    }

    setGoogleBusy(true);
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (oauthErr) {
        setError(oauthErr.message);
        setGoogleBusy(false);
      }
    } catch {
      setError("Failed to start Google sign-in.");
      setGoogleBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase is not configured in this environment. You can explore the full platform immediately in Demo Mode."
      );
      return;
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        const { error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName.trim() || "Jeevan360 Member",
              occupation_label: "Independent earner",
            },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
        } else {
          setStatus(
            "Account created! Check your inbox if email verification is enabled, or sign in now."
          );
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
        } else {
          router.push("/");
          router.refresh();
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[var(--paper)]">
      {/* Left Brand Showcase */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0d2820] via-[#143a30] to-[#1a5242] text-white p-8 sm:p-12 flex flex-col justify-between">
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #a5e1bc, transparent)" }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-medium text-[#d7ebe0] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Workspace
          </Link>
        </div>

        <div className="relative z-10 my-12 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#a5e1bc]">
            <Sparkles className="w-3.5 h-3.5" />
            SBI Life IdeationX 3.0 Prototype
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.12]">
            Income changes.
            <br />
            <span className="text-[#a5e1bc]">Protection shouldn&apos;t.</span>
          </h1>

          <p className="text-sm text-[#c8ded3] leading-relaxed">
            Jeevan360&apos;s Adaptive Protection Engine helps gig workers and
            irregular-income families prepare for life insurance premiums at
            their own pace—without ever putting essentials at risk.
          </p>

          <div className="space-y-3 pt-2">
            {[
              "Essentials-first affordability guardrails (₹0 in tight weeks)",
              "Early shortfall warnings & non-destructive shock testing",
              "Zero auto-debits, zero loans, zero contract modifications",
            ].map((item) => (
              <div
                key={item}
                className="flex items-start gap-2.5 text-xs text-[#e1f1e8]"
              >
                <CheckCircle2 className="w-4 h-4 text-[#a5e1bc] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-[11px] text-[#9ebfb0] border-t border-white/10 pt-4">
          Independent student prototype for SBI Life IdeationX 3.0. Uses
          simulated financial &amp; insurance data only.
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-[420px] rounded-2xl border border-[var(--line)] bg-white p-7 sm:p-8 shadow-[0_12px_40px_-16px_rgba(20,58,48,0.14)]">
          <div className="flex items-center gap-2 text-[var(--green)] text-[11px] font-bold uppercase tracking-[1.4px] mb-1.5">
            <ShieldCheck className="w-4 h-4" />
            Secure Account Access
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="text-xs text-[var(--muted)] mt-1">
            Sign in with Google or email to sync your protection cycles across
            devices via Supabase.
          </p>

          {!supabaseEnabled && (
            <div className="mt-4 rounded-xl border border-[var(--amber-line)] bg-[var(--amber-bg)] p-3 text-xs text-[var(--amber)] leading-relaxed">
              <strong>Demo Mode Active:</strong> Add your Supabase keys in{" "}
              <code className="font-mono text-[11px]">.env.local</code> to
              activate live Google OAuth &amp; cloud persistence.
            </div>
          )}

          {/* Google OAuth Button */}
          <div className="mt-5">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleGoogleLogin}
              disabled={googleBusy}
              className="w-full h-11 rounded-xl border-[#cfdcd4] bg-white hover:bg-[#f4f8f5] text-[var(--ink)] font-semibold shadow-xs"
            >
              <GoogleIcon />
              <span>
                {googleBusy ? "Redirecting to Google..." : "Continue with Google"}
              </span>
            </Button>
          </div>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[var(--line)]" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-white px-2.5 text-[var(--muted)]">
                Or continue with email
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "signup" && (
              <label className="block text-xs font-semibold text-[var(--muted)]">
                Full name
                <Input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rahul Kumar"
                  className="mt-1.5 h-10 rounded-xl"
                  required
                />
              </label>
            )}

            <label className="block text-xs font-semibold text-[var(--muted)]">
              Email address
              <div className="relative mt-1.5">
                <Mail className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahul@example.com"
                  className="pl-9 h-10 rounded-xl"
                  required
                />
              </div>
            </label>

            <label className="block text-xs font-semibold text-[var(--muted)]">
              Password
              <div className="relative mt-1.5">
                <Lock className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  className="pl-9 h-10 rounded-xl"
                  required
                />
              </div>
            </label>

            {error && (
              <div
                className="rounded-lg bg-[#fdf2ef] border border-[#f2cfc6] px-3 py-2 text-xs text-[var(--danger)] font-medium"
                role="alert"
              >
                {error}
              </div>
            )}
            {status && (
              <div
                className="rounded-lg bg-[var(--light)] border border-[#cfe5d7] px-3 py-2 text-xs text-[var(--green)] font-medium"
                role="status"
              >
                {status}
              </div>
            )}

            <Button
              type="submit"
              variant="default"
              size="lg"
              disabled={busy || !supabaseEnabled}
              className="w-full h-11 rounded-xl shadow-xs"
            >
              {busy
                ? "Authenticating..."
                : mode === "signin"
                  ? "Sign in with Email"
                  : "Create account"}
            </Button>
          </form>

          <div className="mt-4">
            <Link href="/" className="block">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                className="w-full h-10 rounded-xl"
              >
                Skip &amp; Explore Live Demo as Rahul
              </Button>
            </Link>
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--line)] text-center text-xs text-[var(--muted)]">
            {mode === "signin" ? (
              <>
                New to Jeevan360?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                    setStatus(null);
                  }}
                  className="font-semibold text-[var(--green)] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                    setStatus(null);
                  }}
                  className="font-semibold text-[var(--green)] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
