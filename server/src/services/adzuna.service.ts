/**
 * @deprecated
 * This file is kept for backward compatibility only.
 * All Adzuna logic has moved to `services/adapters/adzuna.adapter.ts`.
 * Import from there or from `services/adapters/index.ts` instead.
 */
export { adzunaAdapter as default } from './adapters/adzuna.adapter';
export type { NormalizedJob as AdzunaJobResult } from './adapters/JobSourceAdapter';
