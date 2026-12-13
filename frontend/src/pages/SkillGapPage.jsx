
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Code2,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react";

import { Card } from "../components/common/Card";
import { StatusBadge } from "../components/common/StatusBadge";
import { fetchCareerRoles } from "../services/careerService";
import { fetchStudentProfile } from "../services/profileService";
import {
  fetchLatestSkillGap,
  fetchSkillGapHistory,
  runSkillGapAnalysis,
} from "../services/skillGapService";

const safeArray = (value) => (Array.isArray(value) ? value : []);

function MetricCard({ icon: Icon, label, value, description, accent = "violet" }) {
  const accents = {
    violet: "bg-violet-500/10 text-violet-300 ring-violet-400/20",
    cyan: "bg-cyan-500/10 text-cyan-300 ring-cyan-400/20",
    emerald: "bg-emerald-500/10 text-emerald-300 ring-emerald-400/20",
  };

  return (
    <div className="premium-card rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
        <div className={`rounded-xl p-3 ring-1 ${accents[accent]}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function CoverageBar({ label, value, color = "bg-violet-500" }) {
  const percentage = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm text-slate-300">{label}</span>
        <span className="text-sm font-semibold tabular-nums text-white">
          {percentage}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function SkillTag({ children, variant = "neutral" }) {
  const variants = {
    acquired: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    critical: "border-rose-400/20 bg-rose-400/10 text-rose-300",
    supporting: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    neutral: "border-white/10 bg-white/5 text-slate-300",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium ${variants[variant]}`}
    >
      {children}
    </span>
  );
}

function ReadinessRing({ value }) {
  const score = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={radius}
          stroke="currentColor"
          strokeWidth="9"
          fill="none"
          className="text-white/10"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          stroke="url(#readinessGradient)"
          strokeWidth="9"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000"
        />
        <defs>
          <linearGradient id="readinessGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-bold text-white">{score}%</p>
        <p className="text-[10px] uppercase tracking-widest text-slate-400">
          Ready
        </p>
      </div>
    </div>
  );
}

function ReportSection({ title, subtitle, icon: Icon, children, tone = "default" }) {
  const tones = {
    default: "border-white/10 bg-white/[0.025]",
    success: "border-emerald-400/20 bg-emerald-400/[0.04]",
    warning: "border-amber-400/20 bg-amber-400/[0.04]",
  };

  return (
    <section className={`rounded-2xl border p-5 ${tones[tone]}`}>
      <div className="mb-4 flex items-start gap-3">
        <div className="rounded-xl bg-white/5 p-2.5 text-slate-300">
          <Icon size={18} />
        </div>
        <div>
          <h3 className="font-semibold text-white">{title}</h3>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function SkillGapPage({ initialTargetRole = "" }) {
  const [roles, setRoles] = useState([]);
  const [targetRole, setTargetRole] = useState(initialTargetRole);
  const [includeResume, setIncludeResume] = useState(true);

  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [catalogRoles, profile, latestReport, gapHistory] =
        await Promise.all([
          fetchCareerRoles(),
          fetchStudentProfile().catch(() => null),
          fetchLatestSkillGap().catch(() => null),
          fetchSkillGapHistory().catch(() => []),
        ]);

      const availableRoles = safeArray(catalogRoles);
      setRoles(availableRoles);
      setHistory(safeArray(gapHistory));

      if (initialTargetRole) {
        setTargetRole(initialTargetRole);
      } else if (profile?.target_role) {
        setTargetRole((previous) => previous || profile.target_role);
      } else if (availableRoles.length > 0) {
        setTargetRole((previous) => previous || availableRoles[0].title);
      }

      if (latestReport) {
        setReport(latestReport);
      }
    } catch (err) {
      setError(err.message || "Failed to load the skill gap analyzer.");
    } finally {
      setLoading(false);
    }
  }, [initialTargetRole]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const matchedCore = safeArray(report?.matched_core_skills);
  const matchedSupporting = safeArray(report?.matched_supporting_skills);
  const missingCore = safeArray(report?.missing_core_skills);
  const missingSupporting = safeArray(report?.missing_supporting_skills);
  const bonusSkills = safeArray(report?.bonus_skills);

  const totalAcquired = matchedCore.length + matchedSupporting.length;
  const totalMissing = missingCore.length + missingSupporting.length;

  const averageCoverage = useMemo(() => {
    if (!report) return 0;
    return Math.round(
      ((Number(report.core_coverage_percent) || 0) +
        (Number(report.supporting_coverage_percent) || 0)) /
      2
    );
  }, [report]);

  const handleAnalyze = async (event) => {
    event.preventDefault();
    setError(null);

    if (!targetRole.trim()) {
      setError("Please choose or enter a target career role.");
      return;
    }

    setAnalyzing(true);

    try {
      const result = await runSkillGapAnalysis({
        target_role: targetRole.trim(),
        include_latest_resume: includeResume,
      });

      setReport(result);

      const updatedHistory = await fetchSkillGapHistory().catch(() => []);
      setHistory(safeArray(updatedHistory));
    } catch (err) {
      setError(err.message || "Skill gap analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const readiness = Number(report?.readiness_score) || 0;

  return (
    <div className="space-y-6">
      {/* Page introduction */}
      <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#211d4b] via-[#171a38] to-[#101a2d] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-xs font-medium text-violet-200">
              <Sparkles size={14} />
              AI-POWERED SKILL INTELLIGENCE
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Skill Gap Analyzer
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
              Discover the skills you already have, identify what employers
              expect, and understand the competencies you need to develop for
              your target career.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
              <Target size={24} />
            </div>
            <div>
              <p className="text-xs text-slate-400">Analysis objective</p>
              <p className="mt-1 font-semibold text-white">
                Career Readiness
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Profile + Resume + Role Benchmarks
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Analysis form */}
      <Card
        title="Configure Your Analysis"
        subtitle="Choose a career benchmark and compare it with your current skills."
      >
        <form onSubmit={handleAnalyze} className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="gap-role-select"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                <span className="inline-flex items-center gap-2">
                  <GraduationCap size={16} className="text-violet-400" />
                  Benchmark Role Catalog
                </span>
              </label>
              <select
                id="gap-role-select"
                value={roles.some((role) => role.title === targetRole) ? targetRole : ""}
                onChange={(event) => {
                  if (event.target.value) setTargetRole(event.target.value);
                }}
                disabled={loading}
                className="w-full rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20 disabled:opacity-50"
              >
                <option value="">Select a benchmark role...</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.title}>
                    {role.title} ({role.category})
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-500">
                Select a predefined industry role.
              </p>
            </div>

            <div>
              <label
                htmlFor="gap-role-input"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Code2 size={16} className="text-cyan-400" />
                  Custom Target Role
                </span>
              </label>
              <input
                id="gap-role-input"
                type="text"
                value={targetRole}
                onChange={(event) => setTargetRole(event.target.value)}
                placeholder="e.g., Backend Software Engineer"
                className="w-full rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
              />
              <p className="mt-2 text-xs text-slate-500">
                Or enter the exact role you want to pursue.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={includeResume}
                onChange={(event) => setIncludeResume(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#15172b] text-violet-500 focus:ring-violet-500"
              />
              <span>
                <span className="block text-sm font-medium text-slate-200">
                  Include latest resume analysis
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  Add skills extracted from your latest resume analysis.
                </span>
              </span>
            </label>

            <button
              type="submit"
              disabled={analyzing || loading}
              className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {analyzing ? (
                <>
                  <RefreshCw size={17} className="animate-spin" />
                  Analyzing Skills...
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  Run Skill Gap Analysis
                  <ArrowUpRight size={16} />
                </>
              )}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-300"
            >
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </Card>

      {/* Loading state */}
      {loading && (
        <div className="premium-card rounded-2xl p-8">
          <div className="flex items-center gap-3 text-slate-300">
            <RefreshCw size={18} className="animate-spin text-violet-400" />
            Loading your skill gap workspace...
          </div>
        </div>
      )}

      {/* Analysis results */}
      {!loading && report && (
        <>
          <section className="premium-card overflow-hidden rounded-3xl">
            <div className="border-b border-white/10 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-300">
                    <Activity size={14} />
                    Analysis Report
                  </div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    {report.target_role}
                  </h2>
                  {report.action_summary && (
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                      {report.action_summary}
                    </p>
                  )}
                </div>

                <StatusBadge
                  label={
                    readiness >= 75
                      ? "Strong Readiness"
                      : readiness >= 45
                        ? "Developing Readiness"
                        : "Early Stage"
                  }
                  variant={
                    readiness >= 75
                      ? "success"
                      : readiness >= 45
                        ? "info"
                        : "warning"
                  }
                />
              </div>
            </div>

            <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[auto_1fr] lg:items-center">
              <div className="flex flex-col items-center justify-center rounded-2xl bg-white/[0.025] p-5">
                <ReadinessRing value={readiness} />
                <p className="mt-3 text-sm font-semibold text-white">
                  Overall Role Readiness
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Based on the current analysis
                </p>
              </div>

              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <MetricCard
                    icon={ShieldCheck}
                    label="Core Skills Coverage"
                    value={`${report.core_coverage_percent ?? 0}%`}
                    description="Coverage of essential role skills"
                    accent="violet"
                  />
                  <MetricCard
                    icon={TrendingUp}
                    label="Supporting Coverage"
                    value={`${report.supporting_coverage_percent ?? 0}%`}
                    description="Coverage of supporting competencies"
                    accent="cyan"
                  />
                </div>

                <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                  <CoverageBar
                    label="Core competency coverage"
                    value={report.core_coverage_percent}
                    color="bg-violet-500"
                  />
                  <CoverageBar
                    label="Supporting competency coverage"
                    value={report.supporting_coverage_percent}
                    color="bg-cyan-400"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Acquired and missing skills */}
          <div className="grid gap-5 xl:grid-cols-2">
            <ReportSection
              title={`Skills You Already Have (${totalAcquired})`}
              subtitle="Competencies matched against the selected career benchmark."
              icon={CheckCircle2}
              tone="success"
            >
              <div className="mb-4 flex flex-wrap gap-2">
                {matchedCore.map((skill) => (
                  <SkillTag key={`core-${skill}`} variant="acquired">
                    <CheckCircle2 size={12} className="mr-1.5" />
                    {skill}
                  </SkillTag>
                ))}
                {matchedSupporting.map((skill) => (
                  <SkillTag key={`support-${skill}`} variant="acquired">
                    <CheckCircle2 size={12} className="mr-1.5" />
                    {skill}
                  </SkillTag>
                ))}
              </div>

              {totalAcquired === 0 && (
                <div className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-500">
                  No benchmark skills acquired yet. Add relevant skills to your
                  profile or resume and run the analysis again.
                </div>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
                <span>Core skills: {matchedCore.length}</span>
                <span>Supporting skills: {matchedSupporting.length}</span>
              </div>
            </ReportSection>

            <ReportSection
              title={`Skills to Develop (${totalMissing})`}
              subtitle="Prioritize these competencies to improve your role readiness."
              icon={AlertTriangle}
              tone="warning"
            >
              <div className="mb-4 space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
                    High priority · Core skills
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {missingCore.map((skill) => (
                      <SkillTag key={`missing-core-${skill}`} variant="critical">
                        {skill}
                      </SkillTag>
                    ))}
                    {missingCore.length === 0 && (
                      <p className="text-xs text-slate-500">
                        No missing core skills detected.
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Medium priority · Supporting skills
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {missingSupporting.map((skill) => (
                      <SkillTag key={`missing-support-${skill}`} variant="supporting">
                        {skill}
                      </SkillTag>
                    ))}
                    {missingSupporting.length === 0 && (
                      <p className="text-xs text-slate-500">
                        No missing supporting skills detected.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {totalMissing === 0 && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-300">
                  <CheckCircle2 size={17} />
                  No skill gaps detected for this benchmark.
                </div>
              )}
            </ReportSection>
          </div>

          {/* Additional transferable skills */}
          {bonusSkills.length > 0 && (
            <Card
              title="Your Additional Transferable Skills"
              subtitle="These skills are present in your profile but are not listed as direct benchmark matches."
            >
              <div className="flex flex-wrap gap-2">
                {bonusSkills.map((skill) => (
                  <SkillTag key={skill} variant="neutral">
                    {skill}
                  </SkillTag>
                ))}
              </div>
            </Card>
          )}

          {/* Interpretation and next action */}
          <section className="rounded-2xl border border-violet-400/20 bg-gradient-to-r from-violet-500/10 to-cyan-500/5 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-violet-400/10 p-3 text-violet-300">
                  <GraduationCap size={22} />
                </div>
                <div>
                  <h3 className="font-semibold text-white">
                    Your skill development focus
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-400">
                    {totalMissing > 0
                      ? `Focus first on the ${missingCore.length} missing core skill(s), then strengthen your supporting competencies for ${report.target_role}.`
                      : `Your current skills match the benchmark competencies identified for ${report.target_role}. Continue building practical experience and projects.`}
                  </p>
                </div>
              </div>

              <div className="shrink-0 rounded-xl border border-white/10 bg-black/10 px-4 py-3">
                <p className="text-xs text-slate-400">Combined coverage indicator</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {averageCoverage}%
                </p>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Report history */}
      {!loading && history.length > 0 && (
        <Card
          title="Recent Skill Gap Reports"
          subtitle="Revisit your previous career benchmark analyses."
        >
          <div className="space-y-3">
            {history.slice(0, 5).map((item) => {
              const isSelected = report?.id === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setReport(item);
                    setTargetRole(item.target_role || "");
                    setError(null);
                  }}
                  className={`flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition ${isSelected
                      ? "border-violet-400/40 bg-violet-400/10"
                      : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]"
                    }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-white/5 p-2.5 text-violet-300">
                      <Target size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {item.target_role}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Core coverage: {item.core_coverage_percent ?? 0}% ·
                        Missing {safeArray(item.missing_core_skills).length} core skills
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge
                      label={`${item.readiness_score ?? 0}%`}
                      variant="info"
                    />
                    <ChevronRight size={17} className="text-slate-500" />
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {!loading && !report && history.length === 0 && (
        <div className="premium-card rounded-2xl border border-dashed border-white/10 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
            <Target size={25} />
          </div>
          <h3 className="mt-4 font-semibold text-white">
            Your skill analysis starts here
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
            Select your target career role and run your first analysis to
            discover your current strengths and priority skill gaps.
          </p>
        </div>
      )}
    </div>
  );
}
