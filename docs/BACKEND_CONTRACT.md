# Backend Contract

Moments is being prepared for Supabase without depending on live credentials yet.

## Tables in Phase 1

- `profiles`
  - one row per auth user
  - stores display name, provider, timezone, and guest state
- `moments_state`
  - whole-state snapshot used for the current live sync path
- `progression_snapshots`
  - normalized per-user progression projection for XP, level, Moments, streaks, and lifetime totals
- `progression_events`
  - auditable reward ledger for check-ins and meditations
- `meditation_sessions`
  - authoritative meditation session records
- `breathing_checkins`
  - completed breathing flow check-ins
- `daily_activity`
  - daily aggregate counts, minutes, XP, and streak values
- `xp_events`
  - central ledger of all XP and reward events
- `achievements`
  - catalog of available achievements
- `user_achievements`
  - unlocked achievements per user
- `streak_state`
  - streak snapshot and freeze bookkeeping
- `wallet_accounts`
  - normalized wallet identity records for future blockchain support
- `reward_ledger`
  - normalized ledger of future economic reward events

## Security model

- RLS is enabled on all user-owned tables
- Clients may read their own progression rows, but authoritative progression balances are now mutated through a controlled RPC/database path
- Direct client writes to `progression_snapshots` and `progression_events` are revoked; `moments_state` remains the compatibility bridge
- Achievement catalog rows are public read-only
- Reward logic is derived from the server/database, not arbitrary client-submitted values

## Client integration placeholders

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

These values belong in a local `.env` file, not in git.

## Current state

- The local prototype still uses local persistence with optional Supabase sync
- The Supabase client factory is now in place for live wiring
- Migrations are versioned under `supabase/migrations`
- Guest/auth identity modeling is defined in code and docs
- The current migration set includes `20260830_0001_moments_state_snapshot.sql` for the `moments_state` table
- Prompt 7.2 adds a hardened progression RPC/migration that keeps `moments_state` as the bridge while protecting authoritative reward writes
- Live anonymous auth is enabled and verified against the dev project
- The live guest flow now verifies anonymous sign-in, profile upsert, state persistence, session restoration, duplicate-XP prevention, and RLS isolation
- Local verification currently passes: tests, typecheck, and web export
