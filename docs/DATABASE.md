# Database

## Status

The database layer is designed, but the app still needs Supabase credentials
before the live backend can be connected.

## Core data domains

- users / profiles
- meditation_sessions
- breathing_checkins
- daily_activity
- streak_state
- xp_events
- levels
- achievements
- user_achievements
- friendships / follows
- community_aggregates

## Data rules

- XP must be an event ledger, not only a mutable number
- Sessions must retain started / paused / completed timestamps
- Streak logic must use the user's local timezone
- Private social data must remain protected by row-level security

## MVP persistence strategy

- Use a repository interface now
- Back it with local persistence for immediate prototype testing
- Swap to Supabase-backed persistence when the project credentials are available

