import type { Receipt, Stage } from '../domain/rewards';

function isUnlock(stage: Stage) {
  return stage.kind === 'friend' || stage.kind === 'collection' || stage.kind === 'badges';
}

// Derive the order from the saved receipt so resuming or equipping keeps the sequence.
export function rewardCue({ stages, index }: Pick<Receipt, 'stages' | 'index'>) {
  const current = stages[index];
  if (current.kind === 'streak') return 'streak';
  if (!isUnlock(current)) return 'unlock';
  const earlier = stages.slice(0, index).filter(isUnlock).length;
  return earlier % 2 === 0 ? 'unlock' : 'unlock2';
}
