-- Moments Phase 1 backend contract
-- Apply with the Supabase CLI once the project exists.

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Guest',
  provider text not null default 'guest' check (provider in ('guest', 'phone', 'google')),
  timezone text not null default 'UTC',
  is_guest boolean not null default true,
  email text,
  phone text,
  guest_source_id uuid,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.meditation_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('countup', 'countdown')),
  duration_minutes integer,
  started_at timestamptz not null,
  paused_at timestamptz,
  accumulated_pause_ms integer not null default 0,
  completed_at timestamptz,
  local_date_key text not null,
  rewarded boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (
    (mode = 'countup' and duration_minutes is null)
    or
    (mode = 'countdown' and duration_minutes is not null)
  )
);

create table if not exists public.breathing_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null,
  completed_at timestamptz not null,
  local_date_key text not null,
  rewarded boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.daily_activity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  local_date_key text not null,
  breath_count integer not null default 0,
  meditation_count integer not null default 0,
  meditation_minutes integer not null default 0,
  xp_earned integer not null default 0,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_qualifying_date_key text,
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, local_date_key)
);

create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('breath', 'meditation', 'streak', 'achievement')),
  amount integer not null check (amount >= 0),
  source_id text not null,
  note text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.achievements (
  id text primary key,
  title text not null unique,
  description text not null default ''
);

create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, achievement_id)
);

create table if not exists public.streak_state (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_qualifying_date_key text,
  freeze_count integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger meditation_sessions_set_updated_at
before update on public.meditation_sessions
for each row execute function public.set_updated_at();

create trigger daily_activity_set_updated_at
before update on public.daily_activity
for each row execute function public.set_updated_at();

create trigger streak_state_set_updated_at
before update on public.streak_state
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.meditation_sessions enable row level security;
alter table public.breathing_checkins enable row level security;
alter table public.daily_activity enable row level security;
alter table public.xp_events enable row level security;
alter table public.user_achievements enable row level security;
alter table public.streak_state enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "meditation_sessions_own" on public.meditation_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "breathing_checkins_own" on public.breathing_checkins for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "daily_activity_own" on public.daily_activity for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "xp_events_own" on public.xp_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_achievements_own" on public.user_achievements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "streak_state_own" on public.streak_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "achievements_read_all" on public.achievements for select using (true);
