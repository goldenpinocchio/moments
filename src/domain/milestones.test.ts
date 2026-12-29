import { expect, test } from 'vitest';
import { createInitialState, hydrateLegacyState } from './moments';
import { milestoneReached, selectMilestone } from './milestones';
import { getLevelThreshold } from './progression';

function profile(sessions: number, breaths: number, level = 5) {
  const state = createInitialState();
  state.xp = getLevelThreshold(level);
  state.lifetimeStats.meditationSessions = sessions;
  state.lifetimeStats.checkIns = breaths;
  return state;
}

test('a guest gets a reachable companion without modifying progress', () => {
  const state = createInitialState();
  const before = JSON.stringify(state);
  expect(selectMilestone(state).id).toBe('companion:sol');
  expect(JSON.stringify(state)).toBe(before);
});

test('the level unlocking Fern has a single XP goal', () => {
  const state = profile(8, 92, 7);
  state.xp = getLevelThreshold(8) - 34;
  const goal = selectMilestone(state);
  expect(goal).toMatchObject({ id: 'companion:fern', detail: '34 XP to Level 8' });
  state.xp += 34;
  expect(milestoneReached(goal, state)).toBe(true);
  expect(selectMilestone(state, goal.id).id).toBe('sessions:10');
});

test('a restored active goal stays until complete, then advances', () => {
  const state = profile(8, 92);
  state.activeMilestoneId = 'breaths:100';
  const goal = selectMilestone(hydrateLegacyState(state));
  expect(goal).toMatchObject({ id: 'breaths:100', percent: 92 });
  state.lifetimeStats.checkIns = 100;
  expect(milestoneReached(goal, state)).toBe(true);
  expect(selectMilestone(state).id).toBe('sessions:10');
});

test('an existing grant, stale ID or referral skips the companion', () => {
  const state = profile(48, 4);
  state.activeMilestoneId = 'companion:hi5fan';
  expect(selectMilestone(state).id).toBe('companion:wisp');
  state.achievements = ['referral-confirmed', 'companion-ripple'].map(id => ({
    id, title: id, unlockedAt: new Date().toISOString(),
  }));
  expect(selectMilestone(state).id).toBe('sessions:50');
});

test('level fallback and post-cap targets always have remaining progress', () => {
  expect(selectMilestone(profile(12, 101)).id).toBe('level:6');
  expect(selectMilestone(profile(1000, 1000, 99)).id).toBe('sessions:1005');
});
