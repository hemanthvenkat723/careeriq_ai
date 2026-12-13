
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock3,
  FileText,
  History,
  LoaderCircle,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  X,
  Zap,
} from "lucide-react";

import { fetchStudentProfile } from "../services/profileService";
import {
  analyzeResume,
  deleteResumeAnalysis,
  fetchResumeDetail,
  fetchResumeHistory,
} from "../services/resumeService";

const SECTION_LABELS = {
  contact: "Contact & Links",
  structure: "Section Structure",
  skills: "Technical Skills",
  impact: "Action Verbs & Metrics",
  readability: "Length & Readability",
};

const ACCEPTED_TYPES = [".pdf", ".docx", ".txt", ".md"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function Panel({ children, className = "" }) {
  return (
    <section
      className={`rounded-3xl border border-white/10 bg-[#11162A] p-5 shadow-lg shadow-black/5 sm:p-7 ${className}`}
    >
      {children}
    </section>
  );
}

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-400">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="font-semibold text-white">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}

function ScoreBar({ label, value }) {
  const score = Math.min(100, Math.max(0, Number(value) || 0));

  const color =
    score >= 75
      ? "bg-emerald-400"
      : score >= 50
        ? "bg-violet-400"
        : "bg-amber-400";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-slate-300">{label}</span>
        <span className="font-semibold tabular-nums text-white">
          {score}/100
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, description, accent }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0B1020] p-4">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <div className={`rounded-xl p-2 ${accent}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="text-3xl font-bold tracking-tight text-white">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function ScoreRing({ score }) {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));
  const circumference = 2 * Math.PI * 48;
  const offset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="9"
        />
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="url(#resumeGradient)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000"
        />
        <defs>
          <linearGradient id="resumeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
      </svg>

      <div className="absolute text-center">
        <p className="text-3xl font-bold text-white">{safeScore}</p>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          Out of 100
        </p>
      </div>
    </div>
  );
}

export function ResumeAnalyzerPage() {
  const fileInputRef = useRef(null);

  const [inputMode, setInputMode] = useState("upload");
  const [selectedFile, setSelectedFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [syncSkills, setSyncSkills] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadInitialData = useCallback(async () => {
    setLoadingHistory(true);

    try {
      const [histList, profile] = await Promise.all([
        fetchResumeHistory(),
        fetchStudentProfile().catch(() => null),
      ]);

      setHistory(histList);

      if (profile?.target_role) {
        setTargetRole((previous) => previous || profile.target_role);
      }

      if (histList.length > 0) {
        const latest = await fetchResumeDetail(histList[0].id);
        setAnalysis((previous) => previous || latest);
      }
    } catch (err) {
      setError(err.message || "Failed to load resume history.");
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const validateFile = (file) => {
    if (!file) return false;

    const extension = `.${file.name.split(".").pop().toLowerCase()}`;

    if (!ACCEPTED_TYPES.includes(extension)) {
      setError("Please select a PDF, DOCX, TXT, or MD resume file.");
      return false;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size exceeds the 5 MB limit.");
      return false;
    }

    setError(null);
    setSelectedFile(file);
    return true;
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (file) {
      validateFile(file);
    }

    event.target.value = "";
  };

  const handleAnalyze = async (event) => {
    event.preventDefault();
    setError(null);

    if (inputMode === "upload" && !selectedFile) {
      setError("Please select a PDF, DOCX, TXT, or MD resume file.");
      return;
    }

    if (inputMode === "paste" && resumeText.trim().length < 50) {
      setError("Please paste at least 50 characters of resume text.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await analyzeResume({
        file: inputMode === "upload" ? selectedFile : null,
        resumeText: inputMode === "paste" ? resumeText : "",
        targetRole,
        syncSkillsToProfile: syncSkills,
      });

      setAnalysis(result);

      const updatedHistory = await fetchResumeHistory();
      setHistory(updatedHistory);
    } catch (err) {
      setError(err.message || "Resume analysis failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectHistory = async (analysisId) => {
    setError(null);

    try {
      const detail = await fetchResumeDetail(analysisId);
      setAnalysis(detail);
    } catch (err) {
      setError(err.message || "Could not load selected resume analysis.");
    }
  };

  const handleDeleteHistory = async (analysisId, event) => {
    event.stopPropagation();
    setError(null);
    setDeletingId(analysisId);

    try {
      await deleteResumeAnalysis(analysisId);

      const remaining = history.filter((item) => item.id !== analysisId);
      setHistory(remaining);

      if (analysis?.id === analysisId) {
        if (remaining.length > 0) {
          const nextDetail = await fetchResumeDetail(remaining[0].id);
          setAnalysis(nextDetail);
        } else {
          setAnalysis(null);
        }
      }
    } catch (err) {
      setError(err.message || "Failed to delete analysis.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];
    if (file) validateFile(file);
  };

  const score = analysis?.overall_score ?? 0;
  const roleScore = analysis?.role_match_score;
  const extractedSkills = analysis?.extracted_skills || [];
  const strengths = analysis?.strengths || [];
  const improvements = analysis?.improvements || [];
  const sectionScores = analysis?.section_scores || {};

  return (
    <div className="space-y-7 pb-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
            <Sparkles className="h-4 w-4" />
            AI-Powered Evaluation
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Resume Analyzer
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Evaluate your resume, discover your strengths, and understand how
            well your experience aligns with your target career.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-xs font-semibold text-violet-300">
          <Zap className="h-4 w-4" />
          AI Resume Intelligence
        </div>
      </div>

      {/* Upload workspace */}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel>
            <SectionHeading
              icon={FileText}
              title="Analyze Your Resume"
              description="Upload your resume or paste its content to generate an AI-powered evaluation."
            />

            {/* Input mode */}
            <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-white/[0.06] bg-[#0B1020] p-1">
              <button
                type="button"
                onClick={() => {
                  setInputMode("upload");
                  setError(null);
                }}
                className={`rounded-lg px-3 py-3 text-sm font-semibold transition ${inputMode === "upload"
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-900/20"
                  : "text-slate-400 hover:text-white"
                  }`}
              >
                <Upload className="mr-2 inline h-4 w-4" />
                Upload Resume
              </button>

              <button
                type="button"
                onClick={() => {
                  setInputMode("paste");
                  setError(null);
                }}
                className={`rounded-lg px-3 py-3 text-sm font-semibold transition ${inputMode === "paste"
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-900/20"
                  : "text-slate-400 hover:text-white"
                  }`}
              >
                <FileText className="mr-2 inline h-4 w-4" />
                Paste Text
              </button>
            </div>

            <form onSubmit={handleAnalyze} className="space-y-6">
              {inputMode === "upload" ? (
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`group flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-9 text-center transition ${isDragging
                    ? "border-violet-400 bg-violet-500/10"
                    : "border-white/15 bg-[#0B1020] hover:border-violet-400/60 hover:bg-violet-500/[0.04]"
                    }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    className="hidden"
                    onChange={handleFileChange}
                  />

                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10 text-violet-400 transition group-hover:scale-105">
                    <Upload className="h-7 w-7" />
                  </div>

                  {selectedFile ? (
                    <>
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <FileText className="h-4 w-4 text-emerald-400" />
                        {selectedFile.name}
                      </div>
                      <p className="mt-2 text-xs text-slate-400">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB ·
                        Ready for analysis
                      </p>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedFile(null);
                        }}
                        className="mt-3 inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300"
                      >
                        <X className="h-3.5 w-3.5" />
                        Remove file
                      </button>
                    </>
                  ) : (
                    <>
                      <h3 className="text-base font-semibold text-white">
                        Drop your resume here
                      </h3>
                      <p className="mt-2 text-sm text-slate-400">
                        or click to browse files from your device
                      </p>
                      <p className="mt-4 text-xs text-slate-500">
                        PDF, DOCX, TXT, MD · Maximum 5 MB
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="resume-text-input"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Resume Content
                  </label>
                  <textarea
                    id="resume-text-input"
                    rows={11}
                    value={resumeText}
                    onChange={(event) => setResumeText(event.target.value)}
                    placeholder="Paste your resume content here, including contact details, education, projects, work experience, technical skills, certifications, and achievements..."
                    className="w-full resize-y rounded-xl border border-white/10 bg-[#0B1020] px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                  />
                  <div className="mt-2 flex justify-between text-xs text-slate-500">
                    <span>Minimum 50 characters</span>
                    <span>{resumeText.length} characters</span>
                  </div>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="resume-target-role"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Target Career Role
                    <span className="ml-2 text-xs text-slate-500">
                      Optional
                    </span>
                  </label>
                  <input
                    id="resume-target-role"
                    type="text"
                    value={targetRole}
                    onChange={(event) => setTargetRole(event.target.value)}
                    placeholder="e.g. AI Engineer, Data Scientist"
                    className="w-full rounded-xl border border-white/10 bg-[#0B1020] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>

                <div className="flex items-center">
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4">
                    <input
                      type="checkbox"
                      checked={syncSkills}
                      onChange={(event) => setSyncSkills(event.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-violet-500"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-slate-200">
                        Sync extracted skills
                      </span>
                      <span className="mt-1 block text-[11px] leading-5 text-slate-500">
                        Merge detected skills into your student profile.
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                    Analyzing Resume...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    Run AI Resume Analysis
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {submitting && (
                <p className="text-center text-xs text-slate-500">
                  Your resume is being processed. Please keep this page open.
                </p>
              )}
            </form>
          </Panel>

          {/* Analysis results */}
          {analysis && (
            <div className="space-y-6">
              <Panel className="overflow-hidden">
                <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-violet-400">
                      <Sparkles className="h-4 w-4" />
                      Analysis Report
                    </div>
                    <h2 className="break-words text-xl font-bold text-white">
                      {analysis.filename || "Resume Analysis"}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      {analysis.summary_feedback}
                    </p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {analysis.analysis_mode === "llm_assisted"
                      ? "LLM Assisted"
                      : "NLP + Scikit-learn"}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-6 rounded-2xl border border-white/10 bg-gradient-to-br from-violet-500/[0.08] to-cyan-500/[0.04] p-5 sm:flex-row sm:p-7">
                  <ScoreRing score={score} />

                  <div className="flex-1 text-center sm:text-left">
                    <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">
                      Overall Resume Readiness
                    </p>
                    <h3 className="mt-2 text-2xl font-bold text-white">
                      {score >= 75
                        ? "Strong Resume Foundation"
                        : score >= 50
                          ? "Room to Improve"
                          : "Development Recommended"}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      Your evaluation is based on the resume analysis results
                      generated by CareerIQ AI.
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <MetricCard
                    icon={Target}
                    label="Role Alignment"
                    value={
                      roleScore !== null && roleScore !== undefined
                        ? `${roleScore}%`
                        : "N/A"
                    }
                    description={analysis.target_role || "No target role specified"}
                    accent="bg-violet-500/10 text-violet-400"
                  />

                  <MetricCard
                    icon={Award}
                    label="Skills Identified"
                    value={extractedSkills.length}
                    description="Extracted skills"
                    accent="bg-cyan-500/10 text-cyan-400"
                  />

                  <MetricCard
                    icon={FileText}
                    label="Resume Length"
                    value={analysis.word_count ?? 0}
                    description="Words processed"
                    accent="bg-emerald-500/10 text-emerald-400"
                  />
                </div>
              </Panel>

              {/* Section scores */}
              <Panel>
                <SectionHeading
                  icon={TrendingUp}
                  title="Resume Quality Breakdown"
                  description="Understand the individual evaluation scores for different resume dimensions."
                />

                <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                  {Object.entries(sectionScores).map(([key, value]) => (
                    <ScoreBar
                      key={key}
                      label={SECTION_LABELS[key] || key}
                      value={value}
                    />
                  ))}
                </div>

                {Object.keys(sectionScores).length === 0 && (
                  <p className="text-sm text-slate-500">
                    No section scores are available for this analysis.
                  </p>
                )}
              </Panel>

              {/* Extracted skills */}
              <Panel>
                <SectionHeading
                  icon={Zap}
                  title="Recognized Skills"
                  description="Technical and professional skills identified in your resume."
                />

                {extractedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {extractedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No catalog skills matched. Consider adding a clearly
                    structured Technical Skills section.
                  </p>
                )}
              </Panel>

              {/* Strengths and improvements */}
              <div className="grid gap-5 md:grid-cols-2">
                <Panel>
                  <SectionHeading
                    icon={CheckCircle2}
                    title="Your Strengths"
                    description="Positive findings from your resume evaluation."
                  />

                  {strengths.length > 0 ? (
                    <ul className="space-y-3">
                      {strengths.map((item, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-3 text-sm leading-6 text-slate-300"
                        >
                          <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-500">
                      No strengths were returned for this analysis.
                    </p>
                  )}
                </Panel>

                <Panel>
                  <SectionHeading
                    icon={Target}
                    title="Areas to Improve"
                    description="Recommendations generated from your resume evaluation."
                  />

                  {improvements.length > 0 ? (
                    <ul className="space-y-3">
                      {improvements.map((item, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-3 text-sm leading-6 text-slate-300"
                        >
                          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-amber-400" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-500">
                      No additional improvements were returned.
                    </p>
                  )}
                </Panel>
              </div>
            </div>
          )}
        </div>

        {/* Analysis history */}
        <div className="space-y-6">
          <Panel>
            <SectionHeading
              icon={History}
              title="Analysis History"
              description="Your previously saved resume evaluations."
            />

            {loadingHistory ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-400">
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Loading history...
              </div>
            ) : history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-[#0B1020] px-4 py-9 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                  <FileText className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-white">
                  No analysis yet
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Submit your first resume to start building your analysis
                  history.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((item) => {
                  const isSelected = analysis?.id === item.id;

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectHistory(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          handleSelectHistory(item.id);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      className={`w-full cursor-pointer rounded-xl border p-4 text-left transition ${isSelected
                        ? "border-violet-400/40 bg-violet-500/10"
                        : "border-white/10 bg-[#0B1020] hover:border-white/20 hover:bg-white/[0.03]"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="rounded-lg bg-violet-500/10 p-2 text-violet-400">
                            <FileText className="h-4 w-4" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">
                              {item.filename}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Score {item.overall_score}/100
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500">
                              {item.extracted_skills_count} skills identified
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(event) =>
                            handleDeleteHistory(item.id, event)
                          }
                          disabled={deletingId === item.id}
                          aria-label={`Delete ${item.filename}`}
                          className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-40"
                        >
                          {deletingId === item.id ? (
                            <LoaderCircle className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      {isSelected && (
                        <div className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-violet-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Currently Viewing
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <div className="rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-cyan-500/[0.09] to-violet-500/[0.07] p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-white">
              Improve with every analysis
            </h3>
            <p className="mt-2 text-xs leading-6 text-slate-400">
              Use your evaluation results to improve your resume and align
              your skills with your career goals.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
