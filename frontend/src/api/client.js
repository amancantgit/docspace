import axios from 'axios';


/**
 * Resolves the API base URL.
 *  - VITE_API_URL set      → used (trailing slashes trimmed)
 *  - not set, dev server   → '/api' (Vite proxies it to the local backend)
 *  - not set, production   → '' + a configuration error (no silent fallback: on a static host '/api' would return index.html)
 */
export function resolveApiConfig(envUrl, isDev) {
  const url = (envUrl || '').trim().replace(/\/+$/, '');
  if (url) return { url, error: null };
  if (isDev) return { url: '/api', error: null };
  return {
    url: '',
    error: 'The API URL is not configured. Set the VITE_API_URL environment variable (e.g. https://<your-backend>.onrender.com/api) and rebuild the frontend.',
  };
}

const config = resolveApiConfig(import.meta.env.VITE_API_URL, import.meta.env.DEV);
export const API_URL = config.url;
export const API_CONFIG_ERROR = config.error;
const TOKEN_KEY = 'docspace_token'; // auth token only — documents are never stored client-side

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((config) => {
  if (API_CONFIG_ERROR) return Promise.reject(new Error(API_CONFIG_ERROR));
  const t = tokenStore.get();
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

api.interceptors.response.use(
  (r) => r,
  (err) => {
    // 401 on anything but the login/register calls means the session is gone
    if (err.response?.status === 401 && !err.config?.url?.startsWith('/auth/')) onUnauthorized();
    return Promise.reject(err);
  }
);

export const errorMessage = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.error?.message ||
  (err?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Check your connection.' : err?.message) ||
  fallback;

export default api;
