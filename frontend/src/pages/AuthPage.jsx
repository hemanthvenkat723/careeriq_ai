
import { useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  User,
  Zap,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { StatusBadge } from "../components/common/StatusBadge";

export function AuthPage({ backendConnected }) {
  const { login, register } = useAuth();

  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (mode === "register" && fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (
      mode === "register" &&
      (password.length < 8 ||
        !/[A-Za-z]/.test(password) ||
        !/[0-9]/.test(password))
    ) {
      setError(
        "Password must contain at least 8 characters, including a letter and a number."
      );
      return;
    }

    setSubmitting(true);

    try {
      if (mode === "login") {
        await login({
          email: email.trim(),
          password,
        });
      } else {
        await register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
        });
      }
    } catch (err) {
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen overflow-hidden bg-[#080B19] text-white">
      {/* Background effects */}
      <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[140px]" />

      {/* Left branding section */}
      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-white/10 px-12 py-10 lg:flex xl:px-20">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-600/30">
              <BriefcaseBusiness className="h-6 w-6 text-white" />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight">
                CareerIQ <span className="text-violet-400">AI</span>
              </h1>
              <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-400">
                YOUR AI CAREER CO-PILOT
              </p>
            </div>
          </div>

          <div className="mt-24 max-w-xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-xs font-semibold text-violet-300">
              <Sparkles className="h-4 w-4" />
              INTELLIGENT CAREER DEVELOPMENT
            </div>

            <h2 className="text-5xl font-bold leading-[1.15] tracking-tight xl:text-6xl">
              Your future.
              <br />
              Your skills.
              <br />
              <span className="bg-gradient-to-r from-violet-400 via-indigo-400 to-cyan-300 bg-clip-text text-transparent">
                Your next move.
              </span>
            </h2>

            <p className="mt-7 max-w-md text-base leading-8 text-slate-400">
              Turn your academic potential into career readiness with
              intelligent guidance, personalized learning, and AI-powered
              preparation.
            </p>
          </div>
        </div>

        {/* Feature highlights */}
        <div className="relative mt-14 grid grid-cols-2 gap-4">
          {[
            {
              icon: Target,
              title: "Career Intelligence",
              description: "Discover roles aligned with your strengths.",
            },
            {
              icon: TrendingUp,
              title: "Skill Development",
              description: "Identify gaps and improve your readiness.",
            },
            {
              icon: GraduationCap,
              title: "Learning Roadmaps",
              description: "Follow a personalized growth journey.",
            },
            {
              icon: Zap,
              title: "Interview Preparation",
              description: "Build confidence through AI practice.",
            },
          ].map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 transition duration-300 hover:border-violet-400/30 hover:bg-white/[0.06]"
              >
                <Icon className="mb-3 h-5 w-5 text-violet-400" />
                <h3 className="text-sm font-semibold text-slate-100">
                  {feature.title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

        <p className="mt-10 text-xs text-slate-500">
          © 2026 CareerIQ AI. Built for the next generation of professionals.
        </p>
      </section>

      {/* Right authentication section */}
      <section className="relative flex min-h-screen w-full items-center justify-center px-5 py-10 sm:px-10 lg:w-1/2">
        <div className="w-full max-w-[440px]">
          {/* Mobile branding */}
          <div className="mb-12 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600">
                <BriefcaseBusiness className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold">
                  CareerIQ <span className="text-violet-400">AI</span>
                </h1>
                <p className="text-[9px] tracking-[0.18em] text-slate-400">
                  YOUR AI CAREER CO-PILOT
                </p>
              </div>
            </div>
          </div>

          <div className="mb-8 flex items-center justify-between">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">
                {mode === "login" ? "Welcome back" : "Get started"}
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                {mode === "login" ? "Sign in to your account" : "Create your account"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {mode === "login"
                  ? "Continue your journey towards career readiness."
                  : "Start building your professional future with AI."}
              </p>
            </div>

            <div className="hidden sm:block">
              <StatusBadge
                label={
                  backendConnected === true
                    ? "API Ready"
                    : backendConnected === false
                      ? "API Offline"
                      : "Checking..."
                }
                variant={
                  backendConnected === true
                    ? "success"
                    : backendConnected === false
                      ? "error"
                      : "warning"
                }
              />
            </div>
          </div>

          {/* Authentication card */}
          <div className="rounded-3xl border border-white/10 bg-[#11162A]/90 p-6 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-8">
            {/* Login / Register switch */}
            <div className="mb-8 grid grid-cols-2 gap-1 rounded-xl border border-white/[0.06] bg-[#090D1C] p-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-lg py-3 text-sm font-semibold transition-all duration-200 ${mode === "login"
                  ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-900/30"
                  : "text-slate-400 hover:text-white"
                  }`}
              >
                Sign In
              </button>

              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`rounded-lg py-3 text-sm font-semibold transition-all duration-200 ${mode === "register"
                  ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-900/30"
                  : "text-slate-400 hover:text-white"
                  }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-full-name"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Full Name
                  </label>

                  <div className="relative">
                    <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      id="auth-full-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full rounded-xl border border-white/10 bg-[#090D1C] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@university.edu"
                    className="w-full rounded-xl border border-white/10 bg-[#090D1C] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-300"
                  >
                    Password
                  </label>

                  {mode === "register" && (
                    <span className="text-[11px] text-slate-500">
                      Minimum 8 characters
                    </span>
                  )}
                </div>

                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "register"
                        ? "Create a strong password"
                        : "Enter your password"
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#090D1C] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {mode === "register" && (
                <div className="flex items-start gap-2 text-xs leading-5 text-slate-400">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  Use at least 8 characters, including one letter and one number.
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm leading-6 text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-violet-900/25 transition duration-300 hover:-translate-y-0.5 hover:from-violet-500 hover:to-indigo-500 hover:shadow-violet-700/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? mode === "login"
                    ? "Signing in..."
                    : "Creating account..."
                  : mode === "login"
                    ? "Sign In to CareerIQ"
                    : "Create Student Account"}

                {!submitting && (
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                )}
              </button>
            </form>

            <div className="my-7 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-600">
                Career intelligence starts here
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Your career journey, powered by intelligent insights.
            </div>
          </div>

          <p className="mt-7 text-center text-xs text-slate-500">
            By continuing, you are accessing the CareerIQ AI student platform.
          </p>
        </div>
      </section>
    </main>
  );
}
