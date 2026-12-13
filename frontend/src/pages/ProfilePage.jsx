
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  GraduationCap,
  LoaderCircle,
  Plus,
  Save,
  Sparkles,
  Target,
  Trash2,
  UserRound,
  Wrench,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import {
  fetchStudentProfile,
  updateStudentProfile,
} from "../services/profileService";

const EXPERIENCE_OPTIONS = [
  { value: "student", label: "Current Student" },
  { value: "intern", label: "Internship Experience" },
  { value: "entry_level", label: "Entry-Level / Recent Graduate" },
  { value: "career_switcher", label: "Career Switcher" },
];

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-400">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="font-semibold text-white">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>
      </div>
    </div>
  );
}

function ProfileField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  max,
  required = false,
}) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-300"
      >
        {label}
        {required && <span className="ml-1 text-violet-400">*</span>}
      </label>

      <input
        id={id}
        type={type}
        min={min}
        max={max}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-xl border border-white/10 bg-[#0B1020] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
      />
    </div>
  );
}

function TagEditor({ label, values, onChange, placeholder, icon: Icon }) {
  const [input, setInput] = useState("");

  const addTag = () => {
    const next = input.trim().replace(/,$/, "");
    if (!next) return;

    if (!values.some((item) => item.toLowerCase() === next.toLowerCase())) {
      onChange([...values, next]);
    }

    setInput("");
  };

  const removeTag = (tag) => {
    onChange(values.filter((item) => item !== tag));
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag();
    }
  };

  return (
    <div>
      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
        <Icon className="h-4 w-4 text-violet-400" />
        {label}
      </label>

      <div className="rounded-xl border border-white/10 bg-[#0B1020] p-3 transition focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-500/10">
        <div className="flex flex-wrap gap-2">
          {values.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-2 rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200"
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remove ${tag}`}
                className="text-violet-300 transition hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="mt-2 flex items-center gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-white outline-none placeholder:text-slate-600"
          />

          <button
            type="button"
            onClick={addTag}
            disabled={!input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/15 px-3 py-2 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/25 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>

      <p className="mt-2 text-xs text-slate-500">
        Press Enter or click Add to include an item.
      </p>
    </div>
  );
}

export function ProfilePage() {
  const { refreshUser } = useAuth();

  const [form, setForm] = useState({
    full_name: "",
    degree: "",
    major: "",
    graduation_year: "",
    target_role: "",
    experience_level: "student",
    skills: [],
    interests: [],
    bio: "",
  });

  const [completion, setCompletion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchStudentProfile();

      setForm({
        full_name: data.full_name || "",
        degree: data.degree || "",
        major: data.major || "",
        graduation_year: data.graduation_year
          ? String(data.graduation_year)
          : "",
        target_role: data.target_role || "",
        experience_level: data.experience_level || "student",
        skills: data.skills || [],
        interests: data.interests || [],
        bio: data.bio || "",
      });

      setCompletion(data.profile_completion ?? 0);
    } catch (err) {
      setError(err.message || "Failed to load student profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const updateField = (field, value) => {
    setSavedNotice(false);
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSavedNotice(false);

    const parsedYear = form.graduation_year.trim()
      ? Number(form.graduation_year.trim())
      : null;

    if (
      parsedYear !== null &&
      (!Number.isInteger(parsedYear) ||
        parsedYear < 2000 ||
        parsedYear > 2035)
    ) {
      setError("Graduation year must be between 2000 and 2035.");
      return;
    }

    setSaving(true);

    try {
      const updated = await updateStudentProfile({
        full_name: form.full_name.trim(),
        degree: form.degree.trim() || null,
        major: form.major.trim() || null,
        graduation_year: parsedYear,
        target_role: form.target_role.trim() || null,
        experience_level: form.experience_level,
        skills: form.skills,
        interests: form.interests,
        bio: form.bio.trim() || null,
      });

      setCompletion(updated.profile_completion ?? 0);
      setSavedNotice(true);
      await refreshUser();
    } catch (err) {
      setError(err.message || "Could not save profile changes.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 rounded-3xl border border-white/10 bg-[#11162A]">
        <LoaderCircle className="h-8 w-8 animate-spin text-violet-400" />
        <p className="text-sm text-slate-400">
          Loading your student profile...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
            <Sparkles className="h-4 w-4" />
            Student Workspace
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            My Profile
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Build your professional identity and personalize your AI career journey.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-white/10 bg-[#11162A] px-3 py-2 text-xs text-slate-300">
          <div className="h-2 w-2 rounded-full bg-emerald-400" />
          Profile Workspace
        </div>
      </div>

      {/* Profile readiness */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#29205A] via-[#191C43] to-[#10172C] p-6 shadow-xl shadow-black/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-violet-200">
              <Target className="h-4 w-4" />
              Profile Readiness
            </div>

            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Make your profile work for you.
            </h2>

            <p className="mt-2 text-sm leading-6 text-indigo-100/65">
              Your academic background, skills, and career interests help
              CareerIQ AI generate more relevant recommendations and skill
              gap insights.
            </p>

            <div className="mt-6 max-w-md">
              <div className="mb-2 flex justify-between text-xs">
                <span className="font-medium text-indigo-100/70">
                  Profile completion
                </span>
                <span className="font-bold text-white">{completion}%</span>
              </div>

              <div
                className="h-2.5 overflow-hidden rounded-full bg-black/25"
                role="progressbar"
                aria-valuenow={completion}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-300 transition-all duration-700"
                  style={{
                    width: `${Math.min(100, Math.max(0, completion))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex h-32 w-32 shrink-0 items-center justify-center self-center rounded-full border border-white/15 bg-white/[0.06] shadow-inner sm:self-auto">
            <div className="text-center">
              <span className="block text-3xl font-bold text-white">
                {completion}%
              </span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-widest text-indigo-200/70">
                Completed
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal and academic information */}
        <section className="rounded-3xl border border-white/10 bg-[#11162A] p-5 sm:p-7">
          <SectionHeading
            icon={UserRound}
            title="Personal & Academic Information"
            description="Tell us about yourself and your educational background."
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <ProfileField
              label="Full Name"
              value={form.full_name}
              onChange={(e) => updateField("full_name", e.target.value)}
              placeholder="Enter your full name"
              required
            />

            <div>
              <label
                htmlFor="profile-experience"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Experience Level
              </label>

              <select
                id="profile-experience"
                value={form.experience_level}
                onChange={(e) =>
                  updateField("experience_level", e.target.value)
                }
                className="w-full rounded-xl border border-white/10 bg-[#0B1020] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
              >
                {EXPERIENCE_OPTIONS.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    className="bg-[#11162A]"
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <ProfileField
              label="Degree"
              value={form.degree}
              onChange={(e) => updateField("degree", e.target.value)}
              placeholder="e.g. B.Tech, B.Sc, M.Sc"
            />

            <ProfileField
              label="Major / Field of Study"
              value={form.major}
              onChange={(e) => updateField("major", e.target.value)}
              placeholder="e.g. Computer Science"
            />

            <ProfileField
              label="Graduation Year"
              type="number"
              min={2000}
              max={2035}
              value={form.graduation_year}
              onChange={(e) => updateField("graduation_year", e.target.value)}
              placeholder="e.g. 2027"
            />

            <ProfileField
              label="Target Career Role"
              value={form.target_role}
              onChange={(e) => updateField("target_role", e.target.value)}
              placeholder="e.g. AI Engineer, Data Scientist"
            />
          </div>
        </section>

        {/* Skills and interests */}
        <section className="rounded-3xl border border-white/10 bg-[#11162A] p-5 sm:p-7">
          <SectionHeading
            icon={Wrench}
            title="Skills & Career Interests"
            description="Add your current capabilities and the fields you want to explore."
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <TagEditor
              label="Current Skills"
              icon={Wrench}
              values={form.skills}
              onChange={(skills) => updateField("skills", skills)}
              placeholder="Add a skill, e.g. Python"
            />

            <TagEditor
              label="Career Interests"
              icon={Target}
              values={form.interests}
              onChange={(interests) => updateField("interests", interests)}
              placeholder="Add an interest, e.g. AI"
            />
          </div>
        </section>

        {/* Professional summary */}
        <section className="rounded-3xl border border-white/10 bg-[#11162A] p-5 sm:p-7">
          <SectionHeading
            icon={BookOpen}
            title="Professional Summary"
            description="Highlight your projects, strengths, achievements, and career ambitions."
          />

          <div>
            <label
              htmlFor="profile-bio"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              About Me
            </label>

            <textarea
              id="profile-bio"
              rows={5}
              maxLength={1000}
              value={form.bio}
              onChange={(e) => updateField("bio", e.target.value)}
              placeholder="Describe your academic background, technical projects, strengths, achievements, and professional goals..."
              className="w-full resize-y rounded-xl border border-white/10 bg-[#0B1020] px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
            />

            <div className="mt-2 text-right text-xs text-slate-500">
              {form.bio.length}/1000 characters
            </div>
          </div>
        </section>

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300"
          >
            <X className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            Your profile has been saved successfully.
          </div>
        )}

        {/* Save action */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#11162A] p-5 sm:flex-row sm:items-center sm:px-7">
          <div>
            <p className="text-sm font-semibold text-white">
              Keep your career profile updated
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Your changes will be saved to your CareerIQ AI account.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? "Saving Profile..." : "Save Profile"}
            {!saving && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </form>
    </div>
  );
}
