import type { MomentsState } from './types';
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
  const offer = catalog.find(o => o.code === code);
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
