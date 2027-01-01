import { expect, test, vi } from 'vitest';
import { createInitialState, hydrateLegacyState } from './moments';
import { milestoneReached, selectMilestone } from './milestones';
import { getLevelThreshold } from './progression';

function profile(sessions: number, breaths: number, level = 5) {
  const state = createInitialState();
  state.xp = getLevelThreshold(level);
  state.lifetimeStats.meditationSessions = sessions;
  state.lifetimeStats.checkIns = breaths;
  return state;
}

test('a guest gets a reachable target without modifying progress', () => {
  const state = createInitialState();
  const before = JSON.stringify(state);
  expect(selectMilestone(state).id).toBe('sessions:3');
  expect(JSON.stringify(state)).toBe(before);
});

test('the level unlocking Fern has a single XP goal', () => {
  const state = profile(8, 92, 7);
  state.xp = getLevelThreshold(20) - 34;
  const goal = selectMilestone(state);
  expect(goal).toMatchObject({ id: 'companion:fern', detail: '34 XP to Level 20' });
  state.xp += 34;
  expect(milestoneReached(goal, state)).toBe(true);
  expect(selectMilestone(state, goal.id).id).toBe('sessions:10');
});

test('a restored active goal stays until complete, then advances', () => {
  const state = profile(8, 92);
  state.activeMilestoneId = 'breaths:100';
  const goal = selectMilestone(hydrateLegacyState(state));
  expect(goal).toMatchObject({ id: 'breaths:100', percent: 92 });
  state.lifetimeStats.checkIns = 100;
  expect(milestoneReached(goal, state)).toBe(true);
  expect(selectMilestone(state).id).toBe('sessions:10');
});

test('an existing grant, stale ID or referral skips the companion', () => {
  const state = profile(48, 4);
  state.activeMilestoneId = 'companion:hi5fan';
  expect(selectMilestone(state).id).toBe('breaths:7');
  state.achievements = ['referral-confirmed', 'companion-ripple'].map(id => ({
    id, title: id, unlockedAt: new Date().toISOString(),
  }));
  expect(selectMilestone(state).id).toBe('breaths:7');
});

test('level fallback and post-cap targets always have remaining progress', () => {
  const veteran=profile(1000, 1000, 201);
  veteran.lifetimeStats.meditationMinutes=5000;
  veteran.longestStreak=365;
  expect(selectMilestone(veteran).id).toBe('level:202');
  veteran.xp=getLevelThreshold(99);
  expect(selectMilestone(veteran)).toMatchObject({id:'level:100',badge:{title:'A New Dawn'}});
});

test('first steps is a real reward and a retired target cannot stick',()=>{
 const s=profile(0,0,1);
 expect(selectMilestone(s)).toMatchObject({badge:{title:'First Steps',xp:111},current:0,target:3});
 s.lifetimeStats.meditationSessions=4;
 expect(selectMilestone(s,'sessions:5').id).toBe('sessions:7');
 s.achievements.push({id:'lucky-seven',title:'Lucky Seven',unlockedAt:''});
 expect(selectMilestone(s,'sessions:7').id).not.toBe('sessions:7');
});

test('minutes advance independently of breaths, including overshoot',()=>{
 const s=profile(1,0);
 s.lifetimeStats.meditationMinutes=8;
 const g=selectMilestone(s);
 expect(g).toMatchObject({metric:'minutes',percent:80,badge:{title:'Seeds of Peace'}});
 s.lifetimeStats.checkIns=99;
 expect(milestoneReached(g,s)).toBe(false);
 s.lifetimeStats.meditationMinutes=23;
 expect(milestoneReached(g,s)).toBe(true);
});

test('dual rewards share a goal and survive level skips',()=>{
 const s=profile(59,0);
 expect(selectMilestone(s)).toMatchObject({companion:'pebble',badge:{title:'Slow and Steady',xp:1111}});
 s.xp=getLevelThreshold(10)-5;
 const g=selectMilestone(s);
 expect(g).toMatchObject({companion:'mochi',badge:{title:'Blossoming'},detail:'5 XP to Level 10'});
 s.xp=getLevelThreshold(13);
 expect(milestoneReached(g,s)).toBe(true);
 expect(selectMilestone(s,g.id).companion).toBe('pebble');
});

test('streaks use the current run and skip previously reached targets',()=>{
 const s=profile(40,100);
 s.currentStreak=s.longestStreak=29;
 const g=selectMilestone(s);
 expect(g).toMatchObject({companion:'ember',badge:{title:'Eternal Flame'}});
 s.currentStreak=1;
 expect(selectMilestone(s,g.id).companion).not.toBe('ember');
 s.longestStreak=30;
 expect(milestoneReached(g,s)).toBe(true);
});

test('practice days are distinct and a second session today cannot earn another day',()=>{
 const s=profile(40,100);
 s.streakDates=Array.from({length:9},(_,i)=>'2020-01-0'+(i+1));
 s.streakDates.push('2020-01-01');
 const g=selectMilestone(s);
 expect(g).toMatchObject({metric:'days',current:9,target:10});
 expect(milestoneReached(g,s)).toBe(false);
 s.timeZone='UTC';
 s.streakDates.push(new Date().toISOString().slice(0,10));
 expect(milestoneReached(g,s)).toBe(true);
 s.currentStreak=s.longestStreak=29;
 expect(selectMilestone(s).metric).not.toBe('streak');
});

test.each([[4,'sol'],[19,'luna']] as const)('only suggest eligible distinct mornings or evenings at %i', (hour,id)=>{
 vi.useFakeTimers();
 try {
  vi.setSystemTime(new Date(Date.UTC(2026,1,15,hour)));
  const s=profile(14,100);
  s.timeZone='UTC';
  for(let n=1;n<=14;n++){
   s.activityRecords.push({id:String(n),sourceId:String(n),activityType:'meditation',
    completedAt:new Date(Date.UTC(2026,1,n,hour)).toISOString(),rewardCategory:'meditation',
    xpAwarded:0,momentsAwarded:0,rewardEligible:false});
  }
  const g=selectMilestone(s);
  expect(g).toMatchObject({companion:id,current:14,target:15});
  vi.setSystemTime(new Date(Date.UTC(2026,1,15,12)));
  expect(selectMilestone(s,g.id).id).not.toBe(g.id);
  vi.setSystemTime(new Date(Date.UTC(2026,1,15,hour)));
  s.activityRecords.push({...s.activityRecords[0], completedAt:new Date().toISOString()});
  expect(milestoneReached(g,s)).toBe(true);
  expect(selectMilestone(s,g.id).id).not.toBe(g.id);
 } finally { vi.useRealTimers(); }
});
test('a new player can switch from meditation to a near breath badge, then to Ripple',()=>{
 const s=profile(1,2,1);
 expect(selectMilestone(s,'sessions:3')).toMatchObject({metric:'breaths',badge:{title:'Just Breathe'}});
 s.lifetimeStats.checkIns=9;
 expect(selectMilestone(s)).toMatchObject({companion:'ripple',target:10});
});
