-- Only capture an invitation on creation, never from later profile edits.
create table public.wisp_invites (
  invitee uuid primary key references auth.users(id) on delete cascade,
  inviter uuid not null references auth.users(id) on delete cascade,
  confirmed_at timestamptz,
  check (invitee <> inviter)
);
alter table public.wisp_invites enable row level security;
revoke all on public.wisp_invites from public,anon,authenticated;

create function public.confirm_wisp_invite() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  candidate text := lower(trim(new.raw_user_meta_data->>'moments_inviter'));
  recipient uuid;
begin
  if tg_op='INSERT' then
    if new.email is not null and not coalesce(new.is_anonymous,false)
      and candidate ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then
      insert into public.wisp_invites(invitee,inviter)
        select new.id,u.id from auth.users u
        where u.id=candidate::uuid and u.id<>new.id and not coalesce(u.is_anonymous,false)
          and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
        on conflict do nothing;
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
revoke all on function public.confirm_wisp_invite() from public,anon,authenticated;
create trigger moments_wisp_signup after insert or update of email_confirmed_at on auth.users
  for each row execute function public.confirm_wisp_invite();

-- No invitee data is exposed. Older Wisp entries could also come from 50 sessions.
create function public.has_confirmed_invite() returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.wisp_invites where inviter=auth.uid() and confirmed_at is not null)
$$;
revoke all on function public.has_confirmed_invite() from public,anon;
grant execute on function public.has_confirmed_invite() to authenticated;
