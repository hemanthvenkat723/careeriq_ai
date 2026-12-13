import { apiRequest } from "./apiClient";

export function fetchCareerRoles() {
  return apiRequest("/career/roles", { method: "GET" });
}

export function generateCareerRecommendations(payload = {}) {
  return apiRequest("/career/recommend", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchLatestRecommendations() {
  return apiRequest("/career/latest", { method: "GET" });
}
