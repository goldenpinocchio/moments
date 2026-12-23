# Auth Architecture

Moments is being prepared for a guest-first auth model that can later convert into a real account.

## Identity modes

- Guest
  - local-first, immediate use
  - no credentials required
  - can later be converted into an account
- Authenticated
  - linked to Supabase Auth
  - can sign in with phone OTP or Google later

## Identity model

The app now has a dedicated identity type in code:

- display name
- timezone
- provider
- guest/authenticated mode
- optional email/phone fields

## Conversion path

Guest-to-account conversion will eventually:

1. create or reuse the Supabase auth user
2. attach the existing guest profile data
3. preserve streaks, XP ledger, and history
4. mark the profile as no longer guest-owned

## Current scope

Built now:

- guest identity model
- auth mode modeling
- Supabase client placeholder
- future account conversion architecture

Deferred until credentials exist:

- live sign-in flows
- Google OAuth wiring
- phone OTP wiring
- actual guest merge API calls
