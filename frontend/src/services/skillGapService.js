import { apiRequest } from "./apiClient";

export function runSkillGapAnalysis(payload = {}) {
  return apiRequest("/skills/gap-analysis", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchLatestSkillGap() {
  return apiRequest("/skills/gap-analysis/latest", { method: "GET" });
}

export function fetchSkillGapHistory() {
  return apiRequest("/skills/gap-analysis/history", { method: "GET" });
}
