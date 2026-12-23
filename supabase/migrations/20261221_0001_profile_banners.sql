-- Mirror the banner from the per-user snapshot. Existing clients only need their current snapshot API.
alter table public.profiles add column if not exists banner_id text not null default 'lily';
create or replace function public.mirror_profile_banner() returns trigger
language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 if new.state_json->>'bannerId' in ('lily','cloud','sol','pebble','sprout','luna','ripple','fern','mochi','ember','bloom','dew','wisp','taro','piko','celestial','elemental','garden','pals','quiet','wander','cozy','friends','above','golden') then
 update public.profiles set banner_id=new.state_json->>'bannerId'
 where id=new.user_id and banner_id is distinct from new.state_json->>'bannerId';
 end if;
 return new;
end;
$$;
create trigger sync_profile_banner after insert or update of state_json on public.moments_state
for each row execute function public.mirror_profile_banner();
