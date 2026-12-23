# Moments

A small space to pause, breathe, and return to yourself.

**[Open Moments](https://goldenpinocchio.github.io/moments/)**

Moments is a meditation and self-check-in app built with Expo, React Native, and TypeScript. Take a guided breath, start a count-up or countdown meditation, and build a gentle practice with streaks, XP, achievements, collectible companions, and calming scenes. Choose a finish chime, personalize your nickname, and adjust sound, motion, and appearance.

## Run locally

Use Node.js 22.13 or newer and npm.

```sh
npm ci
cp .env.example .env
npm run web
```

Without Supabase variables, Moments uses device-local storage. Local data belongs to that browser/device; clearing site data removes it. To use cloud sync, provide a reachable Supabase project and its **publishable** key. Never put a service-role key, database password, or administrative credential in an `EXPO_PUBLIC_` variable.

```sh
npm run typecheck
npm test
npm run export:web
```

The production export is generated in `dist/`, configured for the `/moments` base path. Serve it beneath `/moments/` when testing the exported build. `npm run preview:fresh` provides a disposable guest preview; see its printed URL.

## Project layout

```text
app/                       Expo Router entry points
App.tsx                    Main app and navigation
src/
  auth/                    Identity and phone sign-in
  data/repositories/       Local persistence and Supabase synchronization
  domain/                  Practice, progression, achievements, rewards
  infrastructure/          External service clients
  storage/                 Device-local storage
  ui/                      Screens, themes, animation, audio
assets/
  companions/catalog.ts    Typed companion metadata and image mapping
  companions/assets/       Character → expression PNG sprites
  banners/                 Landscape scene artwork
  portraits/               Immersive scene artwork
  badges/badges.json       Embedded badge SVG artwork
  chimes/                  Four meditation finish sounds and credits
  notifications/           Short tap and unlock cues
  *.png                    App/platform icons
supabase/migrations/       Versioned schema, policies, functions, triggers
docs/                      Product and implementation documentation
.github/workflows/         Test, build, and GitHub Pages publication
```

Only runtime artwork and audio are published. Original design references, duplicate companion packs, screenshots, agent settings, dependencies, local environments, and generated builds stay out of source control. Existing local reference material is retained on disk. Audio attribution is in [assets/chimes/CREDITS.md](assets/chimes/CREDITS.md).

## Supabase and storage

The app saves locally and has an optional Supabase synchronization layer. It bootstraps anonymous authentication, associates state with the authenticated user, syncs `profiles` and `moments_state`, submits progression through `record_progression_activity`, and reads/evaluates the badge ledger. Static artwork and sound are bundled with the app and served by GitHub Pages; **they are not Supabase Storage bucket uploads**.

For a new or restored backend:

1. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` locally and as GitHub repository Actions variables.
2. Review and apply the migrations in chronological order using your approved Supabase workflow. Do not reset an existing database blindly.
3. Enable the required authentication providers, including anonymous sign-in. Phone OTP also needs a configured SMS provider.
4. Verify applied migration history, schema, RPCs, triggers, and user-scoped RLS. Test an actual session, save/reload, and isolation between two users before calling cloud sync production-ready.

**Publication caveat:** the locally configured project hostname did not resolve during deployment preparation. Its authentication, database migrations, cloud writes, and cross-device persistence are therefore unverified. Phone/SMS delivery is also unverified. Publishing the frontend does not repair an unavailable backend.

## Deployment

Pushes to `main` run TypeScript checks and tests, export the web app, and deploy the build with GitHub Pages Actions. Select **GitHub Actions** as the repository's Pages source.

The public URL is **https://goldenpinocchio.github.io/moments/**. Environment variables are injected at build time; updating them requires a new deployment. The Supabase URL and publishable key are intentionally browser-public configuration. Authorization must come from database RLS, not from hiding the publishable key.

## Scope

The web app is the published experience. Native iOS/Android distribution, physical-device feedback/performance, live SMS authentication, and production cloud verification are separate release checks. See [docs/PROJECT_STATE.md](docs/PROJECT_STATE.md) for implementation history and current deployment notes.
