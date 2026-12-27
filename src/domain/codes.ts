import type { MomentsState } from './types';
import awards from './awards.json';
import { rules } from './companions';

// Public discovery codes only. Each solo companion includes its matching banner.
type Offer = { code: string; ids: string[] };
const offers: Offer[] = [
  { code: 'MOMENTS-16', ids: ['secret16'] },
  { code: 'STAY HI', ids: ['hi5fan'] },
];
export const reserved = [...new Set(offers.flatMap(o => o.ids))].filter(id => !Object.hasOwn(rules, id));

export function redeemCode(state: MomentsState, text: string, catalog = offers) {
  const code = text.trim().toUpperCase();
  if (code === '70K') {
    if (state.unlocked70K) return { message: '70K is already in your finish chimes.' };
    return { next: { ...state, unlocked70K: true }, message: '70K chime unlocked! Choose it under Meditate → Finish chime.' };
  }
  if (code === 'BEANS') {
    const { id, title } = awards.find(a => a.id === 'fart-chime')!;
    if (state.achievements.some(a => a.id === id)) return { message: 'Fart is already in your finish chimes.' };
    const badge = { id, title, unlockedAt: new Date().toISOString() };
    return {
      next: { ...state, achievements: [badge, ...state.achievements] },
      message: 'A Little Wind badge earned! Choose Fart under Meditate → Finish chime.',
    };
  }
  const offer = catalog.find(o => o.code === (code === 'STAY HIGH' ? 'STAY HI' : code));
  if (!code || !offer) return { message: 'Code not recognized. Check the spelling and try again.' };
  const entries = Object.entries(rules);
  const grants = offer.ids.map(id => entries.find(([key]) => key === id));
  if (!grants.length || grants.some(item => !item))
    return { message: 'This reward is coming soon. Try again after the next update.' };
  const unlockedAt = new Date().toISOString();
  const additions = grants.flatMap(item => {
    if (!item) return [];
    const [key, [title]] = item;
    const id = 'companion-' + key;
    return state.achievements.some(a => a.id === id) ? [] : [{ id, title, unlockedAt }];
  });
  if (!additions.length) return { message: 'You already have this reward.' };
  return { next: { ...state, achievements: [...additions, ...state.achievements] } };
}
