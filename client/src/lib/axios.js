import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

let cachedCsrfToken = null;
let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Attach CSRF token on state-changing requests (supports both same-origin and cross-origin Vercel + Render)
apiClient.interceptors.request.use(
  async (config) => {
    const method = (config.method || 'get').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      let csrfToken = getCookie('nf_csrf_token') || cachedCsrfToken;
      if (!csrfToken) {
        const res = await axios.get(`${API_BASE_URL}/auth/csrf-token`, {
          withCredentials: true,
        });
        csrfToken = res.data?.csrfToken || getCookie('nf_csrf_token');
      }
      if (csrfToken) {
        cachedCsrfToken = csrfToken;
        config.headers['X-CSRF-Token'] = csrfToken;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise = null;

// Automatically refresh short-lived access token on 401
apiClient.interceptors.response.use(
  (response) => {
    if (response.data?.csrfToken) {
      cachedCsrfToken = response.data.csrfToken;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh');

    if (status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = apiClient.post('/auth/refresh').finally(() => {
            refreshPromise = null;
          });
        }
        await refreshPromise;
        return apiClient(originalRequest);
      } catch (refreshError) {
        if (onUnauthorizedCallback) {
          onUnauthorizedCallback();
        }
        return Promise.reject(refreshError);
      }
    }

    // Clear cached CSRF token if server rejects it so next request fetches a fresh one
    if (status === 403) {
      cachedCsrfToken = null;
    }

    return Promise.reject(error);
  }
);

export default apiClient;
