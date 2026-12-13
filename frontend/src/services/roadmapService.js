import { apiRequest } from "./apiClient";

export function generateRoadmap(payload) {
  return apiRequest("/roadmap/generate", {
    method: "POST",
    body: JSON.stringify(payload),
    timeoutMs: 25000,
  });
}

export function fetchLatestRoadmap() {
  return apiRequest("/roadmap/latest", { method: "GET" });
}

export function fetchRoadmapList() {
  return apiRequest("/roadmap/list", { method: "GET" });
}

export function toggleMilestone(roadmapId, milestoneId, isCompleted) {
  return apiRequest(`/roadmap/${roadmapId}/milestones/${milestoneId}`, {
    method: "PATCH",
    body: JSON.stringify({ is_completed: Boolean(isCompleted) }),
  });
}
