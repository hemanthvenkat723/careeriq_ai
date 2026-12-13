import { apiRequest } from "./apiClient";

export function startInterviewSession(payload) {
  return apiRequest("/interview/sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchInterviewSessions() {
  return apiRequest("/interview/sessions", { method: "GET" });
}

export function submitInterviewAnswer(sessionId, payload) {
  return apiRequest(`/interview/sessions/${sessionId}/answer`, {
    method: "POST",
    body: JSON.stringify(payload),
    timeoutMs: 25000,
  });
}
