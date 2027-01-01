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
  freezeCapacity: 3,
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

// Each band counts transitions, beginning at the first cost in that band.
const bands = [[9,55],[10,45],[10,35],[10,25],[10,20],[Infinity,15]] as const;
export function getLevelThreshold(level:number) {
  if (!Number.isSafeInteger(level)||level<1) throw new RangeError("Invalid level");
  let remaining=level-1, cost=555, xp=0;
  for (const [width,step] of bands) {
    const n=Math.min(remaining,width);
    xp+=n*cost+step*n*(n-1)/2;
    cost+=n*step;
    remaining-=n;
    if (!remaining) break;
  }
  return xp;
}
export const getDisplayLevelThreshold=getLevelThreshold;
export function getLevelFromXp(xp:number) {
  if(!Number.isFinite(xp)||xp<=0)return 1;
  let low=1, high=2;
  while(getLevelThreshold(high)<=xp) high*=2;
  while(high-low>1){
    const mid=Math.floor((high+low)/2);
    if(getLevelThreshold(mid)<=xp)low=mid;
    else high=mid;
  }
  return low;
}

export function getLevelProgress(totalXp: number): LevelProgressSnapshot {
  const level = getLevelFromXp(totalXp);
  const currentLevelXp = getLevelThreshold(level);
  const isMaxLevel = false;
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
  return false;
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

export function getStreakFreezeCapacity(_level: number) {
  return PROGRESSION.freezeCapacity;
}

export function getNextStreakFreezeUnlockLevel(level: number) {
  return level + 1;
}

export function buildLevelProgressBar(totalXp: number, segments = 10) {
  const progress = levelProgressPercent(totalXp);
  const filled = Math.round((progress / 100) * segments);
  return `${'█'.repeat(filled)}${'░'.repeat(Math.max(0, segments - filled))}`;
}
