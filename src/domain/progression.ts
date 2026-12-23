export const PROGRESSION = {
  checkInReward: {
    xp: 55,
    moments: 7,
  },
  meditationRewards: {
    presets: {
      1: { xp: 77, moments: 7 },
      3: { xp: 222, moments: 7 },
      5: { xp: 333, moments: 7 },
      10: { xp: 555, moments: 7 },
      15: { xp: 777, moments: 7 },
    } as const,
    countUpBuckets: [
      { minMs: 0, maxMs: 60_000, xp: 0 },
      { minMs: 60_000, maxMs: 120_000, xp: 77 },
      { minMs: 120_000, maxMs: 180_000, xp: 144 },
      { minMs: 180_000, maxMs: 240_000, xp: 222 },
      { minMs: 240_000, maxMs: 300_000, xp: 308 },
      { minMs: 300_000, maxMs: 420_000, xp: 333 },
      { minMs: 420_000, maxMs: 600_000, xp: 444 },
      { minMs: 600_000, maxMs: 780_000, xp: 555 },
      { minMs: 780_000, maxMs: 900_000, xp: 669 },
      { minMs: 900_000, maxMs: Number.POSITIVE_INFINITY, xp: 777 },
    ] as const,
    moments: 7,
  },
  cooldownMs: 3 * 60 * 60 * 1000,
  level: {
    max: 99,
    level30StartXp: 36_600,
    level30StartingRequirement: 3_972.029,
    precision: 1_000_000_000,
  },
  streakFreezeCapacityByLevel: [
    { minLevel: 1, maxLevel: 9, capacity: 0 },
    { minLevel: 10, maxLevel: 29, capacity: 1 },
    { minLevel: 30, maxLevel: 39, capacity: 2 },
    { minLevel: 40, maxLevel: 49, capacity: 3 },
    { minLevel: 50, maxLevel: 59, capacity: 4 },
    { minLevel: 60, maxLevel: 99, capacity: 5 },
  ] as const,
} as const;

export type RewardCategory = 'check_in' | 'meditation';
export type RewardSourceType = 'take_a_moment' | 'meditation';

export interface RewardCooldowns {
  checkInLastAwardedAt?: string;
  meditationLastAwardedAt?: string;
}

export interface ProgressionActivityRecord {
  id: string;
  userId?: string;
  activityType: RewardSourceType;
  rewardCategory: RewardCategory;
  sourceId: string;
  completedAt: string;
  validatedDurationMinutes?: number;
  xpAwarded: number;
  momentsAwarded: number;
  rewardEligible: boolean;
  cooldownUntil?: string;
}

export interface LevelProgressSnapshot {
  level: number;
  currentXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpRemaining: number;
  progressPercent: number;
  isMaxLevel: boolean;
}

function clampLevel(level: number) {
  if (!Number.isFinite(level) || level < 1) return 1;
  return Math.min(PROGRESSION.level.max, Math.floor(level));
}

function growthRateForLevel(level: number) {
  if (level >= 30 && level < 40) return 0.04;
  if (level >= 40 && level < 50) return 0.03;
  if (level >= 50 && level < 60) return 0.025;
  if (level >= 60 && level < 70) return 0.02;
  if (level >= 70 && level < 80) return 0.015;
  if (level >= 80 && level < 90) return 0.01;
  if (level >= 90 && level < 99) return 0.005;
  return 0;
}

function buildLevelThresholds() {
  const thresholds: number[] = [0];

  for (let level = 2; level <= 30; level += 1) {
    let sum = 0;
    for (let n = 1; n < level; n += 1) {
      sum += Math.floor(n + 300 * 2 ** (n / 7));
    }
    thresholds[level] = Math.floor((2.7389059343 * sum) / 4);
  }

  thresholds[30] = PROGRESSION.level.level30StartXp;

  let requirement = PROGRESSION.level.level30StartingRequirement;
  let totalXp = PROGRESSION.level.level30StartXp;
  for (let level = 30; level < PROGRESSION.level.max; level += 1) {
    totalXp += requirement;
    thresholds[level + 1] = totalXp;
    requirement *= 1 + growthRateForLevel(level);
  }

  return thresholds;
}

const LEVEL_THRESHOLDS = buildLevelThresholds();

export function getLevelThreshold(level: number) {
  const normalized = clampLevel(level);
  return LEVEL_THRESHOLDS[normalized] ?? 0;
}

export function getDisplayLevelThreshold(level: number) {
  return Math.round(getLevelThreshold(level));
}

export function getLevelFromXp(totalXp: number) {
  if (!Number.isFinite(totalXp) || totalXp <= 0) return 1;

  let currentLevel = 1;
  for (let level = 2; level <= PROGRESSION.level.max; level += 1) {
    if (totalXp >= getLevelThreshold(level)) {
      currentLevel = level;
    } else {
      break;
    }
  }

  return currentLevel;
}

export function getLevelProgress(totalXp: number): LevelProgressSnapshot {
  const level = getLevelFromXp(totalXp);
  const currentLevelXp = getLevelThreshold(level);
  const isMaxLevel = level >= PROGRESSION.level.max;
  const nextLevelXp = isMaxLevel ? currentLevelXp : getLevelThreshold(level + 1);
  const xpIntoLevel = Math.max(0, totalXp - currentLevelXp);
  const xpRemaining = isMaxLevel ? 0 : Math.max(0, nextLevelXp - totalXp);
  const progressPercent = isMaxLevel
    ? 100
    : Math.max(0, Math.min(100, (xpIntoLevel / Math.max(1, nextLevelXp - currentLevelXp)) * 100));

  return {
    level,
    currentXp: totalXp,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpRemaining,
    progressPercent,
    isMaxLevel,
  };
}

export function xpToNextLevel(totalXp: number) {
  return getLevelProgress(totalXp).xpRemaining;
}

export function xpIntoCurrentLevel(totalXp: number) {
  return getLevelProgress(totalXp).xpIntoLevel;
}

export function levelProgressPercent(totalXp: number) {
  return getLevelProgress(totalXp).progressPercent;
}

export function isLevel99Reached(totalXp: number) {
  return getLevelFromXp(totalXp) >= PROGRESSION.level.max;
}

export function getCheckInRewardXp() {
  return PROGRESSION.checkInReward.xp;
}

export function getCheckInRewardMoments() {
  return PROGRESSION.checkInReward.moments;
}

export function getMeditationPresetRewardXp(minutes: 1 | 3 | 5 | 10 | 15) {
  return PROGRESSION.meditationRewards.presets[minutes].xp;
}

export function getMeditationPresetRewardMoments(minutes: 1 | 3 | 5 | 10 | 15) {
  return PROGRESSION.meditationRewards.presets[minutes].moments;
}

export function getMeditationRewardXpForValidatedDuration(validatedDurationMs: number) {
  if (!Number.isFinite(validatedDurationMs) || validatedDurationMs <= 0) return 0;
  for (const bucket of PROGRESSION.meditationRewards.countUpBuckets) {
    if (validatedDurationMs >= bucket.minMs && validatedDurationMs < bucket.maxMs) return bucket.xp;
  }
  return 0;
}

export function getMeditationRewardXpForMinutes(minutes: number) {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  const normalized = Math.floor(minutes);
  if (normalized in PROGRESSION.meditationRewards.presets) {
    return PROGRESSION.meditationRewards.presets[normalized as 1 | 3 | 5 | 10 | 15].xp;
  }
  return getMeditationRewardXpForValidatedDuration(normalized * 60_000);
}

export function getMeditationRewardMoments() {
  return PROGRESSION.meditationRewards.moments;
}

export function getRewardCooldownRemainingMs(lastAwardedAt?: string, now = Date.now()) {
  if (!lastAwardedAt) return 0;
  const elapsed = now - Date.parse(lastAwardedAt);
  return Math.max(0, PROGRESSION.cooldownMs - elapsed);
}

export function isRewardOnCooldown(lastAwardedAt?: string, now = Date.now()) {
  return getRewardCooldownRemainingMs(lastAwardedAt, now) > 0;
}

export function getNextRewardAvailability(lastAwardedAt?: string) {
  if (!lastAwardedAt) return undefined;
  const next = Date.parse(lastAwardedAt) + PROGRESSION.cooldownMs;
  return Number.isFinite(next) ? new Date(next).toISOString() : undefined;
}

export function getRewardCooldownSnapshot(cooldowns: RewardCooldowns, now = Date.now()) {
  return {
    checkIn: {
      lastAwardedAt: cooldowns.checkInLastAwardedAt,
      remainingMs: getRewardCooldownRemainingMs(cooldowns.checkInLastAwardedAt, now),
      nextAvailableAt: getNextRewardAvailability(cooldowns.checkInLastAwardedAt),
      onCooldown: isRewardOnCooldown(cooldowns.checkInLastAwardedAt, now),
    },
    meditation: {
      lastAwardedAt: cooldowns.meditationLastAwardedAt,
      remainingMs: getRewardCooldownRemainingMs(cooldowns.meditationLastAwardedAt, now),
      nextAvailableAt: getNextRewardAvailability(cooldowns.meditationLastAwardedAt),
      onCooldown: isRewardOnCooldown(cooldowns.meditationLastAwardedAt, now),
    },
  };
}

export function markRewardAwarded(cooldowns: RewardCooldowns, category: RewardCategory, awardedAt = new Date().toISOString()) {
  return {
    ...cooldowns,
    ...(category === 'check_in'
      ? { checkInLastAwardedAt: awardedAt }
      : { meditationLastAwardedAt: awardedAt }),
  };
}

export function getStreakFreezeCapacity(level: number) {
  const normalized = clampLevel(level);
  return (
    PROGRESSION.streakFreezeCapacityByLevel.find(
      (entry) => normalized >= entry.minLevel && normalized <= entry.maxLevel,
    )?.capacity ?? 0
  );
}

export function getNextStreakFreezeUnlockLevel(level: number) {
  const normalized = clampLevel(level);
  if (normalized < 10) return 10;
  if (normalized < 30) return 30;
  if (normalized < 40) return 40;
  if (normalized < 50) return 50;
  if (normalized < 60) return 60;
  return null;
}

export function buildLevelProgressBar(totalXp: number, segments = 10) {
  const progress = levelProgressPercent(totalXp);
  const filled = Math.round((progress / 100) * segments);
  return `${'█'.repeat(filled)}${'░'.repeat(Math.max(0, segments - filled))}`;
}
