import type { CompanionId } from '../../assets/companions/catalog';
import type { MomentsState } from './types';
import { getLevelProgress } from './progression';

export const rules = {
  lily: ["Lily", "Start as a guest or create an account", "default", 1],
  cloud: ["Cloud", "Update your nickname", "nickname", 1],
  sprout: ["Sprout", "Reach Level 5", "level", 5],
  ripple: ["Ripple", "Take 10 guided breaths", "breaths", 10],
  mochi: ["Mochi", "Reach Level 10", "level", 10],
  ember: ["Ember", "Reach a 30 days streak", "streak", 30],
  sol: ["Sol", "Meditate on 15 different mornings between 4 AM and 9AM", "mornings", 15],
  luna: ["Luna", "Meditate on 15 different evenings between 7 PM and midnight", "evenings", 15],
  pebble: ["Pebble", "Complete 60 meditations", "sessions", 60],
  fern: ["Fern", "Reach Level 20", "level", 20],
  bloom: ["Bloom", "Reach Level 25", "level", 25],
  dew: ["Dew", "Reach Level 30", "level", 30],
  taro: ["Taro", "Reach Level 40", "level", 40],
  piko: ["Piko", "Reach level 50", "level", 50],
  wisp: ["Wisp", "Refer a friend", "referral", 1],
  hi5fan: ["Hi5Fan", "Redeem STAY HI in Settings", "code", 1],
} as const satisfies Record<CompanionId, readonly [string, string, string, number]>;



export function companionMetrics(state: MomentsState) {
  const hour = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    hourCycle: 'h23',
    timeZone: state.timeZone,
  });
  function dates(from:number,to:number){
    return new Set(state.activityRecords.filter(a=>{
      const h=Number(hour.format(new Date(a.completedAt)));
      return a.activityType==='meditation' && h>=from && h<to;
    }).map(a=>dateKeyFor(new Date(a.completedAt),state.timeZone))).size;
  }
  return {
    default: 1,
    code: 0, // Only a saved companion grant unlocks these.
    nickname: Number(!!state.nicknameUpdated || (!!state.userName.trim() && state.userName !== 'Guest')),
    sessions: state.lifetimeStats.meditationSessions,
    breaths: state.lifetimeStats.checkIns,
    level: getLevelProgress(state.xp).level,
    minutes: state.lifetimeStats.meditationMinutes,
    streak: state.longestStreak,
    referral: Number(

        state.achievements.some((a) => a.id === 'referral-confirmed'),
    ),
    mornings:dates(4,9), evenings:dates(19,24),
  };
}

export function earned(state: MomentsState, metrics = companionMetrics(state)) {
  return (Object.keys(rules) as CompanionId[]).filter(
    (id) =>
      metrics[rules[id][2]] >= rules[id][3] || state.achievements.some((a) => a.id === 'companion-' + id),
  );
}

export function unlock(state: MomentsState) {
  const fresh = earned(state).filter((id) => !state.achievements.some((a) => a.id === 'companion-' + id));
  if (fresh.length)
    state.achievements = [
      ...fresh.map((id) => ({
        id: 'companion-' + id,
        title: rules[id][0],
        unlockedAt: new Date().toISOString(),
      })),
      ...state.achievements,
    ];
  return fresh;
}

import { dateKeyFor } from './time';
export function meditationRun(state: MomentsState) {
  const dates = [
    ...new Set(
      state.activityRecords
        .filter((a) => a.activityType === 'meditation')
        .map((a) => dateKeyFor(new Date(a.completedAt), state.timeZone)),
    ),
  ].sort();
  let best = 0,
    last = 0,
    run = 0;
  for (const date of dates) {
    const d = Date.parse(date);
    run = d - last === 86400000 ? run + 1 : 1;
    last = d;
    best = Math.max(run, best);
  }
  return best;
}
