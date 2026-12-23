import type { MomentsState, XpEvent } from './types';
import { levelFromXp } from './gamification';
import { nowIso } from './time';

export type EconomicRewardStatus = 'pending' | 'approved' | 'submitted' | 'confirmed' | 'failed' | 'reversed';

export interface EconomicRewardCandidate {
  userId: string;
  rewardType: string;
  amount: number;
  sourceEventType: XpEvent['type'];
  sourceEventId: string;
  status: 'pending';
  network?: string | null;
  assetIdentifier?: string | null;
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

export function awardXp(state: MomentsState, event: Omit<XpEvent, 'id' | 'createdAt'>) {
  const xpEvent: XpEvent = {
    id: uid('xp'),
    createdAt: nowIso(),
    ...event,
  };

  state.xpEvents = [xpEvent, ...state.xpEvents];
  state.xp += xpEvent.amount;
  state.level = levelFromXp(state.xp);
  return xpEvent;
}

export function planEconomicRewardCandidates(input: {
  userId: string;
  sourceEventType: XpEvent['type'];
  sourceEventId: string;
  amount: number;
  rewardType?: string;
  network?: string | null;
  assetIdentifier?: string | null;
}): EconomicRewardCandidate[] {
  if (input.amount <= 0) return [];

  return [
    {
      userId: input.userId,
      rewardType: input.rewardType ?? 'future_token_reward',
      amount: input.amount,
      sourceEventType: input.sourceEventType,
      sourceEventId: input.sourceEventId,
      status: 'pending',
      network: input.network ?? null,
      assetIdentifier: input.assetIdentifier ?? null,
    },
  ];
}
