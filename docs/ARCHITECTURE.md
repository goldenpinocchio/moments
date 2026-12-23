# Architecture

## Stack

- Expo
- React Native
- TypeScript
- Expo Router preferred for cross-platform navigation
- Shared logic in `src/domain`
- Persistence layer abstracted behind a repository interface

## Architectural principles

- Timestamp-based authoritative timer state
- Client UI must not be the source of truth for streaks or rewards
- Reward logic lives in centralized configuration/services
- UI should stay simple and action-oriented
- Keep code shareable across web, iOS, and Android

## Suggested module boundaries

- `src/domain/` — timer, streak, XP, level, achievement rules
- `src/storage/` — repository interface and local persistence implementation
- `src/infrastructure/blockchain/` — future wallet and token provider boundary
- `src/theme/` — palette, spacing, typography, motion tokens
- `src/screens/` — screen composition if not using file-route screens directly
- `src/components/` — reusable UI pieces

## Backend direction

- Supabase for auth and database
- PostgreSQL with row-level security
- Event ledger for XP and activity history

## First build approach

Start with a web-testable local scaffold that proves the core loop,
while keeping the data layer designed for Supabase replacement.

