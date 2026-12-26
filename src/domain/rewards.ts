import type { CompanionId } from '../../assets/companions/catalog';
import { catalog, reconcile } from './achievements';
import { earned } from './companions';
import { finishMeditation, recordBreathAttempt } from './moments';
import { getLevelFromXp } from './progression';
import { banners, canUse, type Banner } from './banners';
import type { MomentsState } from './types';
export type Stage =
  | { kind: 'complete' }
  | { kind: 'streak'; day: string; count: number }
  | { kind: 'level'; before: number; after: number; xp: number }
  | { kind: 'friend'; id: CompanionId; duos?: string[] }
  | { kind: 'collection'; id: CompanionId; duos: string[] }
  | { kind: 'badges'; ids: string[]; bonus: number };
export type Receipt = {
  source: string;
  beforeXP: number;
  afterXP: number;
  beforeMinutes: number;
  afterMinutes: number;
  breath: boolean;
  index: number;
  stages: Stage[];
};
export function baseline(s: MomentsState) {
  return { xp: s.xp, ids: s.achievements.map((a) => a.id) };
}
function additions(old: ReturnType<typeof baseline>, next: MomentsState): Stage[] {
  const stages: Stage[] = [];
  const before = getLevelFromXp(old.xp),
    after = getLevelFromXp(next.xp);
  if (after > before) stages.push({ kind: 'level', before, after, xp: next.xp });
  const fresh = catalog.filter(
    (b) => !old.ids.includes(b.id) && next.achievements.some((a) => a.id === b.id),
  );
  const owned = old.ids
    .filter((key) => key.startsWith('companion-'))
    .map((key) => key.slice(10) as CompanionId);
  for (const badge of fresh)
    if (badge.id.startsWith('companion-')) {
      const id = badge.id.slice(10) as CompanionId;
      owned.push(id);
      const duos = banners
        .filter((b) => b.cast.length === 2 && b.cast.includes(id) && canUse(b, owned))
        .map((b) => b.name);
      stages.push({ kind: 'friend', id }, { kind: 'collection', id, duos });
    }
  const badges = fresh.filter((b) => b.xp > 0);
  if (badges.length)
    stages.push({
      kind: 'badges',
      ids: badges.map((a) => a.id),
      bonus: badges.reduce((n, b) => n + b.xp, 0),
    });
  return stages;
}
export function finishPractice(s: MomentsState, breath: boolean) {
  if (s.receipt || (!breath && !s.activeSessionId)) return s;
  const next: MomentsState = JSON.parse(JSON.stringify(s));
  const old = (!breath && s.sessionStart) || baseline(s);
  if (breath) recordBreathAttempt(next);
  else finishMeditation(next, s.activeSessionId!);
  reconcile(next);
  next.activeScreen = 'home';
  next.sessionStart = undefined;
  // Snapshot the earned day so a resumed receipt keeps its original week and count.
  const stages: Stage[] = [{ kind: 'complete' }];
  const day = next.lastCheckInDateKey;
  if (day && next.streakDates.includes(day) && !s.streakDates.includes(day))
    stages.push({ kind: 'streak', day, count: next.currentStreak });
  next.receipt = {
    source: breath ? next.breathAttempts[0].id : s.activeSessionId!,
    beforeXP: old.xp,
    afterXP: next.xp,
    beforeMinutes: s.totalMinutes,
    afterMinutes: next.totalMinutes,
    breath,
    index: 0,
    stages: [...stages, ...additions(old, next)],
  };
  return next;
}
export function equip(s: MomentsState, id: CompanionId) {
  if (!earned(s).includes(id) || s.companion === id) return s;
  const equipped = Array.from(new Set([...(s.equipped ?? []), id]));
  const next = {
    ...s,
    companion: id,
    equipped,
    returnedToLily: s.returnedToLily || (id === 'lily' && equipped.length >= 6),
  };
  reconcile(next);
  if (s.receipt)
    next.receipt = { ...s.receipt, stages: [...s.receipt.stages, ...additions(baseline(s), next)] };
  return next;
}
export function equipBanner(state: MomentsState, banner: Banner) {
  if (state.bannerId === banner.id || !canUse(banner, earned(state))) return state;
  return { ...state, bannerId: banner.id };
}

// The receipt is a read-only accounting of completed work. An old tap cannot skip a later page.
export function advance(s: MomentsState, index: number, use = false): MomentsState {
  const r = s.receipt;
  if (!r || index !== r.index) return s;
  const stage = r.stages[index];
  let next = s;
  if (use && stage.kind === 'friend') next = equip(s, stage.id);
  if (use && stage.kind === 'collection') {
    const banner = banners.find(b => b.id === stage.id);
    if (banner) next = equipBanner(s, banner);
  }
  const pending = next.receipt!;
  return {
    ...next,
    receipt: index + 1 < pending.stages.length ? { ...pending, index: index + 1 } : undefined,
  };
}

export function accountReveals(old: MomentsState, next: MomentsState, fromGallery = false) {
  const stages = additions(baseline(old), next);
  if (stages.some((a) => a.kind === 'friend') || (fromGallery && stages.length > 0)) {
    next.receipt = {
      source: (fromGallery ? 'gallery-' : 'profile-') + next.achievements.length,
      breath: false,
      beforeXP: old.xp,
      afterXP: next.xp,
      beforeMinutes: old.totalMinutes,
      afterMinutes: next.totalMinutes,
      index: 0,
      stages,
    };
  }
  return next;
}
