# Testing

## What must be tested

- Timer reliability across pause / resume / backgrounding
- Countdown completion
- Count-up maximum duration
- Streak calculation across midnight boundaries
- Timezone and DST behavior
- Daily reward caps and cooldowns
- Duplicate reward prevention
- Session restore after app restart
- Auth and row-level access rules when backend is connected

## Verification approach

- Pure domain logic unit tests first
- Integration tests for persistence and session restoration
- Web build verification for the local prototype

## Release gate

No feature is complete until it has:

- a test plan
- passing checks
- a stable user-visible flow

