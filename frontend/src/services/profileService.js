import { apiRequest } from "./apiClient";

export function fetchStudentProfile() {
  return apiRequest("/profile", { method: "GET" });
}

export function updateStudentProfile(payload) {
  return apiRequest("/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}
