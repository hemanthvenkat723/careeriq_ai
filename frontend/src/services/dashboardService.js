import { apiRequest } from "./apiClient";

export function fetchDashboardOverview() {
  return apiRequest("/dashboard", { method: "GET" });
}
