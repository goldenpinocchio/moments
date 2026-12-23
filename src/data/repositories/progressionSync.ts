import type { MomentsState } from '../../domain/types';

export type ProgressionActivitySyncPayload = {
  activityType: 'take_a_moment' | 'meditation';
  sourceId: string;
  validatedDurationMinutes: number | null;
};

export function buildProgressionActivitySyncPayloads(state: MomentsState): ProgressionActivitySyncPayload[] {
  return state.activityRecords.map((record) => ({
    activityType: record.activityType,
    sourceId: record.sourceId,
    validatedDurationMinutes: record.validatedDurationMinutes ?? null,
  }));
}
