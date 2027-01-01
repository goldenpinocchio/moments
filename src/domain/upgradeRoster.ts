import { reconcile } from './achievements';
import { earned } from './companions';
import { currentBanner } from './banners';
import { getLevelFromXp } from './progression';
import type { MomentsState } from './types';
import legacy from './legacyAwards.json';

export function upgradeRoster(s:MomentsState){
  if(s.rosterVersion===2)return;
  const inventory=s.streakFreezeInventory, grants=s.freezeGrants;
  const paid=new Map(s.xpEvents.filter(e=>e.type==='achievement').map(e=>[e.sourceId,e.amount]));
  const old=new Map(legacy.map(a=>[a.id,a.xp]));
  for(const a of s.achievements)if(old.has(a.id)&&!paid.has(a.id))paid.set(a.id,old.get(a.id)!);
  s.xp=Math.max(0,s.xp-[...paid.values()].reduce((a,b)=>a+b,0));
  s.xpEvents=s.xpEvents.filter(e=>e.type!=='achievement');
  s.achievements=s.achievements.filter(a=>a.id==='fart-chime'||a.id==='companion-hi5fan'||(!old.has(a.id)&&!a.id.startsWith('companion-')));
  s.level=getLevelFromXp(s.xp);
  s.receipt=undefined;
  s.activeMilestoneId=undefined;
  s.rosterVersion=2;
  reconcile(s);
  const available=earned(s);
  if(!available.includes(s.companion??'lily'))s.companion='lily';
  s.bannerId=currentBanner(s.bannerId,available).id;
  s.streakFreezeInventory=inventory;
  s.freezeGrants=grants;
}
