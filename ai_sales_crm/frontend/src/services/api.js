/**
 * Centralized API client for the AI Sales CRM.
 * Handles auth headers, token refresh, and typed request helpers.
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// ── Token helpers ─────────────────────────────────────────────────────────────

export const getAccessToken = () =>
  typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

export const getRefreshToken = () =>
  typeof window !== "undefined" ? localStorage.getItem("refresh_token") : null;

export const setTokens = (access, refresh) => {
  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);
};

export const clearTokens = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
};

// ── Base fetch ────────────────────────────────────────────────────────────────

async function apiFetch(path, options = {}) {
  const token = getAccessToken();
  const headers = {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  // Auto-refresh on 401
  if (response.status === 401) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      const retryHeaders = {
        ...headers,
        Authorization: `Bearer ${getAccessToken()}`,
      };
      const retry = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: retryHeaders,
      });
      return handleResponse(retry);
    } else {
      clearTokens();
      window.location.href = "/login";
      return;
    }
  }

  return handleResponse(response);
}

async function handleResponse(response) {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail || "Something went wrong");
  }
  if (response.status === 204) return null;
  return response.json();
}

async function tryRefreshToken() {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  try {
    const res = await fetch(
      `${BASE_URL}/auth/refresh?refresh_token=${encodeURIComponent(refresh)}`,
      { method: "POST" }
    );
    if (!res.ok) return false;
    const data = await res.json();
    setTokens(data.access_token, data.refresh_token);
    return true;
  } catch {
    return false;
  }
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authAPI = {
  register: (data) =>
    apiFetch("/auth/register", { method: "POST", body: JSON.stringify(data) }),

  login: (data) =>
    apiFetch("/auth/login", { method: "POST", body: JSON.stringify(data) }),

  forgotPassword: (email) =>
    apiFetch("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token, new_password) =>
    apiFetch("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, new_password }),
    }),

  getGoogleUrl: () => apiFetch("/auth/google"),
};

// ── Users ─────────────────────────────────────────────────────────────────────

export const usersAPI = {
  getMe: () => apiFetch("/users/me"),
  updateMe: (data) =>
    apiFetch("/users/me", { method: "PATCH", body: JSON.stringify(data) }),
  changePassword: (data) =>
    apiFetch("/users/me/change-password", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

// ── Leads ─────────────────────────────────────────────────────────────────────

export const leadsAPI = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiFetch(`/leads?${query}`);
  },
  create: (data) =>
    apiFetch("/leads", { method: "POST", body: JSON.stringify(data) }),
  get: (id) => apiFetch(`/leads/${id}`),
  update: (id, data) =>
    apiFetch(`/leads/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id) => apiFetch(`/leads/${id}`, { method: "DELETE" }),
  importCSV: async (file) => {
    const token = getAccessToken();
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`${BASE_URL}/leads/import/csv`, {
      method: "POST",
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    return handleResponse(response);
  },
  bulkDelete: (ids) =>
    apiFetch("/leads", { method: "DELETE", body: JSON.stringify(ids) }),
};

// ── AI ────────────────────────────────────────────────────────────────────────

export const aiAPI = {
  research: (leadId) => apiFetch(`/ai/research/${leadId}`, { method: "POST" }),
  qualify: (leadId) => apiFetch(`/ai/qualify/${leadId}`, { method: "POST" }),
  generateMessage: (data) =>
    apiFetch("/ai/generate-message", { method: "POST", body: JSON.stringify(data) }),
  sendMessage: (messageId) =>
    apiFetch("/ai/send-message", {
      method: "POST",
      body: JSON.stringify({ message_id: messageId }),
    }),
  getMessages: (leadId) => apiFetch(`/ai/messages/${leadId}`),
};

// ── Calendar ──────────────────────────────────────────────────────────────────

export const calendarAPI = {
  list: () => apiFetch("/calendar"),
  create: (data) =>
    apiFetch("/calendar", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) =>
    apiFetch(`/calendar/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id) => apiFetch(`/calendar/${id}`, { method: "DELETE" }),
};

// ── Analytics ─────────────────────────────────────────────────────────────────

export const analyticsAPI = {
  getSummary: () => apiFetch("/analytics/summary"),
};

// ── Settings ──────────────────────────────────────────────────────────────────

export const settingsAPI = {
  get: () => apiFetch("/settings"),
  update: (data) =>
    apiFetch("/settings", { method: "PATCH", body: JSON.stringify(data) }),
};