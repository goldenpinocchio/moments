import {patterns} from './patterns';
import awards from './awards.json';
import { rules, unlock, earned } from './companions';
import { awardXp } from './rewardPipeline';
import { dateKeyFor } from './time';
import { getLevelFromXp } from './progression';
import type { MomentsState } from './types';
import { MOMENTS_CONFIG } from './config';

export const catalog = [
  ...Object.entries(rules).map(([id, [title, hint, metric]]) => ({
    id: 'companion-' + id,
    title,
    hint,
    xp: 0,
    hidden: metric === 'code',
    section: metric === 'code' ? 'wonders' : 'companions',
  })),
  ...awards,
];
export function cooldown(last?: string, now = Date.now()) {
  const min = last ? Math.ceil((Date.parse(last) + 10800000 - now) / 60000) : 0;
  return min > 0
    ? 'XP ready in ' + Math.floor(min / 60) + 'h ' + String(min % 60).padStart(2, '0') + 'm'
    : '';
}
function facts(s: MomentsState) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: s.timeZone,
  });
  const clock = (at: string) => fmt.format(new Date(at));
  const date = (at: string) => dateKeyFor(new Date(at), s.timeZone);
  const byDay = new Map<string, Set<number>>();
  const durations = new Set<number>();
  const joined = date(s.joined ?? new Date().toISOString());
  const m: Record<string, number> = {
    sessions: s.lifetimeStats.meditationSessions,
    minutes: s.lifetimeStats.meditationMinutes,
    breaths: s.lifetimeStats.checkIns,
    streak: s.longestStreak,
    days: new Set(s.streakDates).size,
    styles: new Set(s.equipped).size,
    equip: Number(!!s.equipped?.length),
    home: Number(!!s.returnedToLily),
    dark: Number(!!s.usedDark),
    light: Number(!!s.restoredLight),
    rename: s.nicknameChanges ?? 0,
    sunset: 0,
  };
  for (const r of s.activityRecords) {
    if (r.activityType !== 'meditation') continue;
    const d = date(r.completedAt),
      h = +clock(r.completedAt).slice(0, 2);
    durations.add(r.validatedDurationMinutes ?? 0);
    if (h < 6) m.early = 1;
    if (h === 23) m.late = 1;
    if (h >= 12 && h < 14) m.afternoon = 1;
    if (h >= 17 && h < 20) m.sunset++;
    const periods = byDay.get(d) ?? new Set<number>();
    periods.add(h < 12 ? 0 : h < 18 ? 1 : 2);
    byDay.set(d, periods);
    if (periods.size === 3) m.balance = 1;
    if (d.endsWith('-01-01')) m.newyear = 1;
    if (d.endsWith('-12-24')) m.christmas = 1;
    if (d.endsWith('-02-14')) m.valentine = 1;
    if (d > joined && d.slice(4) === joined.slice(4)) m.anniversary = 1;
  }
  for (const d of byDay.keys())
    if (
      new Date(d).getUTCDay() === 6 &&
      byDay.has(new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10))
    )
      m.weekend = 1;
  for (const a of s.meditationSessions) {
    const t = clock(a.startedAt);
    if (t === '11:11' || t === '23:11') m.perfect = 1;
    if (t.startsWith('00:')) m.midnight = 1;
  }
  for (const n of durations) m['duration' + n] = 1;
  m.explorer = Number(MOMENTS_CONFIG.countdownDurations.every((n) => durations.has(n)));
  return {...m,...patterns(s,clock,date)};
}
// Re-evaluate after each XP threshold without touching the activity reward clocks.
export function reconcile(s: MomentsState) {
  s.joined ??= new Date().toISOString();
  s.equippedSince??=Date.now();
  const m = facts(s);
  const fresh: ReturnType<typeof unlock> = [];
  const seen = new Set(s.achievements.map((a) => a.id));
  const valid = new Set(catalog.map((a) => a.id));
  let changed = true;
  while (changed) {
    changed = false;
    const companions = unlock(s);
    fresh.push(...companions);
    companions.forEach((id) => seen.add('companion-' + id));
    const friends = earned(s);
    m.friends = friends.length;
    const regularFriends = friends.filter(id => String(rules[id][2]) !== 'code').length;
    for (const a of awards) {
      if (a.metric === 'code') continue;
      if (seen.has(a.id)) continue;
      m.level = getLevelFromXp(s.xp);
      m.count = [...seen].filter((k) => valid.has(k)).length;
      if (String(s.xp).includes('777')) m.lucky = 1;
      if (a.id === 'complete-companion-collection' && regularFriends < a.target) continue;
      const ok = a.metric === 'duration' ? m['duration' + a.target] === 1 : m[a.metric] >= a.target;
      if (!ok) continue;
      seen.add(a.id);
      changed = true;
      s.achievements = [
        { id: a.id, title: a.title, unlockedAt: new Date().toISOString() },
        ...s.achievements,
      ];
      if (!s.xpEvents.some((e) => e.type === 'achievement' && e.sourceId === a.id))
        awardXp(s, { type: 'achievement', sourceId: a.id, note: a.title, amount: a.xp });
    }
  }
  return fresh;
}
