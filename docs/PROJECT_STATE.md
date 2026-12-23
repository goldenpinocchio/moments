# Project State

## Companions and rewards

[Build notes](<Companions and Rewards.md>) cover 25 animated banners, the new tab, resumable reward screens, preview links and the pending Supabase migration.

## Profile V2 · December 20

See [the review brief](Profile%20V2.md) for the current account flow, achievements and checks. Phone authentication is implemented pending live SMS verification. The badge migration is staged locally.

## Earlier companion UI pass

The Expo app uses the local companion pack, Nunito, Restyle, Reanimated and Lucide. See [Avatar Unlock Requirements](Avatar%20Unlock%20Requirements.md). The avatar controls the palette. Profile settings include sound, motion, haptics and foreground reminders. Sign-in providers, verified referrals, background notifications and social practice are pending. The existing anonymous Supabase repository is unchanged.

Use `EXPO_NO_DOTENV=1 npm run web` for a local preview in a shell without Supabase variables. Run `npm run typecheck` and `npm test` for checks. Test native feedback on physical devices before release.

## Current status
- Moments product docs created
- Expo Router scaffold now exists in the app
- Core UI, timer logic, streak logic, XP logic, and local persistence are implemented
- Supabase client placeholders, auth identity types, and versioned backend migrations are prepared
- The live Supabase project URL and publishable key have been added locally
- The app now has an optional Supabase sync repository path with anonymous session bootstrap
- Typecheck, tests, and web export pass after the sync changes
- The latest Supabase migration is present locally in `supabase/migrations/20260830_0001_moments_state_snapshot.sql`
- A blockchain-ready migration is present locally in `supabase/migrations/20260831_0001_blockchain_reward_architecture.sql`
- Prompt 7 finalized the progression architecture: fixed XP values, 3-hour independent reward cooldowns, validated count-up meditation buckets, and no direct streak XP
- Prompt 7 added normalized local/remote progression tables while preserving `moments_state` as the bridge
- Prompt 7.1 applied the progression migration to the live `Moment-development` Supabase project and verified tables, rewards, cooldowns, lifetime stats, and RLS isolation remotely
- Prompt 7.2 is hardening progression against same-user reward tampering by routing rewards through a trusted database RPC and protecting authoritative progression tables from direct client writes

## Next steps

1. Continue Prompt 6 from the live verification point and finish any remaining backend checks if desired
2. Expand auth/account-conversion flows once the backend tables are live
3. Keep backend schema and RLS docs aligned with the eventual Supabase project
4. Add remote-sync-specific tests once the live project is reachable from the app
5. If no Supabase credentials arrive, continue polishing the local prototype and backend contract in isolation
6. Validate Prompt 7.2 hardening, then move on to Prompt 8 only after the security milestone is verified and committed


## Visual design pass

- Home, Breath, Meditation, Progress, and Profile use the supplied Lily artwork and light/dark palette guides. Social remains a placeholder accessible from Profile.
- Profile offers Lavender, Pastel Green, and Pastel Orange plus system, light, and dark appearance. These are local presentation preferences.
- The existing check-in, timer, XP and Supabase repository remain the source for activity and progression. Remote progression verification remains open.
- Next designs that need product decisions are onboarding, reminders, and level-triggered companion unlocks.

## Fresh guest launch

Run `npm run preview:fresh` from Moments. Open the printed loopback URL to start on the welcome screen. Each launch uses a new temporary export and an OS-assigned port. Reloading the same URL keeps local practice in that browser. No review fixtures or Supabase credentials are loaded. Stop with Ctrl+C.

Companions now includes Previous and Next for normal and duo banner previews. The first manual equip shows its badge once and returns to the collection. TypeScript and 41 tests passed. A disposable browser verified guest onboarding, nickname unlock, first equip, banner choice and reload.

## Companion scenes and finish sounds

- Home, Meditate setup, Progress and Profile use the selected companion in the chosen scene. Duos keep both original characters and include the active friend if different. The collection header previews the saved pairing and pending choices. Existing motion preferences apply.
- Select a banner using the scene shortcut or Companions → Banners. Only Your Companions shows the unlock count. XP and unlock thresholds are unchanged.
- Take a breath includes a three-second lead-in before the four configured phases. Leaving cancels the pending step.
- Meditate → Finish chime previews and saves one of four local MP3 files on this device. Global Sound controls playback. Automatic countdown completion uses the chosen chime. Manual endings and breathing use a short tap. The unlock cue plays on reward reveals. The web app must be open for live playback.
- Test on a fresh guest with `npm run preview:fresh`. See `docs/previews/scenes` for guest screenshots, including Cloud in Peaceful Pond on Progress. Clip sources are in `assets/chimes/CREDITS.md`.

## Immersive scenes and collection preview

25 portrait scenes are available across the app. The banner sets the palette. Preview and Save independently from Companions or Banners. Low Power Mode persists on the device. See docs/Companions and Rewards.md and docs/previews/immersive.

Local checks passed for TypeScript, 41 tests, guest selection and reload, profile, countdown, guided breath, and static rendering after reloading with Low Power Mode enabled. All 25 portraits loaded in a disposable web test using test unlocks. Physical device and cloud sync checks remain open.

## 2026-12-21 · Collection and achievement screens

- Start meditation uses a single rounded gradient and soft shadow on Home and Meditate.
- Collection grids have two columns. Character tiles use transparent poses, banner tiles show scenery, and the header combines the preview with the saved selection. The 25 banners are grouped by eligibility including duo requirements.
- Profile → See All opens the achievement book with live counts, progress, separate tabs, and reward details. Hidden badges stay concealed until earned.
- TypeScript and 41 tests passed. Disposable web checks covered fresh guest, nickname unlock, selection, persistence, locked requirements, filtered badges, dark theme and narrow screen. Screenshots in docs/previews/collection include a test guest who earned Cloud. No progression or account changes.

## 2026-12-21 · Profile, nickname and audio

- Use the pencil next to the nickname to edit it. The trophy opens the achievement book. Companions stays in the bottom navigation. Shared buttons use one rounded surface.
- Audio sources are registered in src/ui/chimes.ts. Namaste is the default for new users and retired preferences. Selecting another cue replaces playback. Leaving the chime picker or advancing the summary stops a long chime.
- Verified TypeScript, 41 tests and isolated web guest flows for editing, unlock, muting, dark appearance, the four chime previews and Piano at one minute. See docs/previews/profile-audio. Native device playback remains untested.

## Motion and button polish

Run `npm run preview:fresh` and use the printed loopback URL for a new guest. Append `?review=1` on 127.0.0.1 for the isolated local fixture. Tap Rewards to review sample XP, a level, two companion reveals and a badge. The fixture never mounts the practice app.

- src/ui/GlowButton.tsx handles button sheen, press feedback and edge highlights.
- src/ui/Atmosphere.tsx and src/ui/SceneMotion.tsx layer ambient effects for all 25 scenes. src/ui/Panorama.tsx holds companion lift, tilt and timing.
- src/ui/RewardMotion.tsx and src/ui/Rewards.tsx handle the practice orbit and reward effects. Existing assets and progression rules are unchanged.
- TypeScript and 41 tests passed. Browser checks covered all scenes, motion versus Low Power Mode, and sample reward navigation without guest saves. Physical device performance remains unverified. Static captures in docs/previews/motion include sample rewards.

## Meditate controls and silent navigation

Timer modes and durations share the themed glow and staggered shimmer. Bottom tabs switch silently. Verified both modes, all five durations, silent tab changes and the Finish chime menu tap in a disposable web guest. TypeScript and 41 tests passed.
