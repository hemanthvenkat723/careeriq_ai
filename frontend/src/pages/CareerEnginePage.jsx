
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Compass,
  Crosshair,
  LoaderCircle,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";

import { TagInput } from "../components/common/TagInput";
import {
  fetchLatestRecommendations,
  generateCareerRecommendations,
} from "../services/careerService";

const CATEGORIES = [
  "Software Engineering",
  "Data & AI",
  "Infrastructure",
  "Security",
  "Analytics & Product",
];

function Panel({ children, className = "" }) {
  return (
    <section
      className={`rounded-3xl border border-white/10 bg-[#11162A] p-5 shadow-lg shadow-black/5 sm:p-7 ${className}`}
    >
      {children}
    </section>
  );
}

function ReadinessBadge({ tier }) {
  const styles =
    tier === "Strong Fit"
      ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-300"
      : tier === "Emerging Fit"
        ? "border-cyan-400/20 bg-cyan-500/10 text-cyan-300"
        : "border-amber-400/20 bg-amber-500/10 text-amber-300";

  return (
    <span className={`rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${styles}`}>
      {tier}
    </span>
  );
}

function MatchRing({ score }) {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
      <svg viewBox="0 0 90 90" className="-rotate-90">
        <circle
          cx="45"
          cy="45"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="7"
        />
        <circle
          cx="45"
          cy="45"
          r={radius}
          fill="none"
          stroke="url(#careerGradient)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="careerGradient">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
      </svg>

      <div className="absolute text-center">
        <p className="text-xl font-bold text-white">{safeScore}%</p>
        <p className="text-[8px] font-semibold uppercase tracking-widest text-slate-500">
          Match
        </p>
      </div>
    </div>
  );
}

function SkillTag({ children, type = "matched" }) {
  const styles =
    type === "missing"
      ? "border-amber-400/20 bg-amber-500/10 text-amber-300"
      : "border-emerald-400/20 bg-emerald-500/10 text-emerald-300";

  return (
    <span className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${styles}`}>
      {children}
    </span>
  );
}

function Metric({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
      <div className="mb-2 flex items-center gap-2 text-slate-500">
        <Icon className="h-4 w-4 text-violet-400" />
        <span className="text-[11px] font-medium">{label}</span>
      </div>
      <p className="text-xl font-bold text-white">{value}</p>
    </div>
  );
}

export function CareerEnginePage({ onSelectRoleForGap }) {
  const [additionalSkills, setAdditionalSkills] = useState([]);
  const [interests, setInterests] = useState([]);
  const [preferredCategory, setPreferredCategory] = useState("");
  const [includeResume, setIncludeResume] = useState(true);

  const [runData, setRunData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const loadLatest = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const latest = await fetchLatestRecommendations();
      setRunData(latest);
    } catch (err) {
      if (err.status !== 404) {
        setError(err.message || "Failed to load recommendations.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLatest();
  }, [loadLatest]);

  const handleGenerate = async (event) => {
    event.preventDefault();
    setError(null);
    setGenerating(true);

    try {
      const result = await generateCareerRecommendations({
        additional_skills: additionalSkills,
        interests,
        preferred_category: preferredCategory || null,
        include_latest_resume: includeResume,
        top_n: 5,
      });

      setRunData(result);
    } catch (err) {
      setError(err.message || "Could not generate career recommendations.");
    } finally {
      setGenerating(false);
    }
  };

  const recommendations = runData?.recommendations || [];

  const averageMatch = recommendations.length
    ? Math.round(
      recommendations.reduce(
        (sum, item) => sum + (Number(item.match_score) || 0),
        0
      ) / recommendations.length
    )
    : 0;

  const strongFits = recommendations.filter(
    (item) => item.readiness_tier === "Strong Fit"
  ).length;

  return (
    <div className="space-y-7 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
            <BrainCircuit className="h-4 w-4" />
            AI Career Intelligence
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Career Recommendation Engine
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Discover career opportunities that align with your skills,
            interests, and professional goals.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-xs font-semibold text-violet-300">
          <Sparkles className="h-4 w-4" />
          Intelligent Career Matching
        </div>
      </div>

      {/* Intro banner */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#29205A] via-[#191C43] to-[#10172C] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-200">
              <Compass className="h-4 w-4" />
              Discover Your Direction
            </div>

            <h2 className="text-2xl font-bold leading-tight text-white sm:text-3xl">
              Find the career that matches your potential.
            </h2>

            <p className="mt-3 text-sm leading-6 text-indigo-100/65">
              CareerIQ AI evaluates your competency coverage and semantic
              similarity to rank suitable career paths.
            </p>
          </div>

          <div className="flex h-20 w-20 shrink-0 items-center justify-center self-start rounded-2xl border border-white/10 bg-white/[0.06] sm:self-center">
            <Crosshair className="h-10 w-10 text-violet-300" />
          </div>
        </div>
      </div>

      {/* Configuration */}
      <Panel>
        <div className="mb-6 flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-400">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-semibold text-white">
              Personalize Career Discovery
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Add additional information to improve the relevance of your
              career recommendations.
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <TagInput
              id="career-extra-skills"
              label="Additional Skills"
              values={additionalSkills}
              onChange={setAdditionalSkills}
              placeholder="e.g. Docker, TypeScript"
              helperText="These are considered along with your student profile skills."
            />

            <TagInput
              id="career-extra-interests"
              label="Career Interests"
              values={interests}
              onChange={setInterests}
              placeholder="e.g. Applied AI, Cloud"
              helperText="Add domains and technologies that interest you."
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="career-category"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Preferred Career Domain
              </label>

              <select
                id="career-category"
                value={preferredCategory}
                onChange={(event) => setPreferredCategory(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B1020] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
              >
                <option value="">All Career Domains</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category} className="bg-[#11162A]">
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4">
                <input
                  type="checkbox"
                  checked={includeResume}
                  onChange={(event) => setIncludeResume(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-violet-500"
                />
                <span>
                  <span className="block text-xs font-semibold text-slate-200">
                    Include latest resume analysis
                  </span>
                  <span className="mt-1 block text-[11px] leading-5 text-slate-500">
                    Consider skills extracted from your latest resume.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              Up to 5 ranked career recommendations will be generated.
            </p>

            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {generating ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Evaluating Career Paths...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Career Matches
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </Panel>

      {/* Loading state */}
      {loading && !runData && (
        <Panel>
          <div className="flex items-center justify-center gap-3 py-10 text-sm text-slate-400">
            <LoaderCircle className="h-5 w-5 animate-spin text-violet-400" />
            Loading saved career recommendations...
          </div>
        </Panel>
      )}

      {/* Empty state */}
      {!loading && !runData && (
        <Panel className="py-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10 text-violet-400">
            <Compass className="h-8 w-8" />
          </div>
          <h2 className="text-lg font-bold text-white">
            Your career journey starts here
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
            Generate your first career recommendations to discover roles
            matching your current competencies and interests.
          </p>
        </Panel>
      )}

      {/* Recommendations */}
      {runData && (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-400">
                <TrendingUp className="h-4 w-4" />
                Personalized Results
              </div>
              <h2 className="text-xl font-bold text-white">
                Your Ranked Career Paths
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Evaluated {runData.input_skills?.length || 0} consolidated
                skills
                {runData.used_resume_filename
                  ? ` · Including ${runData.used_resume_filename}`
                  : ""}
              </p>
            </div>

            <span className="self-start rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
              {recommendations.length} Recommendations
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Metric
              icon={Compass}
              label="Career Paths"
              value={recommendations.length}
            />
            <Metric
              icon={TrendingUp}
              label="Average Match"
              value={`${averageMatch}%`}
            />
            <Metric
              icon={CheckCircle2}
              label="Strong Fits"
              value={strongFits}
            />
          </div>

          {recommendations.length === 0 ? (
            <Panel className="text-center">
              <p className="text-sm text-slate-400">
                No career recommendations were returned. Try broadening your
                preferred career domain or adding more skills.
              </p>
            </Panel>
          ) : (
            <div className="space-y-4">
              {recommendations.map((rec, index) => (
                <Panel key={rec.role_id} className="transition duration-300 hover:border-violet-400/25">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 flex-1 gap-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-xs font-bold text-violet-300">
                        #{index + 1}
                      </div>

                      <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-white">
                            {rec.title}
                          </h3>
                          <ReadinessBadge tier={rec.readiness_tier} />
                        </div>

                        <p className="mb-2 text-xs font-medium text-cyan-300">
                          {rec.category}
                        </p>

                        <p className="text-sm leading-6 text-slate-400">
                          {rec.description}
                        </p>

                        <div className="mt-3 rounded-xl border border-violet-400/10 bg-violet-500/[0.05] p-3">
                          <p className="text-[10px] font-semibold uppercase tracking-widest text-violet-300">
                            Why this role was recommended
                          </p>
                          <p className="mt-1 text-xs leading-5 text-slate-300">
                            {rec.why_recommended}
                          </p>
                        </div>
                      </div>
                    </div>

                    <MatchRing score={rec.match_score} />
                  </div>

                  <div className="mt-6 grid gap-5 border-t border-white/10 pt-5 sm:grid-cols-2">
                    <div>
                      <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Matched Skills
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {rec.matched_skills?.length > 0 ? (
                          rec.matched_skills.map((skill) => (
                            <SkillTag key={skill}>{skill}</SkillTag>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500">
                            No matched skills yet.
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-300">
                        <Target className="h-4 w-4" />
                        Missing Core Skills
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {rec.missing_core_skills?.length > 0 ? (
                          rec.missing_core_skills.map((skill) => (
                            <SkillTag key={skill} type="missing">
                              {skill}
                            </SkillTag>
                          ))
                        ) : (
                          <span className="text-xs text-emerald-300">
                            All core skills covered.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col justify-between gap-4 border-t border-white/10 pt-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                        Model Evaluation
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Core competency coverage:{" "}
                        <span className="font-semibold text-white">
                          {rec.core_skill_match_percent}%
                        </span>
                        <span className="mx-2 text-slate-600">|</span>
                        TF-IDF similarity:{" "}
                        <span className="font-semibold text-white">
                          {rec.semantic_similarity_percent}%
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!onSelectRoleForGap}
                      onClick={() => onSelectRoleForGap?.(rec.title)}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-xs font-bold text-violet-300 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Analyze Skill Gaps
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  {rec.sample_projects?.[0] && (
                    <div className="mt-4 rounded-xl border border-white/[0.06] bg-[#0B1020] p-4">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-cyan-300">
                        Suggested Project
                      </p>
                      <p className="text-sm leading-6 text-slate-300">
                        {rec.sample_projects[0]}
                      </p>
                    </div>
                  )}
                </Panel>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
