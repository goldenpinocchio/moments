import { hydrateLegacyState, createInitialState } from '../domain/moments';
import type { MomentsState } from '../domain/types';

const KEY = 'moments-state-v1';

export function loadMomentsState(): MomentsState {
  if (typeof window === 'undefined') return createInitialState();
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return createInitialState();
  try {
    return hydrateLegacyState(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

export function saveMomentsState(state: MomentsState) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEY, JSON.stringify(state));
}
