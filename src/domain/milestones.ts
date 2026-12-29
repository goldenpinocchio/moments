import type { CompanionId } from '../../assets/companions/catalog';
import awards from './awards.json';
import { companionMetrics, earned, referralSessions, rules } from './companions';
import { getLevelProgress } from './progression';
import type { MomentsState } from './types';

type Metric = 'sessions' | 'breaths' | 'level' | 'minutes' | 'evenings';

export interface Milestone {
  id: string;
  metric: Metric;
  target: number;
  current: number;
  companion?: CompanionId;
  title: string;
  detail: string;
  percent: number;
}

const nearby = { sessions: 5, breaths: 100, minutes: 20, evenings: 2, level: 1 };

function targets(metric: 'sessions' | 'breaths', extra: number[]) {
  const badges = awards.filter(a => a.metric === metric && !a.hidden).map(a => a.target);
  return [...new Set([...badges, ...extra])].sort((a, b) => a - b);
}

const ladder = {
  sessions: targets('sessions', [5, 25, 50, 100, 200]),
  breaths: targets('breaths', [10, 750, 1000]),
};

export function selectMilestone(state: MomentsState, activeId = state.activeMilestoneId): Milestone {
  const metrics = companionMetrics(state);
  const owned = earned(state, metrics);
  const level = getLevelProgress(state.xp);
  const candidates: Milestone[] = [];

  function goal(metric: Metric, target: number, companion?: CompanionId): Milestone {
    const current = metrics[metric];
    const left = target - current;
    const unit = { sessions: 'meditation', breaths: 'guided breath', minutes: 'minute',
      evenings: 'evening meditation', level: 'level' }[metric];
    const count = left + ' more ' + unit + (left === 1 ? '' : 's');
    const name = companion && rules[companion][0];
    const title = name ? 'Unlock ' + name : metric === 'level' ? 'Reach Level ' + target
      : target.toLocaleString() + (metric === 'sessions' ? ' meditations' : ' guided breaths');
    const detail = metric === 'level' ? Math.ceil(level.xpRemaining) + ' XP to Level ' + target
      : metric === 'evenings' ? count + ' after 8 PM'
      : metric === 'minutes' ? 'Meditate for ' + left + ' more min'
      : count;
    return {
      id: companion ? 'companion:' + companion : metric + ':' + target,
      metric, target, current, companion, title, detail,
      percent: metric === 'level' ? level.progressPercent : 100 * current / target,
    };
  }

  for (const id of Object.keys(rules) as CompanionId[]) {
    if (owned.includes(id)) continue;
    const [, , rule, threshold] = rules[id];
    if (rule === 'default' || rule === 'nickname' || rule === 'code' || rule === 'streak') continue;
    const metric = rule === 'referral' ? 'sessions' : rule;
    const target = rule === 'referral' ? referralSessions : threshold;
    const remaining = target - metrics[metric];
    const range = metric === 'breaths' ? 3 : nearby[metric];
    if (remaining > 0 && remaining <= range) candidates.push(goal(metric, target, id));
  }
  candidates.sort((a, b) => b.percent - a.percent);
  for (const metric of ['sessions', 'breaths'] as const) {
    const target = ladder[metric].find(value => value > metrics[metric]);
    if (!target) continue;
    // Reserve the full 100-breath window for long-term targets.
    const range = metric === 'breaths' ? Math.min(nearby.breaths, Math.max(5, Math.ceil(target / 5))) : nearby.sessions;
    if (target - metrics[metric] <= range) candidates.push(goal(metric, target));
  }
  if (!level.isMaxLevel && !candidates.some(c => c.metric === 'level')) {
    candidates.push(goal('level', level.level + 1));
  }
  // Keep a practice goal available even after the final level and catalog targets.
  if (!candidates.length) {
    candidates.push(goal('sessions', (Math.floor(metrics.sessions / 5) + 1) * 5));
  }
  return candidates.find(c => c.id === activeId) ?? candidates[0];
}

export function milestoneReached(goal: Milestone, state: MomentsState) {
  if (goal.companion) return earned(state).includes(goal.companion);
  if (goal.metric === 'level') return getLevelProgress(state.xp).level >= goal.target;
  return goal.metric === 'sessions' ? state.lifetimeStats.meditationSessions >= goal.target
    : state.lifetimeStats.checkIns >= goal.target;
}
