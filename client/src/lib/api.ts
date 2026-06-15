'use client';

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { capture } from '@/lib/posthog';
import { ApiErrorResponse } from '@/types';

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:5000/api/v1';

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send httpOnly refresh cookie on every request
  headers: { 'Content-Type': 'application/json' },
});

// ── Token injection ──────────────────────────────────────────────────────────
// Avoid circular import: read token from module-level getter set by authStore
let _getAccessToken: (() => string | null) | null = null;

export function setTokenGetter(fn: () => string | null) {
  _getAccessToken = fn;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = _getAccessToken?.();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── 401 refresh + retry ──────────────────────────────────────────────────────
let refreshPromise: Promise<string> | null = null;
let _refreshFn: (() => Promise<string>) | null = null;

export function setRefreshFn(fn: () => Promise<string>) {
  _refreshFn = fn;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (
      error.response?.status === 401 &&
      error.response.data?.code === 'TOKEN_EXPIRED' &&
      !original._retry &&
      _refreshFn
    ) {
      original._retry = true;

      try {
        // Single-flight: dedupe concurrent 401s
        if (!refreshPromise) {
          refreshPromise = _refreshFn().finally(() => {
            refreshPromise = null;
          });
        }

        const newToken = await refreshPromise;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        // Refresh failed — caller handles redirect to login
        return Promise.reject(error);
      }
    }

    // ── Error telemetry ──────────────────────────────────────────────────────
    // Skip 401 TOKEN_EXPIRED — those are handled by the refresh flow above and
    // are not errors worth logging (they're expected during normal operation).
    const status = error.response?.status;
    const code   = error.response?.data?.code;
    const isExpiredToken = status === 401 && code === 'TOKEN_EXPIRED';

    if (!isExpiredToken && status) {
      capture('api_error', {
        endpoint: error.config?.url,
        method:   error.config?.method?.toUpperCase(),
        status,
        code:     code ?? 'UNKNOWN',
        message:  error.response?.data?.message ?? error.message,
      });
    }

    return Promise.reject(error);
  },
);
