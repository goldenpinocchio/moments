-- Run after the progression bridge, which supplies legacy streak counters.
create function public.restore_streak_freezes()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  grants bigint;
  spent bigint;
  current_run integer;
  best_run integer;
  today date;
begin
  -- Older apps omit the new fields. Keep the saved history during a rollout.
  if tg_op = 'UPDATE' and not (new.state_json ? 'freezeGrants')
      and old.state_json ? 'freezeGrants' then
    new.state_json := new.state_json || jsonb_build_object(
      'freezeGrants', old.state_json->'freezeGrants',
      'frozenDates', old.state_json->'frozenDates',
      'streakCompanions', old.state_json->'streakCompanions'
    );
  end if;
  if not (new.state_json ? 'freezeGrants') then return new; end if;

  grants := (new.state_json->>'freezeGrants')::bigint;
  select count(distinct value) into spent
  from jsonb_array_elements_text(coalesce(new.state_json->'frozenDates','[]'));
  today := (statement_timestamp() at time zone coalesce(new.state_json->>'timeZone','UTC'))::date;

  with days as (
    select value::date as day, true as practiced
    from jsonb_array_elements_text(coalesce(new.state_json->'streakDates','[]'))
    union
    select value::date, false
    from jsonb_array_elements_text(coalesce(new.state_json->'frozenDates','[]'))
  ), daily as (
    select day, bool_or(practiced) as practiced from days where day <= today group by day
  ), islands as (
    select day, practiced, day - row_number() over(order by day)::int as island from daily
  ), runs as (
    select max(day) as last, count(*) filter(where practiced)::int as length
    from islands group by island
  )
  select coalesce(max(length) filter(where last >= today - 1), 0),
         coalesce(max(length), 0)
    into current_run, best_run from runs;

  new.state_json := new.state_json || jsonb_build_object(
    'streakFreezeInventory', least(3, greatest(0, grants - spent)),
    'currentStreak', current_run,
    'longestStreak', best_run
  );
  return new;
end;
$$;

create trigger zz_moments_state_streak_freezes
before insert or update of state_json on public.moments_state
for each row execute function public.restore_streak_freezes();
