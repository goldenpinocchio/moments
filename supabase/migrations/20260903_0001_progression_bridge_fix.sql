-- Prompt 7.2 bridge fix: restore non-null moments_state syncing while keeping authoritative progression data server-derived.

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
