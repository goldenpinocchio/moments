import { expect, test, vi } from 'vitest';
import { catalog, reconcile, cooldown } from './achievements';
import { createInitialState, recordBreathAttempt, startMeditation, finishMeditation } from './moments';
import { rules } from './companions';
import awards from './awards.json';
import badges from '../../assets/badges/badges.json';
test('one image per badge including secret badges', () => {
  expect(new Set(catalog.map((a) => a.id)).size).toBe(Object.keys(rules).length + awards.length);
  expect(catalog.filter((a) => a.hidden)).toHaveLength(awards.filter(a => a.hidden).length + Object.values(rules).filter(r => String(r[2]) === "code").length);
  const illustrated = catalog.filter((a) => !a.id.startsWith('companion-') && a.id !== 'complete-companion-collection');
  for (const a of illustrated) expect(Object.hasOwn(badges, a.id)).toBe(true);
});
test('five-minute and session rewards are idempotent and leave cooldowns intact', () => {
  const s = createInitialState();
  for (let i = 0; i < 3; i++) {
    const session = startMeditation(s, 'countdown', 5);
    session.startedAt = new Date(Date.now() - 301000).toISOString();
    finishMeditation(s, session.id);
  }
  const before = { ...s.rewardCooldowns };
  reconcile(s);
  for (const id of ['first-steps', 'five-for-me']) expect(s.achievements.map((x) => x.id)).toContain(id);
  const xp = s.xp;
  reconcile(s);
  expect(s.xp).toBe(xp);
  expect(s.rewardCooldowns).toEqual(before);
  expect(s.xpEvents.filter((e) => e.sourceId === 'five-for-me')).toHaveLength(1);
});
test('separate activity timer labels round up, expire and never show seconds', () => {
  const last = new Date(0).toISOString();
  expect(cooldown(last, 1)).toBe('XP ready in 3h 00m');
  expect(cooldown(last, 10799999)).toBe('XP ready in 0h 01m');
  expect(cooldown(last, 10800000)).toBe('');
});
test('hidden mode badges trigger once and nickname changes accumulate', () => {
  const s = createInitialState();
  s.usedDark = true;
  s.restoredLight = true;
  s.nicknameChanges = 3;
  reconcile(s);
  reconcile(s);
  expect(s.xp).toBe(331);
  expect(s.level).toBe(1);
});
test('collector excludes itself and ignores unrelated legacy achievements', () => {
  const s = createInitialState();
  s.achievements = awards.slice(0, 21).map((a) => ({ ...a, unlockedAt: '' }));
  s.achievements.push({ id: 'legacy', title: 'Legacy', unlockedAt: '' });
  reconcile(s);
  expect(s.achievements.some((a) => a.id === 'the-collector')).toBe(false);
  s.nicknameUpdated = true;
  reconcile(s);
  expect(s.achievements.some((a) => a.id === 'the-collector')).toBe(true);
});

test('the companion collection unlocks once after the final companion is earned', () => {
  const state = createInitialState();
  const existing = Object.keys(rules).filter((id) => id !== 'wisp');
  state.achievements = existing.map((id) => ({ id: 'companion-' + id, title: id, unlockedAt: '' }));
  reconcile(state);
  expect(state.achievements.some((a) => a.id === 'complete-companion-collection')).toBe(false);
  state.achievements.push({ id: 'referral-confirmed', title: 'Referral', unlockedAt: '' });
  reconcile(state);
  reconcile(state);
  expect(state.achievements.find((a) => a.id === 'companion-wisp')?.title).toBe('Wisp');
  expect(state.achievements.filter((a) => a.id === 'complete-companion-collection')).toHaveLength(1);
  expect(state.xpEvents.filter((event) => event.sourceId === 'complete-companion-collection')).toHaveLength(1);
});
