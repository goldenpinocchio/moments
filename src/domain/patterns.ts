import type { MomentsState } from './types';
import {meditationRun} from './companions';
import {dateKeyFor} from './time';

const day=86400000;
function monday(d:string){
  const t=Date.parse(d);
  return t-((new Date(t).getUTCDay()+6)%7)*day;
}
function groups(keys:string[]){
  const counts=new Map<string,number>();
  for(const k of keys)counts.set(k,(counts.get(k)??0)+1);
  return counts;
}
function peak(keys:string[]){
  return Math.max(0,...groups(keys).values());
}
export function season(s:MomentsState){
  return Math.floor((Number(dateKeyFor(new Date(),s.timeZone).slice(5,7))%12)/3);
}
function seasonMatch(entries:string[],i=0,used:string[]=[]):boolean{
  return i===4 || entries.some(e=>{
    const [q,id]=e.split(':');
    return +q===i && !used.includes(id) && seasonMatch(entries,i+1,[...used,id]);
  });
}
export function patterns(s:MomentsState,clock:(t:string)=>string,date:(t:string)=>string){
  const rows=s.activityRecords.filter(a=>a.activityType==='meditation').map(a=>{
    const time=clock(a.completedAt);
    return {d:date(a.completedAt),h:+time.slice(0,2),minute:+time.slice(3),n:a.validatedDurationMinutes??0};
  });
  const dates=rows.map(a=>a.d);
  const unique=[...new Set(dates)];
  const window=(start:number,end=24)=>rows.filter(a=>a.h>=start&&a.h<end);
  const days=(start:number,end=24)=>new Set(window(start,end).map(a=>a.d)).size;
  const periods=new Map<string,Set<number>>(), minutes=new Map<string,number>();
  for(const {d,h,n} of rows){
    const set=periods.get(d)??new Set<number>();
    periods.set(d,set.add(h<12?0:h<18?1:2));
    const k=d.slice(0,7);
    minutes.set(k,(minutes.get(k)??0)+n);
  }
  const sundays=unique.filter(d=>new Date(d).getUTCDay()===0);
  const weekends=sundays.filter(d=>periods.has(new Date(Date.parse(d)-day).toISOString().slice(0,10)));
  const practice=[...new Set(s.streakDates)];
  const weeks=groups(practice.map(d=>String(monday(d))));
  const four=[...weeks.keys()].some(k=>[0,1,2,3].every(i=>(weeks.get(String(+k+i*7*day))??0)>=4));
  const month=(d:string)=>d.slice(0,7);
  const facts:Record<string,number>={
    am:window(0,12).length,pm:window(12,18).length,eve:window(18).length,
    balance:[...periods.values()].filter(p=>p.size===3).length,
    weekends:weekends.length,weekendMonths:new Set(weekends.map(month)).size,
    dawn:days(0,6),night:days(22),lunch:days(12,14),sundays:sundays.length,work:days(17),before8:days(0,8),
    day:peak(dates),week:peak(dates.map(d=>String(monday(d)))),monthMinutes:Math.max(0,...minutes.values()),
    monthSessions:peak(dates.map(month)),weeks:four?4:0,practiceMonth:peak(practice.map(month)),
    run:meditationRun(s),medMonth:peak(unique.map(month)),pair:Number(!!s.pairUsed),
    seasons:Number(seasonMatch(s.seasons??[])),favorite:Math.floor((Date.now()-(s.equippedSince??Date.now()))/day),
    chimes:new Set(s.triedChimes).size,backgrounds:new Set(s.backgrounds).size,history:Number(!!s.reviewedHistory)
  };
  for(const n of [1,2,3,4,5,11])facts['clock'+n]=rows.filter(a=>a.h%12===n&&a.minute===(n===11?11:n*11)).length;
  return facts;
}
