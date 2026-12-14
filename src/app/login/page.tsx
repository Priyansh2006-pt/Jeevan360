"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Jeevan360Wordmark } from "@/components/brand/jeevan360-logo";
import { AdaptiveWaveVisual } from "@/components/landing/adaptive-wave-visual";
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
  const [showPassword, setShowPassword] = useState(false);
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
        "Supabase credentials are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and enable Google OAuth in Supabase Auth."
      );
      return;
    }

    setGoogleBusy(true);
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/workspace`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (oauthErr) {
        setError(
          `${oauthErr.message}. Ensure Google provider is enabled in Supabase Authentication → Providers.`
        );
        setGoogleBusy(false);
      }
    } catch {
      setError("Failed to initiate Google OAuth sign-in.");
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
        "Supabase is not configured in this environment. You can explore Jeevan360 immediately in Interactive Demo Mode."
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
            "Account created. Check your inbox if email verification is enabled, or sign in now."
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
          router.push("/workspace");
          router.refresh();
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F5F2E9]">
      {/* Left Obsidian Financial Showcase */}
      <div
        className="relative overflow-hidden text-[#F5F2E9] p-8 sm:p-12 flex flex-col justify-between"
        style={{
          background:
            "radial-gradient(circle at 88% 12%, rgba(214,185,117,0.16), transparent 44%), #071914",
        }}
      >
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" aria-label="Back to Jeevan360 landing page">
            <Jeevan360Wordmark variant="dark" animated size="md" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/6 hover:bg-white/12 px-3.5 py-1.5 text-xs font-medium text-[#D7EBE0] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
        </div>

        <div className="relative z-10 my-10 max-w-lg space-y-6">
          <div className="space-y-3">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.1]">
              Income changes.
              <br />
              <span className="text-[#D6B975]">
                Protection shouldn&apos;t.
              </span>
            </h1>
            <p className="text-sm text-[#B8D0C4] leading-relaxed">
              Every authenticated cycle is isolated via Supabase Row Level
              Security and validated by database-enforced affordability RPCs.
            </p>
          </div>

          <AdaptiveWaveVisual compact />
        </div>

        <div className="relative z-10 text-[11px] text-[#7EA596] border-t border-white/10 pt-4">
          Independent student prototype for SBI Life IdeationX 3.0. Simulated
          financial &amp; insurance data only.
        </div>
      </div>

      {/* Right Editorial Ivory Auth Surface */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-[430px] rounded-2xl border border-[#E2DDD0] bg-[#FBF9F4] p-7 sm:p-9">
          <div className="flex items-center gap-2 text-[#9C7D36] text-[10px] font-bold uppercase tracking-[0.16em] mb-2">
            <ShieldCheck className="w-4 h-4" />
            Jeevan360 Cloud Access
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#071914]">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="text-xs text-[#52615B] mt-1.5 leading-relaxed">
            Sign in with Google or email to sync your adaptive protection cycles
            across devices.
          </p>

          {!supabaseEnabled && (
            <div className="mt-4 rounded-xl border border-[#E6CFA0] bg-[#FCF4E3] p-3 text-xs text-[#8A5812] leading-relaxed">
              <strong>Supabase not configured:</strong> Set{" "}
              <code className="font-mono text-[11px]">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="font-mono text-[11px]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              in <code className="font-mono text-[11px]">.env.local</code>.
            </div>
          )}

          {/* Continue with Google */}
          <div className="mt-6">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleGoogleLogin}
              disabled={googleBusy}
              className="w-full h-11 rounded-xl border-[#D5CFC2] bg-white hover:bg-[#F5F2E9] text-[#071914] font-semibold"
            >
              {googleBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              <span>
                {googleBusy ? "Redirecting to Google..." : "Continue with Google"}
              </span>
            </Button>
          </div>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[#E2DDD0]" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-[0.14em]">
              <span className="bg-[#FBF9F4] px-2.5 text-[#52615B]">
                Or with email
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <label className="block text-xs font-semibold text-[#52615B]">
                Full name
                <Input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rahul Kumar"
                  className="mt-1.5 h-10 rounded-xl bg-white"
                  required
                />
              </label>
            )}

            <label className="block text-xs font-semibold text-[#52615B]">
              Email address
              <div className="relative mt-1.5">
                <Mail className="w-4 h-4 text-[#52615B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahul@example.com"
                  className="pl-9 h-10 rounded-xl bg-white"
                  required
                />
              </div>
            </label>

            <label className="block text-xs font-semibold text-[#52615B]">
              Password
              <div className="relative mt-1.5">
                <Lock className="w-4 h-4 text-[#52615B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  className="pl-9 pr-10 h-10 rounded-xl bg-white"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52615B] hover:text-[#071914] p-1 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </label>

            {error && (
              <div
                className="rounded-xl bg-[#FDF2EF] border border-[#F2CFC6] px-3.5 py-2.5 text-xs text-[#9F3C28] font-medium"
                role="alert"
              >
                {error}
              </div>
            )}
            {status && (
              <div
                className="rounded-xl bg-[#E6F2EC] border border-[#CFE5D7] px-3.5 py-2.5 text-xs text-[#103D30] font-medium"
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
              className="w-full h-11 rounded-xl bg-[#071914] hover:bg-[#103D30] text-[#F5F2E9] border-0 font-semibold"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {busy
                  ? "Authenticating..."
                  : mode === "signin"
                    ? "Sign in with Email"
                    : "Create account"}
              </span>
            </Button>
          </form>

          <div className="mt-3.5">
            <Link href="/workspace" className="block">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full h-10 rounded-xl border-[#DFD2B2] bg-[#F3ECDA] hover:bg-[#EBE0C4] text-[#071914] font-semibold"
              >
                Explore Interactive Demo (No Sign-In)
              </Button>
            </Link>
          </div>

          <div className="mt-5 pt-4 border-t border-[#E2DDD0] text-center text-xs text-[#52615B]">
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
                  className="font-semibold text-[#103D30] hover:underline cursor-pointer"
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
                  className="font-semibold text-[#103D30] hover:underline cursor-pointer"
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
