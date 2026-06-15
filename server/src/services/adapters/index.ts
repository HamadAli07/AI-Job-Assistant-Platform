import { adzunaAdapter }   from './adzuna.adapter';
import { remotiveAdapter }  from './remotive.adapter';
import { theMuseAdapter }   from './themuse.adapter';
import { arbeitnowAdapter } from './arbeitnow.adapter';
import type { JobSourceAdapter } from './JobSourceAdapter';

/** Ordered list of all adapters — order affects result ordering before scoring. */
const ALL_ADAPTERS: JobSourceAdapter[] = [
  adzunaAdapter,
  remotiveAdapter,
  theMuseAdapter,
  arbeitnowAdapter,
];

/**
 * Returns adapters whose `isEnabled()` check passes.
 * Adzuna requires env keys; the free sources are always enabled.
 */
export function getEnabledAdapters(): JobSourceAdapter[] {
  return ALL_ADAPTERS.filter((a) => a.isEnabled());
}

// Named exports for direct use / testing
export { adzunaAdapter, remotiveAdapter, theMuseAdapter, arbeitnowAdapter };
export type { JobSourceAdapter, NormalizedJob, AdapterSearchParams } from './JobSourceAdapter';
