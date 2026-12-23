-- Moments blockchain-ready reward architecture
-- Adds normalized wallet identity and reward ledger tables without implementing token economics.

create table if not exists public.wallet_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  network text not null,
  address text not null,
  wallet_type text not null default 'embedded',
  status text not null default 'pending' check (status in ('pending', 'active', 'disabled', 'failed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (network, address)
);

create table if not exists public.reward_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reward_type text not null,
  amount numeric(20, 8) not null check (amount > 0),
  source_event_type text not null,
  source_event_id text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'submitted', 'confirmed', 'failed', 'reversed')),
  network text,
  asset_identifier text,
  blockchain_transaction_id text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, reward_type, source_event_type, source_event_id)
);

create index if not exists wallet_accounts_user_id_idx on public.wallet_accounts (user_id);
create index if not exists reward_ledger_user_id_idx on public.reward_ledger (user_id);
create index if not exists reward_ledger_status_idx on public.reward_ledger (status);
create index if not exists reward_ledger_source_lookup_idx on public.reward_ledger (source_event_type, source_event_id);

create trigger wallet_accounts_set_updated_at
before update on public.wallet_accounts
for each row execute function public.set_updated_at();

create trigger reward_ledger_set_updated_at
before update on public.reward_ledger
for each row execute function public.set_updated_at();

alter table public.wallet_accounts enable row level security;
alter table public.reward_ledger enable row level security;

create policy "wallet_accounts_own" on public.wallet_accounts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reward_ledger_own" on public.reward_ledger for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
