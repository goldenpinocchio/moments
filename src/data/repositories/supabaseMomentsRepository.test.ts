import { describe, expect, test } from 'vitest';
import { buildProgressionActivitySyncPayloads } from './progressionSync';
import { createInitialState } from '../../domain/moments';

function stateWithActivityRecords() {
  const state = createInitialState();
  state.activityRecords = [
    {
      id: 'evt_1',
      activityType: 'take_a_moment',
      rewardCategory: 'check_in',
      sourceId: 'checkin-1',
      completedAt: '2026-09-02T12:00:00.000Z',
      xpAwarded: 55,
      momentsAwarded: 7,
      rewardEligible: true,
      cooldownUntil: '2026-09-02T15:00:00.000Z',
    },
    {
      id: 'evt_2',
      activityType: 'meditation',
      rewardCategory: 'meditation',
      sourceId: 'med-1',
      completedAt: '2026-09-02T13:00:00.000Z',
      validatedDurationMinutes: 5,
      xpAwarded: 333,
      momentsAwarded: 7,
      rewardEligible: true,
      cooldownUntil: '2026-09-02T16:00:00.000Z',
    },
  ];
  return state;
}

describe('buildProgressionActivitySyncPayloads', () => {
  test('only sends trusted activity inputs to the RPC path', () => {
    const payloads = buildProgressionActivitySyncPayloads(stateWithActivityRecords());

    expect(payloads).toEqual([
      {
        activityType: 'take_a_moment',
        sourceId: 'checkin-1',
        validatedDurationMinutes: null,
      },
      {
        activityType: 'meditation',
        sourceId: 'med-1',
        validatedDurationMinutes: 5,
      },
    ]);

    for (const payload of payloads) {
      expect(payload).not.toHaveProperty('xpAwarded');
      expect(payload).not.toHaveProperty('momentsAwarded');
      expect(payload).not.toHaveProperty('rewardEligible');
      expect(payload).not.toHaveProperty('cooldownUntil');
    }
  });
});
