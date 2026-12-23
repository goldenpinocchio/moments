import {
  getCheckInRewardXp,
  getDisplayLevelThreshold,
  getLevelFromXp,
  getLevelProgress,
  getLevelThreshold,
  getMeditationPresetRewardXp,
  getMeditationRewardXpForMinutes,
  getMeditationRewardXpForValidatedDuration,
  getNextStreakFreezeUnlockLevel,
  getStreakFreezeCapacity,
  isLevel99Reached,
  levelProgressPercent,
  xpIntoCurrentLevel,
  xpToNextLevel as computeXpToNextLevel,
} from './progression';

export const levelFromXp = getLevelFromXp;
export const xpToNextLevel = computeXpToNextLevel;
export const getLevelSnapshot = getLevelProgress;
export const getLevelThresholdAt = getLevelThreshold;
export const getDisplayLevelThresholdAt = getDisplayLevelThreshold;
export const progressPercentFromTotal = levelProgressPercent;
export const currentLevelXpFromTotal = xpIntoCurrentLevel;
export const maxLevelReached = isLevel99Reached;
export const streakFreezeCapacityForLevel = getStreakFreezeCapacity;
export const nextStreakFreezeUnlockLevel = getNextStreakFreezeUnlockLevel;

export function xpForBreath() {
  return getCheckInRewardXp();
}

export function xpForMeditation(minutes: number, completed = true) {
  if (completed && [1, 3, 5, 10, 15].includes(minutes)) {
    return getMeditationPresetRewardXp(minutes as 1 | 3 | 5 | 10 | 15);
  }
  return getMeditationRewardXpForMinutes(minutes);
}

export function xpForMeditationValidatedDuration(validatedDurationMs: number) {
  return getMeditationRewardXpForValidatedDuration(validatedDurationMs);
}

export function xpForStreak() {
  return 0;
}
