import type { MomentsState } from '../../domain/types';

export interface MomentsRepository {
  readonly mode: 'local' | 'supabase';
  load(): Promise<MomentsState>;
  save(state: MomentsState): Promise<void>;
}
