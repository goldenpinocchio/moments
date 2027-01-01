import { describe, expect, test, vi } from 'vitest';
import {
  createInitialState,
  finishMeditation,
  pauseMeditation,
  getCompletionSummary,
  getCountdownRemainingMs,
  getMeditationElapsedMs,
  getProfileProgressionData,
  hydrateLegacyState,
  recordBreathAttempt,
  recordTakeAMoment,
  startMeditation,
} from './moments';
import {
  getDisplayLevelThresholdAt,
  getLevelSnapshot,
  getLevelThresholdAt,
  levelFromXp,
  maxLevelReached,
  nextStreakFreezeUnlockLevel,
  progressPercentFromTotal,
  streakFreezeCapacityForLevel,
  xpForBreath,
  xpForMeditation,
  xpForMeditationValidatedDuration,
  xpToNextLevel,
} from './gamification';
import { dateKeyFor } from './time';

function stateWithUtcTimezone() {
  const state = createInitialState();
  state.timeZone = 'UTC';
  return state;
}

function fullDayActivity(dateKey: string, overrides: Record<string, unknown> = {}): any {
  return {
    dateKey,
    breathCount: 0,
    checkInCount: 0,
    meditationCount: 0,
    meditationMinutes: 0,
    xpEarned: 0,
    momentsEarned: 0,
    ...overrides,
  };
}

describe('final progression values', () => {
  test('check-in and meditation reward values are fixed', () => {
    expect(xpForBreath()).toBe(55);
    expect(xpForMeditation(1, true)).toBe(77);
    expect(xpForMeditation(3, true)).toBe(222);
    expect(xpForMeditation(5, true)).toBe(333);
    expect(xpForMeditation(10, true)).toBe(555);
    expect(xpForMeditation(15, true)).toBe(777);
  });

  test('count-up meditation buckets use validated duration', () => {
    expect(xpForMeditationValidatedDuration(59_000)).toBe(0);
    expect(xpForMeditationValidatedDuration(60_000)).toBe(77);
    expect(xpForMeditationValidatedDuration(119_999)).toBe(77);
    expect(xpForMeditationValidatedDuration(120_000)).toBe(144);
    expect(xpForMeditationValidatedDuration(179_999)).toBe(144);
    expect(xpForMeditationValidatedDuration(180_000)).toBe(222);
    expect(xpForMeditationValidatedDuration(239_999)).toBe(222);
    expect(xpForMeditationValidatedDuration(240_000)).toBe(308);
    expect(xpForMeditationValidatedDuration(299_999)).toBe(308);
    expect(xpForMeditationValidatedDuration(300_000)).toBe(333);
    expect(xpForMeditationValidatedDuration(419_999)).toBe(333);
    expect(xpForMeditationValidatedDuration(420_000)).toBe(444);
    expect(xpForMeditationValidatedDuration(599_999)).toBe(444);
    expect(xpForMeditationValidatedDuration(600_000)).toBe(555);
    expect(xpForMeditationValidatedDuration(779_999)).toBe(555);
    expect(xpForMeditationValidatedDuration(780_000)).toBe(669);
  });

  test('level thresholds are anchored to the approved values', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(getLevelThresholdAt(1)).toBe(0);
    expect(getLevelThresholdAt(30)).toBe(36_075);
    expect(getDisplayLevelThresholdAt(99)).toBe(207_940);
    expect(getLevelSnapshot(36_074).level).toBe(29);
    expect(getLevelSnapshot(36_075).level).toBe(30);
    expect(getLevelSnapshot(207_939).level).toBe(98);
    expect(getLevelSnapshot(207_940).level).toBe(99);
    expect(maxLevelReached(207_940)).toBe(false);
    expect(xpToNextLevel(0)).toBeGreaterThan(0);
  });

  test('derived level helpers stay deterministic', () => {
    const snapshot = getLevelSnapshot(1_220);
    expect(snapshot.level).toBeGreaterThan(1);
    expect(progressPercentFromTotal(1_220)).toBeGreaterThan(0);
    expect(streakFreezeCapacityForLevel(1)).toBe(3);
    expect(streakFreezeCapacityForLevel(99)).toBe(3);
    expect(nextStreakFreezeUnlockLevel(9)).toBe(10);
    expect(nextStreakFreezeUnlockLevel(99)).toBe(100);
  });
});

describe('reward flow', () => {
  test('take a moment awards XP, moments, streak qualification, and stores a record', () => {
    const state = stateWithUtcTimezone();
    const attempt = recordBreathAttempt(state);

    expect(attempt.rewarded).toBe(true);
    expect(state.breathAttempts).toHaveLength(1);
    expect(state.activityRecords).toHaveLength(1);
    expect(state.currentStreak).toBe(1);
    expect(state.xp).toBe(55);
    expect(state.moments).toBe(7);
    expect(state.lifetimeStats.checkIns).toBe(1);
    expect(state.dayActivities[0].checkInCount).toBe(1);
    expect(state.dayActivities[0].momentsEarned).toBe(7);
  });

  test('check-in cooldown blocks XP and moments but still records a qualifying activity', () => {
    const state = stateWithUtcTimezone();
    const today = dateKeyFor(new Date(), 'UTC');
    state.rewardCooldowns.checkInLastAwardedAt = new Date(Date.now() - 30 * 60_000).toISOString();
    state.dayActivities = [fullDayActivity(today)];

    const attempt = recordTakeAMoment(state, 'checkin-cooldown');

    expect(attempt.rewarded).toBe(false);
    expect(state.xp).toBe(0);
    expect(state.moments).toBe(0);
    expect(state.lifetimeStats.checkIns).toBe(1);
    expect(state.activityRecords[0].rewardEligible).toBe(false);
    expect(state.dayActivities[0].checkInCount).toBe(1);
    expect(state.dayActivities[0].momentsEarned).toBe(0);
  });

  test('meditation cooldown is independent from check-in cooldown', () => {
    const state = stateWithUtcTimezone();
    state.rewardCooldowns.checkInLastAwardedAt = new Date(Date.now() - 5 * 60_000).toISOString();

    const session = startMeditation(state, 'countdown', 10, 'med-free');
    session.startedAt = new Date(Date.now() - 11 * 60_000).toISOString();
    const finished = finishMeditation(state, session.id);

    expect(finished?.rewarded).toBe(true);
    expect(state.xp).toBe(555);
    expect(state.moments).toBe(7);
    expect(state.rewardCooldowns.checkInLastAwardedAt).toBeDefined();
    expect(state.rewardCooldowns.meditationLastAwardedAt).toBeDefined();
  });

  test('meditation cooldown blocks only meditation rewards', () => {
    const state = stateWithUtcTimezone();
    const checkIn = recordTakeAMoment(state, 'checkin-1');
    expect(checkIn.rewarded).toBe(true);

    state.rewardCooldowns.meditationLastAwardedAt = new Date(Date.now() - 30 * 60_000).toISOString();
    const session = startMeditation(state, 'countdown', 10, 'med-cooldown');
    session.startedAt = new Date(Date.now() - 11 * 60_000).toISOString();
    const finished = finishMeditation(state, session.id);

    expect(finished?.rewarded).toBe(false);
    expect(state.xp).toBe(55);
    expect(state.moments).toBe(7);
    expect(state.dayActivities[0].meditationCount).toBe(1);
    expect(state.dayActivities[0].momentsEarned).toBe(7);
  });

  test('duplicate source ids do not double-award XP', () => {
    const state = stateWithUtcTimezone();

    const first = recordTakeAMoment(state, 'stable-checkin-id');
    const second = recordTakeAMoment(state, 'stable-checkin-id');

    expect(first.rewarded).toBe(true);
    expect(second.rewarded).toBe(true);
    expect(state.xp).toBe(55);
    expect(state.activityRecords).toHaveLength(1);
  });

  test('completed meditation awards based on validated duration and updates lifetime stats', () => {
    const state = stateWithUtcTimezone();
    const session = startMeditation(state, 'countup', undefined, 'med-1');
    session.startedAt = new Date(Date.now() - 10 * 60_000).toISOString();

    const finished = finishMeditation(state, session.id);

    expect(finished?.rewarded).toBe(true);
    expect(state.lifetimeStats.meditationSessions).toBe(1);
    expect(state.lifetimeStats.meditationMinutes).toBe(10);
    expect(state.totalMinutes).toBe(10);
    expect(state.activityRecords[0].xpAwarded).toBe(555);
    expect(state.activityRecords[0].momentsAwarded).toBe(7);
  });

  test('ending while paused credits active whole minutes just once', () => {
    const state = stateWithUtcTimezone();
    const session = startMeditation(state, 'countdown', 5, 'partial');
    session.startedAt = new Date(Date.now() - 510_000).toISOString();
    session.accumulatedPauseMs = 60_000;
    pauseMeditation(state, session.id);
    session.pausedAt = new Date(Date.now() - 300_000).toISOString();
    finishMeditation(state, session.id);
    finishMeditation(state, session.id);
    expect(state.currentStreak).toBe(1);
    expect(state.totalMinutes).toBe(2);
    expect(state.dayActivities[0].meditationMinutes).toBe(2);
    expect(state.lifetimeStats.meditationMinutes).toBe(2);
    expect(state.lifetimeStats.meditationSessions).toBe(1);
    expect(state.xp).toBe(144);
    expect(state.activityRecords).toHaveLength(1);
    expect(state.activityRecords[0].validatedDurationMinutes).toBe(2);
    expect(hydrateLegacyState({...state, activityRecords: []}).activityRecords[0].xpAwarded).toBe(144);
  });

  test('early end on cooldown still logs time and streak', () => {
    const state = stateWithUtcTimezone();
    state.rewardCooldowns.meditationLastAwardedAt = new Date().toISOString();
    const session = startMeditation(state, 'countdown', 5);
    session.startedAt = new Date(Date.now() - 75_000).toISOString();
    finishMeditation(state, session.id);
    expect(state.xp).toBe(0);
    expect(state.currentStreak).toBe(1);
    expect(state.totalMinutes).toBe(1);
  });

  test('ending before one active minute does not log a session', () => {
    const state = stateWithUtcTimezone();
    const session = startMeditation(state, 'countdown', 15, 'med-abort');
    session.startedAt = new Date(Date.now() - 50_000).toISOString();

    const finished = finishMeditation(state, session.id);

    expect(finished?.rewarded).toBe(false);
    expect(state.lifetimeStats.meditationSessions).toBe(0);
    expect(state.lifetimeStats.meditationMinutes).toBe(0);
    expect(state.xp).toBe(0);
    expect(state.moments).toBe(0);
  });
});

describe('timers and summaries', () => {
  test('countdown sessions report remaining time correctly after completion', () => {
    const session = {
      id: 'med_1',
      mode: 'countdown' as const,
      durationMinutes: 5,
      startedAt: new Date(Date.now() - 6 * 60_000).toISOString(),
      accumulatedPauseMs: 0,
      state: 'active' as const,
      dateKey: '2024-01-01',
      rewarded: false,
    };

    expect(getMeditationElapsedMs(session)).toBeGreaterThanOrEqual(6 * 60_000 - 5_000);
    expect(getCountdownRemainingMs(session)).toBe(0);
  });

  test('paused sessions subtract accumulated pause time from elapsed time', () => {
    const session = {
      id: 'med_2',
      mode: 'countup' as const,
      startedAt: new Date(Date.now() - 20 * 60_000).toISOString(),
      pausedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
      accumulatedPauseMs: 10 * 60_000,
      state: 'paused' as const,
      dateKey: '2024-01-01',
      rewarded: false,
    };

    expect(getMeditationElapsedMs(session)).toBeGreaterThanOrEqual(5 * 60_000 - 5_000);
  });

  test('profile progression data exposes level, streak, moments, and lifetime totals', () => {
    const state = stateWithUtcTimezone();
    recordBreathAttempt(state);
    const profile = getProfileProgressionData(state);

    expect(profile.level).toBe(1);
    expect(profile.xp).toBe(55);
    expect(profile.moments).toBe(7);
    expect(profile.lifetimeCheckIns).toBe(1);
    expect(profile.streakFreezeCapacity).toBe(3);
  });

  test('completion summary includes level progress and cooldown state', () => {
    const state = stateWithUtcTimezone();
    recordBreathAttempt(state);
    const summary = getCompletionSummary(state);

    expect(summary.todayCompleted).toBe(true);
    expect(summary.xpToNext).toBeGreaterThan(0);
    expect(summary.levelProgress.level).toBe(1);
    expect(summary.rewardCooldowns.checkIn.onCooldown).toBe(true);
  });
});

describe('legacy hydration', () => {
  test('hydrates legacy state and derives the new progression fields', () => {
    const state = hydrateLegacyState({
      userName: 'Legacy',
      xp: 55,
      breathAttempts: [
        {
          id: 'legacy-checkin',
          startedAt: '2024-01-01T00:00:00.000Z',
          completedAt: '2024-01-01T00:00:10.000Z',
          dateKey: '2024-01-01',
          rewarded: true,
        },
      ],
      meditationSessions: [],
      dayActivities: [
        {
          dateKey: '2024-01-01',
          breathCount: 1,
          meditationCount: 0,
          meditationMinutes: 0,
          xpEarned: 55,
          checkInCount: 1,
          momentsEarned: 7,
        },
      ],
      rewardCooldowns: {
        checkInLastAwardedAt: '2024-01-01T00:00:00.000Z',
      },
    });

    expect(state.level).toBe(1);
    expect(state.moments).toBe(7);
    expect(state.activityRecords).toHaveLength(1);
    expect(state.lifetimeStats.checkIns).toBe(1);
  });
});

describe('timezone handling', () => {
  test('date keys respect the supplied timezone boundary', () => {
    const utc = new Date('2024-01-01T00:30:00.000Z');

    expect(dateKeyFor(utc, 'UTC')).toBe('2024-01-01');
    expect(dateKeyFor(utc, 'America/Los_Angeles')).toBe('2023-12-31');
  });
});

test('first companion stays on each day and freezes survive reloading without granting practice credit', () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2026-01-31T12:00Z'));
    const state = stateWithUtcTimezone();
    expect(state.streakFreezeInventory).toBe(1);
    recordBreathAttempt(state);
    state.companion = 'cloud';
    recordBreathAttempt(state);
    vi.advanceTimersByTime(2 * 86400000);
    const restored = hydrateLegacyState(state);
    expect(restored.frozenDates).toEqual(['2026-02-01']);
    expect(restored.streakFreezeInventory).toBe(0);
    const session = startMeditation(restored, 'countdown', 10);
    vi.advanceTimersByTime(600000);
    finishMeditation(restored, session.id);
    expect(restored.currentStreak).toBe(2);
    expect(restored.streakDates).toEqual(['2026-01-31','2026-02-02']);
    expect(restored.streakCompanions).toEqual({'2026-01-31':'lily','2026-02-02':'cloud'});
    expect(restored.streakFreezeInventory).toBe(1);
    expect(hydrateLegacyState(restored).streakFreezeInventory).toBe(1);
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(4 * 3600000);
      const next = startMeditation(restored, 'countdown', 15);
      vi.advanceTimersByTime(900000);
      finishMeditation(restored, next.id);
    }
    expect(restored.streakFreezeInventory).toBe(3);
  } finally {
    vi.useRealTimers();
  }
});
