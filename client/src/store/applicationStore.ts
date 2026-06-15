import { create } from 'zustand';
import { api } from '@/lib/api';
import { capture } from '@/lib/posthog';
import { Application, ApplicationStage } from '@/types';

type StageMap = Record<ApplicationStage, Application[]>;

interface ApplicationState {
  applications: StageMap;
  isLoading: boolean;
  error: string | null;

  fetchApplications: () => Promise<void>;
  saveJob: (jobId: string) => Promise<void>;
  moveStage: (applicationId: string, newStage: ApplicationStage, note?: string) => Promise<void>;
  deleteApplication: (applicationId: string) => Promise<void>;
  updateNotes: (applicationId: string, notes: string, interviewDate?: string) => Promise<void>;
}

const emptyStageMap = (): StageMap => ({
  saved: [],
  applied: [],
  interview: [],
  offered: [],
  rejected: [],
});

function groupByStage(applications: Application[]): StageMap {
  const map = emptyStageMap();
  for (const app of applications) {
    map[app.stage].push(app);
  }
  return map;
}

export const useApplicationStore = create<ApplicationState>((set, get) => ({
  applications: emptyStageMap(),
  isLoading: false,
  error: null,

  fetchApplications: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get<{ data: Application[] }>('/applications');
      set({ applications: groupByStage(res.data.data) });
    } catch {
      set({ error: 'Failed to load applications' });
    } finally {
      set({ isLoading: false });
    }
  },

  saveJob: async (jobId) => {
    const res = await api.post<{ data: Application }>('/applications', { jobId });
    const app = res.data.data;
    set((state) => ({
      applications: {
        ...state.applications,
        saved: [...state.applications.saved, app],
      },
    }));
    capture('job_saved', {
      job_id:      app.jobSnapshot?.sourceJobId ?? jobId,
      job_title:   app.jobSnapshot?.title,
      company:     app.jobSnapshot?.company,
      source:      app.jobSnapshot?.source,
      match_score: app.matchScore,
    });
  },

  moveStage: async (applicationId, newStage, note) => {
    // Optimistic update
    const prev = get().applications;
    const allApps = Object.values(prev).flat();
    const app = allApps.find((a) => a._id === applicationId);
    if (!app) return;

    const oldStage = app.stage;
    const updated = { ...app, stage: newStage };

    set((state) => ({
      applications: {
        ...state.applications,
        [oldStage]: state.applications[oldStage].filter((a) => a._id !== applicationId),
        [newStage]: [...state.applications[newStage], updated],
      },
    }));

    try {
      await api.patch(`/applications/${applicationId}/stage`, { stage: newStage, note });
      capture('application_stage_changed', {
        application_id: applicationId,
        from_stage:     oldStage,
        to_stage:       newStage,
        job_title:      app.jobSnapshot?.title,
        company:        app.jobSnapshot?.company,
        has_note:       !!note,
      });
    } catch {
      // Rollback on error
      set((state) => ({
        applications: {
          ...state.applications,
          [newStage]: state.applications[newStage].filter((a) => a._id !== applicationId),
          [oldStage]: [...state.applications[oldStage], app],
        },
      }));
      throw new Error('Failed to update application stage');
    }
  },

  deleteApplication: async (applicationId) => {
    const allApps = Object.values(get().applications).flat();
    const app = allApps.find((a) => a._id === applicationId);
    if (!app) return;

    await api.delete(`/applications/${applicationId}`);
    set((state) => ({
      applications: {
        ...state.applications,
        [app.stage]: state.applications[app.stage].filter((a) => a._id !== applicationId),
      },
    }));
  },

  updateNotes: async (applicationId, notes, interviewDate) => {
    const res = await api.patch<{ data: Application }>(
      `/applications/${applicationId}/notes`,
      { notes, interviewDate },
    );
    const updated = res.data.data;
    set((state) => ({
      applications: {
        ...state.applications,
        [updated.stage]: state.applications[updated.stage].map((a) =>
          a._id === applicationId ? updated : a,
        ),
      },
    }));
  },
}));
