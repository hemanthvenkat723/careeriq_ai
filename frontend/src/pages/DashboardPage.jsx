
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  Compass,
  FileText,
  GraduationCap,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Target,
  UserCircle,
  Zap,
  TrendingUp,
} from "lucide-react";

import { fetchDashboardOverview } from "../services/dashboardService";

const MODULES = [
  {
    id: "profile",
    title: "Student Profile",
    icon: UserCircle,
    color: "violet",
    description: "Your academic and professional identity",
  },
  {
    id: "resume",
    title: "AI Resume Analyzer",
    icon: FileText,
    color: "blue",
    description: "Resume quality and ATS evaluation",
  },
  {
    id: "career",
    title: "Career Engine",
    icon: Compass,
    color: "cyan",
    description: "Discover your best-fit career paths",
  },
  {
    id: "skills",
    title: "Skill Gap Analyzer",
    icon: Target,
    color: "orange",
    description: "Measure your role readiness",
  },
  {
    id: "roadmap",
    title: "Learning Roadmap",
    icon: GraduationCap,
    color: "green",
    description: "Track your personalized learning plan",
  },
  {
    id: "interview",
    title: "Interview Assistant",
    icon: MessageSquare,
    color: "pink",
    description: "Practice and improve interview skills",
  },
];

const COLOR_STYLES = {
  violet: {
    icon: "bg-violet-100 text-violet-600",
    progress: "bg-violet-500",
    light: "bg-violet-50",
  },
  blue: {
    icon: "bg-blue-100 text-blue-600",
    progress: "bg-blue-500",
    light: "bg-blue-50",
  },
  cyan: {
    icon: "bg-cyan-100 text-cyan-600",
    progress: "bg-cyan-500",
    light: "bg-cyan-50",
  },
  orange: {
    icon: "bg-orange-100 text-orange-600",
    progress: "bg-orange-500",
    light: "bg-orange-50",
  },
  green: {
    icon: "bg-emerald-100 text-emerald-600",
    progress: "bg-emerald-500",
    light: "bg-emerald-50",
  },
  pink: {
    icon: "bg-pink-100 text-pink-600",
    progress: "bg-pink-500",
    light: "bg-pink-50",
  },
};

function ProgressBar({ value, color = "bg-violet-500" }) {
  const safeValue = Math.min(100, Math.max(0, Number(value) || 0));

  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-valuenow={safeValue}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}

function ScoreRing({ score }) {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));
  const circumference = 2 * Math.PI * 43;
  const offset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r="43"
          fill="none"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          r="43"
          fill="none"
          stroke="#a78bfa"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000"
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-4xl font-extrabold text-white">{safeScore}</p>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-violet-200">
          Out of 100
        </p>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  progress,
  onClick,
  action,
}) {
  const styles = COLOR_STYLES[color];

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg hover:shadow-violet-100/50"
    >
      <div className="flex items-center justify-between gap-3">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles.icon}`}>
          <Icon className="h-5 w-5" />
        </div>
        <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-violet-600" />
      </div>

      <p className="mt-5 text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-1 truncate text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>

      {progress !== undefined && (
        <div className="mt-4">
          <ProgressBar value={progress} color={styles.progress} />
        </div>
      )}

      <p className="mt-3 text-xs font-semibold text-violet-600">
        {action}
      </p>
    </button>
  );
}

function SectionHeading({ title, subtitle, icon: Icon }) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-5 w-5 text-violet-600" />}
        <h2 className="text-lg font-bold tracking-tight text-slate-900">
          {title}
        </h2>
      </div>
      {subtitle && (
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-56 rounded-3xl bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((module) => (
          <div key={module.id} className="h-48 rounded-2xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}

export function DashboardPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const overview = await fetchDashboardOverview();
      setData(overview);
    } catch (err) {
      setError(err.message || "Failed to load dashboard overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return <LoadingState />;
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Zap className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">
          Unable to load dashboard
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
          {error}
        </p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-5 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!data) return null;

  const score = Number(data.employability_score) || 0;

  const metricValues = {
    profile: {
      value: `${data.profile_completion}%`,
      subtitle: `${data.skills_count} consolidated skills`,
      progress: data.profile_completion,
      action: "Update profile",
    },
    resume: {
      value: data.latest_resume
        ? `${data.latest_resume.overall_score}/100`
        : "Pending",
      subtitle: data.latest_resume
        ? data.latest_resume.filename
        : "No resume analyzed yet",
      progress: data.latest_resume?.overall_score,
      action: "Analyze resume",
    },
    career: {
      value: data.top_career_match
        ? `${data.top_career_match.match_score}%`
        : "Explore",
      subtitle: data.top_career_match
        ? data.top_career_match.title
        : "No career match yet",
      progress: data.top_career_match?.match_score,
      action: "Explore careers",
    },
    skills: {
      value: data.latest_skill_gap
        ? `${data.latest_skill_gap.readiness_score}%`
        : "Pending",
      subtitle: data.latest_skill_gap
        ? `${data.latest_skill_gap.missing_core_skills.length} core skill gaps`
        : "No skill gap report yet",
      progress: data.latest_skill_gap?.readiness_score,
      action: "Analyze skills",
    },
    roadmap: {
      value: data.active_roadmap
        ? `${data.active_roadmap.progress_percent}%`
        : "Start",
      subtitle: data.active_roadmap
        ? `${data.active_roadmap.completed_count}/${data.active_roadmap.total_count} milestones`
        : "No active learning roadmap",
      progress: data.active_roadmap?.progress_percent,
      action: "View roadmap",
    },
    interview: {
      value: data.latest_interview?.average_score != null
        ? `${data.latest_interview.average_score}/100`
        : "Practice",
      subtitle: data.latest_interview
        ? `${data.latest_interview.answered_count}/${data.latest_interview.total_questions} answered`
        : "No mock interviews yet",
      progress: data.latest_interview?.average_score,
      action: "Start practice",
    },
  };

  return (
    <div className="animate-fade-up space-y-8">

      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#17132f] via-[#29205c] to-[#5635a8] p-6 text-white shadow-xl shadow-violet-200/50 sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border-[35px] border-white/[0.04]" />
        <div className="pointer-events-none absolute -bottom-32 right-48 h-64 w-64 rounded-full bg-violet-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-violet-200">
              <Sparkles className="h-3.5 w-3.5" />
              Your Career Intelligence Hub
            </div>

            <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Welcome back,
              <br />
              <span className="bg-gradient-to-r from-violet-300 to-cyan-200 bg-clip-text text-transparent">
                {data.student_name}
              </span>
            </h2>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-violet-100/80">
              Your career journey starts with the right insights. Track your
              progress, strengthen your skills and prepare for your next
              opportunity.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs text-violet-100">
                <BriefcaseBusiness className="mr-1.5 inline h-3.5 w-3.5" />
                {data.target_role || "Target role not set"}
              </span>

              <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs text-violet-100">
                <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />
                {data.completed_signals_count}/{data.total_signals_count} signals completed
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-start lg:gap-8">
            <div className="text-center">
              <ScoreRing score={score} />
              <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-violet-200">
                Employability Index
              </p>
            </div>

            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              aria-label="Refresh dashboard"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Dashboard refresh failed. Showing the last successfully loaded data.
          <button
            type="button"
            onClick={loadDashboard}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Module Overview */}
      <section>
        <SectionHeading
          title="Your Career Development"
          subtitle="An overview of your progress across all six intelligence modules."
          icon={TrendingUp}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {MODULES.map((module) => {
            const Icon = module.icon;
            const metrics = metricValues[module.id];
            const styles = COLOR_STYLES[module.color];

            return (
              <MetricCard
                key={module.id}
                title={module.title}
                value={metrics.value}
                subtitle={metrics.subtitle}
                icon={Icon}
                color={module.color}
                progress={metrics.progress}
                action={metrics.action}
                onClick={() => onNavigate(module.id)}
              />
            );
          })}
        </div>
      </section>

      {/* Insights */}
      <section className="grid gap-6 xl:grid-cols-2">

        {/* Career Readiness */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <SectionHeading
            title="Career Readiness Insights"
            subtitle="Your latest assessment results."
            icon={Award}
          />

          <div className="space-y-6">
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-700">
                  Resume Strength
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {data.latest_resume
                    ? `${data.latest_resume.overall_score}/100`
                    : "Not assessed"}
                </span>
              </div>
              <ProgressBar
                value={data.latest_resume?.overall_score}
                color="bg-blue-500"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-700">
                  Skill Readiness
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {data.latest_skill_gap
                    ? `${data.latest_skill_gap.readiness_score}%`
                    : "Not assessed"}
                </span>
              </div>
              <ProgressBar
                value={data.latest_skill_gap?.readiness_score}
                color="bg-orange-500"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-700">
                  Learning Progress
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {data.active_roadmap
                    ? `${data.active_roadmap.progress_percent}%`
                    : "Not started"}
                </span>
              </div>
              <ProgressBar
                value={data.active_roadmap?.progress_percent}
                color="bg-emerald-500"
              />
            </div>

            <div className="rounded-xl bg-violet-50 p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-white p-2 text-violet-600 shadow-sm">
                  <Compass className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">
                    Top Career Match
                  </p>
                  <p className="mt-1 truncate text-base font-bold text-slate-900">
                    {data.top_career_match?.title || "No recommendation yet"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {data.top_career_match
                      ? `${data.top_career_match.match_score}% match · ${data.top_career_match.readiness_tier}`
                      : "Run the Career Engine to discover your best fit."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("career")}
                  className="ml-auto shrink-0 rounded-lg p-2 text-violet-600 transition hover:bg-white"
                  aria-label="Explore career matches"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Summary */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <SectionHeading
            title="Your Activity"
            subtitle="Saved assessments and learning activity."
            icon={Zap}
          />

          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: "Resume Analyses",
                value: data.activity_counts.resume_analyses_count,
                icon: FileText,
                color: "text-blue-600 bg-blue-50",
              },
              {
                label: "Career Searches",
                value: data.activity_counts.career_runs_count,
                icon: Compass,
                color: "text-violet-600 bg-violet-50",
              },
              {
                label: "Skill Reports",
                value: data.activity_counts.skill_gap_reports_count,
                icon: Target,
                color: "text-orange-600 bg-orange-50",
              },
              {
                label: "Learning Plans",
                value: data.activity_counts.roadmaps_count,
                icon: BookOpen,
                color: "text-emerald-600 bg-emerald-50",
              },
              {
                label: "Interview Sessions",
                value: data.activity_counts.interview_sessions_count,
                icon: MessageSquare,
                color: "text-pink-600 bg-pink-50",
              },
            ].map((activity) => {
              const Icon = activity.icon;

              return (
                <div
                  key={activity.label}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition hover:bg-white hover:shadow-sm"
                >
                  <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${activity.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900">
                    {activity.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {activity.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Next Actions and Skills */}
      <section className="grid gap-6 xl:grid-cols-2">

        {/* Recommended Actions */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <SectionHeading
            title="Recommended Next Actions"
            subtitle="Personalized tasks based on your actual assessment data."
            icon={Sparkles}
          />

          {data.next_actions.length > 0 ? (
            <div className="space-y-3">
              {data.next_actions.map((item, index) => {
                const priorityStyles = {
                  high: "bg-rose-50 text-rose-600 border-rose-100",
                  medium: "bg-amber-50 text-amber-700 border-amber-100",
                  low: "bg-blue-50 text-blue-600 border-blue-100",
                };

                return (
                  <div
                    key={`${item.module_id}-${index}`}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-violet-200 hover:bg-violet-50/30"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-xs font-bold text-violet-700">
                      {index + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-800">
                          {item.title}
                        </p>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${priorityStyles[item.priority] || "bg-slate-100 text-slate-600 border-slate-200"}`}
                        >
                          {item.priority}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate(item.module_id)}
                      className="shrink-0 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-700"
                    >
                      Go
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-50 p-5 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="mt-2 text-sm font-semibold text-emerald-800">
                You're on track!
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                No pending recommendations at this time.
              </p>
            </div>
          )}
        </div>

        {/* Skills Inventory */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <SectionHeading
            title="Verified Skills Inventory"
            subtitle="Skills combined from your profile and latest resume analysis."
            icon={Target}
          />

          {data.skills.length > 0 ? (
            <>
              <div className="mb-5 flex items-center justify-between rounded-xl bg-gradient-to-r from-violet-50 to-indigo-50 p-4">
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">
                    {data.skills_count}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Consolidated skills
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
                  <Award className="h-5 w-5" />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {data.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:border-violet-300 hover:bg-violet-100"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
              <Target className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                No skills recorded yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add skills to your profile or analyze your resume to populate
                your skills inventory.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("profile")}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                Update Profile <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Footer Note */}
      <div className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center">
        <p>CareerIQ AI · Your AI Career Co-Pilot</p>
        <p>Your dashboard reflects your saved assessment records.</p>
      </div>
    </div>
  );
}

export default DashboardPage;
