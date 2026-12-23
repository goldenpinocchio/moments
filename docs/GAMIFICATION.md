# Gamification

## Philosophy

Gamification should encourage calm consistency, not stress.

- Show up matters more than duration
- Small breaths count
- Rewards must be configurable
- Avoid runaway XP inflation
- Keep reward math centralized

## Final progression rules

- Take-a-Moment check-in: 55 XP + 7 Moments
- Meditation presets:
  - 1 min = 77 XP + 7 Moments
  - 3 min = 222 XP + 7 Moments
  - 5 min = 333 XP + 7 Moments
  - 10 min = 555 XP + 7 Moments
  - 15 min = 777 XP + 7 Moments
- Count-up meditation uses validated elapsed time with the same XP buckets
- XP rewards for check-in and meditation each have their own 3-hour cooldown
- Streak milestones do not directly award XP
- Streak freeze inventory is capacity-gated by level and does not auto-grant on unlock
- Level 30 starts at 36,600 total XP
- Level 99 rounds to 777,777 total XP for display

## Configurable values

- base XP
- duration multipliers
- cooldown duration
- level progression curve
- freeze rules

## Anti-abuse principles

- Separate activity completion from XP eligibility
- Validate duplicate completions server-side when possible
- Keep authoritative reward events in the backend
- Keep future blockchain rewards on a separate ledger from XP

