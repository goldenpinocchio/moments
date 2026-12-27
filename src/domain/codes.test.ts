import { expect, test } from 'vitest';
import { redeemCode } from './codes';
import { createInitialState, hydrateLegacyState } from './moments';
import { accountReveals } from './rewards';
import { earned } from './companions';
import { currentBanner } from './banners';

test('invalid and unfinished rewards leave progress untouched', () => {
  const s = createInitialState();
  expect(redeemCode(s, 'bad', []).next).toBeUndefined();
  expect(redeemCode(s, 'try', [{code:'TRY',ids:['cloud','missing']}]).next).toBeUndefined();
  expect(earned(s)).toEqual(['lily']);
});
test('a code grants a persistent companion and banner only once', () => {
  const s = createInitialState();
  const offers = [{code:'TEST',ids:['cloud']}];
  const next = redeemCode(s, ' test ', offers).next!;
  const saved = hydrateLegacyState(JSON.parse(JSON.stringify(next)));
  expect(currentBanner('cloud', earned(saved)).id).toBe('cloud');
  expect(redeemCode(saved, 'TEST', offers).next).toBeUndefined();
  expect(accountReveals(s,next).receipt?.stages.map(a=>a.kind)).toEqual(['friend','collection']);
});

test('Stay Hi reveals the hidden portrait and matching banner exactly once', () => {
  const s = createInitialState();
  expect(currentBanner('hi5fan', earned(s)).id).toBe('lily');
  const next = redeemCode(s, 'Stay Hi').next!;
  expect(accountReveals(s, next).receipt?.stages).toEqual([
    { kind: 'friend', id: 'hi5fan' },
    { kind: 'collection', id: 'hi5fan', duos: [] },
  ]);
  const saved = hydrateLegacyState(JSON.parse(JSON.stringify(next)));
  expect(currentBanner('hi5fan', earned(saved)).name).toBe('Stay Hi');
  expect(saved.achievements.filter(a => a.id === 'companion-hi5fan')).toHaveLength(1);
  expect(redeemCode(saved, ' stay hi ').next).toBeUndefined();
});

test('beans unlocks one hidden finish chime badge across reloads', () => {
  const s = createInitialState();
  const next = redeemCode(s, ' bEaNs ').next!;
  const saved = hydrateLegacyState(JSON.parse(JSON.stringify(next)));
  expect(saved.achievements.filter(a => a.id === 'fart-chime')).toHaveLength(1);
  expect(redeemCode(saved, 'beans').next).toBeUndefined();
  expect(saved.xp).toBe(s.xp);
  expect(earned(saved)).toEqual(earned(s));
});

test('70K survives reload without a badge, extra screen or duplicate reward', () => {
  const s = createInitialState();
  const next = redeemCode(s, ' 70k ').next!;
  expect(next).toEqual({ ...s, unlocked70K: true });
  const saved = hydrateLegacyState(JSON.parse(JSON.stringify(next)));
  expect(saved.unlocked70K).toBe(true);
  expect(redeemCode(saved, '70K').next).toBeUndefined();
});

test('Stay High and Stay Hi share one companion unlock', () => {
  const s = redeemCode(createInitialState(), 'stay high').next!;
  expect(earned(s)).toContain('hi5fan');
  expect(redeemCode(s, 'stay hi').next).toBeUndefined();
});
