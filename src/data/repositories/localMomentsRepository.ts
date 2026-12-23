import AsyncStorage from '@react-native-async-storage/async-storage';
import { createInitialState, hydrateLegacyState } from '../../domain/moments';
import type { MomentsState } from '../../domain/types';
import type { MomentsRepository } from './momentsRepository';

const DEFAULT = 'moments-state-v1';

async function readStoredState(KEY: string): Promise<MomentsState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return createInitialState();
    return hydrateLegacyState(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

async function writeStoredState(KEY: string, state: MomentsState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

export function createLocalMomentsRepository(KEY = DEFAULT): MomentsRepository {
  return {
    mode: 'local',
    load: () => readStoredState(KEY),
    save: (state) => writeStoredState(KEY, state),
  };
}
