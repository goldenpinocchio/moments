import { afterEach, beforeEach, expect, test, vi } from 'vitest';

// Reward receipts below assume ordinary daytime practice, not a time-of-day badge.
// Pin local mid-morning so CI's timezone and the wall clock cannot change the assertions.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 23, 10, 0, 0));
});
afterEach(() => {
  vi.useRealTimers();
});
import { createInitialState, hydrateLegacyState, startMeditation } from './moments';
import { reconcile } from './achievements';
import { accountReveals, advance, equip, finishPractice, baseline } from './rewards';
import { banners, canUse, currentBanner } from './banners';
import { earned } from './companions';
import { getLevelThreshold } from './progression';

function session() {
  const s = createInitialState();
  reconcile(s);
  s.sessionStart = baseline(s);
  const m = startMeditation(s, 'countdown', 1);
  m.startedAt = new Date(Date.now() - 61000).toISOString();
  return s;
}
test('26 independent banners, both partners needed in every duo', () => {
  expect(new Set(banners.map((b) => b.id)).size).toBe(26);
  const duos = banners.filter((b) => b.cast.length === 2);
  expect(duos).toHaveLength(10);
  for (const b of duos) {
    expect(canUse(b, [b.cast[0]])).toBe(false);
    expect(canUse(b, [b.cast[1]])).toBe(false);
    expect(currentBanner(b.id, [...b.cast].reverse())).toBe(b);
  }
  expect(currentBanner('celestial', ['lily', 'cloud']).id).toBe('lily');
});
test('a level and a reveal survive refresh, with no additional practice awards', () => {
  const s = session();
  s.xp = getLevelThreshold(5) - 1;
  s.sessionStart = baseline(s);
  const done = finishPractice(s, false);
  expect(done.receipt?.stages.map((a) => (a.kind === 'friend' ? a.id : a.kind))).toEqual([
    'complete',
    'streak',
    'level',
    'sprout',
    'collection',
    'badges',
  ]);
  let next = hydrateLegacyState(JSON.parse(JSON.stringify(done)));
  expect(finishPractice(next, false)).toBe(next);
  const before = next.xp;
  while (next.receipt) {
    const i = next.receipt.index;
    next = advance(next, i);
    expect(advance(next, i)).toBe(next);
  }
  expect(next.xp).toBe(before);
  expect(next.activityRecords.length).toBe(1);
  expect(next.totalMinutes).toBe(1);
  expect(next.companion).toBeUndefined();
  expect(finishPractice(next, false)).toBe(next);
});
test('the server may have recorded the active session before a refresh', () => {
  const s = session();
  const done = finishPractice(s, false);
  const reloaded = {
    ...done,
    receipt: undefined,
    activeSessionId: s.activeSessionId,
    meditationSessions: s.meditationSessions,
  };
  const retry = finishPractice(reloaded, false);
  expect(retry.xp).toBe(done.xp);
  expect(retry.lifetimeStats).toEqual(done.lifetimeStats);
  expect(retry.activityRecords).toHaveLength(1);
});
test('equip now preserves banner, includes first equip badge exactly once', () => {
  const start = session();
  start.bannerId = 'lily';
  start.nicknameUpdated=true;
  const done = finishPractice(start, false);
  const reveal = advance(advance(done, 0), 1);
  const equipped = advance(reveal, 2, true);
  expect(equipped.companion).toBe('cloud');
  expect(equipped.bannerId).toBe('lily');
  expect(equipped.receipt?.stages[3]).toMatchObject({kind: 'collection', id: 'cloud'});
  expect(equipped.receipt?.stages[4].kind).toBe('badges');
  expect(advance(equipped, 3).xp).toBe(equipped.xp);
  expect(equip(equipped, 'cloud').xp).toBe(done.xp + 77);
  expect(equip(equipped, 'piko')).toBe(equipped);
});
test('equip now applies the unlocked banner without changing the companion or XP', () => {
  const start = session();
  start.bannerId = 'lily';
  start.nicknameUpdated=true;
  start.companion = 'lily';
  const done = finishPractice(start, false);
  const collection = advance(advance(advance(done, 0), 1), 2);
  expect(collection.receipt?.stages[3]).toMatchObject({ kind: 'collection', id: 'cloud' });
  expect(advance(collection, 3).bannerId).toBe('lily');

  const equipped = advance(collection, 3, true);
  const reopened = hydrateLegacyState(JSON.parse(JSON.stringify(equipped)));
  expect(currentBanner(reopened.bannerId, earned(reopened)).id).toBe('cloud');
  expect(reopened.companion).toBe('lily');
  expect(reopened.xp).toBe(done.xp);
  expect(advance(equipped, 3, true)).toBe(equipped);

  const locked = { ...collection, nicknameUpdated:false, achievements: start.achievements, lifetimeStats: start.lifetimeStats };
  expect(advance(locked, 3, true).bannerId).toBe('lily');
});
test('ordinary activity on cooldown skips irrelevant rewards', () => {
  const s = session();
  s.streakDates = ['2026-12-23'];
  s.lifetimeStats.meditationSessions = 1;
  s.achievements.push({id:'a-minute-for-me',title:'A Minute for Me',unlockedAt:''});
  reconcile(s);
  s.sessionStart = baseline(s);
  s.rewardCooldowns.meditationLastAwardedAt = new Date().toISOString();
  const done = finishPractice(s, false);
  expect(done.receipt?.stages).toEqual([{ kind: 'complete' }]);
  expect(done.xp).toBe(s.xp);
});
test('first guest boot has only Lily, Peaceful Pond and first badge XP', () => {
  const s = createInitialState();
  reconcile(s);
  expect(earned(s)).toEqual(['lily']);
  expect(banners.filter((b) => canUse(b, earned(s))).map((b) => b.name)).toEqual(['Peaceful Pond']);
  expect([s.xp, s.level, s.totalMinutes, s.currentStreak]).toEqual([55, 1, 0, 0]);
  expect(s.welcomed).toBeFalsy();
  expect(s.receipt).toBeUndefined();
});
test('first gallery equip reveals the badge once and keeps the selected cover', () => {
  const s = createInitialState();
  s.userName = 'Sky';
  reconcile(s);
  s.bannerId = 'lily';
  const next = accountReveals(s, equip(s, 'cloud'), true);
  expect(next.receipt?.stages).toEqual([{ kind: 'badges', ids: ['a-familiar-face'], bonus: 77 }]);
  const done = advance(hydrateLegacyState(JSON.parse(JSON.stringify(next))), 0);
  expect(done.companion).toBe('cloud');
  expect(done.bannerId).toBe('lily');
  expect(done.xp).toBe(132);
  expect(accountReveals(done, equip(done, 'lily'), true).receipt).toBeUndefined();
});

test('only the first practice each day celebrates a streak, including across a freeze', () => {
  const first = finishPractice(createInitialState(), true);
  expect(first.receipt?.stages[1]).toEqual({ kind: 'streak', day: '2026-12-23', count: 1 });
  const again = finishPractice({ ...first, receipt: undefined }, true);
  expect(again.receipt?.stages.some(stage => stage.kind === 'streak')).toBe(false);
  vi.advanceTimersByTime(2 * 86400000);
  const continued = finishPractice({ ...again, receipt: undefined }, true);
  expect(continued.receipt?.stages[1]).toEqual({ kind: 'streak', day: '2026-12-25', count: 2 });
  vi.advanceTimersByTime(5 * 86400000);
  const restarted = finishPractice({ ...continued, receipt: undefined }, true);
  expect(restarted.receipt?.stages[1]).toMatchObject({ kind: 'streak', count: 1 });
});

test('an early end does not earn a streak celebration', () => {
  const s = session();
  s.meditationSessions[0].startedAt = new Date().toISOString();
  expect(finishPractice(s, false).receipt?.stages).toEqual([{ kind: 'complete' }]);
});
