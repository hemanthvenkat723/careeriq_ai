
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  Code2,
  GraduationCap,
  Layers3,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";

import { Card } from "../components/common/Card";
import { StatusBadge } from "../components/common/StatusBadge";
import { fetchCareerRoles } from "../services/careerService";
import { fetchStudentProfile } from "../services/profileService";
import {
  fetchRoadmapList,
  generateRoadmap,
  toggleMilestone,
} from "../services/roadmapService";

const safeArray = (value) => (Array.isArray(value) ? value : []);

function SummaryMetric({ icon: Icon, label, value, detail, accent = "violet" }) {
  const accents = {
    violet: "bg-violet-500/10 text-violet-300",
    cyan: "bg-cyan-500/10 text-cyan-300",
    emerald: "bg-emerald-500/10 text-emerald-300",
  };

  return (
    <div className="premium-card rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-bold text-white">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <div className={`rounded-xl p-3 ${accents[accent]}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function ProgressRing({ value }) {
  const score = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
      <svg viewBox="0 0 110 110" className="-rotate-90">
        <circle
          cx="55"
          cy="55"
          r={radius}
          stroke="currentColor"
          strokeWidth="8"
          fill="none"
          className="text-white/10"
        />
        <circle
          cx="55"
          cy="55"
          r={radius}
          stroke="url(#roadmapProgressGradient)"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="roadmapProgressGradient">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-bold text-white">{score}%</p>
        <p className="text-[10px] uppercase tracking-widest text-slate-400">
          Complete
        </p>
      </div>
    </div>
  );
}

function MilestoneCard({ milestone, onToggle, toggling }) {
  const completed = Boolean(milestone.is_completed);
  const resources = safeArray(milestone.resources);

  return (
    <article
      className={`relative overflow-hidden rounded-2xl border p-5 transition ${completed
        ? "border-emerald-400/20 bg-emerald-400/[0.035]"
        : "border-white/10 bg-white/[0.025] hover:border-violet-400/25"
        }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-4">
          <button
            type="button"
            onClick={onToggle}
            disabled={toggling}
            aria-label={
              completed
                ? `Mark ${milestone.title} as incomplete`
                : `Mark ${milestone.title} as complete`
            }
            className="mt-0.5 shrink-0 rounded-full text-slate-500 transition hover:text-violet-300 disabled:cursor-wait disabled:opacity-50"
          >
            {toggling ? (
              <LoaderCircle size={24} className="animate-spin text-violet-400" />
            ) : completed ? (
              <CheckCircle2 size={25} className="text-emerald-400" />
            ) : (
              <Circle size={25} />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-violet-400/20 bg-violet-400/10 px-2.5 py-1 text-xs font-semibold text-violet-300">
                Week {milestone.week_number}
              </span>
              {completed && (
                <span className="rounded-lg bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
                  Completed
                </span>
              )}
            </div>

            <h3
              className={`text-base font-semibold ${completed ? "text-emerald-200" : "text-white"
                }`}
            >
              {milestone.title}
            </h3>

            {milestone.description && (
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {milestone.description}
              </p>
            )}

            {milestone.deliverable && (
              <div className="mt-4 rounded-xl border border-white/10 bg-black/10 p-3">
                <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <Target size={13} className="text-cyan-300" />
                  Expected Deliverable
                </p>
                <p className="text-sm text-slate-200">
                  {milestone.deliverable}
                </p>
              </div>
            )}

            {resources.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <BookOpen size={14} className="text-violet-300" />
                  Learning Resources
                </p>
                <div className="flex flex-wrap gap-2">
                  {resources.map((resource, index) => (
                    <span
                      key={`${milestone.id}-resource-${index}`}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300"
                    >
                      {resource}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {milestone.skill_focus && (
          <div className="shrink-0 sm:max-w-36">
            <StatusBadge label={milestone.skill_focus} variant="neutral" />
          </div>
        )}
      </div>
    </article>
  );
}

export function RoadmapPage() {
  const [roles, setRoles] = useState([]);
  const [targetRole, setTargetRole] = useState("");
  const [durationWeeks, setDurationWeeks] = useState(6);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);

  const [roadmaps, setRoadmaps] = useState([]);
  const [activeRoadmap, setActiveRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [error, setError] = useState(null);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [catalog, profile, savedList] = await Promise.all([
        fetchCareerRoles(),
        fetchStudentProfile().catch(() => null),
        fetchRoadmapList().catch(() => []),
      ]);

      const availableRoles = safeArray(catalog);
      const savedRoadmaps = safeArray(savedList);

      setRoles(availableRoles);
      setRoadmaps(savedRoadmaps);

      if (savedRoadmaps.length > 0) {
        setActiveRoadmap(savedRoadmaps[0]);
      }

      if (profile?.target_role) {
        setTargetRole((previous) => previous || profile.target_role);
      } else if (availableRoles.length > 0) {
        setTargetRole((previous) => previous || availableRoles[0].title);
      }
    } catch (err) {
      setError(err.message || "Failed to load roadmaps.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const milestones = safeArray(activeRoadmap?.milestones);

  const completedMilestones = useMemo(
    () => milestones.filter((milestone) => milestone.is_completed).length,
    [milestones]
  );

  const totalMilestones = milestones.length;

  const progressPercent =
    activeRoadmap?.progress_percent ??
    (totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0);

  const remainingMilestones = Math.max(
    0,
    totalMilestones - completedMilestones
  );

  const handleGenerate = async (event) => {
    event.preventDefault();
    setError(null);

    if (!targetRole.trim()) {
      setError("Please select or enter a target career role.");
      return;
    }

    if (hoursPerWeek < 3 || hoursPerWeek > 40) {
      setError("Study hours must be between 3 and 40 per week.");
      return;
    }

    setGenerating(true);

    try {
      const created = await generateRoadmap({
        target_role: targetRole.trim(),
        duration_weeks: Number(durationWeeks),
        hours_per_week: Number(hoursPerWeek),
        include_latest_resume: true,
      });

      setActiveRoadmap(created);
      setRoadmaps((previous) => [
        created,
        ...previous.filter((roadmap) => roadmap.id !== created.id),
      ]);
    } catch (err) {
      setError(err.message || "Failed to generate learning roadmap.");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleMilestone = async (milestone) => {
    if (!activeRoadmap || togglingId) return;

    setError(null);
    setTogglingId(milestone.id);

    try {
      const updated = await toggleMilestone(
        activeRoadmap.id,
        milestone.id,
        !milestone.is_completed
      );

      setActiveRoadmap(updated);
      setRoadmaps((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err.message || "Failed to update milestone progress.");
    } finally {
      setTogglingId(null);
    }
  };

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
              PERSONALIZED AI LEARNING
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your Learning Roadmap
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
              Turn your career goals into a structured weekly learning plan.
              Build relevant skills, complete practical deliverables, and
              monitor your progress at every step.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
              <GraduationCap size={25} />
            </div>
            <div>
              <p className="text-xs text-slate-400">Learning objective</p>
              <p className="mt-1 font-semibold text-white">Career Growth</p>
              <p className="mt-1 text-xs text-slate-400">
                Plan · Learn · Build · Track
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Roadmap generator */}
      <Card
        title="Create Your Learning Plan"
        subtitle="Set your target role, learning duration, and weekly study commitment."
      >
        <form onSubmit={handleGenerate} className="space-y-5">
          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <label
                htmlFor="roadmap-role"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Target size={15} className="text-violet-400" />
                  Target Career Role
                </span>
              </label>

              <input
                id="roadmap-role"
                list="roadmap-role-options"
                type="text"
                value={targetRole}
                onChange={(event) => setTargetRole(event.target.value)}
                placeholder="e.g., Full Stack Developer"
                className="w-full rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
              />

              <datalist id="roadmap-role-options">
                {roles.map((role) => (
                  <option key={role.id} value={role.title} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="roadmap-weeks"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Clock3 size={15} className="text-cyan-400" />
                  Learning Duration
                </span>
              </label>

              <select
                id="roadmap-weeks"
                value={durationWeeks}
                onChange={(event) =>
                  setDurationWeeks(Number(event.target.value))
                }
                className="w-full rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
              >
                <option value={4}>4 Weeks — Sprint</option>
                <option value={6}>6 Weeks — Balanced</option>
                <option value={8}>8 Weeks — Comprehensive</option>
                <option value={12}>12 Weeks — Deep Mastery</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="roadmap-hours"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Zap size={15} className="text-amber-300" />
                  Study Hours / Week
                </span>
              </label>

              <input
                id="roadmap-hours"
                type="number"
                min={3}
                max={40}
                value={hoursPerWeek}
                onChange={(event) =>
                  setHoursPerWeek(Number(event.target.value))
                }
                className="w-full rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
              />
              <p className="mt-2 text-xs text-slate-500">
                Between 3 and 40 hours per week.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col justify-between gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              <Sparkles size={13} className="mr-1 inline text-violet-300" />
              Your latest resume analysis is included automatically.
            </p>

            <button
              type="submit"
              disabled={generating || loading}
              className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Generating Your Plan...
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  Generate Learning Roadmap
                </>
              )}
            </button>
          </div>
        </form>
      </Card>

      {/* Loading state */}
      {loading && (
        <div className="premium-card rounded-2xl p-6">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <RefreshCw size={18} className="animate-spin text-violet-400" />
            Loading your saved learning roadmaps...
          </div>
        </div>
      )}

      {/* Saved roadmaps */}
      {!loading && roadmaps.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-white">Your Saved Roadmaps</h2>
              <p className="mt-1 text-xs text-slate-500">
                Select a plan to view its milestones and progress.
              </p>
            </div>
            <span className="text-xs text-slate-400">
              {roadmaps.length} saved plan{roadmaps.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {roadmaps.slice(0, 6).map((roadmap) => {
              const selected = activeRoadmap?.id === roadmap.id;

              return (
                <button
                  key={roadmap.id}
                  type="button"
                  onClick={() => {
                    setActiveRoadmap(roadmap);
                    setError(null);
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${selected
                    ? "border-violet-400/40 bg-violet-400/10"
                    : "border-white/10 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]"
                    }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="rounded-xl bg-violet-400/10 p-2.5 text-violet-300">
                      <Layers3 size={18} />
                    </div>
                    {selected && (
                      <span className="rounded-full bg-violet-400/10 px-2.5 py-1 text-[10px] font-semibold text-violet-300">
                        SELECTED
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 truncate text-sm font-semibold text-white">
                    {roadmap.target_role}
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    {roadmap.duration_weeks} weeks · {roadmap.progress_percent ?? 0}% complete
                  </p>

                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, Number(roadmap.progress_percent) || 0)
                        )}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Active roadmap */}
      {!loading && activeRoadmap && (
        <>
          <section className="premium-card overflow-hidden rounded-3xl">
            <div className="border-b border-white/10 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-300">
                    <TrendingUp size={14} />
                    Active Learning Plan
                  </div>

                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    {activeRoadmap.target_role}
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    {activeRoadmap.duration_weeks}-Week Personalized Roadmap
                  </p>

                  {activeRoadmap.overview && (
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                      {activeRoadmap.overview}
                    </p>
                  )}
                </div>

                <ProgressRing value={progressPercent} />
              </div>
            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
              <SummaryMetric
                icon={CheckCircle2}
                label="Completed"
                value={completedMilestones}
                detail="Milestones finished"
                accent="emerald"
              />
              <SummaryMetric
                icon={Target}
                label="Remaining"
                value={remainingMilestones}
                detail="Milestones to complete"
                accent="violet"
              />
              <SummaryMetric
                icon={Layers3}
                label="Total Milestones"
                value={totalMilestones}
                detail="Across your learning plan"
                accent="cyan"
              />
            </div>

            <div className="px-5 pb-6 sm:px-6">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-300">
                  Overall learning progress
                </p>
                <p className="text-sm font-bold tabular-nums text-white">
                  {progressPercent}%
                </p>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-700"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, Number(progressPercent) || 0)
                    )}%`,
                  }}
                />
              </div>
            </div>
          </section>

          {/* Milestone timeline */}
          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Weekly Learning Milestones
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Complete each milestone to update your roadmap progress.
                </p>
              </div>

              {progressPercent === 100 && totalMilestones > 0 && (
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">
                  <Trophy size={17} />
                  Roadmap Completed
                </span>
              )}
            </div>

            {milestones.length > 0 ? (
              <div className="space-y-3">
                {milestones.map((milestone) => (
                  <MilestoneCard
                    key={milestone.id}
                    milestone={milestone}
                    toggling={togglingId === milestone.id}
                    onToggle={() => handleToggleMilestone(milestone)}
                  />
                ))}
              </div>
            ) : (
              <div className="premium-card rounded-2xl p-6 text-sm text-slate-400">
                No milestones are available in this roadmap.
              </div>
            )}
          </section>
        </>
      )}

      {/* Empty state */}
      {!loading && !activeRoadmap && (
        <div className="premium-card rounded-2xl border border-dashed border-white/10 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
            <GraduationCap size={26} />
          </div>

          <h3 className="mt-4 font-semibold text-white">
            Your learning journey starts here
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
            Choose your target career, set your learning schedule, and generate
            your first personalized roadmap. Your weekly milestones will appear
            here.
          </p>
        </div>
      )}
    </div>
  );
}
