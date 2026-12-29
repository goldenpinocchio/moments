import type { CompanionId } from '../../assets/companions/catalog';
import { rules } from '../domain/companions';

export const chimes = {
  '70K': require('../../assets/chimes/70k.mp3'),
  Cloud: require('../../assets/chimes/Cloud.mp3'),
  Fart: require('../../assets/chimes/Fart.mp3'),
  Namaste: require('../../assets/chimes/Namaste.mp3'),
  Ripple: require('../../assets/chimes/Ripple.mp3'),
  Bloom: require('../../assets/chimes/bloom.mp3'),
  Dew: require('../../assets/chimes/dew.mp3'),
  Ember: require('../../assets/chimes/ember.mp3'),
  Fern: require('../../assets/chimes/fern.mp3'),
  Hi5Fan: require('../../assets/chimes/hi-5-fan.mp3'),
  Luna: require('../../assets/chimes/luna.mp3'),
  Mochi: require('../../assets/chimes/mochi.mp3'),
  Pebble: require('../../assets/chimes/pebble.mp3'),
  Piko: require('../../assets/chimes/piko.mp3'),
  Sol: require('../../assets/chimes/sol.mp3'),
  Sprout: require('../../assets/chimes/sprout.mp3'),
  Taro: require('../../assets/chimes/taro.mp3'),
  Wisp: require('../../assets/chimes/wisp.mp3'),
};
export type Chime = keyof typeof chimes;

export const choices = Object.keys(chimes) as Chime[];

export function matchingChime(id: CompanionId) {
  const name = rules[id][0];
  return choices.find((choice) => choice === name);
}

export function unlockedChimes(owned: CompanionId[], beans: boolean, seventy: boolean) {
  const list: Chime[] = ['Namaste'];
  for (const id of owned) {
    const name = matchingChime(id);
    if (name) list.push(name);
  }
  if (beans) list.push('Fart');
  if (seventy) list.push('70K');
  return list;
}

export const cues = {
  breath: require('../../assets/notifications/breath.mp3'),
  tap: require('../../assets/notifications/tap.mp3'),
  streak: require('../../assets/notifications/steak-continued.mp3'),
  unlock2: require('../../assets/notifications/unlock 2.mp3'),
  unlock: require('../../assets/notifications/unlock.mp3'),
};
