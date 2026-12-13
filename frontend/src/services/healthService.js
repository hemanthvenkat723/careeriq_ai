import { apiRequest } from "./apiClient";

export function fetchSystemHealth() {
  return apiRequest("/health", { method: "GET" });
}
