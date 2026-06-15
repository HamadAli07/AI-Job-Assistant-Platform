import type { JobType, JobSource } from '../../models/Job.model';

/**
 * The canonical, source-agnostic job shape that every adapter must return.
 * `cache.service.upsertJobs` writes these directly into the `jobs` collection.
 */
export interface NormalizedJob {
  sourceJobId: string;
  source:      JobSource;
  title:       string;
  company?:    string;
  location?:   string;
  country?:    string;
  description:       string;
  descriptionTokens: string[];
  salary: {
    min?:      number;
    max?:      number;
    currency:  string;
    period?:   'annual' | 'monthly' | 'daily' | 'hourly';
  };
  jobType:      JobType;
  category?:    string;
  tags:         string[];
  remoteAllowed: boolean;
  redirectUrl:   string;
  postedAt?:     Date;
}

/** Parameters every adapter receives on a search request. */
export interface AdapterSearchParams {
  q:        string;   // profile-derived desiredRole, never user-typed keyword
  country:  string;
  page:     number;
  limit:    number;
  jobType?: string;
}

/** Contract every job-source adapter must satisfy. */
export interface JobSourceAdapter {
  readonly name: JobSource;
  /** Returns false when required credentials are missing — adapter is skipped silently. */
  isEnabled(): boolean;
  fetchJobs(params: AdapterSearchParams): Promise<NormalizedJob[]>;
}
