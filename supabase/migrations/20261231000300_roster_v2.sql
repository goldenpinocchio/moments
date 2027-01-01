-- Keep the previous ledger intact for older clients until each account upgrades.
create table public.roster_v2_backup(
 user_id uuid primary key references auth.users(id) on delete cascade,
 old_xp bigint not null, old_badges jsonb not null
);
create table public.roster_v2_badges(
 user_id uuid references auth.users(id) on delete cascade, badge text not null,
 amount integer not null, earned_at timestamptz default now(), primary key(user_id,badge)
);
alter table public.roster_v2_backup enable row level security;
alter table public.roster_v2_badges enable row level security;
revoke all on public.roster_v2_backup,public.roster_v2_badges from public,anon,authenticated;

-- Keep a private recovery copy of the pre-upgrade snapshot, once per account.
create table public.roster_v2_original_state(
 user_id uuid primary key references auth.users(id) on delete cascade,
 state_json jsonb not null
);
alter table public.roster_v2_original_state enable row level security;
revoke all on public.roster_v2_original_state from public,anon,authenticated;
create function public.prevent_roster_downgrade() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.state_json->>'rosterVersion' is distinct from '2' and new.state_json->>'rosterVersion'='2' then
   insert into public.roster_v2_original_state values(old.user_id,old.state_json) on conflict do nothing;
 end if;
 if old.state_json->>'rosterVersion'='2' and new.state_json->>'rosterVersion' is distinct from '2' then
   raise exception 'Reload Moments to update before saving';
 end if;
 return new;
end $$;
create trigger prevent_roster_downgrade before update of state_json on public.moments_state
 for each row execute function public.prevent_roster_downgrade();

create or replace function public.progression_level_from_xp(p_xp bigint) returns integer
language plpgsql immutable set search_path='' as $$
declare lvl int:=1; cost bigint:=555; remaining bigint:=coalesce(p_xp,0);
begin
 while remaining>=cost and lvl<50 loop
  remaining:=remaining-cost;
  cost:=cost+case when lvl<10 then 55 when lvl<20 then 45 when lvl<30 then 35 when lvl<40 then 25 else 20 end;
  lvl:=lvl+1;
 end loop;
 if lvl<50 then return lvl; end if;
 -- Solve n*cost + 15*n*(n-1)/2 for the remaining transitions.
 return lvl+floor((sqrt((2*cost-15)^2::numeric+120::numeric*remaining)-(2*cost-15))/30)::int;
end $$;

alter function public.evaluate_moments_badges(text,text,text) rename to evaluate_legacy_badges;
revoke all on function public.evaluate_legacy_badges(text,text,text) from public,anon,authenticated;
create or replace function public.evaluate_moments_badges(p_mode text default null,p_start text default null,p_companion text default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare
 u uuid:=auth.uid(); s public.progression_snapshots%rowtype; f public.badge_facts%rowtype;
 tz text; nickname_now text; today_local timestamp; joined timestamp;
 doc jsonb; first_upgrade boolean; badges jsonb; lucky boolean:=false;
 facts jsonb; badge_def record; points int; changed boolean; total int; friends int;
begin
 if u is null then raise exception 'Sign in required'; end if;
 select state_json into strict doc from public.moments_state where user_id=u;
 if doc->>'rosterVersion' is distinct from '2' then
   perform public.evaluate_legacy_badges(p_mode,p_start,p_companion);
   return;
 end if;
 select * into strict s from public.progression_snapshots where user_id=u for update;
 select timezone,display_name into strict tz,nickname_now from public.profiles where id=u;
 insert into public.roster_v2_backup(user_id,old_xp,old_badges)
 select u,s.xp,coalesce(jsonb_agg(to_jsonb(b)),'[]') from public.moment_badges b where user_id=u
 on conflict do nothing;
 first_upgrade:=found;
 if first_upgrade then
   s.xp:=greatest(0,s.xp-(select coalesce(sum(amount),0) from public.moment_badges where user_id=u));
 end if;
 today_local:=now() at time zone tz;
 select created_at at time zone tz into joined from auth.users where id=u;
 insert into public.badge_facts(user_id) values(u) on conflict do nothing;
 select * into f from public.badge_facts where user_id=u;
 if nickname_now<>f.nickname then f.edits:=f.edits+1; f.nickname:=nickname_now; end if;
 if p_mode in ('light','dark') then
 f.dark:=f.dark or p_mode='dark'; f.light:=f.light or (coalesce(f.last_mode,'')='dark' and p_mode='light'); f.last_mode:=p_mode;
 end if;
 if p_start is not null and p_start is distinct from f.last_start and length(p_start) between 1 and 100 then
 f.last_start:=p_start;
 f.perfect:=f.perfect or to_char(today_local,'HH24:MI') in ('11:11','23:11');
 f.midnight:=f.midnight or extract(hour from today_local)=0;
 end if;
 with events as (
 select completed_at at time zone tz t,validated_duration_minutes dur,activity_type='meditation' med from public.progression_events where user_id=u
 ), practice as (select distinct t::date d from events),
 sessions as (select t::date d,extract(hour from t)::int h,extract(minute from t)::int mi,dur from events where med),
 md as (select distinct d from sessions)
 select jsonb_build_object(
 'default',1,'rename',f.edits,'sessions',s.lifetime_meditation_sessions,'minutes',s.lifetime_meditation_minutes,
 'breaths',s.lifetime_check_ins,'days',(select count(*) from practice),
 'streak',(select coalesce(max(n),0) from (select count(*) n from (select d-row_number() over(order by d)::int g from practice) a group by g) b),
 'run',(select coalesce(max(n),0) from (select count(*) n from (select d-row_number() over(order by d)::int g from md) a group by g) b),
 'evenings',count(distinct d) filter(where h>=19),'mornings',count(distinct d) filter(where h between 4 and 8),'sunset',count(*) filter(where h>=17 and h<20),
 'early',count(*) filter(where h<6),'late',count(*) filter(where h=23),'afternoon',count(*) filter(where h in (12,13)),
 'duration5',count(*) filter(where dur=5),'duration10',count(*) filter(where dur=10),'duration15',count(*) filter(where dur=15),
 'weekend',(select count(*) from md a join md b on b.d=a.d+1 where extract(isodow from a.d)=6),
 'balance',(select count(*) from (select d from sessions group by d having bool_or(h<12) and bool_or(h>=12 and h<18) and bool_or(h>=18)) b),
 'explorer',(count(distinct dur) filter(where dur in (1,3,5,10,15))=5)::int,
 'newyear',count(*) filter(where to_char(d,'MMDD')='0101'),'christmas',count(*) filter(where to_char(d,'MMDD')='1224'),
 'valentine',count(*) filter(where to_char(d,'MMDD')='0214'),'anniversary',count(*) filter(where d>joined::date and to_char(d,'MMDD')=to_char(joined,'MMDD')),
 'perfect',f.perfect::int,'midnight',f.midnight::int,'dark',f.dark::int,'light',f.light::int,
 'referral',public.has_confirmed_invite()::int


 ) || jsonb_build_object(
 'nickname',(nickname_now<>'Guest' or coalesce((doc->>'nicknameUpdated')::boolean,false))::int,
 'duration1',count(*) filter(where dur=1),'duration3',count(*) filter(where dur=3),
 'am',count(*) filter(where h<12),'pm',count(*) filter(where h between 12 and 17),'eve',count(*) filter(where h>=18),
 'dawn',count(distinct d) filter(where h<6),'night',count(distinct d) filter(where h>=22),
 'lunch',count(distinct d) filter(where h in (12,13)),'work',count(distinct d) filter(where h>=17),
 'before8',count(distinct d) filter(where h<8),'sundays',count(distinct d) filter(where extract(dow from d)=0),
 'weekends',(select count(*) from md a join md b on b.d=a.d+1 where extract(dow from b.d)=0),
 'weekendMonths',(select count(distinct date_trunc('month',b.d)) from md a join md b on b.d=a.d+1 where extract(dow from b.d)=0),
 'day',(select max(n) from (select count(*) n from sessions group by d) x),
 'week',(select max(n) from (select count(*) n from sessions group by date_trunc('week',d)) x),
 'monthMinutes',(select max(n) from (select sum(dur) n from sessions group by date_trunc('month',d)) x),
 'monthSessions',(select max(n) from (select count(*) n from sessions group by date_trunc('month',d)) x),
 'medMonth',(select max(n) from (select count(*) n from md group by date_trunc('month',d)) x),
 'practiceMonth',(select max(n) from (select count(*) n from practice group by date_trunc('month',d)) x),
 'weeks',(select case when bool_or(lastweek=w+21) then 4 else 0 end from
   (select w,lead(w,3) over(order by w) lastweek from
   (select date_trunc('week',d)::date w from practice group by 1 having count(*)>=4) x) y),
 'clock1',count(*) filter(where h%12=1 and mi=11),'clock2',count(*) filter(where h%12=2 and mi=22),
 'clock3',count(*) filter(where h%12=3 and mi=33),'clock4',count(*) filter(where h%12=4 and mi=44),
 'clock5',count(*) filter(where h%12=5 and mi=55),'clock11',count(*) filter(where h%12=11 and mi=11)
 ) into facts from sessions;
 -- Device settings and session starts can also arrive from offline practice.
 facts:=facts||jsonb_build_object(
 'streak',greatest(s.longest_streak,(doc->>'longestStreak')::int,(facts->>'streak')::int),
 'rename',greatest(f.edits,(doc->>'nicknameChanges')::int),
 'dark',(f.dark or coalesce((doc->>'usedDark')::boolean,false))::int,
 'light',(f.light or coalesce((doc->>'restoredLight')::boolean,false))::int,
 'equip',jsonb_array_length(doc->'equipped'),'styles',(select count(distinct value) from jsonb_array_elements_text(doc->'equipped')),
 'home',(doc->>'returnedToLily')::boolean::int,'pair',(doc->>'pairUsed')::boolean::int,
 'favorite',floor((extract(epoch from now())-(doc->>'equippedSince')::numeric/1000)/86400),
 'chimes',(select count(distinct value) from jsonb_array_elements_text(doc->'triedChimes')),
 'backgrounds',(select count(distinct value) from jsonb_array_elements_text(doc->'backgrounds')),
 'history',(doc->>'reviewedHistory')::boolean::int,
 'seasons',(with choices as (select split_part(value,':',1) q,split_part(value,':',2) id from jsonb_array_elements_text(doc->'seasons'))
 select exists(select from choices a,choices b,choices c,choices e where a.q='0' and b.q='1' and c.q='2' and e.q='3'
 and a.id<>b.id and c.id not in(a.id,b.id) and e.id not in(a.id,b.id,c.id))::int),
 'perfect',(f.perfect or exists(select from jsonb_array_elements(doc->'meditationSessions') where to_char((value->>'startedAt')::timestamptz at time zone tz,'HH24:MI') in ('11:11','23:11')))::int,
 'midnight',(f.midnight or exists(select from jsonb_array_elements(doc->'meditationSessions') where extract(hour from (value->>'startedAt')::timestamptz at time zone tz)=0))::int);
 loop
 changed:=false;
 select count(*),count(*) filter(where badge like 'companion-%') into total,friends from public.roster_v2_badges where user_id=u;
 for badge_def in select * from (values
('companion-lily', 'default', 1, 0),
('companion-cloud', 'nickname', 1, 0),
('companion-sprout', 'level', 5, 0),
('companion-ripple', 'breaths', 10, 0),
('companion-mochi', 'level', 10, 0),
('companion-ember', 'streak', 30, 0),
('companion-sol', 'mornings', 15, 0),
('companion-luna', 'evenings', 15, 0),
('companion-pebble', 'sessions', 60, 0),
('companion-fern', 'level', 20, 0),
('companion-bloom', 'level', 25, 0),
('companion-dew', 'level', 30, 0),
('companion-taro', 'level', 40, 0),
('companion-piko', 'level', 50, 0),
('companion-wisp', 'referral', 1, 0),
('companion-hi5fan', 'code', 1, 0),
('a-familiar-face', 'equip', 1, 77),
('making-friends', 'friends', 3, 333),
('growing-family', 'friends', 5, 555),
('seven-seats', 'friends', 7, 777),
('in-good-company', 'friends', 10, 1111),
('a-circle-of-thirteen', 'friends', 13, 3333),
('complete-companion-collection', 'friends', 15, 7777),
('a-change-of-scenery', 'styles', 5, 555),
('home-sweet-home', 'home', 1, 555),
('the-whole-crew', 'friends', 16, 7777),
('a-companion-for-every-mood', 'styles', 10, 1111),
('a-favorite-friend', 'favorite', 30, 777),
('a-companion-for-every-season', 'seasons', 1, 2222),
('caravan', 'styles', 16, 1234),
('shared-sunshine', 'pair', 1, 222),
('first-steps', 'sessions', 3, 111),
('lucky-seven', 'sessions', 7, 222),
('growing-slowly', 'sessions', 14, 333),
('flourishing', 'sessions', 30, 555),
('slow-and-steady', 'sessions', 60, 1111),
('the-sanctuary', 'sessions', 100, 1777),
('beyond-the-ordinary', 'sessions', 150, 2222),
('two-hundred-returns', 'sessions', 200, 2555),
('a-quarter-thousand-quiet-moments', 'sessions', 250, 2777),
('three-hundred-moments', 'sessions', 300, 3333),
('365-moments-of-stillness', 'sessions', 365, 1234),
('five-hundred-pauses', 'sessions', 500, 5555),
('quiet-by-degrees', 'sessions', 750, 7777),
('one-thousand-moments', 'sessions', 1000, 5555),
('just-breathe', 'breaths', 3, 111),
('winds-of-change', 'breaths', 7, 222),
('breath-of-life', 'breaths', 14, 333),
('ocean-breathing', 'breaths', 30, 555),
('light-as-air', 'breaths', 60, 777),
('endless-breeze', 'breaths', 100, 1111),
('a-gentle-current', 'breaths', 150, 2222),
('open-sky', 'breaths', 200, 3333),
('ocean-of-breath', 'breaths', 250, 4444),
('breathing-room', 'breaths', 300, 5555),
('a-minute-for-me', 'duration', 1, 55),
('three-minute-pause', 'duration', 3, 77),
('five-for-me', 'duration', 5, 111),
('a-little-longer', 'duration', 10, 111),
('fully-present', 'duration', 15, 155),
('the-explorer', 'explorer', 1, 1111),
('seeds-of-peace', 'minutes', 10, 111),
('a-quiet-grove', 'minutes', 50, 222),
('growing-roots', 'minutes', 100, 333),
('peaceful-patch', 'minutes', 150, 444),
('calm-canopy', 'minutes', 200, 555),
('deepening-stillness', 'minutes', 300, 777),
('gentle-forest', 'minutes', 400, 777),
('stillwater', 'minutes', 500, 1234),
('quiet-horizon', 'minutes', 600, 1234),
('peaceful-valley', 'minutes', 700, 1234),
('timeless', 'minutes', 800, 1234),
('a-world-within', 'minutes', 900, 1234),
('eternal-calm', 'minutes', 1000, 1234),
('the-everlasting-grove', 'minutes', 2000, 2222),
('stillness-unfolding', 'minutes', 3000, 3333),
('a-quiet-universe', 'minutes', 4000, 4444),
('infinite-calm', 'minutes', 5000, 5555),
('before-the-world-wakes', 'early', 1, 111),
('night-owl', 'late', 1, 111),
('afternoon-escape', 'afternoon', 1, 111),
('chasing-sunsets', 'sunset', 10, 555),
('weekend-retreat', 'weekend', 1, 222),
('morning-light', 'am', 10, 555),
('midday-reset', 'pm', 10, 555),
('evening-unwind', 'eve', 10, 555),
('a-full-day-balance', 'balance', 1, 444),
('the-early-bird', 'am', 25, 888),
('the-night-garden', 'eve', 25, 888),
('four-quiet-weekends', 'weekends', 4, 444),
('a-weekend-a-month', 'weekendMonths', 3, 1111),
('sunrise-regular', 'dawn', 10, 777),
('moonlit-practice', 'night', 10, 777),
('lunch-break-calm', 'lunch', 10, 777),
('a-year-of-sundays', 'sundays', 52, 7777),
('after-work-exhale', 'work', 30, 1111),
('morning-person', 'before8', 30, 1111),
('three-days-of-peace', 'streak', 3, 111),
('seven-sunrises', 'streak', 7, 222),
('tend-the-flame', 'streak', 14, 444),
('eternal-flame', 'streak', 30, 777),
('unwavering', 'streak', 60, 1333),
('a-season-of-calm', 'streak', 90, 1777),
('a-hundred-sunrises', 'streak', 100, 2222),
('a-hundred-and-fifty-sunrises', 'streak', 150, 2444),
('two-hundred-days-of-calm', 'streak', 200, 2777),
('a-flame-through-the-seasons', 'streak', 250, 3111),
('three-hundred-sunrises', 'streak', 300, 3333),
('a-year-aglow', 'streak', 365, 7777),
('taking-root', 'days', 10, 222),
('evergreen', 'days', 50, 555),
('quiet-growth', 'days', 100, 1111),
('roots-run-deep', 'days', 180, 1555),
('a-little-further', 'days', 270, 2222),
('a-year-of-presence', 'days', 365, 3333),
('a-little-brighter', 'level', 5, 222),
('blossoming', 'level', 10, 555),
('the-journey-within', 'level', 15, 777),
('finding-your-oasis', 'level', 20, 1111),
('first-quarter-moon', 'level', 25, 1234),
('the-oasis-beyond', 'level', 30, 1234),
('sunlit-clearing', 'level', 35, 1234),
('wider-horizons', 'level', 40, 1234),
('golden-hour', 'level', 45, 1234),
('halfway-to-the-stars', 'level', 50, 1234),
('higher-ground', 'level', 55, 1234),
('starlit-path', 'level', 60, 1234),
('a-wider-sky', 'level', 65, 1234),
('rising-above', 'level', 70, 1234),
('quiet-constellation', 'level', 75, 1234),
('among-the-stars', 'level', 80, 1234),
('beyond-the-clouds', 'level', 85, 1234),
('rebirth', 'level', 90, 1234),
('daybreak-ahead', 'level', 95, 1234),
('a-new-dawn', 'level', 100, 7777),
('a-week-in-balance', 'balance', 7, 1111),
('five-in-one-day', 'day', 5, 555),
('two-a-day', 'day', 2, 222),
('threefold-calm', 'day', 3, 333),
('a-quiet-week', 'week', 7, 222),
('double-the-practice', 'week', 14, 444),
('a-hundred-in-a-month', 'monthMinutes', 100, 777),
('50-sessions-in-a-month', 'monthSessions', 50, 1234),
('four-weeks-showing-up', 'weeks', 4, 555),
('a-month-of-moments', 'practiceMonth', 25, 555),
('ten-quiet-days', 'run', 10, 333),
('five-day-flow', 'run', 5, 155),
('a-month-of-showing-up', 'medMonth', 20, 444),
('your-own-pace', 'sessions', 10, 222),
('perfect-timing', 'perfect', 1, 1111),
('midnight-thoughts', 'midnight', 1, 111),
('a-fresh-start', 'newyear', 1, 1234),
('silent-night', 'christmas', 1, 1234),
('self-love', 'valentine', 1, 1234),
('another-year-together', 'anniversary', 1, 1234),
('lucky-moment', 'lucky', 1, 777),
('eleven-eleven-club', 'clock11', 11, 7777),
('five-five-club', 'clock5', 5, 5555),
('four-four-club', 'clock4', 4, 4444),
('three-three-club', 'clock3', 3, 3333),
('two-two-club', 'clock2', 2, 2222),
('one-one-club', 'clock1', 1, 1111),
('fart-chime', 'code', 1, 0),
('hello-darkness', 'dark', 1, 55),
('let-there-be-light', 'light', 1, 55),
('reinvention', 'rename', 3, 111),
('first-chapter', 'count', 10, 222),
('the-collector', 'count', 25, 444),
('a-growing-shelf', 'count', 50, 777),
('a-book-of-wonder', 'count', 75, 1111),
('a-story-worth-telling', 'count', 100, 1234),
('a-well-worn-book', 'count', 125, 5555),
('the-grand-archive', 'count', 150, 7777),
('badge-book-begins', 'count', 1, 55),
('a-new-name', 'rename', 1, 55),
('the-sound-of-calm', 'chimes', 5, 222),
('new-scenery', 'backgrounds', 5, 555),
('looking-back', 'history', 1, 77)
 ) as defs(badge,metric,target,xp)
 loop
 lucky:=lucky or s.xp::text like '%777%';
 points:=case badge_def.metric
 when 'level' then public.progression_level_from_xp(s.xp)
 when 'count' then total
 when 'friends' then friends-case when badge_def.badge='complete-companion-collection' and exists(select from public.roster_v2_badges where user_id=u and badge='companion-hi5fan') then 1 else 0 end
 when 'duration' then case when (facts->>('duration'||badge_def.target))::int>0 then badge_def.target else 0 end
 when 'lucky' then lucky::int
 when 'code' then exists(select from jsonb_array_elements(doc->'achievements') where value->>'id'=badge_def.badge)::int
 else (facts->>badge_def.metric)::int end;
 if points>=badge_def.target then
 insert into public.roster_v2_badges(user_id,badge,amount) values(u,badge_def.badge,badge_def.xp) on conflict do nothing;
 if found then
 changed:=true; total:=total+1;
 if badge_def.badge like 'companion-%' then friends:=friends+1; end if;
 s.xp:=s.xp+badge_def.xp;
 end if;
 end if;
 end loop;
 exit when not changed;
 end loop;
 update public.badge_facts set nickname=f.nickname,edits=f.edits,last_mode=f.last_mode,dark=f.dark,light=f.light,perfect=f.perfect,midnight=f.midnight,last_start=f.last_start where user_id=u;
 update public.progression_snapshots set xp=s.xp,level=public.progression_level_from_xp(s.xp),updated_at=now() where user_id=u;
 perform public.refresh_moments_state_bridge(u);
end $$;
revoke all on function public.evaluate_moments_badges(text,text,text) from public,anon,authenticated;
create policy own_v2_badges on public.roster_v2_badges for select using(auth.uid()=user_id);
grant select on public.roster_v2_badges to authenticated;
