import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createInitialState, finishMeditation, hydrateLegacyState, recordTakeAMoment, startMeditation } from './moments';
import { awardXp } from './rewardPipeline';
import { getDisplayLevelThreshold } from './progression';
import type { MomentsState } from './types';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-27T12:00Z')); // Sunday
});
afterEach(() => vi.useRealTimers());

function profile() {
  const s = createInitialState();
  s.timeZone = 'UTC';
  return s;
}

// Keep XP on cooldown to isolate the two meditation milestones.
function meditate(s: MomentsState, seconds = 61) {
  const session = startMeditation(s, 'countup');
  s.rewardCooldowns.meditationLastAwardedAt = session.startedAt;
  vi.advanceTimersByTime(seconds * 1000);
  finishMeditation(s, session.id);
  return session.id;
}

test('every fifth valid meditation counts, including offline cooldown sessions, once per source', () => {
  const s = profile();
  meditate(s, 59);
  for (let i=0; i<4; i++) meditate(s);
  expect(s.streakFreezeInventory).toBe(1);
  const id = meditate(s);
  const restored = hydrateLegacyState(JSON.parse(JSON.stringify(s)));
  finishMeditation(restored, id);
  expect(restored.streakFreezeInventory).toBe(2);
  for (let i=0; i<5; i++) meditate(restored);
  expect(restored.freezeGrants).toBe(3);
  expect(restored.xp).toBe(0);
});

test('distinct local days use Sunday weeks across a year boundary and exclude guided breaths', () => {
  const s = profile();
  s.timeZone = 'America/Los_Angeles';
  vi.setSystemTime(new Date('2026-12-27T07:30Z')); // Saturday locally
  meditate(s);
  vi.setSystemTime(new Date('2026-12-27T08:01Z'));
  meditate(s);
  vi.advanceTimersByTime(86400000);
  meditate(s);
  expect(s.freezeGrants).toBe(1);
  vi.advanceTimersByTime(86400000);
  recordTakeAMoment(s);
  expect(s.freezeGrants).toBe(1);
  meditate(s);
  expect(s.freezeGrants).toBe(2);
  vi.advanceTimersByTime(86400000);
  meditate(s); // fifth session only
  vi.advanceTimersByTime(86400000);
  meditate(s);
  expect(s.freezeGrants).toBe(3);
});

test.each([1,2,3])('two simultaneous milestones with %i already held only fill free slots', inventory => {
  const s = profile();
  s.freezeGrants = s.streakFreezeInventory = inventory;
  for (let i=0; i<2; i++) {
    meditate(s);
    meditate(s);
    vi.advanceTimersByTime(86400000);
  }
  meditate(s);
  expect(s.freezeGrants).toBe(3);
  expect(s.streakFreezeInventory).toBe(3);
  vi.advanceTimersByTime(2*86400000);
  const restored = hydrateLegacyState(s);
  meditate(restored);
  expect(restored.streakFreezeInventory).toBe(2);
  expect(restored.freezeGrants).toBe(3);
});

test('level-up grants stop at three without banking or re-granting on load', () => {
  const s = profile();
  awardXp(s, {type:'achievement',sourceId:'level',note:'level',amount:getDisplayLevelThreshold(2)+1});
  expect(s.freezeGrants).toBe(2);
  awardXp(s, {type:'achievement',sourceId:'more',note:'more',amount:getDisplayLevelThreshold(7)});
  expect(hydrateLegacyState(s).freezeGrants).toBe(3);
});

test('third-day reward renews next week and includes days on both sides of New Year', () => {
  const s = profile();
  vi.setSystemTime(new Date('2026-12-30T12:00Z'));
  for (let i=0; i<3; i++) {
    meditate(s);
    vi.advanceTimersByTime(86400000);
  }
  expect(s.freezeGrants).toBe(2);
  vi.advanceTimersByTime(86400000); // Sunday, Saturday protected by one freeze
  for (let i=0; i<3; i++) {
    meditate(s);
    vi.advanceTimersByTime(86400000);
  }
  expect(s.freezeGrants).toBe(4);
  expect(s.streakFreezeInventory).toBe(3);
});
