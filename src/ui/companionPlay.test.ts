import { afterEach, expect, test, vi } from 'vitest';
import { chooseTap, personalities, playController } from './companionPlay';

const lily = personalities.lily!;
afterEach(() => { vi.useRealTimers(); });

test('single tap boundaries and no consecutive repeats', () => {
  expect(chooseTap(lily, undefined, .049)).toBe(lily.rare);
  for (const [i,n] of [0,.4,.75].entries()) expect(chooseTap(lily, undefined, .05, n)).toBe(lily.taps[i]);
  for (const last of [...lily.taps,lily.rare])
    for (const n of [0,.2,.5,.99]) expect(chooseTap(lily,last,n,n)).not.toBe(last);
});

test('double tap cancels single, rapid taps cannot pile up, and holds release cleanly', () => {
  vi.useFakeTimers();
  const show = vi.fn();
  const c = playController(lily, false, show);
  const tap = () => { c.down(); c.up(); c.tap(); };
  tap(); vi.advanceTimersByTime(140); tap(); tap(); tap();
  expect(show.mock.calls).toEqual([[lily.double]]);
  vi.advanceTimersByTime(1500);
  tap(); c.down(); c.hold(); vi.advanceTimersByTime(6000);
  expect(show).toHaveBeenLastCalledWith(lily.hold);
  c.up(); c.tap(); vi.advanceTimersByTime(300);
  expect(show).toHaveBeenLastCalledWith(null);
  tap(); c.dispose();
  expect(vi.getTimerCount()).toBe(0);
});

test('reduced motion disables idle work and still allows expression feedback', () => {
  vi.useFakeTimers();
  const show = vi.fn();
  const c = playController(lily, true, show);
  expect(vi.getTimerCount()).toBe(0);
  c.down(); c.up(); c.tap();
  vi.advanceTimersByTime(260);
  expect(show).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1500);
  expect(show).toHaveBeenLastCalledWith(null);
  c.dispose();
});

test.each(Object.entries(personalities))('%s supports every gesture without overlapping reactions', (id,p) => {
  vi.useFakeTimers();
  const show = vi.fn();
  const c = playController(p, false, show);
  expect(chooseTap(p, undefined, .01)).toBe(p.rare);
  expect([.1,.5,.9].map(n=>chooseTap(p, undefined, .5, n))).toEqual(p.taps);
  expect(p.breath).toBeGreaterThanOrEqual(4000);
  expect(p.breath).toBeLessThanOrEqual(6000);
  const [x,y,w,h] = p.eye;
  expect(x+w).toBeLessThan(1);
  expect(y+h).toBeLessThan(1);
  c.down(); c.up(); c.tap();
  vi.advanceTimersByTime(300);
  expect([...p.taps,p.rare]).toContain(show.mock.calls[0][0]);
  vi.advanceTimersByTime(1500);
  expect(show).toHaveBeenLastCalledWith(null);
  c.down(); c.up(); c.tap(); c.down(); c.up(); c.tap();
  expect(show).toHaveBeenLastCalledWith(p.double);
  vi.advanceTimersByTime(p.double.ms);
  c.down(); c.hold();
  expect(show).toHaveBeenLastCalledWith(p.hold);
  c.up();
  expect(show).toHaveBeenLastCalledWith(null);
  c.dispose();
  expect(vi.getTimerCount()).toBe(0);
});
