-- Prompt 7: final progression architecture
-- Keeps the existing moments_state bridge while adding normalized, auditable progression tables.

create table if not exists public.progression_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp bigint not null default 0,
  level integer not null default 1,
  moments bigint not null default 0,
  total_minutes bigint not null default 0,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  streak_freeze_inventory integer not null default 0,
  last_check_in_date_key text,
  lifetime_check_ins bigint not null default 0,
  lifetime_meditation_sessions bigint not null default 0,
  lifetime_meditation_minutes bigint not null default 0,
  reward_cooldowns jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.progression_events (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  activity_type text not null check (activity_type in ('take_a_moment', 'meditation')),
  reward_category text not null check (reward_category in ('check_in', 'meditation')),
  source_id text not null,
  completed_at timestamptz not null,
  validated_duration_minutes integer,
  xp_awarded integer not null default 0,
  moments_awarded integer not null default 0,
  reward_eligible boolean not null default false,
  cooldown_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, activity_type, source_id)
);

create index if not exists progression_events_user_completed_idx
  on public.progression_events (user_id, completed_at desc);

alter table public.progression_snapshots enable row level security;
alter table public.progression_events enable row level security;

create policy "Users can manage their own progression snapshots"
  on public.progression_snapshots
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage their own progression events"
  on public.progression_events
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
