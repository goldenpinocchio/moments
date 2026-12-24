# Badge Book and companion workflow

Start with one idea. For example, a shy woodland moth who visits after eight evening sessions. Have the art author or agent propose the name, palette, unlock condition, motion preset and scene together. Check existing companions for duplicate names or conditions. Keep IDs permanent because saved progress uses them.

## Prepare the pack

Use an existing character as a style reference. Create six transparent PNG poses with consistent scale, baseline and lighting. Name them happy.png, meditating.png, sleeping.png, celebrating.png, comforting.png and surprised.png. The happy pose becomes the badge. Create banner.webp (1500 × 500) and portrait.webp (1100 × 2200) depicting the same environment without characters, text or particles. Leave the middle clear for any equipped friend.

Place companion.json beside those eight images. Example only

```json
{"id":"mira","name":"Mira","bio":"A little moth who follows the moon.","banner":"Moonlit Grove","accent":"#986ccc","deep":"#583084","background":"#f5edff","preset":"luna","floating":true,"metric":"evenings","target":8,"hint":"Complete 8 evening meditations"}
```

Choose an existing companion ID for the motion preset and one of level, sessions, breaths, minutes, evenings or streak. Check the hint against the metric. Run from the Moments root

```sh
node scripts/add-companion.mjs /path/to/pack
node scripts/add-companion.mjs /path/to/pack --apply
npm run typecheck && npm test
npm run preview:fresh
```

The first command validates without writing. The importer adds poses, the unlock rule, bio, solo banner, palette, gesture and scene effects, and adjusts the full collection requirement. Existing earned IDs stay valid. The catalog derives the companion badge and chapter automatically. Check locked and earned states, rewards, mix-and-match banners and low power mode. For custom movement refine src/ui/Panorama.tsx and SceneMotion.tsx. New artwork and bespoke choreography require a creative pass before shipping.

## Standalone badges

Add a stable ID, title, hint, XP, hidden flag, metric, target and section in src/domain/awards.json. Use milestones for companion milestones, practice or timing for Mindful Moments, growth for Growth & Consistency and wonders for Little Wonders. Add matching SVG artwork keyed by ID in assets/badges/badges.json. For a new metric implement its calculation in src/domain/achievements.ts and test the unlock boundary and repeated reconciliation. Chapter metadata lives in src/domain/badgeBook.ts. Counts come from the catalog. Keep historical achievement storage keys intact.

## Discovery codes

Settings → Enter Code uses the public local offers in src/domain/codes.ts. The first reserved companion ID is secret16. Until its pack is installed, redemption shows a coming-soon message and consumes nothing. Set the final public code before releasing the pack.

For the pack use id secret16, metric code, target 1 and hint "Enter a special code in Settings". Follow the import steps above. Each offer can list multiple unique companion IDs. Each companion includes its solo banner and portrait badge. Unregistered IDs reserve anonymous slots. Once registered, the real slot replaces its reservation automatically. Code-only characters do not replace regular friends toward Complete Companion Collection.

These codes are visible in the client bundle. Local grants use existing achievement storage. Before account-wide distribution, add server-side redemption and sync the earned IDs through Supabase. Keep private or single-use tokens out of the client.
