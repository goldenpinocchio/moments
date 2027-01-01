import {test,expect} from 'vitest';
import {catalog,reconcile} from './achievements';
import {getLevelThreshold,getLevelFromXp,getLevelProgress} from './progression';
import {createInitialState,hydrateLegacyState} from './moments';
import {upgradeRoster} from './upgradeRoster';
import {earned} from './companions';
import images from '../../assets/badges/badges.json';
import {chapters} from './badgeBook';
import {awardXp} from './rewardPipeline';
test('workbook chapter sizes, unique artwork and total XP',()=>{
 expect(chapters.map(c=>c.badges.length)).toEqual([30,66,52,15,15]);
 expect(catalog.reduce((s,a)=>s+a.xp,0)).toBe(249995);
 expect(new Set(Object.values(images)).size).toBe(162);
});
test('costs, exact crossings, surplus and uncapped levels',()=>{
 let x=0,c=555;
 for(let i=1;i<=1200;i++){
   expect(getLevelThreshold(i)).toBe(x);
   expect(getLevelFromXp(x)).toBe(i);
   expect(getLevelFromXp(x+c-1)).toBe(i);
   x+=c;c+=i<10?55:i<20?45:i<30?35:i<40?25:i<50?20:15;
 }
 const s=createInitialState();
 awardXp(s,{type:'meditation',sourceId:'multi',amount:77613,note:'multi'});
 expect(getLevelProgress(s.xp)).toMatchObject({level:50,xpIntoLevel:13,xpRemaining:2287});
});
test('old save removes unearned Sol, replaces old payouts once and preserves history',()=>{
 const s=createInitialState();
 s.companion='sol';s.bannerId='sol';s.xp=388;
 s.lifetimeStats.meditationSessions=1;
 s.achievements=['companion-sol','first-steps'].map(id=>({id,title:id,unlockedAt:''}));
 upgradeRoster(s);
 expect(s.companion).toBe('lily');
 expect(s.bannerId).toBe('lily');
 expect(s.xp).toBe(333+55);
 const copy=hydrateLegacyState(JSON.parse(JSON.stringify(s)));
 upgradeRoster(copy);reconcile(copy);
 expect(copy.xp).toBe(s.xp);
 expect(copy.lifetimeStats.meditationSessions).toBe(1);
 expect(copy.streakFreezeInventory).toBe(1);
});
test('Sol counts unique mornings and Wisp requires confirmation',()=>{
 const s=createInitialState();s.timeZone='UTC';s.lifetimeStats.meditationSessions=100;
 for(let i=0;i<16;i++){
   s.activityRecords.push({id:String(i),sourceId:String(i),activityType:'meditation',completedAt:new Date(Date.UTC(2026,0,Math.max(1,i),4)).toISOString(),rewardCategory:'meditation',xpAwarded:0,momentsAwarded:0,rewardEligible:false});
   expect(earned(s).includes('sol')).toBe(i===15);
 }
 expect(earned(s)).not.toContain('wisp');
});
test('completion clocks, repeated days and dayparts',()=>{
 const s=createInitialState();s.timeZone='UTC';
 for(let day=1;day<=11;day++)for(const h of [5,11,13,23]){
  s.activityRecords.push({id:day+'-'+h,sourceId:day+'-'+h,activityType:'meditation',completedAt:new Date(Date.UTC(2026,1,day,h,11)).toISOString(),rewardCategory:'meditation',xpAwarded:0,momentsAwarded:0,rewardEligible:false});
 }
 reconcile(s);
 expect(s.achievements.map(a=>a.id)).toEqual(expect.arrayContaining(['eleven-eleven-club','a-week-in-balance','sunrise-regular','moonlit-practice','lunch-break-calm']));
 const x=s.xp;reconcile(s);expect(s.xp).toBe(x);
});
test('time windows require distinct full target days',()=>{
 const s=createInitialState();s.timeZone='UTC';
 for(let day=1;day<=30;day++){
   for(const hour of [5,5,12,18]) s.activityRecords.push({id:String(s.activityRecords.length),sourceId:String(s.activityRecords.length),activityType:'meditation',completedAt:new Date(Date.UTC(2026,0,day,hour)).toISOString(),rewardCategory:'meditation',xpAwarded:0,momentsAwarded:0,rewardEligible:false});
   reconcile(s);
   for(const id of ['sunrise-regular','lunch-break-calm','morning-person','after-work-exhale'])
     expect(s.achievements.some(a=>a.id===id)).toBe(day>=(id==='morning-person'||id==='after-work-exhale'?30:10));
 }
});
test('returning home, loyalty and four consecutive practice weeks',()=>{
 const s=createInitialState();s.timeZone='UTC';s.returnedToLily=true;
 s.equippedSince=Date.now()-30*86400000;
 s.streakDates=Array.from({length:28},(_,i)=>new Date(Date.UTC(2026,0,5+i)).toISOString().slice(0,10));
 reconcile(s);
 expect(s.achievements.map(a=>a.id)).toEqual(expect.arrayContaining(['home-sweet-home','a-favorite-friend','four-weeks-showing-up']));
});

import {welcome,advance} from './rewards';
import {rules} from './companions';
test('welcome shows Lily, her bundle and first badge once',()=>{
 const s=createInitialState();upgradeRoster(s);
 let next=welcome(s);
 expect(next.receipt?.stages).toEqual([{kind:'friend',id:'lily'},{kind:'collection',id:'lily',duos:[]},{kind:'badges',ids:['badge-book-begins'],bonus:55}]);
 for(let i=0;i<3;i++)next=advance(next,i);
 expect(welcome(hydrateLegacyState(next)).receipt).toBeUndefined();
 expect(next.xp).toBe(55);
});
test('Lucky Moment is secret and requires consecutive digits, once',()=>{
 expect(catalog.find(a=>a.id==='lucky-moment')?.hidden).toBe(true);
 for(const xp of [776,777,778,1777,2777,7770,17779,7707,9000]){
  const s=createInitialState();upgradeRoster(s);s.xp=xp;
  reconcile(s);reconcile(s);
  expect(s.xpEvents.filter(e=>e.sourceId==='lucky-moment')).toHaveLength(String(xp).includes('777')?1:0);
 }
});
test('book and gallery order, distinct central illustrations',()=>{
 expect(chapters.at(-1)?.title).toBe('Little Wonders');
 expect(Object.keys(rules).join(' ')).toBe('lily cloud sprout ripple mochi ember sol luna pebble fern bloom dew taro piko wisp hi5fan');
 expect(new Set(Object.values(images).map(v=>v.split('<g transform=').at(-1))).size).toBe(162);
});
