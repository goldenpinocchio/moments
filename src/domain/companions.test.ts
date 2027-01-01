import { afterEach, expect, test, vi } from 'vitest';
import {
  createInitialState,
  recordBreathAttempt,
  startMeditation,
  finishMeditation,
  hydrateLegacyState,
} from './moments';
import { earned, unlock } from './companions';
import { getLevelThreshold } from './progression';

afterEach(() => {
  vi.useRealTimers();
});
test('new profile, nickname, referral and saved achievements', () => {
  const s = createInitialState();
  expect(unlock(s)).toEqual(['lily']);
  s.userName = 'Sky';
  expect(unlock(s)).toEqual(['cloud']);
  s.userName = 'Guest';
  expect(earned(hydrateLegacyState(s))).toEqual(['lily', 'cloud']);
  s.achievements.push({ id: 'referral-confirmed', title: 'Referral', unlockedAt: new Date().toISOString() });
  expect(unlock(s)).toEqual(['wisp']);
});
test.each([
  [5, 'sprout'],
  [10, 'mochi'],
  [20, 'fern'],
  [25,'bloom'],
  [30, 'dew'],
  [40, 'taro'],
  [50, 'piko'],
] as const)('level %i unlocks %s', (level, id) => {
  const s = createInitialState();
  s.xp = getLevelThreshold(level) - 1;
  expect(earned(s)).not.toContain(id);
  s.xp++;
  expect(earned(s)).toContain(id);
});
test('short session stays unearned after reload; validated evening sessions count in cooldown', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-02T01:00:00Z'));
  const s = createInitialState();
  s.timeZone = 'America/New_York';
  finishMeditation(s, startMeditation(s, 'countdown', 5).id);
  expect(earned(hydrateLegacyState(JSON.parse(JSON.stringify(s))))).toEqual(['lily']);
  for (let i = 1; i <= 60; i++) {
    vi.advanceTimersByTime(86400000-61000);
    const session = startMeditation(s, 'countup');
    vi.advanceTimersByTime(61000);
    finishMeditation(s, session.id);
    expect(earned(s)).not.toContain('sol');
    expect(earned(s).includes('pebble')).toBe(i >= 60);
    expect(earned(s).includes('luna')).toBe(i >= 15);
  }
  s.timeZone = 'America/Los_Angeles';
  expect(earned(s)).not.toContain('luna');
});
test('ten complete breaths regardless of XP cooldown', () => {
  const s = createInitialState();
  for (let i = 1; i <= 10; i++) {
    recordBreathAttempt(s);
    expect(earned(s).includes('ripple')).toBe(i === 10);
  }
});
test('a gap breaks a streak and earned streak rewards persist', () => {
  vi.useFakeTimers();
  const s = createInitialState();
  s.timeZone = 'UTC';
  for (let day = 0; day < 121; day++) {
    vi.setSystemTime(new Date(Date.UTC(2026, 0, day === 0 ? -2 : day)));
    const m = startMeditation(s, 'countdown', 1);
    vi.advanceTimersByTime(60000);
    finishMeditation(s, m.id);
    unlock(s);
    expect(earned(s).includes('ember')).toBe(s.longestStreak>=30);
    expect(earned(s).includes('bloom')).toBe(s.xp>=getLevelThreshold(25));
  }
  vi.advanceTimersByTime(3 * 86400000);
  recordBreathAttempt(s);
  expect(s.currentStreak).toBe(121);
  vi.advanceTimersByTime(5 * 86400000);
  recordBreathAttempt(s);
  expect(s.currentStreak).toBe(1);
  expect(earned(s)).toContain('ember');
});
