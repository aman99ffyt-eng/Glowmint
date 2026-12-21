"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type AuthTab = "password" | "phone" | "email";

export function AuthModal() {
  const router = useRouter();
  const { isAuthModalOpen, closeAuthModal, configured, authRedirectTo } =
    useAuth();

  const [tab, setTab] = useState<AuthTab>("password");
  const [passwordMode, setPasswordMode] = useState<"signin" | "signup">(
    "signin"
  );
  const [fullName, setFullName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"input" | "verify">("input");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  useEffect(() => {
    if (!isAuthModalOpen) {
      setError(null);
      setNotice(null);
      setOtp("");
      setStep("input");
    }
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const formattedPhone = `${countryCode}${phone.replace(/\D/g, "")}`;

  const handleSuccessRedirect = () => {
    closeAuthModal();
    if (authRedirectTo && authRedirectTo.startsWith("/")) {
      router.push(authRedirectTo);
    }
    router.refresh();
  };

  const formatAuthError = (rawMessage: string): string => {
    if (rawMessage.toLowerCase().includes("rate limit")) {
      return "Email OTP limit reached for this hour. Switch to Email & Password (Create Account / Sign In) for instant access with zero limits.";
    }
    return rawMessage;
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!configured) {
      setError(
        "Supabase is not configured yet. Add Supabase keys to environment variables."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();

      if (passwordMode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (signInError) throw signInError;
        handleSuccessRedirect();
      } else {
        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback${
              authRedirectTo
                ? `?next=${encodeURIComponent(authRedirectTo)}`
                : ""
            }`,
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          handleSuccessRedirect();
        } else {
          setNotice(
            "Account created! Check your inbox to confirm your email, then sign in."
          );
          setPasswordMode("signin");
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Authentication failed.";
      setError(formatAuthError(msg));
    } finally {
      setLoading(false);
    }
  };

  const sendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!configured) {
      setError("Supabase is not configured yet.");
      return;
    }

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 8) {
      setError("Enter a valid mobile number.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      });
      if (otpError) throw otpError;

      setStep("verify");
      setResendTimer(30);
      setNotice(`6-digit OTP sent to ${formattedPhone}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to send SMS OTP.";
      setError(formatAuthError(msg));
    } finally {
      setLoading(false);
    }
  };

  const verifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp.trim(),
        type: "sms",
      });
      if (verifyError) throw verifyError;
      handleSuccessRedirect();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  const sendEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!configured) {
      setError("Supabase is not configured yet.");
      return;
    }

    if (!email.trim().includes("@")) {
      setError("Enter a valid Gmail or email address.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback${
            authRedirectTo
              ? `?next=${encodeURIComponent(authRedirectTo)}`
              : ""
          }`,
        },
      });
      if (otpError) throw otpError;

      setStep("verify");
      setResendTimer(30);
      setNotice(`We sent a 6-digit code & sign-in link to ${email.trim()}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to send email OTP.";
      setError(formatAuthError(msg));
    } finally {
      setLoading(false);
    }
  };

  const verifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otp.trim(),
        type: "email",
      });
      if (verifyError) throw verifyError;
      handleSuccessRedirect();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired code.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    if (!configured) {
      setError("Supabase is not configured yet.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback${
            authRedirectTo
              ? `?next=${encodeURIComponent(authRedirectTo)}`
              : ""
          }`,
        },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1a1917]/55 p-4 backdrop-blur-sm"
      onClick={closeAuthModal}
    >
      <div
        className="animate-fade-in relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e6e0d6] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[#6e6a63] transition hover:bg-[#f1ece4] hover:text-[#1a1917]"
          aria-label="Close login modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="border-b border-[#ece6dc] bg-[#faf8f5] px-7 pb-5 pt-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
            Glowmint Account
          </p>
          <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#1a1917]">
            {tab === "password" && passwordMode === "signup"
              ? "Create account"
              : "Welcome back"}
          </h2>
          <p className="mt-1 text-sm text-[#6e6a63]">
            Sign in to track orders, leave photo reviews, and manage returns.
          </p>

          {/* Tabs */}
          <div className="mt-5 grid grid-cols-3 gap-1 rounded-xl bg-[#ece6dc]/70 p-1">
            <button
              type="button"
              onClick={() => {
                setTab("password");
                setStep("input");
                setError(null);
                setNotice(null);
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                tab === "password"
                  ? "bg-white text-[#1a1917] shadow-sm"
                  : "text-[#6e6a63] hover:text-[#1a1917]"
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Email
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("phone");
                setStep("input");
                setError(null);
                setNotice(null);
                setOtp("");
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                tab === "phone"
                  ? "bg-white text-[#1a1917] shadow-sm"
                  : "text-[#6e6a63] hover:text-[#1a1917]"
              )}
            >
              <Phone className="h-3.5 w-3.5" /> Phone OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("email");
                setStep("input");
                setError(null);
                setNotice(null);
                setOtp("");
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                tab === "email"
                  ? "bg-white text-[#1a1917] shadow-sm"
                  : "text-[#6e6a63] hover:text-[#1a1917]"
              )}
            >
              <Mail className="h-3.5 w-3.5" /> Gmail OTP
            </button>
          </div>
        </div>

        <div className="space-y-4 p-7">
          {error && (
            <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              {error.includes("Email OTP limit") && tab !== "password" && (
                <button
                  type="button"
                  onClick={() => {
                    setTab("password");
                    setPasswordMode("signup");
                    setError(null);
                  }}
                  className="font-semibold text-primary underline"
                >
                  Switch to Email &amp; Password →
                </button>
              )}
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {tab === "password" ? (
            <div className="space-y-4">
              <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                {passwordMode === "signup" && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#1a1917]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Priya Sharma"
                      required
                      className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm text-[#1a1917] placeholder:text-[#aba499] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1a1917]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    required
                    className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm text-[#1a1917] placeholder:text-[#aba499] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1a1917]">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      passwordMode === "signup"
                        ? "Minimum 6 characters"
                        : "Enter your password"
                    }
                    minLength={passwordMode === "signup" ? 6 : 1}
                    required
                    className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm text-[#1a1917] placeholder:text-[#aba499] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {passwordMode === "signin" ? "Sign In" : "Create Account"}
                </button>
              </form>

              <div className="text-center text-xs text-[#6e6a63]">
                {passwordMode === "signin" ? (
                  <>
                    New to Glowmint?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setPasswordMode("signup");
                        setError(null);
                        setNotice(null);
                      }}
                      className="font-semibold text-primary hover:underline"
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
                        setPasswordMode("signin");
                        setError(null);
                        setNotice(null);
                      }}
                      className="font-semibold text-primary hover:underline"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[#ece6dc]" />
                <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-[#9c9589]">
                  Or
                </span>
                <div className="flex-grow border-t border-[#ece6dc]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#dfd8cc] bg-white py-2.5 text-sm font-semibold text-[#1a1917] shadow-xs transition hover:bg-[#faf8f5] disabled:opacity-60"
              >
                <svg className="h-4.5 w-4.5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>
            </div>
          ) : tab === "phone" ? (
            step === "input" ? (
              <form onSubmit={sendPhoneOtp} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1a1917]">
                    Mobile Number
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="rounded-xl border border-[#dfd8cc] bg-[#faf8f5] px-3 py-2.5 text-sm font-medium text-[#1a1917] focus:border-primary focus:outline-none"
                    >
                      <option value="+91">🇮🇳 +91</option>
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+44">🇬🇧 +44</option>
                      <option value="+971">🇦🇪 +971</option>
                    </select>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      required
                      className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm text-[#1a1917] placeholder:text-[#aba499] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send OTP
                </button>
              </form>
            ) : (
              <form onSubmit={verifyPhoneOtp} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1a1917]">
                    Enter 6-digit OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="• • • • • •"
                    required
                    autoFocus
                    className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-3 text-center text-lg font-semibold tracking-[0.4em] text-[#1a1917] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || otp.length < 4}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Verify &amp; Sign In
                </button>
                <div className="flex items-center justify-between text-xs text-[#6e6a63]">
                  <button
                    type="button"
                    onClick={() => setStep("input")}
                    className="underline hover:text-[#1a1917]"
                  >
                    Change number
                  </button>
                  <button
                    type="button"
                    disabled={resendTimer > 0 || loading}
                    onClick={sendPhoneOtp}
                    className="font-medium text-primary disabled:text-[#a8a196]"
                  >
                    {resendTimer > 0
                      ? `Resend in ${resendTimer}s`
                      : "Resend OTP"}
                  </button>
                </div>
              </form>
            )
          ) : step === "input" ? (
            <form onSubmit={sendEmailOtp} className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1a1917]">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  required
                  className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm text-[#1a1917] placeholder:text-[#aba499] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Email OTP
              </button>
              <p className="text-center text-[11px] text-[#6e6a63]">
                Tip: If you hit hourly email limits, use the{" "}
                <button
                  type="button"
                  onClick={() => setTab("password")}
                  className="font-semibold text-primary underline"
                >
                  Email &amp; Password
                </button>{" "}
                tab for instant signup/login.
              </p>
            </form>
          ) : (
            <form onSubmit={verifyEmailOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1a1917]">
                  Enter 6-digit code from email
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="• • • • • •"
                  required
                  autoFocus
                  className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-3 text-center text-lg font-semibold tracking-[0.4em] text-[#1a1917] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length < 4}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Verify &amp; Sign In
              </button>
              <div className="flex items-center justify-between text-xs text-[#6e6a63]">
                <button
                  type="button"
                  onClick={() => setStep("input")}
                  className="underline hover:text-[#1a1917]"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={resendTimer > 0 || loading}
                  onClick={sendEmailOtp}
                  className="font-medium text-primary disabled:text-[#a8a196]"
                >
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend code"}
                </button>
              </div>
            </form>
          )}

          <p className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-[#8d877c]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1e6b52]" />
            Secured by Supabase Auth
          </p>
        </div>
      </div>
    </div>
  );
}
