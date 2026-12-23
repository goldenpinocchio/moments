-- Moments state snapshot table for live Supabase sync

create table if not exists public.moments_state (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  state_json jsonb not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger moments_state_set_updated_at
before update on public.moments_state
for each row execute function public.set_updated_at();

alter table public.moments_state enable row level security;

create policy "moments_state_own" on public.moments_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
