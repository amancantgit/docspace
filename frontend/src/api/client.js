import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'docspace_token'; // auth token only — documents are never stored client-side

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((config) => {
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
