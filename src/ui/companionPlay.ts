import type { CompanionId, Expression } from '../../assets/companions/catalog';

export type Signature = 'ripples' | 'puffs' | 'sun' | 'stones' | 'sprouts' | 'moon' | 'drops'
  | 'leaves' | 'blossoms' | 'embers' | 'flowers' | 'bubbles' | 'seeds' | 'paws' | 'snow' | 'highFive';
type Effect = Signature | 'stars' | 'hearts' | 'glow' | 'gold';
export type Move = {
  motion: 'hop' | 'wiggle' | 'squish' | 'bounce' | 'breathe' | 'still';
  face: Expression | 'wink';
  ms: number;
  effect?: Effect;
  surprise?: boolean;
};
type Personality = {
  breath: number;
  glow: string;
  // Transparent space above the head, in fractions of the square portrait.
  headroom: number;
  drift: number;
  sway: number;
  blink: [number, number];
  expression: [number, number];
  idle: Move[];
  taps: [Move, Move, Move];
  weights: [number, number, number];
  double: Move;
  hold: Move;
  rare: Move;
  eye: [number, number, number, number];
};

function personality(
  effect: Signature, eye: Personality['eye'], headroom: number, glow: string,
  breath: number, sway = 9, drift = 0,
): Personality {
  const tempo = breath / 5000;
  return {
    breath, glow, eye, headroom, drift, sway,
    blink: [5000,12000], expression: [15000,30000],
    idle: [
      { motion: 'still', face: 'wink', ms: 580 },
      { motion: 'still', face: 'celebrating', ms: 1100 },
    ],
    taps: [
      { motion: 'hop', face: 'celebrating', ms: Math.round(1100*tempo), effect },
      { motion: 'wiggle', face: 'celebrating', ms: Math.round(1000*tempo), effect: 'stars' },
      { motion: 'squish', face: 'wink', ms: 850 },
    ],
    weights: [0.4, 0.35, 0.25],
    double: { motion: 'bounce', face: 'celebrating', ms: 1300, effect: 'hearts' },
    hold: { motion: 'breathe', face: 'meditating', ms: 4600, effect: 'glow' },
    rare: { motion: 'hop', face: 'celebrating', ms: 1450, surprise: true, effect: 'gold' },
  };
}

// Eye rectangles are normalized to the original art, including its transparent margins.
export const personalities: Record<CompanionId, Personality> = {
  lily:   personality('ripples',  [.60,.21,.16,.125], .15, '#bbff91', 5000),
  cloud:  personality('puffs',    [.55,.36,.15,.115], .14, '#e6d5ff', 5700, 7, .022),
  sol:    personality('sun',      [.56,.39,.15,.115], .07, '#ffdd70', 4450, 12),
  pebble: personality('stones',   [.56,.29,.14,.13],  .15, '#afdcff', 6000, 5),
  sprout: personality('sprouts',  [.56,.48,.15,.105], .08, '#d3ff85', 4800, 10),
  luna:   personality('moon',     [.43,.38,.14,.12],  .09, '#d9c4ff', 5900, 6, .018),
  ripple: personality('drops',    [.55,.38,.15,.115], .06, '#9deaff', 4500, 10, .012),
  fern:   personality('leaves',   [.64,.16,.14,.11],  .08, '#baf492', 5400, 8),
  mochi:  personality('blossoms', [.56,.46,.15,.12],  .06, '#ffbfd9', 4700, 11),
  ember:  personality('embers',   [.56,.51,.15,.115], .08, '#ffb464', 4250, 12),
  bloom:  personality('flowers',  [.55,.39,.13,.11],  .05, '#ffc9cb', 5100, 9),
  dew:    personality('bubbles',  [.31,.41,.13,.11],  .17, '#c8f7cd', 5950, 5, .008),
  wisp:   personality('seeds',    [.54,.29,.15,.12],  .06, '#fff1bd', 5500, 7, .02),
  taro:   personality('paws',     [.55,.38,.15,.115], .13, '#e6cfff', 5750, 7),
  piko:   personality('snow',     [.56,.50,.14,.11],  .14, '#c9eeff', 5300, 6),
  hi5fan: personality('highFive', [.56,.43,.14,.11],  .04, '#ffc77f', 4400, 12),
};

// For three choices with no repeats, give each pair a symmetric probability
// mass (wA + wB - wC)/2. This preserves the original mix over many taps.
export function chooseTap(p: Personality, last?: Move, roll = Math.random(), pick = Math.random()) {
  if (last !== p.rare && roll < 0.05) return p.rare;
  const prev = last ? p.taps.indexOf(last) : -1;
  const [a,b] = p.weights;
  if (prev < 0) return p.taps[pick < a ? 0 : pick < a+b ? 1 : 2];
  const first = (prev+1)%3, second = (prev+2)%3;
  const chance = (0.5-p.weights[second])/p.weights[prev];
  return p.taps[pick < chance ? first : second];
}

export function playController(p: Personality, reduced: boolean, show: (move: Move|null) => void) {
  type Timer = ReturnType<typeof setTimeout>;
  let pending: Timer | undefined, finish: Timer | undefined;
  let busy = false, held = false, second = false, blocked = false;
  let last: Move | undefined;
  const timers = new Set<Timer>();
  function schedule(fn: () => void, ms: number) {
    const timer = setTimeout(() => { timers.delete(timer); fn(); }, ms);
    timers.add(timer);
    return timer;
  }
  function cancel(timer?: Timer) {
    if (timer !== undefined) { clearTimeout(timer); timers.delete(timer); }
  }
  function reset() {
    busy = false;
    show(null);
  }
  function play(move: Move, idle = false) {
    cancel(finish);
    busy = !idle;
    show(move);
    if (move !== p.hold) finish = schedule(reset, move.ms);
  }
  function idleLoop(range: [number,number], moves: Move[]) {
    schedule(() => {
      if (!busy && !pending && !second) play(moves[Math.floor(Math.random()*moves.length)], true);
      idleLoop(range, moves);
    }, range[0] + Math.random()*(range[1]-range[0]));
  }
  if (!reduced) {
    idleLoop(p.blink, [{ motion:'still', face:'meditating', ms:190 }]);
    idleLoop(p.expression, p.idle);
  }
  return {
    down() {
      blocked = busy;
      second = pending !== undefined;
      cancel(pending);
      pending = undefined;
    },
    tap() {
      if (blocked || busy || pending) return;
      if (second) {
        second = false;
        play(p.double);
      } else {
        pending = schedule(() => {
          pending = undefined;
          last = chooseTap(p, last);
          play(last);
        }, 255);
      }
    },
    hold() {
      if (blocked || busy) return;
      second = false;
      held = true;
      play(p.hold);
    },
    up() {
      if (!held) return;
      held = false;
      blocked = true;
      reset();
    },
    dispose() {
      timers.forEach(clearTimeout);
      timers.clear();
    },
  };
}
