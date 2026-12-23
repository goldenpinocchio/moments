# Moments · Profile V2 review

[Open the local review](http://127.0.0.1:5327/) while the server is running. This export has no Supabase credentials. It stores practice in the browser. A new port has its own browser storage.

- Welcome offers guest practice, account creation and returning phone sign-in. Guests can link a new number in Settings. Existing phone sign-in opens the other profile separately. It does not merge two existing accounts.
- Home has separate breath and meditation buttons with independent hours-and-minutes XP cooldown labels. Both remain usable during cooldown.
- Breathing follows the four existing phases. Meditation uses a repeating four-second expansion and five-second contraction. Pause and reduced motion stop the rings.
- Reminders use 12-hour wheels at 15-minute intervals. They still run in the foreground.
- Profile uses the V2 reference, including light and dark controls, a companion picker, nickname edits, stats, a milestone bar and the badge gallery.
- There are 15 companion badges, 49 additional visible awards and 14 secrets. Locked artwork is muted. Hidden awards conceal their requirement until earned. [Artwork and credits](../assets/badges/CREDITS.md)

## Rules

Profile V2 supersedes the old companion thresholds. Previously earned companions stay unlocked. Ember requires seven consecutive meditation days. The additional streak awards count either practice. Evening sessions finish from 8 PM to midnight in profile time. The three daily periods split at noon and 6 PM. Weekend Retreat requires a Saturday and the following Sunday. Lucky Moment requires exactly 777 XP. The anniversary is based on the first known guest date locally and the Auth creation date on the server.

The local catalog is in src/domain/awards.json. Each paid achievement has one XP event. Companion badges grant companions. Collector totals include unique catalog badges only. Changes to reward values should be reflected in a follow-up server migration. Supabase uses its own ledger and snapshot, without accepting an award amount from the client.

## Before a live rollout

The migration supabase/migrations/20261220_0001_moments_badges.sql has been tested locally and has not been applied remotely. Review on staging first. It depends on the progression snapshot and sanitized state bridge. Server checks use recorded activities, account ownership, profile updates and app interaction signals. The existing activity RPC still accepts client-reported durations. Offline actions synced late can be counted at server receipt time. Client-side awards are provisional. No new fraud protection for offline activity or verified referral service is included.

Check anonymous sign-in, phone OTP and an SMS provider in Supabase. Test creating an account from a guest and restoring it on a second device before release. No SMS was sent in this pass. The local export has SMS disabled. Phone calls were tested with mocks. Native iOS and Android checks are pending.

## Validation

TypeScript, 34 automated tests, Expo web export, browser guest and profile navigation, reminder save, timed breath, full minute countdown, independent cooldown labels and ring motion. Local PostgreSQL checks exercised duplicate reward suppression and cooldown preservation with a simulated Auth user. Browser screenshots are under docs/previews/v2.
