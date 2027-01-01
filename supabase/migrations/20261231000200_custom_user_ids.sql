-- Permanent tombstones prevent an old referral from being redirected, even after deletion.
create table public.claimed_user_ids (
  name_key text primary key
);
alter table public.claimed_user_ids enable row level security;
revoke all on public.claimed_user_ids from public, anon, authenticated;

create function public.valid_user_id(candidate text) returns boolean
language sql immutable strict set search_path='' as $$
  select candidate collate "C" ~ '^[A-Za-z0-9_]{3,24}$'
    and candidate ~ '[a-zA-Z0-9]'
    and translate(lower(candidate),'013457_','oieast') !~
    '(admin|moderator|official|support|system|moments|staff|security|helpdesk|supabase|fuck|shit|bitch|nigg[ae]|nigger|cunt|porn|nazi|^root$|^null$|^guest$|^undefined$)'
$$;

alter table public.profiles
  add column custom_user_id text check (public.valid_user_id(custom_user_id)),
  add column custom_user_id_changed_at timestamptz;
create unique index profiles_custom_id_ci on public.profiles(lower(custom_user_id))
  where custom_user_id is not null;

-- Existing profile policies allow editing one's own row. Protect both fields
-- from direct inserts/updates, while leaving nickname and sync writes alone.
create function public.guard_custom_user_id() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then
    if new.custom_user_id is null and new.custom_user_id_changed_at is null then return new; end if;
  elsif new.custom_user_id is not distinct from old.custom_user_id
    and new.custom_user_id_changed_at is not distinct from old.custom_user_id_changed_at then
    return new;
  end if;
  if current_user <> pg_get_userbyid((select proowner from pg_proc where oid='public.claim_user_id(text)'::regprocedure)) then
    raise exception 'Use claim_user_id';
  end if;
  return new;
end $$;

create function public.claim_user_id(candidate text) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare
  owner_id uuid := auth.uid();
  last_change timestamptz;
  prior text;
  stamp timestamptz := now();
begin
  if not exists(select 1 from auth.users where id=owner_id and not is_anonymous
      and (email_confirmed_at is not null or phone_confirmed_at is not null)) then
    raise exception 'Verified account required';
  end if;
  if not coalesce(public.valid_user_id(candidate),false) then raise exception 'Invalid ID'; end if;
  select custom_user_id,custom_user_id_changed_at into prior,last_change
    from public.profiles where id=owner_id for update;
  if not found then raise exception 'Profile not synced'; end if;
  if prior=candidate then return last_change; end if;
  if last_change + interval '720 hours' > stamp then raise exception 'Change cooldown'; end if;
  -- The primary key arbitrates competing claims in the same transaction.
  if lower(prior) is distinct from lower(candidate) then
    insert into public.claimed_user_ids values(lower(candidate));
  end if;
  update public.profiles set custom_user_id=candidate, custom_user_id_changed_at=stamp where id=owner_id;
  return stamp;
end $$;
create trigger protect_custom_id before insert or update on public.profiles
  for each row execute function public.guard_custom_user_id();

create function public.user_id_available(candidate text) returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.valid_user_id(candidate),false)
    and exists(select 1 from auth.users where id=auth.uid() and not is_anonymous)
    and (not exists(select 1 from public.claimed_user_ids where name_key=lower(candidate))
      or exists(select 1 from public.profiles where id=auth.uid() and lower(custom_user_id)=lower(candidate)))
$$;

-- Internal only. The signup form gets a boolean, never the friend's UUID or profile.
create function public.inviter_uuid(candidate text) returns uuid
language sql stable security definer set search_path='' as $$
  select u.id from auth.users u where u.id=case
    when candidate ~* '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then candidate::uuid
    else (select id from public.profiles where lower(custom_user_id)=lower(candidate)) end
    and not u.is_anonymous and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
$$;
create function public.valid_inviter(candidate text) returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.inviter_uuid(candidate)<>coalesce(auth.uid(),'00000000-0000-0000-0000-000000000000'::uuid),false)
$$;
revoke all on function public.inviter_uuid(text),public.guard_custom_user_id(),public.claim_user_id(text),
 public.user_id_available(text),public.valid_inviter(text) from public,anon,authenticated;
grant execute on function public.claim_user_id(text),public.user_id_available(text) to authenticated;
grant execute on function public.valid_inviter(text) to anon,authenticated;

create or replace function public.confirm_wisp_invite() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  candidate text := lower(trim(new.raw_user_meta_data->>'moments_inviter'));
  recipient uuid;
begin
  if tg_op='INSERT' then
    if new.email is not null and not coalesce(new.is_anonymous,false)
      and candidate is not null then
      recipient := public.inviter_uuid(candidate);
      if recipient is not null and recipient <> new.id then
        insert into public.wisp_invites(invitee,inviter) values(new.id,recipient)
        on conflict do nothing;
      end if;
    end if;
  elsif old.email_confirmed_at is not null then
    return new;
  end if;
  if new.email_confirmed_at is null or new.is_anonymous then return new; end if;
  update public.wisp_invites set confirmed_at=now()
    where invitee=new.id and confirmed_at is null returning inviter into recipient;
  if recipient is not null then
    insert into public.badge_facts(user_id,referred) values(recipient,true)
      on conflict(user_id) do update set referred=true;
    insert into public.moment_badges(user_id,badge,amount)
      values(recipient,'companion-wisp',0) on conflict do nothing;
    update public.moments_state set updated_at=clock_timestamp() where user_id=recipient;
  end if;
  return new;
end $$;
