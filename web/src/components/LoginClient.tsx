"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Shield,
  ShieldCheck,
  Smartphone,
  Store,
  User,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_META, UserRole } from "@/context/RoleContext";
import { Navbar } from "./Navbar";

const ROLE_OPTIONS: {
  role: UserRole;
  title: string;
  subtitle: string;
  demoPhone: string;
  demoName: string;
}[] = [
  {
    role: "BUYER",
    title: "Buyer",
    subtitle: "Shop crafts & track escrow",
    demoPhone: "9876543210",
    demoName: "Predeep (Buyer)",
  },
  {
    role: "SELLER",
    title: "Artisan Studio",
    subtitle: "Manage listings & orders",
    demoPhone: "9876543211",
    demoName: "Verified Artisan Studio",
  },
  {
    role: "ADMIN",
    title: "Admin",
    subtitle: "Evidence Vault mediation",
    demoPhone: "9876543212",
    demoName: "Platform Admin",
  },
];

export function LoginClient() {
  const router = useRouter();
  const { user, isAuthenticated, loginWithSession, logout } = useAuth();

  const [step, setStep] = useState<"PHONE" | "OTP">("PHONE");
  const [role, setRole] = useState<UserRole>("BUYER");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = phone.replace(/[^0-9]/g, "");
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: digits, role, name: name.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not send OTP.");

      setDevOtpHint(data.devOtp ? String(data.devOtp) : null);
      setOtp(data.devOtp ? String(data.devOtp) : "");
      setStep("OTP");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request OTP.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otp.trim().length !== 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.replace(/[^0-9]/g, ""),
          otp: otp.trim(),
          role,
          name: name.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "OTP verification failed.");

      loginWithSession(data.token, data.user);
      router.push(ROLE_META[data.user.role as UserRole]?.homePath || "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const quickFillDemo = (opt: (typeof ROLE_OPTIONS)[number]) => {
    setRole(opt.role);
    setPhone(opt.demoPhone);
    setName(opt.demoName);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <Navbar />

      <main className="mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C6157] hover:text-[#1F1915]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Storefront
        </Link>

        <div className="mt-5 rounded-3xl border border-[#E6DDD0] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B5492B]">
            <Smartphone className="h-4 w-4" />
            Mobile OTP Sign In
          </div>

          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1F1915]">
            Welcome to Craftfully Yours
          </h1>
          <p className="mt-1.5 text-sm text-[#6C6157]">
            Sign in with your mobile number. Your session stays cached securely on this browser so
            you don&apos;t have to log in repeatedly.
          </p>

          {isAuthenticated && user && (
            <div className="mt-5 rounded-2xl border border-[#1E4D3B]/30 bg-[#EEF6F2] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#1E4D3B]">
                    Currently signed in (cached)
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#1F1915]">
                    {user.name} &bull; +91 {user.phone}
                  </p>
                  <p className="text-xs text-[#2F5E4C]">
                    Role: {ROLE_META[user.role].label} ({user.id})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-full border border-[#1E4D3B]/30 bg-white px-3 py-1 text-xs font-semibold text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-[#B5492B]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === "PHONE" ? (
            <form onSubmit={handleRequestOtp} className="mt-6 space-y-5">
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">Account Role</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((opt) => {
                    const active = role === opt.role;
                    return (
                      <button
                        key={opt.role}
                        type="button"
                        onClick={() => setRole(opt.role)}
                        className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                          active
                            ? "border-[#1F1915] bg-[#FAF6F0]"
                            : "border-[#E6DDD0] bg-white hover:border-[#C7B8A5]"
                        }`}
                      >
                        {opt.role === "SELLER" ? (
                          <Store className="h-4 w-4 text-[#1E4D3B]" />
                        ) : opt.role === "ADMIN" ? (
                          <Shield className="h-4 w-4 text-[#1F1915]" />
                        ) : (
                          <User className="h-4 w-4 text-[#B5492B]" />
                        )}
                        <span className="mt-1.5 text-xs font-semibold text-[#1F1915]">
                          {opt.title}
                        </span>
                        <span className="mt-0.5 text-[10px] leading-tight text-[#6C6157]">
                          {opt.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Mobile Number (India +91)
                </label>
                <div className="mt-1.5 flex overflow-hidden rounded-xl border border-[#DFD4C4] bg-white focus-within:border-[#B5492B]">
                  <span className="flex items-center border-r border-[#EFE7DC] bg-[#FAF6F0] px-3.5 text-sm font-semibold text-[#5A4F45]">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="9876543210"
                    className="h-11 w-full px-3.5 text-sm font-medium tracking-wide text-[#1F1915] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Your Name or Studio Name (Optional)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Predeep or Kumbakonam Brass Studio"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFD4C4] bg-white px-3.5 text-sm text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B5492B] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#93381F] disabled:opacity-60"
              >
                {busy ? "Sending OTP..." : "Send 6-Digit OTP"}
                <ArrowRight className="h-4 w-4" />
              </button>

              {/* Quick-fill pilot accounts */}
              <div className="border-t border-[#F2EAE0] pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
                  Pilot Quick-Fill Numbers
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.role}
                      type="button"
                      onClick={() => quickFillDemo(opt)}
                      className="rounded-full border border-[#E6DDD0] bg-[#FAF6F0] px-3 py-1 text-[11px] font-semibold text-[#5A4F45] hover:border-[#B5492B]/50 hover:text-[#1F1915]"
                    >
                      {opt.title}: {opt.demoPhone}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
              <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] p-4">
                <p className="text-xs text-[#6C6157]">
                  Enter the 6-digit OTP sent to{" "}
                  <span className="font-semibold text-[#1F1915]">+91 {phone}</span>
                </p>
                {devOtpHint && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#EEF6F2] px-3 py-1 text-xs font-semibold text-[#1E4D3B]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Pilot OTP: <span className="font-mono tracking-widest">{devOtpHint}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">6-Digit OTP</label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7B6B]" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="123456"
                    className="h-12 w-full rounded-xl border border-[#DFD4C4] bg-white pl-10 pr-4 font-mono text-lg font-semibold tracking-[0.35em] text-[#1F1915] focus:border-[#1E4D3B] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1E4D3B] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#163A2C] disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" />
                {busy ? "Verifying..." : "Verify & Save Login"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("PHONE");
                  setOtp("");
                  setDevOtpHint(null);
                  setError(null);
                }}
                className="w-full text-center text-xs font-semibold text-[#6C6157] hover:text-[#B5492B]"
              >
                Change mobile number
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
