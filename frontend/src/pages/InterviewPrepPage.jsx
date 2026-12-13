
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  UserRound,
  XCircle,
  Zap,
} from "lucide-react";

import { Card } from "../components/common/Card";
import { StatusBadge } from "../components/common/StatusBadge";
import { fetchCareerRoles } from "../services/careerService";
import {
  fetchInterviewSessions,
  startInterviewSession,
  submitInterviewAnswer,
} from "../services/interviewService";
import { fetchStudentProfile } from "../services/profileService";

const safeArray = (value) => (Array.isArray(value) ? value : []);

function MetricCard({ icon: Icon, label, value, detail, accent = "violet" }) {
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

function ScoreRing({ value }) {
  const score = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg viewBox="0 0 104 104" className="-rotate-90">
        <circle
          cx="52"
          cy="52"
          r={radius}
          stroke="currentColor"
          strokeWidth="8"
          fill="none"
          className="text-white/10"
        />
        <circle
          cx="52"
          cy="52"
          r={radius}
          stroke="url(#interviewScoreGradient)"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="interviewScoreGradient">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-bold text-white">{score}</p>
        <p className="text-[10px] uppercase tracking-widest text-slate-400">
          / 100
        </p>
      </div>
    </div>
  );
}

function FeedbackPanel({ turn }) {
  const strengths = safeArray(turn.strengths);
  const improvements = safeArray(turn.improvements);

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-xl border border-violet-400/20 bg-violet-400/[0.06] p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-300">
          <BrainCircuit size={15} />
          AI Evaluation Feedback
        </div>
        <p className="text-sm leading-6 text-slate-200">
          {turn.feedback || "Your answer has been evaluated."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <CheckCircle2 size={16} />
            Strengths
          </h4>

          {strengths.length > 0 ? (
            <ul className="space-y-2">
              {strengths.map((strength, index) => (
                <li
                  key={`strength-${index}`}
                  className="flex items-start gap-2 text-xs leading-5 text-slate-300"
                >
                  <CheckCircle2
                    size={13}
                    className="mt-0.5 shrink-0 text-emerald-400"
                  />
                  {strength}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">
              No specific strengths were listed.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-300">
            <TrendingUp size={16} />
            Areas to Improve
          </h4>

          {improvements.length > 0 ? (
            <ul className="space-y-2">
              {improvements.map((improvement, index) => (
                <li
                  key={`improvement-${index}`}
                  className="flex items-start gap-2 text-xs leading-5 text-slate-300"
                >
                  <ArrowRight
                    size={13}
                    className="mt-0.5 shrink-0 text-amber-400"
                  />
                  {improvement}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">
              No specific improvements were listed.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function InterviewQuestionCard({
  turn,
  draft,
  onDraftChange,
  onSubmit,
  submitting,
}) {
  const answered = turn.user_answer !== null && turn.user_answer !== undefined;
  const expectedConcepts = safeArray(turn.expected_concepts);

  return (
    <article className="premium-card overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-violet-400/20 bg-violet-400/10 px-3 py-1.5 text-xs font-bold text-violet-300">
            QUESTION {turn.question_order}
          </span>
          <StatusBadge label={turn.category || "General"} variant="neutral" />
        </div>

        {turn.score !== null && turn.score !== undefined && (
          <StatusBadge
            label={`Score: ${turn.score}/100`}
            variant={turn.score >= 70 ? "success" : "warning"}
          />
        )}
      </div>

      <div className="p-5 sm:p-6">
        <h3 className="text-base font-semibold leading-7 text-white sm:text-lg">
          {turn.question_text}
        </h3>

        {answered ? (
          <div className="mt-5 space-y-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <UserRound size={14} />
                Your Submitted Answer
              </p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">
                {turn.user_answer}
              </p>
            </div>

            {turn.score !== null && turn.score !== undefined && (
              <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-white/[0.025] p-4 sm:flex-row sm:items-center">
                <ScoreRing value={turn.score} />
                <div>
                  <p className="font-semibold text-white">
                    Answer Evaluation
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    Your answer has been assessed against the interview
                    evaluation criteria.
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Score: {turn.score} out of 100
                  </p>
                </div>
              </div>
            )}

            <FeedbackPanel turn={turn} />
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {expectedConcepts.length > 0 && (
              <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Concepts Evaluated
                </p>
                <div className="flex flex-wrap gap-2">
                  {expectedConcepts.slice(0, 4).map((concept, index) => (
                    <span
                      key={`${turn.id}-concept-${index}`}
                      className="rounded-lg border border-cyan-400/15 bg-cyan-400/5 px-2.5 py-1 text-xs text-slate-300"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor={`answer-${turn.id}`}
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Your Answer
              </label>
              <textarea
                id={`answer-${turn.id}`}
                rows={5}
                value={draft}
                onChange={(event) => onDraftChange(event.target.value)}
                placeholder="Structure your response clearly. Explain the concept, provide relevant details, and include examples where appropriate..."
                className="w-full resize-y rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Minimum 15 characters required.
                </p>
                <p className="text-xs tabular-nums text-slate-500">
                  {draft.length} characters
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onSubmit}
                disabled={submitting || draft.trim().length < 15}
                className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Evaluating Answer...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Submit for Evaluation
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export function InterviewPrepPage() {
  const [roles, setRoles] = useState([]);
  const [targetRole, setTargetRole] = useState("");
  const [interviewType, setInterviewType] = useState("mixed");
  const [difficulty, setDifficulty] = useState("entry");
  const [questionCount, setQuestionCount] = useState(4);

  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submittingTurnId, setSubmittingTurnId] = useState(null);
  const [error, setError] = useState(null);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [catalog, profile, savedSessions] = await Promise.all([
        fetchCareerRoles(),
        fetchStudentProfile().catch(() => null),
        fetchInterviewSessions().catch(() => []),
      ]);

      const availableRoles = safeArray(catalog);
      const previousSessions = safeArray(savedSessions);

      setRoles(availableRoles);
      setSessions(previousSessions);

      if (previousSessions.length > 0) {
        setActiveSession(previousSessions[0]);
      }

      if (profile?.target_role) {
        setTargetRole((previous) => previous || profile.target_role);
      } else if (availableRoles.length > 0) {
        setTargetRole((previous) => previous || availableRoles[0].title);
      }
    } catch (err) {
      setError(err.message || "Failed to load interview assistant.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const turns = safeArray(activeSession?.turns);

  const answeredCount = useMemo(
    () =>
      turns.filter(
        (turn) => turn.user_answer !== null && turn.user_answer !== undefined
      ).length,
    [turns]
  );

  const totalQuestions =
    activeSession?.total_questions ?? turns.length;

  const completionPercent =
    totalQuestions > 0
      ? Math.round((answeredCount / totalQuestions) * 100)
      : 0;

  const handleStart = async (event) => {
    event.preventDefault();
    setError(null);

    setStarting(true);

    try {
      const session = await startInterviewSession({
        target_role: targetRole.trim() || null,
        interview_type: interviewType,
        difficulty,
        question_count: Number(questionCount),
      });

      setActiveSession(session);
      setSessions((previous) => [
        session,
        ...previous.filter((item) => item.id !== session.id),
      ]);
      setDrafts({});
    } catch (err) {
      setError(err.message || "Could not start mock interview session.");
    } finally {
      setStarting(false);
    }
  };

  const handleAnswerSubmit = async (turn) => {
    if (!activeSession || submittingTurnId) return;

    const answerText = (drafts[turn.id] || "").trim();

    if (answerText.length < 15) {
      setError("Please write at least 15 characters for a meaningful evaluation.");
      return;
    }

    setError(null);
    setSubmittingTurnId(turn.id);

    try {
      const updated = await submitInterviewAnswer(activeSession.id, {
        turn_id: turn.id,
        answer: answerText,
      });

      setActiveSession(updated);
      setSessions((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err.message || "Failed to evaluate interview answer.");
    } finally {
      setSubmittingTurnId(null);
    }
  };

  const averageScore = activeSession?.average_score;
  const hasAverageScore =
    averageScore !== null && averageScore !== undefined;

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
              AI INTERVIEW PRACTICE
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              AI Interview Preparation
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
              Practice technical and behavioral interview questions, submit
              structured answers, and receive evaluation feedback to improve
              your interview performance.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
              <BrainCircuit size={25} />
            </div>
            <div>
              <p className="text-xs text-slate-400">Practice objective</p>
              <p className="mt-1 font-semibold text-white">
                Interview Readiness
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Practice · Answer · Evaluate
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Session configuration */}
      <Card
        title="Configure Mock Interview"
        subtitle="Customize the role, interview category, difficulty, and question count."
      >
        <form onSubmit={handleStart} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="interview-role"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Target size={15} className="text-violet-400" />
                  Target Career Role
                </span>
              </label>

              <input
                id="interview-role"
                list="interview-role-options"
                type="text"
                value={targetRole}
                onChange={(event) => setTargetRole(event.target.value)}
                placeholder="e.g., Backend Software Engineer"
                className="w-full rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
              />

              <datalist id="interview-role-options">
                {roles.map((role) => (
                  <option key={role.id} value={role.title} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="interview-type"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Interview Focus
              </label>

              <select
                id="interview-type"
                value={interviewType}
                onChange={(event) => setInterviewType(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
              >
                <option value="mixed">Mixed</option>
                <option value="technical">Technical Only</option>
                <option value="behavioral">Behavioral (STAR)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="interview-difficulty"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Difficulty Level
              </label>

              <select
                id="interview-difficulty"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#15172b] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
              >
                <option value="entry">Entry Level</option>
                <option value="intermediate">Intermediate</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
            <div>
              <label
                htmlFor="interview-question-count"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Number of Questions
              </label>

              <select
                id="interview-question-count"
                value={questionCount}
                onChange={(event) =>
                  setQuestionCount(Number(event.target.value))
                }
                className="w-40 rounded-xl border border-white/10 bg-[#15172b] px-4 py-2.5 text-sm text-white outline-none focus:border-violet-400"
              >
                <option value={3}>3 Questions</option>
                <option value={4}>4 Questions</option>
                <option value={5}>5 Questions</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={starting || loading}
              className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {starting ? (
                <>
                  <RefreshCw size={17} className="animate-spin" />
                  Starting Session...
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  Start Mock Interview
                </>
              )}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-300"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </Card>

      {/* Loading state */}
      {loading && (
        <div className="premium-card rounded-2xl p-6">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <RefreshCw size={18} className="animate-spin text-violet-400" />
            Loading your interview workspace...
          </div>
        </div>
      )}

      {/* Past sessions */}
      {!loading && sessions.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-white">Interview History</h2>
              <p className="mt-1 text-xs text-slate-500">
                Revisit previous mock interview sessions.
              </p>
            </div>
            <span className="text-xs text-slate-400">
              {sessions.length} session{sessions.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sessions.slice(0, 6).map((session) => {
              const selected = activeSession?.id === session.id;
              const scoreAvailable =
                session.average_score !== null &&
                session.average_score !== undefined;

              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => {
                    setActiveSession(session);
                    setDrafts({});
                    setError(null);
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${selected
                    ? "border-violet-400/40 bg-violet-400/10"
                    : "border-white/10 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]"
                    }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="rounded-xl bg-violet-400/10 p-2.5 text-violet-300">
                      <MessageSquare size={18} />
                    </div>

                    {selected && (
                      <span className="rounded-full bg-violet-400/10 px-2.5 py-1 text-[10px] font-semibold text-violet-300">
                        SELECTED
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 truncate text-sm font-semibold text-white">
                    {session.target_role || "General Interview"}
                  </h3>

                  <p className="mt-1 text-xs capitalize text-slate-400">
                    {session.interview_type} · {session.difficulty}
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {session.answered_count}/{session.total_questions} answered
                    </span>
                    {scoreAvailable && (
                      <span className="font-semibold text-cyan-300">
                        Avg. {session.average_score}%
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Active interview */}
      {!loading && activeSession && (
        <>
          <section className="premium-card overflow-hidden rounded-3xl">
            <div className="border-b border-white/10 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-300">
                    <Zap size={14} />
                    Active Interview Session
                  </div>

                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    {activeSession.target_role || "General Interview"}
                  </h2>

                  <p className="mt-2 text-sm capitalize text-slate-400">
                    {activeSession.interview_type} interview ·{" "}
                    {activeSession.difficulty} level
                  </p>
                </div>

                <StatusBadge
                  label={
                    answeredCount === totalQuestions && totalQuestions > 0
                      ? "Completed"
                      : "In Progress"
                  }
                  variant={
                    answeredCount === totalQuestions && totalQuestions > 0
                      ? "success"
                      : "info"
                  }
                />
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <MetricCard
                  icon={CheckCircle2}
                  label="Answered"
                  value={answeredCount}
                  detail="Questions submitted"
                  accent="emerald"
                />

                <MetricCard
                  icon={Target}
                  label="Remaining"
                  value={Math.max(0, totalQuestions - answeredCount)}
                  detail="Questions to answer"
                  accent="violet"
                />

                <MetricCard
                  icon={Award}
                  label="Average Score"
                  value={hasAverageScore ? `${averageScore}/100` : "—"}
                  detail="Current session evaluation"
                  accent="cyan"
                />
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-300">
                    Interview completion
                  </p>
                  <p className="text-sm font-bold text-white">
                    {completionPercent}%
                  </p>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-700"
                    style={{ width: `${completionPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Questions */}
          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Interview Questions
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Answer each question and submit it for evaluation.
                </p>
              </div>

              <span className="text-xs text-slate-500">
                {answeredCount} of {totalQuestions} answered
              </span>
            </div>

            {turns.length > 0 ? (
              <div className="space-y-4">
                {turns.map((turn) => (
                  <InterviewQuestionCard
                    key={turn.id}
                    turn={turn}
                    draft={drafts[turn.id] || ""}
                    onDraftChange={(value) =>
                      setDrafts((previous) => ({
                        ...previous,
                        [turn.id]: value,
                      }))
                    }
                    onSubmit={() => handleAnswerSubmit(turn)}
                    submitting={submittingTurnId === turn.id}
                  />
                ))}
              </div>
            ) : (
              <div className="premium-card rounded-2xl p-6 text-sm text-slate-400">
                No questions are available in this session.
              </div>
            )}

            {answeredCount === totalQuestions && totalQuestions > 0 && (
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-emerald-400/10 p-3 text-emerald-300">
                    <Trophy size={22} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-emerald-200">
                      All interview questions answered!
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-slate-400">
                      You have submitted every question in this session. Review
                      your scores, strengths, and improvement feedback above.
                    </p>
                    {hasAverageScore && (
                      <p className="mt-2 text-sm font-semibold text-emerald-300">
                        Session average: {averageScore}/100
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Empty state */}
      {!loading && !activeSession && (
        <div className="premium-card rounded-2xl border border-dashed border-white/10 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
            <MessageSquare size={26} />
          </div>

          <h3 className="mt-4 font-semibold text-white">
            Your interview practice starts here
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
            Configure your target role and interview preferences above to
            generate a mock interview session. Submit your answers to receive
            scores and feedback.
          </p>
        </div>
      )}
    </div>
  );
}
