export type MomentMode = 'countup' | 'countdown';
export type SessionState = 'idle' | 'active' | 'paused' | 'completed';
export type ScreenKey = 'home' | 'breath' | 'meditation' | 'progress' | 'social' | 'profile';

export interface BreathPhase {
  label: string;
  seconds: number;
}

export interface BreathAttempt {
  id: string;
  startedAt: string;
  completedAt?: string;
  dateKey: string;
  rewarded: boolean;
}

export interface MeditationSession {
  id: string;
  mode: MomentMode;
  durationMinutes?: number;
  startedAt: string;
  pausedAt?: string;
  accumulatedPauseMs: number;
  completedAt?: string;
  state: SessionState;
  dateKey: string;
  rewarded: boolean;
}

export interface XpEvent {
  id: string;
  createdAt: string;
  type: 'check_in' | 'meditation' | 'streak' | 'achievement';
  amount: number;
  sourceId: string;
  note: string;
}

export interface Achievement {
  id: string;
  title: string;
  unlockedAt: string;
}

export interface DayActivity {
  dateKey: string;
  breathCount: number;
  checkInCount: number;
  meditationCount: number;
  meditationMinutes: number;
  xpEarned: number;
  momentsEarned: number;
}

export interface RewardCooldowns {
  checkInLastAwardedAt?: string;
  meditationLastAwardedAt?: string;
}

export interface ProgressionActivityRecord {
  id: string;
  activityType: 'take_a_moment' | 'meditation';
  rewardCategory: 'check_in' | 'meditation';
  sourceId: string;
  completedAt: string;
  validatedDurationMinutes?: number;
  xpAwarded: number;
  momentsAwarded: number;
  rewardEligible: boolean;
  cooldownUntil?: string;
}

export interface LifetimeStats {
  meditationMinutes: number;
  meditationSessions: number;
  checkIns: number;
}

export interface MomentsState {
  activeMilestoneId?: string;
  changedAt?: Record<string, number>;
  preferences?: Record<string, unknown>;
  companion?: import('../../assets/companions/catalog').CompanionId;
  bannerId?:string;
  receipt?:import('./rewards').Receipt;
  sessionStart?:{xp:number;ids:string[]};
  badgeMode?: string;
  joined?: string;
  rosterVersion?:number;
  triedChimes?:string[];
  backgrounds?:string[];
  seasons?:string[];
  equippedSince?:number;
  pairUsed?:boolean;
  reviewedHistory?:boolean;
  nicknameChanges?: number;
  equipped?: string[];
  usedDark?: boolean;
  restoredLight?: boolean;
  returnedToLily?: boolean;
  nicknameUpdated?: boolean;
  welcomed?: boolean;
  userName: string;
  timeZone: string;
  activeScreen: ScreenKey;
  xp: number;
  moments: number;
  level: number;
  totalMinutes: number;
  currentStreak: number;
  longestStreak: number;
  streakFreezeInventory: number;
  freezeGrants: number;
  unlocked70K?: boolean;
  frozenDates: string[];
  streakCompanions: Record<string, import('../../assets/companions/catalog').CompanionId>;
  lastCheckInDateKey?: string;
  streakDates: string[];
  breathAttempts: BreathAttempt[];
  meditationSessions: MeditationSession[];
  xpEvents: XpEvent[];
  achievements: Achievement[];
  dayActivities: DayActivity[];
  rewardCooldowns: RewardCooldowns;
  activityRecords: ProgressionActivityRecord[];
  lifetimeStats: LifetimeStats;
  activeSessionId?: string;
  currentTimeIso: string;
}
