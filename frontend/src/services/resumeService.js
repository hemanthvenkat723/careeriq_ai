import { apiRequest } from "./apiClient";

export function analyzeResume({
  file,
  resumeText,
  targetRole,
  syncSkillsToProfile = false,
}) {
  const formData = new FormData();
  if (file) {
    formData.append("file", file);
  }
  if (resumeText && resumeText.trim()) {
    formData.append("resume_text", resumeText.trim());
  }
  if (targetRole && targetRole.trim()) {
    formData.append("target_role", targetRole.trim());
  }
  formData.append("sync_skills_to_profile", String(Boolean(syncSkillsToProfile)));

  return apiRequest("/resume/analyze", {
    method: "POST",
    body: formData,
    timeoutMs: 30000,
  });
}

export function fetchResumeHistory() {
  return apiRequest("/resume/history", { method: "GET" });
}

export function fetchResumeDetail(analysisId) {
  return apiRequest(`/resume/${analysisId}`, { method: "GET" });
}

export function deleteResumeAnalysis(analysisId) {
  return apiRequest(`/resume/${analysisId}`, { method: "DELETE" });
}
