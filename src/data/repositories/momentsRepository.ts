import type { MomentsState } from '../../domain/types';

export interface MomentsRepository {
  readonly mode: 'local' | 'supabase';
  load(expected?: string, transfer?: MomentsState): Promise<MomentsState>;
  stage?(id: string, state: MomentsState): Promise<void>;
  sync?(state: MomentsState, poll: boolean, accept: (next: MomentsState) => boolean): Promise<void>;
  checkpoint?(id: string, state: MomentsState): Promise<void>;
  save(state: MomentsState): Promise<void>;
}
