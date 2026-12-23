-- Prompt 7.2: harden progression against same-user reward tampering
-- Keeps moments_state as a bridge, but moves authoritative reward mutations behind trusted database logic.

alter table public.progression_snapshots
  add column if not exists last_activity_date_key text;

create or replace function public.progression_level_from_xp(p_xp bigint)
returns integer
language plpgsql
immutable
as $$
declare
  level integer := 1;
  i integer;
  j integer;
  sum_value numeric;
  xp_threshold numeric;
  requirement numeric;
  total_xp numeric;
begin
  if coalesce(p_xp, 0) <= 0 then
    return 1;
  end if;

  for i in 2..30 loop
    sum_value := 0;
    for j in 1..(i - 1) loop
      sum_value := sum_value + floor(j + 300 * power(2::numeric, j / 7.0));
    end loop;

    xp_threshold := floor((2.7389059343 * sum_value) / 4);
    if i = 30 then
      xp_threshold := 36600;
    end if;

    if p_xp >= xp_threshold then
      level := i;
    else
      return level;
    end if;
  end loop;

  requirement := 3972.029;
  total_xp := 36600;
  level := 30;

  for i in 30..98 loop
    total_xp := total_xp + requirement;
    if p_xp < total_xp then
      return level;
    end if;

    level := i + 1;

    if i < 40 then
      requirement := requirement * 1.04;
    elsif i < 50 then
      requirement := requirement * 1.03;
    elsif i < 60 then
      requirement := requirement * 1.025;
    elsif i < 70 then
      requirement := requirement * 1.02;
    elsif i < 80 then
      requirement := requirement * 1.015;
    elsif i < 90 then
      requirement := requirement * 1.01;
    elsif i < 99 then
      requirement := requirement * 1.005;
    end if;
  end loop;

  return 99;
end;
$$;

create or replace function public.progression_streak_freeze_capacity_for_level(p_level integer)
returns integer
language sql
immutable
as $$
  select case
    when coalesce(p_level, 1) < 10 then 0
    when p_level < 30 then 1
    when p_level < 40 then 2
    when p_level < 50 then 3
    when p_level < 60 then 4
    else 5
  end;
$$;

create or replace function public.progression_date_key_for_timezone(p_at timestamptz, p_timezone text)
returns text
language sql
stable
as $$
  select to_char(p_at at time zone coalesce(nullif(p_timezone, ''), 'UTC'), 'YYYY-MM-DD');
$$;

create or replace function public.progression_meditation_xp_for_minutes(p_minutes integer)
returns integer
language sql
immutable
as $$
  select case
    when coalesce(p_minutes, 0) <= 0 then 0
    when p_minutes = 1 then 77
    when p_minutes = 2 then 144
    when p_minutes = 3 then 222
    when p_minutes = 4 then 308
    when p_minutes in (5, 6) then 333
    when p_minutes in (7, 8, 9) then 444
    when p_minutes in (10, 11, 12) then 555
    when p_minutes in (13, 14) then 669
    else 777
  end;
$$;

create or replace function public.ensure_progression_snapshot(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.progression_snapshots (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;
end;
$$;

create or replace function public.refresh_moments_state_bridge(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_snapshot public.progression_snapshots%rowtype;
  v_existing jsonb;
  v_profile_name text := 'Guest';
  v_profile_timezone text := 'UTC';
  v_activity_records jsonb := '[]'::jsonb;
begin
  perform public.ensure_progression_snapshot(p_user_id);

  select *
    into v_snapshot
    from public.progression_snapshots
   where user_id = p_user_id;

  if not found then
    return;
  end if;

  select
    coalesce((select display_name from public.profiles where id = p_user_id), 'Guest'),
    coalesce((select timezone from public.profiles where id = p_user_id), 'UTC')
  into v_profile_name, v_profile_timezone;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'activityType', activity_type,
        'rewardCategory', reward_category,
        'sourceId', source_id,
        'completedAt', completed_at,
        'validatedDurationMinutes', validated_duration_minutes,
        'xpAwarded', xp_awarded,
        'momentsAwarded', moments_awarded,
        'rewardEligible', reward_eligible,
        'cooldownUntil', cooldown_until
      )
      order by completed_at desc, created_at desc
    ),
    '[]'::jsonb
  )
  into v_activity_records
  from public.progression_events
  where user_id = p_user_id;

  select state_json
    into v_existing
    from public.moments_state
   where user_id = p_user_id;

  v_existing := coalesce(v_existing, '{}'::jsonb) || jsonb_build_object(
    'userName', coalesce(nullif(v_existing->>'userName', ''), v_profile_name),
    'timeZone', coalesce(nullif(v_existing->>'timeZone', ''), v_profile_timezone),
    'xp', v_snapshot.xp,
    'moments', v_snapshot.moments,
    'level', v_snapshot.level,
    'totalMinutes', v_snapshot.total_minutes,
    'currentStreak', v_snapshot.current_streak,
    'longestStreak', v_snapshot.longest_streak,
    'streakFreezeInventory', v_snapshot.streak_freeze_inventory,
    'lastCheckInDateKey', v_snapshot.last_check_in_date_key,
    'rewardCooldowns', coalesce(v_snapshot.reward_cooldowns, '{}'::jsonb),
    'lifetimeStats', jsonb_build_object(
      'meditationMinutes', v_snapshot.lifetime_meditation_minutes,
      'meditationSessions', v_snapshot.lifetime_meditation_sessions,
      'checkIns', v_snapshot.lifetime_check_ins
    ),
    'activityRecords', v_activity_records,
    'currentTimeIso', timezone('utc', now())::text
  );

  insert into public.moments_state (user_id, state_json)
  values (p_user_id, v_existing)
  on conflict (user_id) do update
    set state_json = excluded.state_json;
end;
$$;

create or replace function public.sanitize_moments_state_bridge()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_snapshot public.progression_snapshots%rowtype;
  v_profile_name text := 'Guest';
  v_profile_timezone text := 'UTC';
  v_activity_records jsonb := '[]'::jsonb;
  v_state jsonb := coalesce(new.state_json, '{}'::jsonb);
begin
  perform public.ensure_progression_snapshot(new.user_id);

  select *
    into v_snapshot
    from public.progression_snapshots
   where user_id = new.user_id;

  if not found then
    return new;
  end if;

  select
    coalesce((select display_name from public.profiles where id = new.user_id), 'Guest'),
    coalesce((select timezone from public.profiles where id = new.user_id), 'UTC')
  into v_profile_name, v_profile_timezone;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'activityType', activity_type,
        'rewardCategory', reward_category,
        'sourceId', source_id,
        'completedAt', completed_at,
        'validatedDurationMinutes', validated_duration_minutes,
        'xpAwarded', xp_awarded,
        'momentsAwarded', moments_awarded,
        'rewardEligible', reward_eligible,
        'cooldownUntil', cooldown_until
      )
      order by completed_at desc, created_at desc
    ),
    '[]'::jsonb
  )
  into v_activity_records
  from public.progression_events
  where user_id = new.user_id;

  new.state_json := coalesce(v_state, '{}'::jsonb) || jsonb_build_object(
    'userName', coalesce(nullif(v_state->>'userName', ''), v_profile_name),
    'timeZone', coalesce(nullif(v_state->>'timeZone', ''), v_profile_timezone),
    'xp', v_snapshot.xp,
    'moments', v_snapshot.moments,
    'level', v_snapshot.level,
    'totalMinutes', v_snapshot.total_minutes,
    'currentStreak', v_snapshot.current_streak,
    'longestStreak', v_snapshot.longest_streak,
    'streakFreezeInventory', v_snapshot.streak_freeze_inventory,
    'lastCheckInDateKey', v_snapshot.last_check_in_date_key,
    'rewardCooldowns', coalesce(v_snapshot.reward_cooldowns, '{}'::jsonb),
    'lifetimeStats', jsonb_build_object(
      'meditationMinutes', v_snapshot.lifetime_meditation_minutes,
      'meditationSessions', v_snapshot.lifetime_meditation_sessions,
      'checkIns', v_snapshot.lifetime_check_ins
    ),
    'activityRecords', v_activity_records,
    'currentTimeIso', timezone('utc', now())::text
  );
  return new;
end;
$$;

create or replace function public.sync_profile_progression_defaults()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.ensure_progression_snapshot(new.id);
  perform public.refresh_moments_state_bridge(new.id);
  return new;
end;
$$;

create or replace function public.record_progression_activity(
  p_activity_type text,
  p_source_id text,
  p_validated_duration_minutes integer default null
)
returns public.progression_snapshots
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := statement_timestamp();
  v_snapshot public.progression_snapshots%rowtype;
  v_timezone text := 'UTC';
  v_reward_eligible boolean := false;
  v_xp_awarded integer := 0;
  v_moments_awarded integer := 0;
  v_reward_category text;
  v_last_awarded_at timestamptz;
  v_completed_date_key text;
  v_inserted integer := 0;
begin
  if v_user_id is null then
    raise exception 'auth.uid() is required';
  end if;

  if p_source_id is null or btrim(p_source_id) = '' then
    raise exception 'source_id is required';
  end if;

  if p_activity_type not in ('take_a_moment', 'meditation') then
    raise exception 'unsupported activity_type %', p_activity_type;
  end if;

  perform public.ensure_progression_snapshot(v_user_id);

  select *
    into v_snapshot
    from public.progression_snapshots
   where user_id = v_user_id
   for update;

  select coalesce((select nullif(timezone, '') from public.profiles where id = v_user_id), 'UTC')
    into v_timezone;

  if p_activity_type = 'take_a_moment' then
    v_reward_category := 'check_in';
    v_last_awarded_at := nullif(v_snapshot.reward_cooldowns->>'checkInLastAwardedAt', '')::timestamptz;
    v_reward_eligible := v_last_awarded_at is null or v_now - v_last_awarded_at >= interval '3 hours';
    if v_reward_eligible then
      v_xp_awarded := 55;
      v_moments_awarded := 7;
    end if;
  else
    v_reward_category := 'meditation';
    if p_validated_duration_minutes is null or p_validated_duration_minutes < 0 then
      raise exception 'validated duration is required for meditation';
    end if;
    v_last_awarded_at := nullif(v_snapshot.reward_cooldowns->>'meditationLastAwardedAt', '')::timestamptz;
    v_reward_eligible := v_last_awarded_at is null or v_now - v_last_awarded_at >= interval '3 hours';
    if v_reward_eligible then
      v_xp_awarded := public.progression_meditation_xp_for_minutes(p_validated_duration_minutes);
      v_moments_awarded := 7;
    end if;
  end if;

  v_completed_date_key := public.progression_date_key_for_timezone(v_now, v_timezone);

  insert into public.progression_events (
    id,
    user_id,
    activity_type,
    reward_category,
    source_id,
    completed_at,
    validated_duration_minutes,
    xp_awarded,
    moments_awarded,
    reward_eligible,
    cooldown_until
  ) values (
    p_source_id,
    v_user_id,
    p_activity_type,
    v_reward_category,
    p_source_id,
    v_now,
    p_validated_duration_minutes,
    v_xp_awarded,
    v_moments_awarded,
    v_reward_eligible,
    case when v_reward_eligible then v_now + interval '3 hours' else null end
  )
  on conflict (user_id, activity_type, source_id) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    select *
      into v_snapshot
      from public.progression_snapshots
     where user_id = v_user_id;
    return v_snapshot;
  end if;

  -- The insert trigger updates progression_snapshots and refreshes the bridge.
  select *
    into v_snapshot
    from public.progression_snapshots
   where user_id = v_user_id;

  return v_snapshot;
end;
$$;

create or replace function public.apply_progression_event_to_snapshot()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_snapshot public.progression_snapshots%rowtype;
  v_timezone text := 'UTC';
  v_date_key text;
  v_capacity integer;
  v_reward_cooldowns jsonb;
begin
  perform public.ensure_progression_snapshot(new.user_id);

  select *
    into v_snapshot
    from public.progression_snapshots
   where user_id = new.user_id
   for update;

  select coalesce((select nullif(timezone, '') from public.profiles where id = new.user_id), 'UTC')
    into v_timezone;

  v_date_key := public.progression_date_key_for_timezone(new.completed_at, v_timezone);
  v_reward_cooldowns := coalesce(v_snapshot.reward_cooldowns, '{}'::jsonb);

  if new.activity_type = 'take_a_moment' then
    v_snapshot.lifetime_check_ins := v_snapshot.lifetime_check_ins + 1;
    if coalesce(v_snapshot.last_activity_date_key, '') <> v_date_key then
      v_snapshot.current_streak := v_snapshot.current_streak + 1;
      v_snapshot.longest_streak := greatest(v_snapshot.longest_streak, v_snapshot.current_streak);
      v_snapshot.last_activity_date_key := v_date_key;
    end if;
    v_snapshot.last_check_in_date_key := v_date_key;
    if new.reward_eligible then
      v_snapshot.xp := v_snapshot.xp + coalesce(new.xp_awarded, 0);
      v_snapshot.moments := v_snapshot.moments + coalesce(new.moments_awarded, 0);
      v_reward_cooldowns := jsonb_set(v_reward_cooldowns, '{checkInLastAwardedAt}', to_jsonb(new.completed_at), true);
    end if;
  elsif new.activity_type = 'meditation' then
    v_snapshot.lifetime_meditation_sessions := v_snapshot.lifetime_meditation_sessions + 1;
    v_snapshot.lifetime_meditation_minutes := v_snapshot.lifetime_meditation_minutes + coalesce(new.validated_duration_minutes, 0);
    v_snapshot.total_minutes := v_snapshot.total_minutes + coalesce(new.validated_duration_minutes, 0);
    if coalesce(v_snapshot.last_activity_date_key, '') <> v_date_key then
      v_snapshot.current_streak := v_snapshot.current_streak + 1;
      v_snapshot.longest_streak := greatest(v_snapshot.longest_streak, v_snapshot.current_streak);
      v_snapshot.last_activity_date_key := v_date_key;
    end if;
    if new.reward_eligible then
      v_snapshot.xp := v_snapshot.xp + coalesce(new.xp_awarded, 0);
      v_snapshot.moments := v_snapshot.moments + coalesce(new.moments_awarded, 0);
      v_reward_cooldowns := jsonb_set(v_reward_cooldowns, '{meditationLastAwardedAt}', to_jsonb(new.completed_at), true);
    end if;
  end if;

  v_snapshot.level := public.progression_level_from_xp(v_snapshot.xp);
  v_capacity := public.progression_streak_freeze_capacity_for_level(v_snapshot.level);
  v_snapshot.streak_freeze_inventory := least(v_snapshot.streak_freeze_inventory, v_capacity);
  v_snapshot.reward_cooldowns := v_reward_cooldowns;
  v_snapshot.updated_at := timezone('utc', now());

  update public.progression_snapshots
     set xp = v_snapshot.xp,
         level = v_snapshot.level,
         moments = v_snapshot.moments,
         total_minutes = v_snapshot.total_minutes,
         current_streak = v_snapshot.current_streak,
         longest_streak = v_snapshot.longest_streak,
         streak_freeze_inventory = v_snapshot.streak_freeze_inventory,
         last_check_in_date_key = v_snapshot.last_check_in_date_key,
         last_activity_date_key = v_snapshot.last_activity_date_key,
         lifetime_check_ins = v_snapshot.lifetime_check_ins,
         lifetime_meditation_sessions = v_snapshot.lifetime_meditation_sessions,
         lifetime_meditation_minutes = v_snapshot.lifetime_meditation_minutes,
         reward_cooldowns = v_snapshot.reward_cooldowns,
         updated_at = v_snapshot.updated_at
   where user_id = new.user_id;

  perform public.refresh_moments_state_bridge(new.user_id);
  return null;
end;
$$;

-- Keep reads open, but remove direct client writes to authoritative progression tables.
drop policy if exists "Users can manage their own progression snapshots" on public.progression_snapshots;
drop policy if exists "Users can manage their own progression events" on public.progression_events;

create policy "Users can read their own progression snapshots"
  on public.progression_snapshots
  for select
  using (auth.uid() = user_id);

create policy "Users can read their own progression events"
  on public.progression_events
  for select
  using (auth.uid() = user_id);

revoke insert, update, delete on public.progression_snapshots from authenticated, anon;
revoke insert, update, delete on public.progression_events from authenticated, anon;

grant select on public.progression_snapshots to authenticated;
grant select on public.progression_events to authenticated;
grant execute on function public.record_progression_activity(text, text, integer) to authenticated;

-- Ensure every profile has a baseline snapshot and bridge row for sanitization.
drop trigger if exists profiles_sync_progression_defaults on public.profiles;
create trigger profiles_sync_progression_defaults
after insert or update of display_name, timezone on public.profiles
for each row execute function public.sync_profile_progression_defaults();

-- Backfill baseline snapshots for existing users.
insert into public.progression_snapshots (user_id)
select id
from public.profiles
on conflict (user_id) do nothing;
