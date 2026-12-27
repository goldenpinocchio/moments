import { hydrateLegacyState } from './moments';
import { dateKeyFor } from './time';
import { PROGRESSION } from './progression';
import type { MomentsState as State, DayActivity, ProgressionActivityRecord } from './types';

const fields = ['userName', 'timeZone', 'companion', 'bannerId', 'badgeMode'] as const;
const prefs = (s: State) => s.preferences ?? {};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Do not refresh timestamps just because the user signed in or finished a session.
export function stampChanges(before: State, next: State, now = Date.now()): State {
  const changedAt = { ...before.changedAt };
  now = Math.max(now, 1 + Math.max(0, ...Object.values(changedAt)));
  for (const field of fields) if (before[field] !== next[field]) changedAt[field] = now;
  for (const [key, value] of Object.entries(prefs(next))) {
    if (!same(prefs(before)[key], value)) changedAt['pref.' + key] = now;
  }
  return { ...next, changedAt };
}

function union<T>(first: T[], second: T[], key: (v: T) => string) {
  const map = new Map<string, T>();
  for (const item of [...first, ...second]) if (!map.has(key(item))) map.set(key(item), item);
  return [...map.values()];
}
const source = (r: ProgressionActivityRecord) => r.activityType + ':' + r.sourceId;
const byId = (v: { id: string }) => v.id;
const newest = (a: { startedAt: string }, b: { startedAt: string }) =>
  Date.parse(b.startedAt) - Date.parse(a.startedAt);

export function reconcileDevices(remote: State, local: State): State {
  // Keep the server's rewarded values for known sources. The RPC will adjudicate
  // missing activities and badge XP. Never add one device's XP balance to another.
  const state: State = {
    ...remote,
    changedAt: { ...remote.changedAt },
    preferences: { ...prefs(remote) },
    rewardCooldowns: { ...remote.rewardCooldowns },
    receipt: local.receipt,
    activeScreen: local.activeScreen,
    sessionStart: local.sessionStart,
    activeSessionId: local.activeSessionId,
  };
  // Pre-upgrade snapshots lack edit times. Prefer the more recently practiced
  // profile when there is evidence, with the cloud winning an ambiguous tie.
  const last = (s: State) => s.activityRecords.reduce((t, r) => Math.max(t, Date.parse(r.completedAt)), 0);
  const legacy =
    last(local) > last(remote) ||
    (last(local) === last(remote) && local.activityRecords.length > remote.activityRecords.length);
  function preferLocal(key: string) {
    const a = local.changedAt?.[key] ?? 0,
      b = remote.changedAt?.[key] ?? 0;
    if (a > b) state.changedAt![key] = a;
    return a > b || (!a && !b && legacy);
  }
  for (const field of fields) {
    if (preferLocal(field) && local[field] !== undefined) Object.assign(state, { [field]: local[field] });
  }
  for (const [key, value] of Object.entries(prefs(local))) {
    if (preferLocal('pref.' + key) || !(key in prefs(remote))) state.preferences![key] = value;
  }
  state.achievements = union(remote.achievements, local.achievements, byId);
  state.equipped = [...new Set([...(remote.equipped ?? []), ...(local.equipped ?? [])])];
  for (const flag of [
    'usedDark',
    'restoredLight',
    'returnedToLily',
    'nicknameUpdated',
    'unlocked70K',
    'welcomed',
  ] as const)
    if (local[flag]) state[flag] = true;
  state.nicknameChanges = Math.max(local.nicknameChanges ?? 0, remote.nicknameChanges ?? 0);
  state.breathAttempts = union(remote.breathAttempts, local.breathAttempts, byId).sort(newest);
  state.meditationSessions = union(
    [...remote.meditationSessions, ...local.meditationSessions].filter((m) => m.completedAt),
    [...local.meditationSessions, ...remote.meditationSessions],
    byId,
  ).sort(newest);
  if (state.meditationSessions.some((m) => m.id === state.activeSessionId && m.completedAt)) {
    state.activeSessionId = undefined;
    state.sessionStart = undefined;
  }
  state.xpEvents = union(remote.xpEvents, local.xpEvents, (e) => e.type + ':' + e.sourceId).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  const records = union(remote.activityRecords, local.activityRecords, source).sort(
    (a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt),
  );
  state.activityRecords = records;
  const dayFor = new Map<string, string>();
  for (const m of state.meditationSessions) dayFor.set('meditation:' + m.id, m.dateKey);
  for (const b of state.breathAttempts) dayFor.set('take_a_moment:' + b.id, b.dateKey);
  const days = new Map<string, DayActivity>();
  const known = new Set(remote.activityRecords.map(source));
  const first = new Set<string>();
  const practice = new Set([...remote.streakDates, ...local.streakDates]);
  state.streakCompanions = { ...local.streakCompanions, ...remote.streakCompanions };
  const stats = { ...remote.lifetimeStats };
  for (const r of [...records].reverse()) {
    const date = dayFor.get(source(r)) ?? dateKeyFor(new Date(r.completedAt), state.timeZone);
    if (!first.has(date)) {
      first.add(date);
      const who = (known.has(source(r)) ? remote : local).streakCompanions[date];
      if (who) state.streakCompanions[date] = who;
    }
    practice.add(date);
    const day = days.get(date) ?? {
      dateKey: date,
      breathCount: 0,
      checkInCount: 0,
      meditationCount: 0,
      meditationMinutes: 0,
      xpEarned: 0,
      momentsEarned: 0,
    };
    days.set(date, day);
    const meditation = r.activityType === 'meditation';
    const minutes = r.validatedDurationMinutes ?? 0;
    if (meditation) {
      day.meditationCount++;
      day.meditationMinutes += minutes;
    } else {
      day.checkInCount++;
      day.breathCount++;
    }
    day.xpEarned += r.xpAwarded;
    day.momentsEarned += r.momentsAwarded;
    if (known.has(source(r))) continue;
    if (meditation) {
      stats.meditationSessions++;
      stats.meditationMinutes += minutes;
    } else stats.checkIns++;
    const clock = meditation ? 'meditationLastAwardedAt' : 'checkInLastAwardedAt';
    const previous = state.rewardCooldowns[clock];
    if (
      r.rewardEligible &&
      (!previous || Date.parse(r.completedAt) - Date.parse(previous) >= PROGRESSION.cooldownMs)
    )
      state.rewardCooldowns[clock] = r.completedAt;
  }
  state.lifetimeStats = stats;
  state.totalMinutes = stats.meditationMinutes;
  state.dayActivities = union(
    [...days.values()],
    [...remote.dayActivities, ...local.dayActivities],
    (d) => d.dateKey,
  ).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  state.streakDates = [...practice].sort();
  state.lastCheckInDateKey = state.streakDates.at(-1);
  state.frozenDates = [...new Set([...remote.frozenDates, ...local.frozenDates])]
    .filter((d) => !practice.has(d))
    .sort();
  state.freezeGrants = Math.max(remote.freezeGrants, local.freezeGrants, state.frozenDates.length);
  state.longestStreak = Math.max(local.longestStreak, remote.longestStreak);
  return hydrateLegacyState(state);
}
