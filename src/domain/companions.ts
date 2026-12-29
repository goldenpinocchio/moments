import type { CompanionId } from '../../assets/companions/catalog';
import type { MomentsState } from './types';
import { getLevelProgress } from './progression';

export const rules = {
  lily: ['Lily', 'Start as a guest or create an account', 'default', 1],
  cloud: ['Cloud', 'Update your nickname', 'nickname', 1],
  sol: ['Sol', 'Complete 1 meditation session', 'sessions', 1],
  ripple: ['Ripple', 'Take 5 guided breaths', 'breaths', 5],
  sprout: ['Sprout', 'Reach level 2', 'level', 2],
  pebble: ['Pebble', 'Complete 5 meditation sessions', 'sessions', 5],
  mochi: ['Mochi', 'Reach level 3', 'level', 3],
  luna: ['Luna', 'Complete 5 evening meditations (8 PM to midnight)', 'evenings', 5],
  fern: ['Fern', 'Reach level 8', 'level', 8],
  ember: ['Ember', 'Meditate 7 days in a row', 'streak', 7],
  bloom: ['Bloom', 'Meditate for 120 minutes in total', 'minutes', 120],
  dew: ['Dew', 'Reach level 20', 'level', 20],
  wisp: ['Wisp', 'Refer a friend or complete 50 meditations', 'referral', 1],
  taro: ['Taro', 'Reach level 35', 'level', 35],
  piko: ['Piko', 'Reach level 50', 'level', 50],
  hi5fan: ["Hi5Fan","Discover Hi5Fan with a special code in Settings.","code",1],
} as const satisfies Record<CompanionId, readonly [string, string, string, number]>;

export const referralSessions = 50;

export function companionMetrics(state: MomentsState) {
  const hour = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    hourCycle: 'h23',
    timeZone: state.timeZone,
  });
  return {
    default: 1,
    code: 0, // Only a saved companion grant unlocks these.
    nickname: Number(!!state.nicknameUpdated || (!!state.userName.trim() && state.userName !== 'Guest')),
    sessions: state.lifetimeStats.meditationSessions,
    breaths: state.lifetimeStats.checkIns,
    level: getLevelProgress(state.xp).level,
    minutes: state.lifetimeStats.meditationMinutes,
    streak: meditationRun(state),
    referral: Number(
      state.lifetimeStats.meditationSessions >= referralSessions ||
        state.achievements.some((a) => a.id === 'referral-confirmed'),
    ),
    evenings: state.activityRecords.filter(
      (a) => a.activityType === 'meditation' && Number(hour.format(new Date(a.completedAt))) >= 20,
    ).length,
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
function meditationRun(state: MomentsState) {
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
