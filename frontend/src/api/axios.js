import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Attach the saved JWT (if any) to every outgoing request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("rift_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If a token expires or is invalid, the backend returns 401. Without this,
// that shows up as an unhandled promise rejection in the console on every
// request a stale session makes. Clear the stale session and send the user
// back to login instead of letting it fail silently/noisily.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("rift_token");
      localStorage.removeItem("rift_user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
