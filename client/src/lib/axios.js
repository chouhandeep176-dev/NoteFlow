import axios from 'axios';

function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/+$/, '');
  if (raw === '/api' || raw.endsWith('/api')) return raw;
  return `${raw}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();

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
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

const PUBLIC_CSRF_EXEMPT = [
  '/auth/register',
  '/auth/login',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
];

// Attach CSRF token on protected state-changing requests
apiClient.interceptors.request.use(
  async (config) => {
    const method = (config.method || 'get').toLowerCase();
    const url = config.url || '';
    const isExempt = PUBLIC_CSRF_EXEMPT.some((path) => url.includes(path));

    if (['post', 'put', 'patch', 'delete'].includes(method) && !isExempt) {
      let csrfToken = getCookie('nf_csrf_token') || cachedCsrfToken;
      if (!csrfToken) {
        const res = await axios.get(`${API_BASE_URL}/auth/csrf-token`, {
          withCredentials: true,
          timeout: 30000,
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

    if (status === 403) {
      cachedCsrfToken = null;
    }

    return Promise.reject(error);
  }
);

export default apiClient;
