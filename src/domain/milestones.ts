import type { CompanionId } from '../../assets/companions/catalog';
import awards from './awards.json';
import { companionMetrics, earned, rules } from './companions';
import { getLevelProgress, getMeditationPresetRewardXp } from './progression';
import { dateKeyFor } from './time';
import type { MomentsState } from './types';

// Only suggest goals reachable through the practice buttons. Secrets, signup,
// seasonal and customization rewards remain discoveries in the Badge Book.
const units = {
  sessions: 'meditation', breaths: 'guided breath', minutes: 'minute',
  days: 'practice day', streak: 'day', mornings: 'morning', evenings: 'evening', level: 'level',
};
type Metric = keyof typeof units;
type Badge = typeof awards[number];

export interface Milestone {
  id: string;
  metric: Metric;
  target: number;
  current: number;
  companion?: CompanionId;
  badge?: Badge;
  title: string;
  detail: string;
  percent: number;
}

export function selectMilestone(state: MomentsState, activeId = state.activeMilestoneId): Milestone {
  const metrics = companionMetrics(state);
  const owned = earned(state, metrics);
  const unlocked = new Set(state.achievements.map(a => a.id));
  const level = getLevelProgress(state.xp);
  const current = { ...metrics, days: new Set(state.streakDates).size, streak: state.currentStreak };
  const now = new Date();
  const today = dateKeyFor(now, state.timeZone);
  const fmt = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', hourCycle: 'h23', timeZone: state.timeZone,
  });
  const hour = Number(fmt.format(now));
  const inWindow = (metric: Metric, h: number) =>
    metric === 'mornings' ? h >= 4 && h < 9 : h >= 19;
  const goals = new Map<Metric, Milestone>();

  function consider(metric: Metric, target: number, badge?: Badge, companion?: CompanionId) {
    const value = current[metric];
    const previous = goals.get(metric);
    if (value >= target || (previous && previous.target < target)) return;
    if (metric === 'level' && target !== level.level + 1) return;
    if (metric === 'streak' && state.longestStreak >= target) return;
    if ((metric === 'days' || metric === 'streak') && state.streakDates.includes(today)) return;
    if (metric === 'mornings' || metric === 'evenings') {
      if (!inWindow(metric, hour) || !value) return;
      if (state.activityRecords.some(r => r.activityType === 'meditation' &&
        dateKeyFor(new Date(r.completedAt), state.timeZone) === today &&
        inWindow(metric, Number(fmt.format(new Date(r.completedAt)))))) return;
    }
    if (previous?.target === target) {
      badge ??= previous.badge;
      companion ??= previous.companion;
    }
    const left = target - value;
    const count = left + ' more ' + units[metric] + (left === 1 ? '' : 's');
    const detail = metric === 'level' ? level.xpRemaining + ' XP to Level ' + target
      : metric === 'evenings' ? count + ' from 7 PM to midnight'
      : metric === 'mornings' ? count + ' from 4 to 9 AM'
      : metric === 'minutes' ? 'Meditate for ' + left + ' more min'
      : metric === 'streak' ? count + ' for a ' + target + '-day streak'
      : count;
    goals.set(metric, {
      id: companion ? 'companion:' + companion : metric + ':' + target,
      metric, target, current: value, companion, badge,
      title: companion ? 'Unlock ' + rules[companion][0] : badge?.title ?? 'Reach Level ' + target,
      detail, percent: metric === 'level' ? level.progressPercent : 100 * value / target,
    });
  }

  for (const badge of awards) {
    if (!badge.hidden && !unlocked.has(badge.id) && Object.hasOwn(units, badge.metric))
      consider(badge.metric as Metric, badge.target, badge);
  }
  for (const id of Object.keys(rules) as CompanionId[]) {
    const [, , metric, target] = rules[id];
    if (!owned.includes(id) && Object.hasOwn(units, metric))
      consider(metric as Metric, target, undefined, id);
  }
  // A real next level always exists, even after the last named badge.
  consider('level', level.level + 1);

  // Compare effort in practices, not raw counts of minutes vs sessions.
  // A nearby unlock takes priority. Keep a saved target within the same
  // priority band, but don't let an idle track hide a one-practice finish.
  function rank(g: Milestone) {
    const left = g.target - g.current;
    const steps = g.metric === 'level' ? Math.ceil(level.xpRemaining / getMeditationPresetRewardXp(5))
      : g.metric === 'minutes' ? Math.ceil(left / 5) : left;
    if (g.companion && steps === 1) return 0;
    if (g.badge && steps === 1) return 1;
    if (g.metric === 'level' && level.progressPercent >= 90) return 2;
    if (g.companion && steps <= 3) return 2;
    if (g.badge && steps <= 5 && (g.current > 0 || !metrics.sessions && !metrics.breaths)) return 3;
    if (g.badge && g.percent >= 80 && steps <= 20) return g.id === activeId ? 3 : 4;
    return g.metric === 'level' ? 5 : 6;
  }
  return [...goals.values()].sort((a,b) => rank(a) - rank(b)
    || Number(b.id === activeId) - Number(a.id === activeId)
    || b.percent - a.percent)[0];
}

export function milestoneReached(goal: Milestone, state: MomentsState) {
  if (goal.companion) return earned(state).includes(goal.companion);
  if (goal.badge && state.achievements.some(a => a.id === goal.badge!.id)) return true;
  if (goal.metric === 'days') return new Set(state.streakDates).size >= goal.target;
  return companionMetrics(state)[goal.metric] >= goal.target;
}
