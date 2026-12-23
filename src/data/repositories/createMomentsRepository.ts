import { createLocalMomentsRepository } from './localMomentsRepository';
import { createSupabaseMomentsRepository } from './supabaseMomentsRepository';
import type { MomentsRepository } from './momentsRepository';

export function createMomentsRepository(): MomentsRepository {
  return createSupabaseMomentsRepository() ?? createLocalMomentsRepository();
}
