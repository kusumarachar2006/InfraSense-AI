let rawUrl = import.meta.env.VITE_API_URL || "http://localhost:5001";
if (!rawUrl.endsWith("/api")) {
  rawUrl = rawUrl.replace(/\/$/, "") + "/api";
}
const API_URL = rawUrl;
const useMySQL = import.meta.env.VITE_USE_MYSQL === "true";

// Helper to get headers with JWT token injected automatically
const getHeaders = (customHeaders = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...customHeaders
  };
  const token = localStorage.getItem("infrasense_token");
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

// Centralized request wrapper
const request = async (endpoint, options = {}) => {
  const url = `${API_URL}${endpoint}`;
  const config = {
    ...options,
    headers: getHeaders(options.headers)
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`❌ API Request Failed [${config.method || "GET"} ${endpoint}]:`, error.message);
    throw error;
  }
};

export const api = {
  get: (endpoint, options = {}) => request(endpoint, { ...options, method: "GET" }),
  post: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "POST", body: JSON.stringify(body) }),
  put: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "PUT", body: JSON.stringify(body) }),
  delete: (endpoint, options = {}) => request(endpoint, { ...options, method: "DELETE" })
};

export { useMySQL };
export default api;
