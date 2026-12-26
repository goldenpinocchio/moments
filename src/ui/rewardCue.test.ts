import { expect, test } from 'vitest';
import type { Stage } from '../domain/rewards';
import { rewardCue } from './rewardCue';

test('streak and level screens leave the first companion and banner pair in order', () => {
  const stages: Stage[] = [
    { kind: 'complete' },
    { kind: 'streak', day: '2026-12-26', count: 2 },
    { kind: 'level', before: 1, after: 2, xp: 250 },
    { kind: 'friend', id: 'sol' },
    { kind: 'collection', id: 'sol', duos: [] },
    { kind: 'friend', id: 'sprout' },
    { kind: 'collection', id: 'sprout', duos: [] },
    { kind: 'badges', ids: ['a-familiar-face'], bonus: 22 },
  ];
  expect(stages.map((_, index) => rewardCue({ stages, index })).slice(1)).toEqual([
    'streak', 'unlock', 'unlock', 'unlock2', 'unlock', 'unlock2', 'unlock',
  ]);
  const profile = stages.slice(3);
  expect(rewardCue({ stages: profile, index: 0 })).toBe('unlock');
  expect(rewardCue({ stages: profile, index: 1 })).toBe('unlock2');
});
