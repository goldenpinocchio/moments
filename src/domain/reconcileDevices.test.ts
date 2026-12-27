import { expect, test } from 'vitest';
import { createInitialState, recordTakeAMoment, startMeditation, finishMeditation } from './moments';
import { stampChanges, reconcileDevices } from './reconcileDevices';

test('independent companion, banner and preference edits survive in both directions', () => {
  const base = { ...createInitialState(), preferences: { sound: true, appearance: 'light' } };
  const desktop = stampChanges(
    base,
    { ...base, companion: 'cloud', preferences: { ...base.preferences, sound: false } },
    50,
  );
  const mobile = stampChanges(
    base,
    { ...base, bannerId: 'sol', preferences: { ...base.preferences, appearance: 'dark' } },
    80,
  );
  for (const state of [reconcileDevices(desktop, mobile), reconcileDevices(mobile, desktop)]) {
    expect(state).toMatchObject({
      companion: 'cloud',
      bannerId: 'sol',
      preferences: { sound: false, appearance: 'dark' },
    });
  }
  const later = stampChanges(desktop, { ...desktop, bannerId: 'bloom' }, 100);
  expect(reconcileDevices(mobile, later).bannerId).toBe('bloom');
  expect(reconcileDevices(later, mobile).bannerId).toBe('bloom');
});

test('across retries a completed meditation beats an active copy and a practice replaces a freeze', () => {
  const local = createInitialState();
  local.companion = 'cloud';
  const m = startMeditation(local, 'countdown', 1);
  m.startedAt = new Date(Date.now() - 61000).toISOString();
  const remote = JSON.parse(JSON.stringify(local));
  finishMeditation(local, m.id);
  const day = local.streakDates[0];
  remote.frozenDates = [day];
  remote.streakFreezeInventory = 0;
  const once = reconcileDevices(remote, local);
  const twice = reconcileDevices(once, local);
  expect(twice.activeSessionId).toBeUndefined();
  expect(twice.meditationSessions).toHaveLength(1);
  expect(twice.lifetimeStats.meditationMinutes).toBe(1);
  expect(twice.frozenDates).toEqual([]);
  expect(twice.currentStreak).toBe(1);
  expect(twice.streakCompanions[day]).toBe('cloud');
  expect(twice.streakFreezeInventory).toBe(1);
});

test('legacy pending saves retain the most recent practiced theme and earlier daily face', () => {
  const a = createInitialState(),
    b = createInitialState();
  a.companion = 'cloud';
  b.companion = 'hi5fan';
  b.bannerId = 'bloom';
  recordTakeAMoment(a, 'a');
  recordTakeAMoment(b, 'b');
  a.activityRecords[0].completedAt = new Date(Date.now() - 10000).toISOString();
  const s = reconcileDevices(a, b);
  expect(s).toMatchObject({ companion: 'hi5fan', bannerId: 'bloom', currentStreak: 1 });
  expect(s.streakCompanions[s.streakDates[0]]).toBe('cloud');
  expect(s.streakDates).toHaveLength(1);
});
