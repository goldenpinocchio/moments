-- Preserve historical provider values and allow verified email accounts.
alter table public.profiles drop constraint profiles_provider_check;
alter table public.profiles add constraint profiles_provider_check
  check (provider in ('guest','phone','google','email'));

revoke execute on function public.ensure_progression_snapshot(uuid),
  public.refresh_moments_state_bridge(uuid) from public, anon, authenticated;

-- This table contains only the shared badge catalog. Keep its read policy.
alter table public.achievements enable row level security;
revoke insert, update, delete, truncate on public.achievements from anon, authenticated;

-- Lock and compare before any profile, ledger or snapshot write. All calls
-- run in one transaction. The bridge still derives rewards from server events.
create function public.save_moments(p_owner uuid, p_base timestamptz, p_state jsonb)
returns timestamptz language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid_now uuid := auth.uid();
  previous public.moments_state%rowtype;
  person auth.users%rowtype;
  activity jsonb;
  revision timestamptz;
  completed timestamptz;
  last_reward timestamptz;
  category text;
  minutes integer;
  eligible boolean;
  points integer;
begin
  if uid_now is null or uid_now is distinct from p_owner then
    raise exception 'Wrong account' using errcode='42501';
  end if;
  -- Serialize even the first save, before a profile or snapshot exists.
  perform pg_advisory_xact_lock(hashtextextended(uid_now::text, 0));
  select * into strict person from auth.users where id=uid_now;
  select * into previous from public.moments_state where user_id=uid_now for update;
  if previous.updated_at is distinct from p_base then
    raise exception 'Newer progress exists' using errcode='PT409';
  end if;
  insert into public.profiles(id,display_name,timezone,provider,is_guest)
    values(uid_now,coalesce(nullif(p_state->>'userName',''),'Guest'),
      coalesce(p_state->>'timeZone','UTC'),
      case when person.is_anonymous then 'guest' when person.email_confirmed_at is not null then 'email'
           when person.phone is not null then 'phone' else 'google' end,person.is_anonymous)
    on conflict(id) do update set display_name=excluded.display_name,timezone=excluded.timezone,
      provider=excluded.provider,is_guest=excluded.is_guest;
  perform public.ensure_progression_snapshot(uid_now);
  perform 1 from public.progression_snapshots where user_id=uid_now for update;

  -- The client stores newest first. A tie goes to the first completed activity.
  -- Replay only missing IDs. The existing insert trigger advances each cooldown.
  for activity in
    select value from jsonb_array_elements(p_state->'activityRecords') with ordinality
    order by (value->>'completedAt')::timestamptz, ordinality desc
  loop
    if exists (select from public.progression_events where user_id=uid_now
        and activity_type=activity->>'activityType' and source_id=activity->>'sourceId') then
      continue;
    end if;
    completed := (activity->>'completedAt')::timestamptz;
    if completed is null or not isfinite(completed) or completed > statement_timestamp() + interval '5 minutes'
       or completed < timestamptz '1970-01-01 UTC' or nullif(trim(activity->>'sourceId'),'') is null then
      raise exception 'Invalid activity time or source';
    end if;
    completed := least(completed, statement_timestamp());
    case activity->>'activityType'
      when 'take_a_moment' then
        category := 'check_in';
        minutes := null;
        points := 55;
      when 'meditation' then
        category := 'meditation';
        minutes := (activity->>'validatedDurationMinutes')::integer;
        if minutes is null or minutes < 0 then raise exception 'Invalid meditation duration'; end if;
        points := public.progression_meditation_xp_for_minutes(minutes);
      else raise exception 'Unknown activity';
    end case;
    select (reward_cooldowns->>case category when 'check_in' then 'checkInLastAwardedAt'
             else 'meditationLastAwardedAt' end)::timestamptz
      into last_reward from public.progression_snapshots where user_id=uid_now;
    eligible := (last_reward is null or completed >= last_reward + interval '3 hours')
                and (minutes is null or minutes > 0);
    insert into public.progression_events(
      id,user_id,activity_type,reward_category,source_id,completed_at,
      validated_duration_minutes,xp_awarded,moments_awarded,reward_eligible,cooldown_until
    ) values (
      gen_random_uuid()::text,uid_now,activity->>'activityType',category,activity->>'sourceId',completed,
      minutes,case when eligible then points else 0 end,case when eligible then 7 else 0 end,
      eligible,case when eligible then completed + interval '3 hours' end
    ) on conflict (user_id,activity_type,source_id) do nothing;
  end loop;
  insert into public.moments_state(user_id,state_json) values(uid_now,p_state)
    on conflict(user_id) do update set state_json=excluded.state_json;
  perform public.evaluate_moments_badges(p_state->>'badgeMode',p_state->>'activeSessionId',p_state->>'companion');
  select updated_at into revision from public.moments_state where user_id=uid_now;
  return revision;
end;
$$;
revoke all on function public.save_moments(uuid,timestamptz,jsonb) from public,anon;
grant execute on function public.save_moments(uuid,timestamptz,jsonb) to authenticated;
