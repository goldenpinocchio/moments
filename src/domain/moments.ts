import { MOMENTS_CONFIG } from './config';
import {
  getCheckInRewardMoments,
  getCheckInRewardXp,
  getLevelProgress,
  getMeditationRewardMoments,
  getMeditationRewardXpForValidatedDuration,
  getNextRewardAvailability,
  getNextStreakFreezeUnlockLevel,
  getRewardCooldownSnapshot,
  getStreakFreezeCapacity,
  markRewardAwarded,
  type ProgressionActivityRecord,
  type RewardCategory,
  type RewardCooldowns,
} from './progression';
import { levelFromXp, xpForBreath, xpForMeditation, xpForStreak } from './gamification';
import { awardXp, grantFreezes } from './rewardPipeline';
import { dateKeyFor, localTimeZone, nowIso } from './time';
import type { Achievement, BreathAttempt, DayActivity, MeditationSession, MomentMode, MomentsState } from './types';

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function emptyDayActivity(dateKey: string): DayActivity {
  return {
    dateKey,
    breathCount: 0,
    checkInCount: 0,
    meditationCount: 0,
    meditationMinutes: 0,
    xpEarned: 0,
    momentsEarned: 0,
  };
}

function ensureDayActivity(state: MomentsState, dateKey: string): DayActivity {
  const existing = state.dayActivities.find((day) => day.dateKey === dateKey);
  if (existing) {
    if (typeof existing.checkInCount !== 'number') existing.checkInCount = existing.breathCount ?? 0;
    if (typeof existing.momentsEarned !== 'number') existing.momentsEarned = 0;
    return existing;
  }
  const created = emptyDayActivity(dateKey);
  state.dayActivities = [...state.dayActivities, created];
  return created;
}

function syncDerivedState(state: MomentsState) {
  state.level = levelFromXp(state.xp);
  state.streakFreezeInventory = Math.min(state.streakFreezeInventory ?? 0, getStreakFreezeCapacity(state.level));
}

function maybeUnlock(state: MomentsState, id: string, title: string) {
  if (state.achievements.some((achievement) => achievement.id === id)) return;
  const achievement: Achievement = { id, title, unlockedAt: nowIso() };
  state.achievements = [achievement, ...state.achievements];
}

// ISO calendar keys avoid daylight-saving offsets when comparing local days.
export function refreshStreak(state: MomentsState) {
  if (!state.streakDates.length) return;
  const dayMs = 86400000;
  const today = Date.parse(getTodayKey(state));
  const practice = new Set(state.streakDates);
  const dates = [...new Set([...practice, ...state.frozenDates])].sort();
  let last = Date.parse(dates[dates.length - 1]);
  while (last + dayMs < today && state.streakFreezeInventory > 0) {
    last += dayMs;
    const frozen = new Date(last).toISOString().slice(0, 10);
    state.frozenDates = [...state.frozenDates, frozen];
    dates.push(frozen);
    state.streakFreezeInventory--;
  }
  let run = 0;
  let previous = 0;
  for (const date of dates) {
    const stamp = Date.parse(date);
    if (stamp - previous !== dayMs) run = 0;
    if (practice.has(date)) run++;
    state.longestStreak = Math.max(state.longestStreak, run);
    previous = stamp;
  }
  state.currentStreak = today - last > dayMs ? 0 : run;
}

function updateStreak(state: MomentsState, dateKey: string) {
  if (!state.streakDates.includes(dateKey)) {
    refreshStreak(state);
    state.streakDates = [...state.streakDates, dateKey].sort();
    state.streakCompanions = { ...state.streakCompanions, [dateKey]: state.companion ?? 'lily' };
    refreshStreak(state);
  }
  state.lastCheckInDateKey = dateKey;
}

function hasActivityRecord(state: MomentsState, activityType: ProgressionActivityRecord['activityType'], sourceId: string) {
  return state.activityRecords.some((record) => record.activityType === activityType && record.sourceId === sourceId);
}

function upsertActivityRecord(state: MomentsState, record: ProgressionActivityRecord) {
  if (hasActivityRecord(state, record.activityType, record.sourceId)) return state.activityRecords.find((item) => item.activityType === record.activityType && item.sourceId === record.sourceId) ?? record;
  state.activityRecords = [record, ...state.activityRecords];
  return record;
}

function awardProgressionXp(state: MomentsState, amount: number, type: 'check_in' | 'meditation', sourceId: string, note: string) {
  if (amount <= 0) return;
  awardXp(state, { type, amount, sourceId, note });
  syncDerivedState(state);
}

// Manual End credits the same whole active minutes as count-up. Cap late timer callbacks.
function meditationCredit(session: MeditationSession) {
  const elapsed = getMeditationElapsedMs(session, Date.parse(session.completedAt!));
  const target = session.mode === 'countdown' ? session.durationMinutes : undefined;
  const finished = target !== undefined && elapsed >= target * 60_000;
  return {
    minutes: finished ? target : Math.floor(elapsed / 60_000),
    xp: finished ? xpForMeditation(target, true) : getMeditationRewardXpForValidatedDuration(elapsed),
  };
}

function buildRewardDecision(state: MomentsState, category: RewardCategory, completedAt: string) {
  const cooldowns: RewardCooldowns = state.rewardCooldowns ?? {};
  const lastAwardedAt = category === 'check_in' ? cooldowns.checkInLastAwardedAt : cooldowns.meditationLastAwardedAt;
  const cooldownSnapshot = getRewardCooldownSnapshot(cooldowns, Date.parse(completedAt));
  const rewardEligible = !lastAwardedAt || Date.parse(completedAt) - Date.parse(lastAwardedAt) >= 3 * 60 * 60 * 1000;
  const nextAvailableAt = getNextRewardAvailability(lastAwardedAt);
  return {
    rewardEligible,
    cooldownUntil: nextAvailableAt,
    snapshot: cooldownSnapshot,
  };
}

function recordCompletedActivity(state: MomentsState, record: ProgressionActivityRecord) {
  const existing = upsertActivityRecord(state, record);
  if (existing !== record) return existing;

  const day = ensureDayActivity(state, dateKeyFor(new Date(record.completedAt), state.timeZone));
  day.xpEarned += record.xpAwarded;
  day.momentsEarned += record.momentsAwarded;
  return record;
}

export function createInitialState(): MomentsState {
  const now = nowIso();
  return {
    userName: 'Guest',
    timeZone: localTimeZone(),
    activeScreen: 'home',
    xp: 0,
    moments: 0,
    level: 1,
    totalMinutes: 0,
    currentStreak: 0,
    longestStreak: 0,
    streakFreezeInventory: 1,
    freezeGrants: 1,
    frozenDates: [],
    streakCompanions: {},
    streakDates: [],
    breathAttempts: [],
    meditationSessions: [],
    xpEvents: [],
    achievements: [],
    dayActivities: [],
    rewardCooldowns: {},
    activityRecords: [],
    lifetimeStats: {
      meditationMinutes: 0,
      meditationSessions: 0,
      checkIns: 0,
    },
    currentTimeIso: now,
  };
}

export function getTodayKey(state: MomentsState, at = new Date()) {
  return dateKeyFor(at, state.timeZone);
}

export function recordTakeAMoment(state: MomentsState, sourceId = uid('checkin')) {
  const dateKey = getTodayKey(state);
  const existingAttempt = state.breathAttempts.find((attempt) => attempt.id === sourceId);
  if (hasActivityRecord(state, 'take_a_moment', sourceId) && existingAttempt) {
    return existingAttempt;
  }

  const completedAt = nowIso();
  const attempt: BreathAttempt = {
    id: sourceId,
    startedAt: completedAt,
    completedAt,
    dateKey,
    rewarded: false,
  };

  const day = ensureDayActivity(state, dateKey);
  state.breathAttempts = [attempt, ...state.breathAttempts];
  day.breathCount += 1;
  day.checkInCount += 1;
  state.lifetimeStats.checkIns += 1;
  updateStreak(state, dateKey);

  const rewardCompletedAt = attempt.completedAt ?? nowIso();
  const rewardDecision = buildRewardDecision(state, 'check_in', rewardCompletedAt);
  const xp = rewardDecision.rewardEligible ? getCheckInRewardXp() : 0;
  const moments = rewardDecision.rewardEligible ? getCheckInRewardMoments() : 0;
  const record: ProgressionActivityRecord = {
    id: sourceId,
    activityType: 'take_a_moment',
    rewardCategory: 'check_in',
    sourceId,
    completedAt: rewardCompletedAt,
    xpAwarded: xp,
    momentsAwarded: moments,
    rewardEligible: rewardDecision.rewardEligible,
    cooldownUntil: rewardDecision.cooldownUntil,
  };

  recordCompletedActivity(state, record);

  if (rewardDecision.rewardEligible) {
    attempt.rewarded = true;
    state.rewardCooldowns = markRewardAwarded(state.rewardCooldowns, 'check_in', rewardCompletedAt);
    awardProgressionXp(state, xp, 'check_in', sourceId, 'Take a Moment check-in');
    state.moments += moments;
  }

  maybeUnlock(state, 'first-checkin', 'First Check-In');
  if (day.checkInCount >= 5) maybeUnlock(state, 'checkin-five', 'Five Check-Ins');
  return attempt;
}

export function recordBreathAttempt(state: MomentsState) {
  return recordTakeAMoment(state);
}

export function startMeditation(state: MomentsState, mode: MomentMode, durationMinutes?: number, sourceId = uid('med')) {
  const dateKey = getTodayKey(state);
  const session: MeditationSession = {
    id: sourceId,
    mode,
    durationMinutes: mode === 'countdown' ? durationMinutes : undefined,
    startedAt: nowIso(),
    accumulatedPauseMs: 0,
    state: 'active',
    dateKey,
    rewarded: false,
  };
  state.meditationSessions = [session, ...state.meditationSessions];
  state.activeSessionId = session.id;
  return session;
}

export function pauseMeditation(state: MomentsState, sessionId: string) {
  const session = state.meditationSessions.find((item) => item.id === sessionId);
  if (!session || session.state !== 'active') return session;
  session.state = 'paused';
  session.pausedAt = nowIso();
  return session;
}

export function resumeMeditation(state: MomentsState, sessionId: string) {
  const session = state.meditationSessions.find((item) => item.id === sessionId);
  if (!session || session.state !== 'paused' || !session.pausedAt) return session;
  session.accumulatedPauseMs += Date.now() - Date.parse(session.pausedAt);
  session.pausedAt = undefined;
  session.state = 'active';
  return session;
}

// Date keys already represent the account's local day. Use UTC only for
// calendar arithmetic so daylight saving cannot move a week boundary.
function thirdMeditationDay(state: MomentsState, day: DayActivity) {
  if (day.meditationCount !== 1) return false;
  const sunday = new Date(day.dateKey + 'T00:00:00Z');
  sunday.setUTCDate(sunday.getUTCDate() - sunday.getUTCDay());
  const start = sunday.toISOString().slice(0, 10);
  sunday.setUTCDate(sunday.getUTCDate() + 7);
  const end = sunday.toISOString().slice(0, 10);
  const dates = new Set(state.dayActivities
    .filter(d => d.meditationCount > 0 && d.dateKey >= start && d.dateKey < end)
    .map(d => d.dateKey));
  return dates.size === 3;
}

export function finishMeditation(state: MomentsState, sessionId: string) {
  const session = state.meditationSessions.find((item) => item.id === sessionId);
  if (!session || session.state === 'completed') return session;
  // A server snapshot may already contain the activity while the old timer is still on disk.
  const recorded=state.activityRecords.find(r=>r.activityType==='meditation'&&r.sourceId===sessionId);
  if(recorded){
    session.completedAt=recorded.completedAt;
    session.state='completed';
    state.activeSessionId=undefined;
    return session;
  }
  session.completedAt = nowIso();
  session.state = 'completed';
  state.activeSessionId = undefined;

  const { minutes, xp: durationXp } = meditationCredit(session);
  if (!Number.isFinite(minutes) || minutes < 1) return session;

  session.dateKey = dateKeyFor(new Date(session.completedAt), state.timeZone);
  const day = ensureDayActivity(state, session.dateKey);
  day.meditationCount += 1;
  day.meditationMinutes += minutes;
  state.lifetimeStats.meditationSessions += 1;
  state.lifetimeStats.meditationMinutes += minutes;
  state.totalMinutes += minutes;
  updateStreak(state, session.dateKey);

  // The completion and source ID guards above also protect these milestones
  // on retries. Count valid sessions even during an XP cooldown.
  const fifth = state.lifetimeStats.meditationSessions % 5 === 0;
  grantFreezes(state, Number(fifth) + Number(thirdMeditationDay(state, day)));

  const rewardDecision = buildRewardDecision(state, 'meditation', session.completedAt);
  const xp = rewardDecision.rewardEligible ? durationXp : 0;
  const moments = rewardDecision.rewardEligible ? getMeditationRewardMoments() : 0;

  const record: ProgressionActivityRecord = {
    id: session.id,
    activityType: 'meditation',
    rewardCategory: 'meditation',
    sourceId: session.id,
    completedAt: session.completedAt,
    validatedDurationMinutes: minutes,
    xpAwarded: xp,
    momentsAwarded: moments,
    rewardEligible: rewardDecision.rewardEligible,
    cooldownUntil: rewardDecision.cooldownUntil,
  };

  recordCompletedActivity(state, record);

  if (rewardDecision.rewardEligible) {
    session.rewarded = true;
    state.rewardCooldowns = markRewardAwarded(state.rewardCooldowns, 'meditation', session.completedAt);
    awardProgressionXp(state, xp, 'meditation', session.id, `${session.mode} meditation`);
    state.moments += moments;
  }

  maybeUnlock(state, 'first-meditation', 'First Meditation');
  if (state.totalMinutes >= 30) maybeUnlock(state, 'thirty-minutes', '30 Minutes Total');
  if (state.level >= 5) maybeUnlock(state, 'level-five', 'Level 5');
  return session;
}

export function getMeditationElapsedMs(session: MeditationSession, now = Date.now()) {
  const started = Date.parse(session.startedAt);
  const baseElapsed = now - started - session.accumulatedPauseMs;
  if (session.pausedAt) {
    return Math.max(0, Date.parse(session.pausedAt) - started - session.accumulatedPauseMs);
  }
  return Math.max(0, baseElapsed);
}

export function getCountdownRemainingMs(session: MeditationSession, now = Date.now()) {
  if (session.mode !== 'countdown' || !session.durationMinutes) return 0;
  const target = session.durationMinutes * 60_000;
  return Math.max(0, target - getMeditationElapsedMs(session, now));
}

export function getCompletionSummary(state: MomentsState) {
  const today = getTodayKey(state);
  const day = state.dayActivities.find((item) => item.dateKey === today) ?? emptyDayActivity(today);
  const progress = getLevelProgress(state.xp);
  return {
    todayCompleted: day.breathCount > 0 || day.meditationCount > 0,
    day,
    levelProgress: progress,
    xpToNext: progress.xpRemaining,
    nextLevelHint: progress.isMaxLevel ? 99 : progress.level + 1,
    streakFreezeCapacity: getStreakFreezeCapacity(progress.level),
    nextStreakFreezeUnlockLevel: getNextStreakFreezeUnlockLevel(progress.level),
    rewardCooldowns: getRewardCooldownSnapshot(state.rewardCooldowns, Date.now()),
  };
}

function inferLifetimeStats(raw: Partial<MomentsState>, activityRecords: ProgressionActivityRecord[]) {
  if (raw.lifetimeStats) return raw.lifetimeStats;
  const meditationSessions = activityRecords.filter((item) => item.activityType === 'meditation').length;
  const meditationMinutes = activityRecords
    .filter((item) => item.activityType === 'meditation')
    .reduce((sum, item) => sum + (item.validatedDurationMinutes ?? 0), 0);
  const checkIns = activityRecords.filter((item) => item.activityType === 'take_a_moment').length;
  return { meditationMinutes, meditationSessions, checkIns };
}

function deriveActivityRecords(raw: Partial<MomentsState>) {
  if (raw.activityRecords && raw.activityRecords.length > 0) return raw.activityRecords;

  const records: ProgressionActivityRecord[] = [];
  for (const attempt of raw.breathAttempts ?? []) {
    records.push({
      id: attempt.id,
      activityType: 'take_a_moment',
      rewardCategory: 'check_in',
      sourceId: attempt.id,
      completedAt: attempt.completedAt ?? attempt.startedAt,
      xpAwarded: attempt.rewarded ? getCheckInRewardXp() : 0,
      momentsAwarded: attempt.rewarded ? getCheckInRewardMoments() : 0,
      rewardEligible: attempt.rewarded,
      cooldownUntil: undefined,
    });
  }

  for (const session of raw.meditationSessions ?? []) {
    if (!session.completedAt) continue;
    const { minutes, xp } = meditationCredit(session);
    if (!Number.isFinite(minutes) || minutes < 1) continue;
    records.push({
      id: session.id,
      activityType: 'meditation',
      rewardCategory: 'meditation',
      sourceId: session.id,
      completedAt: session.completedAt,
      validatedDurationMinutes: minutes,
      xpAwarded: session.rewarded ? xp : 0,
      momentsAwarded: session.rewarded ? getMeditationRewardMoments() : 0,
      rewardEligible: Boolean(session.rewarded),
      cooldownUntil: undefined,
    });
  }

  return records;
}

export function hydrateLegacyState(raw: Partial<MomentsState> | null | undefined): MomentsState {
  const base = createInitialState();
  if (!raw) return base;
  const activityRecords = deriveActivityRecords(raw);
  const state: MomentsState = {
    ...base,
    ...raw,
    xp: raw.xp ?? base.xp,
    moments: raw.moments ?? activityRecords.reduce((sum, record) => sum + record.momentsAwarded, 0),
    timeZone: raw.timeZone || base.timeZone,
    activeScreen: raw.activeScreen || base.activeScreen,
    streakDates: raw.streakDates || [],
    breathAttempts: raw.breathAttempts || [],
    meditationSessions: raw.meditationSessions || [],
    xpEvents: raw.xpEvents || [],
    achievements: raw.achievements || [],
    dayActivities: (raw.dayActivities || []).map((day) => ({
      ...emptyDayActivity(day.dateKey),
      ...day,
      checkInCount: typeof day.checkInCount === 'number' ? day.checkInCount : day.breathCount ?? 0,
      momentsEarned: typeof day.momentsEarned === 'number' ? day.momentsEarned : 0,
    })),
    rewardCooldowns: raw.rewardCooldowns || {},
    activityRecords,
    lifetimeStats: inferLifetimeStats(raw, activityRecords),
    currentTimeIso: raw.currentTimeIso || base.currentTimeIso,
    level: raw.xp ? levelFromXp(raw.xp) : (raw.level || 1),
    // Keep grants and spent dates in snapshot JSON across legacy inventory recalculation.
    freezeGrants: raw.freezeGrants ?? Math.max(1, Math.min(3, raw.streakFreezeInventory ?? 0)),
    frozenDates: raw.frozenDates ?? [],
    streakCompanions: raw.streakCompanions ?? {},
  };
  state.streakFreezeInventory = Math.max(0, state.freezeGrants - state.frozenDates.length);
  syncDerivedState(state);
  refreshStreak(state);
  return state;
}

export function getProfileProgressionData(state: MomentsState) {
  const progress = getLevelProgress(state.xp);
  return {
    userName: state.userName,
    level: progress.level,
    xp: state.xp,
    moments: state.moments,
    streak: state.currentStreak,
    lifetimeMinutes: state.lifetimeStats.meditationMinutes,
    lifetimeMeditationSessions: state.lifetimeStats.meditationSessions,
    lifetimeCheckIns: state.lifetimeStats.checkIns,
    streakFreezeCapacity: getStreakFreezeCapacity(progress.level),
    streakFreezesOwned: state.streakFreezeInventory,
    nextStreakFreezeUnlockLevel: getNextStreakFreezeUnlockLevel(progress.level),
    levelProgress: progress,
  };
}
