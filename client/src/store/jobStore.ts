import { create } from 'zustand';
import { api } from '@/lib/api';
import { JobWithScore } from '@/types';

export interface JobFilters {
  jobType: string;
  remote: boolean;
  /** Platform source filter — empty array means all sources shown */
  sources: string[];
}

interface JobState {
  jobs: JobWithScore[];
  totalCount: number;
  currentPage: number;
  filters: JobFilters;
  isLoading: boolean;
  error: string | null;

  /**
   * Fetch jobs for the current user's profile.
   * @param filterOverrides — Partial overrides merged over store filters before fetching.
   * @param page            — Page number, default 1.
   */
  fetchJobs: (filters?: Partial<JobFilters>, page?: number) => Promise<void>;
  fetchMatchedJobs: () => Promise<void>;
  setFilter: <K extends keyof JobFilters>(key: K, value: JobFilters[K]) => void;
  clearFilters: () => void;
  reset: () => void;
}

const defaultFilters: JobFilters = {
  jobType: '',
  remote: false,
  sources: [],  // [] = all platforms
};

export const useJobStore = create<JobState>((set, get) => ({
  jobs: [],
  totalCount: 0,
  currentPage: 1,
  filters: defaultFilters,
  isLoading: false,
  error: null,

  fetchJobs: async (filterOverrides, page = 1) => {
    const merged = { ...get().filters, ...filterOverrides };

    set({ isLoading: true, error: null });
    try {
      const params: Record<string, unknown> = {
        page,
        limit: 20,
      };
      if (merged.jobType) params.jobType = merged.jobType;
      if (merged.remote)  params.remote  = 'true';

      const res = await api.get<{
        data: JobWithScore[];
        meta: { total: number; page: number };
      }>('/jobs', { params });

      set({
        jobs: res.data.data,
        // On page 1 the server knows the full pool size (all sources contributed).
        // On page 2+ only Adzuna contributes, so preserve the page-1 total.
        totalCount: page === 1 ? (res.data.meta?.total ?? 0) : get().totalCount,
        currentPage: page,
        filters: merged,
      });
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Failed to fetch jobs';
      set({ error: message });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchMatchedJobs: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get<{ data: JobWithScore[] }>('/jobs/matched');
      set({ jobs: res.data.data, totalCount: res.data.data.length });
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Failed to fetch matched jobs';
      set({ error: message });
    } finally {
      set({ isLoading: false });
    }
  },

  setFilter: (key, value) =>
    set((state) => ({ filters: { ...state.filters, [key]: value } })),

  // Resets filter values only — callers decide whether/how to re-fetch
  clearFilters: () => set({ filters: defaultFilters }),

  reset: () =>
    set({ jobs: [], totalCount: 0, currentPage: 1, filters: defaultFilters, error: null }),
}));
