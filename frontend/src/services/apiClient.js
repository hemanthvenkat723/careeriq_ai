import { getAuthToken } from "./tokenStorage";

const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000/api/v1";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function extractErrorMessage(payload, status) {
  if (payload && typeof payload === "object") {
    if (Array.isArray(payload.details) && payload.details.length > 0) {
      const firstDetail = payload.details[0];
      if (firstDetail?.msg) {
        return firstDetail.msg;
      }
    }
    if (typeof payload.detail === "string") {
      return payload.detail;
    }
    if (typeof payload.message === "string") {
      return payload.message;
    }
  }
  return `Request failed with status ${status}`;
}

export async function apiRequest(path, options = {}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 10000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const token = options.skipAuth ? null : getAuthToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    Accept: "application/json",
    ...(!isFormData && options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      if (response.status === 401 && !options.skipAuth) {
        window.dispatchEvent(new CustomEvent("careeriq:unauthorized"));
      }
      throw new ApiError(extractErrorMessage(payload, response.status), response.status, payload);
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error.name === "AbortError") {
      throw new ApiError("Request timed out while contacting the backend API.", 408);
    }
    throw new ApiError(
      error.message || "Unable to reach the CareerIQ AI backend service.",
      0
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
