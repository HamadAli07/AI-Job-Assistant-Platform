import { create } from 'zustand';
import { api, setTokenGetter, setRefreshFn } from '@/lib/api';
import { capture, identifyUser, resetUser } from '@/lib/posthog';
import { User, LoginPayload, RegisterPayload } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  hydrate: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<string>;
  setUser: (user: User) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true, // stays true until hydration attempt completes

  hydrate: async () => {
    try {
      const res = await api.post<{ data: { accessToken: string } }>('/auth/refresh');
      const { accessToken } = res.data.data;
      // Store token first so the request interceptor injects it for the profile call
      set({ accessToken });
      const profileRes = await api.get<{ data: User }>('/user/');
      set({ isAuthenticated: true, user: profileRes.data.data });
    } catch {
      set({ accessToken: null, isAuthenticated: false, user: null });
    } finally {
      set({ isLoading: false });
    }
  },

  login: async (payload) => {
    set({ isLoading: true });
    try {
      const res = await api.post<{ data: { accessToken: string; user: User } }>(
        '/auth/login',
        payload,
      );
      const { accessToken, user } = res.data.data;
      set({ user, accessToken, isAuthenticated: true });
      identifyUser(user._id, {
        email:      user.email,
        name:       user.profile?.fullName ?? user.email,
        desiredRole: user.profile?.desiredRole,
      });
      capture('user_logged_in', { email: user.email });
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (payload) => {
    set({ isLoading: true });
    try {
      const res = await api.post<{ data: { accessToken: string; user: User } }>(
        '/auth/register',
        payload,
      );
      const { accessToken, user } = res.data.data;
      set({ user, accessToken, isAuthenticated: true });
      identifyUser(user._id, {
        email: user.email,
        name:  payload.fullName,
      });
      capture('user_registered', { email: user.email, name: payload.fullName });
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore — clear client state regardless
    }
    capture('user_logged_out');
    resetUser();
    get().clearAuth();
  },

  refreshAccessToken: async () => {
    const res = await api.post<{ data: { accessToken: string } }>('/auth/refresh');
    const { accessToken } = res.data.data;
    set({ accessToken, isAuthenticated: true });
    return accessToken;
  },

  setUser: (user) => set({ user }),

  clearAuth: () =>
    set({ user: null, accessToken: null, isAuthenticated: false }),
}));

// Wire up the Axios interceptors once the store is defined
if (typeof window !== 'undefined') {
  setTokenGetter(() => useAuthStore.getState().accessToken);
  setRefreshFn(() => useAuthStore.getState().refreshAccessToken());
}
