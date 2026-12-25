-- Disposable PostgreSQL only. Exercise the same authenticated RPC as the app.
begin;
insert into auth.users(id,is_anonymous,email_confirmed_at)
values ('56a94ad3-7b18-4186-9aa1-6bc5cf563018',false,now());
set local role authenticated;
set local request.jwt.claim.sub = '56a94ad3-7b18-4186-9aa1-6bc5cf563018';
do $$
declare
  owner_id uuid := auth.uid();
  revision timestamptz;
  initial_xp bigint;
  saved jsonb;
  payload jsonb := '{
    "userName":"Offline","timeZone":"UTC","xp":999999,
    "activityRecords":[
      {"activityType":"meditation","sourceId":"m2","completedAt":"2025-03-02T01:00:00Z","validatedDurationMinutes":10},
      {"activityType":"take_a_moment","sourceId":"b3","completedAt":"2025-03-02T00:00:00Z"},
      {"activityType":"take_a_moment","sourceId":"b2","completedAt":"2025-03-01T23:59:59Z","xpAwarded":5000},
      {"activityType":"meditation","sourceId":"m1","completedAt":"2025-03-01T22:00:00Z","validatedDurationMinutes":5},
      {"activityType":"take_a_moment","sourceId":"b1","completedAt":"2025-03-01T21:00:00Z"}
    ]}';
begin
  revision := public.save_moments(owner_id,null,payload);
  if (select array_agg(xp_awarded order by completed_at) from public.progression_events
      where user_id=owner_id) is distinct from array[55,333,0,55,555] then
    raise exception 'Wrong cooldown or XP';
  end if;
  select state_json into saved from public.moments_state where user_id=owner_id;
  initial_xp := (saved->>'xp')::bigint;
  if initial_xp < 998 or initial_xp >= 999999 or (saved->>'totalMinutes')::integer <> 15
     or (saved->'rewardCooldowns'->>'checkInLastAwardedAt')::timestamptz
        is distinct from timestamptz '2025-03-02 00:00:00Z' then
    raise exception 'Wrong snapshot after offline import';
  end if;
  revision := public.save_moments(owner_id,revision,payload);
  if (select count(*) from public.progression_events where user_id=owner_id) <> 5
     or (select xp from public.progression_snapshots where user_id=owner_id) <> initial_xp then
    raise exception 'Duplicate replay';
  end if;
  begin
    perform public.save_moments(owner_id,revision,
      '{"userName":"Invalid","activityRecords":[{"activityType":"take_a_moment","sourceId":"future","completedAt":"2999-01-01"}]}');
    raise exception 'Accepted a future event';
  exception when raise_exception then
    if sqlerrm <> 'Invalid activity time or source' then raise; end if;
  end;
  if (select display_name from public.profiles where id=owner_id) <> 'Offline' then
    raise exception 'Failed save partially changed the profile';
  end if;
end;
$$;
rollback;
