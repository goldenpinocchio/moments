-- Server-owned award ledger. Apply after the existing progression bridge.
create table public.moment_badges(
 user_id uuid references auth.users(id) on delete cascade,
 badge text not null, amount integer not null, earned_at timestamptz default now(),
 primary key(user_id,badge)
);
alter table public.moment_badges enable row level security;
create policy read_my_badges on public.moment_badges for select using (auth.uid()=user_id);
revoke all on public.moment_badges from public,anon,authenticated;
grant select on public.moment_badges to authenticated;
create table public.badge_facts(
 user_id uuid primary key references auth.users(id) on delete cascade,
 nickname text default 'Guest', edits int default 0, last_mode text, dark boolean default false,
 light boolean default false, equipped text[] default '{}', back_home boolean default false,
 perfect boolean default false, midnight boolean default false, last_start text, referred boolean default false
);
alter table public.badge_facts enable row level security;
revoke all on public.badge_facts from public,anon,authenticated;

create function public.evaluate_moments_badges(p_mode text default null,p_start text default null,p_companion text default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare
 u uuid:=auth.uid(); s public.progression_snapshots%rowtype; f public.badge_facts%rowtype;
 tz text; nickname_now text; today_local timestamp; joined timestamp;
 facts jsonb; badge_def record; points int; changed boolean; total int; friends int;
begin
 if u is null then raise exception 'Sign in required'; end if;
 select * into strict s from public.progression_snapshots where user_id=u for update;
 select timezone,display_name into strict tz,nickname_now from public.profiles where id=u;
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
 sessions as (select t::date d,extract(hour from t) h,dur from events where med and dur>0),
 md as (select distinct d from sessions)
 select jsonb_build_object(
 'default',1,'rename',f.edits,'sessions',s.lifetime_meditation_sessions,'minutes',s.lifetime_meditation_minutes,
 'breaths',s.lifetime_check_ins,'days',(select count(*) from practice),
 'streak',(select coalesce(max(n),0) from (select count(*) n from (select d-row_number() over(order by d)::int g from practice) a group by g) b),
 'medstreak',(select coalesce(max(n),0) from (select count(*) n from (select d-row_number() over(order by d)::int g from md) a group by g) b),
 'evenings',count(*) filter(where h>=20),'sunset',count(*) filter(where h>=17 and h<20),
 'early',count(*) filter(where h<6),'late',count(*) filter(where h=23),'afternoon',count(*) filter(where h in (12,13)),
 'duration5',count(*) filter(where dur=5),'duration10',count(*) filter(where dur=10),'duration15',count(*) filter(where dur=15),
 'weekend',(select count(*) from md a join md b on b.d=a.d+1 where extract(isodow from a.d)=6),
 'balance',(select count(*) from (select d from sessions group by d having bool_or(h<12) and bool_or(h>=12 and h<18) and bool_or(h>=18)) b),
 'explorer',(count(distinct dur) filter(where dur in (1,3,5,10,15))=5)::int,
 'newyear',count(*) filter(where to_char(d,'MMDD')='0101'),'christmas',count(*) filter(where to_char(d,'MMDD')='1224'),
 'valentine',count(*) filter(where to_char(d,'MMDD')='0214'),'anniversary',count(*) filter(where d>joined::date and to_char(d,'MMDD')=to_char(joined,'MMDD')),
 'perfect',f.perfect::int,'midnight',f.midnight::int,'dark',f.dark::int,'light',f.light::int,
 'referral',(f.referred or s.lifetime_meditation_sessions>=50)::int
 ) into facts from sessions;
 loop
 changed:=false;
 if p_companion is not null and exists(select from public.moment_badges where user_id=u and badge='companion-'||p_companion) then
 if not p_companion=any(f.equipped) then f.equipped:=array_append(f.equipped,p_companion); end if;
 if p_companion='lily' and cardinality(f.equipped)>=6 then f.back_home:=true; end if;
 end if;
 select count(*),count(*) filter(where badge like 'companion-%') into total,friends from public.moment_badges where user_id=u;
 facts:=facts||jsonb_build_object('count',total,'friends',friends,'styles',cardinality(f.equipped),'equip',cardinality(f.equipped),'home',f.back_home::int,'level',public.progression_level_from_xp(s.xp),'lucky',(s.xp=777)::int);
 for badge_def in select * from (values
('companion-lily', 'default', 1, 0),
('companion-cloud', 'rename', 1, 0),
('companion-sol', 'sessions', 1, 0),
('companion-ripple', 'breaths', 5, 0),
('companion-sprout', 'level', 2, 0),
('companion-pebble', 'sessions', 5, 0),
('companion-mochi', 'level', 3, 0),
('companion-luna', 'evenings', 5, 0),
('companion-fern', 'level', 8, 0),
('companion-ember', 'medstreak', 7, 0),
('companion-bloom', 'minutes', 120, 0),
('companion-dew', 'level', 20, 0),
('companion-wisp', 'referral', 1, 0),
('companion-taro', 'level', 35, 0),
('companion-piko', 'level', 50, 0),
('first-steps', 'sessions', 3, 55),
('lucky-seven', 'sessions', 7, 77),
('growing-slowly', 'sessions', 10, 111),
('flourishing', 'sessions', 75, 333),
('slow-and-steady', 'sessions', 150, 555),
('the-sanctuary', 'sessions', 250, 777),
('beyond-the-ordinary', 'sessions', 500, 1111),
('one-thousand-moments', 'sessions', 1000, 7777),
('just-breathe', 'breaths', 25, 77),
('winds-of-change', 'breaths', 50, 111),
('breath-of-life', 'breaths', 100, 777),
('ocean-breathing', 'breaths', 200, 777),
('light-as-air', 'breaths', 300, 777),
('endless-breeze', 'breaths', 500, 777),
('five-for-me', 'duration5', 1, 55),
('a-little-longer', 'duration10', 1, 77),
('fully-present', 'duration15', 1, 111),
('seeds-of-peace', 'minutes', 60, 222),
('peaceful-valley', 'minutes', 250, 444),
('timeless', 'minutes', 500, 777),
('a-world-within', 'minutes', 1000, 1111),
('eternal-calm', 'minutes', 10000, 7777),
('three-days-of-peace', 'streak', 3, 77),
('tend-the-flame', 'streak', 14, 77),
('eternal-flame', 'streak', 30, 77),
('unwavering', 'streak', 60, 111),
('a-hundred-sunrises', 'streak', 100, 777),
('a-year-of-presence', 'days', 365, 3333),
('taking-root', 'days', 10, 222),
('evergreen', 'days', 50, 555),
('quiet-growth', 'days', 100, 1111),
('before-the-world-wakes', 'early', 1, 77),
('night-owl', 'late', 1, 77),
('afternoon-escape', 'afternoon', 1, 77),
('chasing-sunsets', 'sunset', 10, 222),
('weekend-retreat', 'weekend', 1, 111),
('a-balanced-day', 'balance', 1, 111),
('a-familiar-face', 'equip', 1, 22),
('making-friends', 'friends', 3, 77),
('growing-family', 'friends', 5, 111),
('in-good-company', 'friends', 10, 777),
('a-change-of-scenery', 'styles', 5, 77),
('a-little-brighter', 'level', 5, 55),
('blossoming', 'level', 10, 111),
('the-journey-within', 'level', 15, 222),
('finding-your-oasis', 'level', 25, 555),
('rising-above', 'level', 40, 777),
('among-the-stars', 'level', 60, 777),
('rebirth', 'level', 90, 7777),
('lucky-moment', 'lucky', 1, 77),
('perfect-timing', 'perfect', 1, 1111),
('a-fresh-start', 'newyear', 1, 777),
('silent-night', 'christmas', 1, 777),
('self-love', 'valentine', 1, 777),
('another-year-together', 'anniversary', 1, 777),
('midnight-thoughts', 'midnight', 1, 55),
('the-explorer', 'explorer', 1, 777),
('home-sweet-home', 'home', 1, 77),
('hello-darkness', 'dark', 1, 22),
('let-there-be-light', 'light', 1, 22),
('reinvention', 'rename', 3, 22),
('the-collector', 'count', 50, 777),
('a-story-worth-telling', 'count', 75, 7777)
 ) as defs(badge,metric,target,xp)
 loop
 if coalesce((facts->>badge_def.metric)::int,0)>=badge_def.target then
 insert into public.moment_badges(user_id,badge,amount) values(u,badge_def.badge,badge_def.xp) on conflict do nothing;
 if found then
 changed:=true;s.xp:=s.xp+badge_def.xp;
 if s.xp=777 then facts:=facts||'{"lucky":1}'::jsonb; end if;
 end if;
 end if;
 end loop;
 exit when not changed;
 end loop;
 update public.badge_facts set nickname=f.nickname,edits=f.edits,last_mode=f.last_mode,dark=f.dark,light=f.light,equipped=f.equipped,back_home=f.back_home,perfect=f.perfect,midnight=f.midnight,last_start=f.last_start where user_id=u;
 update public.progression_snapshots set xp=s.xp,level=public.progression_level_from_xp(s.xp),updated_at=now() where user_id=u and xp<>s.xp;
 perform public.refresh_moments_state_bridge(u);
end;
$$;
revoke all on function public.evaluate_moments_badges(text,text,text) from public,anon;
grant execute on function public.evaluate_moments_badges(text,text,text) to authenticated;
