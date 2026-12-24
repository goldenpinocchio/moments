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
