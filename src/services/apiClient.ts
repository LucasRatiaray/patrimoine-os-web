import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/authStore';

export const API_URL = (import.meta.env.VITE_API_URL as string) || 'http://localhost:3000/api/v1';

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const AUTH_ROUTES = [
  '/auth/login',
  '/auth/refresh',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/magic-link',
];

const isAuthRoute = (url: string | undefined) => AUTH_ROUTES.some((route) => url?.includes(route));

/** Un seul renouvellement à la fois : les requêtes concurrentes attendent le même. */
let refreshInFlight: Promise<string> | null = null;

/**
 * Obtient un nouveau jeton d'accès à partir du refresh token (cookie httpOnly,
 * ou valeur stockée pour les clients mobiles). Déconnecte en cas d'échec.
 */
export function refreshAccessToken(): Promise<string> {
  refreshInFlight ??= (async () => {
    const { refreshToken, logout, setAccessToken } = useAuthStore.getState();
    try {
      const response = await axios.post<{ accessToken: string; refreshToken?: string }>(
        `${API_URL}/auth/refresh`,
        { refreshToken: refreshToken || undefined },
        { withCredentials: true },
      );

      const newAccessToken = response.data.accessToken;
      setAccessToken(newAccessToken);
      useAuthStore.setState({ refreshToken: response.data.refreshToken || refreshToken || null });
      return newAccessToken;
    } catch (refreshError) {
      logout();
      throw refreshError;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    let token = useAuthStore.getState().accessToken;

    // Le jeton d'accès n'est gardé qu'en mémoire : après un rechargement de page,
    // l'utilisateur est encore connecté mais sans jeton. On le renouvelle avant
    // la requête plutôt que d'essuyer un 401 sur chaque appel.
    if (!token && useAuthStore.getState().user && !isAuthRoute(config.url)) {
      try {
        token = await refreshAccessToken();
      } catch {
        // Session expirée : la requête part sans jeton et l'appelant gère le 401.
      }
    }

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthRoute(originalRequest.url)
    ) {
      originalRequest._retry = true;
      const newAccessToken = await refreshAccessToken();

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      }
      return apiClient(originalRequest);
    }

    return Promise.reject(error);
  },
);
