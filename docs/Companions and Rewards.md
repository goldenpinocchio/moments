# Companions and post-practice rewards

Open the [app](http://127.0.0.1:5397/) or the [separate design review](http://127.0.0.1:5397/?review=1) while the local preview is running. The review uses sample values and never mounts the practice screen or saves progress. Select Rewards to step through completion, level-up, two example reveals and a badge. Real sessions include only earned events.

## Companions

- The collection starts on the saved pair. Choose a card to preview it at the top. Save changes only the open category. Switching categories or leaving discards an unsaved preview. Locked previews show their requirements.
- Solo banners require their matching companion. Duos require both partners and retain the pair alongside the active friend. Missing and locked selections fall back to Peaceful Pond.
- The saved banner drives the app palette and full-screen artwork. The companion drives character poses. Profile has a single hero. Tap it to open Banners.
- Low Power Mode in Settings stops visual motion and preserves the practice timer. Reduce motion and the system accessibility setting also take precedence. Unfocused thumbnails stay still.
- Portrait scenes live in assets/portraits. Regenerate with `node scripts/banner-landscapes.cjs assets/portraits --portrait` with sharp available. src/ui/Atmosphere.tsx provides palette, motion and time-of-day tint.
- Original 1500 × 500 WebP environments are under assets/banners. The separate transparent poses are in assets/moments-companion-pack-complete. To regenerate backgrounds, run scripts/banner-landscapes.cjs with Node and sharp available, passing assets/banners as the output directory. Sharp is a development tool only.
- src/domain/banners.ts defines names, descriptions and pairs. src/ui/Panorama.tsx renders characters and effects. src/ui/Gallery.tsx manages filters and previews.

## Rewards and persistence

src/domain/rewards.ts takes the difference between the pre-session baseline and the existing progression engine result. The persisted receipt contains totals and the presentation cursor. Ordinary activity needs one Continue. A level increase adds a stage, each new companion gets a reveal, and paid achievements share a summary. Equip Now can itself trigger a one-time achievement. The reward view never credits XP. Finished receipts are cleared. A stale timer already present in activityRecords is closed without re-crediting the session.

bannerId and the reward receipt use the existing per-user moments_state snapshot. The optional migration 20261221_0001_profile_banners.sql also mirrors the choice into profiles.banner_id. It was tested against a local Postgres instance with the earlier migrations. No live database was changed. Confirm sync with two devices in staging before shipping. Banner availability is a cosmetic client-side check.

## Local review build

From the Moments directory, in a shell without exported Supabase variables, run the following commands. Keep the preview on loopback.

```sh
EXPO_NO_DOTENV=1 EXPO_PUBLIC_MOMENTS_REVIEW=1 CI=1 npm run export:web -- --output-dir /tmp/moments4/web
python3 -m http.server 5397 --bind 127.0.0.1 --directory /tmp/moments4/web
```

TypeScript and all 39 automated tests passed. Browser checks covered a one-minute session, a refresh during the reveal, first equip, nickname unlock, independent banner selection and the isolated review flow. Physical iOS and Android checks remain open.
