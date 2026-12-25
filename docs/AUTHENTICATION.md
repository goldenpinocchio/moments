# Moments email authentication

## Local review and deployment boundary

This checkout targets the existing Moment-development project. The review build uses the existing public Supabase URL and publishable key. Pressing Send verification code contacts hosted Auth and can create a real pending user. The guest-only script `npm run preview:fresh` omits Supabase variables. Use a clean Expo export with `npm run export:web -- --clear` and serve its output under `/moments/` to preview email. Keep the same browser origin to reuse an existing session. A new localhost port has independent browser storage.

Keep the preview origin and browser storage intact for any pending progress.

## Account lifecycle

- `App.tsx` reuses Lily, Cloud, the existing theme, animated background and GlowButton. The six-digit field uses a single native input with automatic cursor movement, paste and one-time-code autofill. The six-digit choice follows the configuration requirement. The 60-second resend timer and verification cooldown supplement server limits.
- `src/auth/email.ts` uses the shared persistent client. Supabase creates, delivers and verifies the code. Only the active input holds the entered digits. Session persistence and refresh use the existing AsyncStorage adapter. On web, site scripts can access this storage. Keep third-party scripts off the app origin.
- Guests without a session practice locally. New signup uses signInWithOtp with creation enabled. The registration timestamp in user metadata identifies the signup attempt for local import only. It grants no access. Returning login disables creation. Both use verifyOtp with type email. A verified existing account opens separately. The original guest slot remains available on sign-out.
- Existing anonymous users and signed-in phone-only members use updateUser and email_change verification. Both require the original UID and confirmed email. Phone-only users can choose Link email in Settings. Keep legacy access available until they verify. For a lost legacy session, require recovery of the original identity before linking. Never match users by nickname.
- The app keys storage by Supabase UID. The guest key is `moments-state-v1`. An eligible new account with no remote snapshot receives the guest state in a UID-scoped pending cache. The original is copied to the UID-scoped import backup before clearing the guest slot. Signed-in preferences travel with the snapshot. If verification succeeds but loading fails, reconnect and reopen before editing.

## Progress and privacy

`src/data/repositories/supabaseMomentsRepository.ts` uses the previous per-user cache as a fallback and stores pending state with its base revision. It retries after reconnect and every 30 seconds while pending. Startup restores the remote snapshot plus earned badge records or keeps the pending local copy. A stale revision stops the write. Preserve both copies for review if two devices have unsynced edits. There is no automatic conflict merge. An interrupted response after a successful save can also require reconciliation.

`supabase/migrations/20261224000100_email_sync.sql` adds the email provider to the existing profile constraint, restricts internal functions, enables RLS on the shared achievement catalog and introduces save_moments. Its transaction checks auth.uid(), locks the owner and snapshot, compares updated_at, updates the private profile, replays missing activity IDs in chronological order, saves state and evaluates badges. Existing server XP and badge rules remain authoritative. No email is copied into a public profile. Hosted metadata showed RLS and owner-based policies for the private account, history, state, badge and reward tables. The achievements table contains shared definitions.

Offline saves use the recorded completion time. The server processes unseen activities oldest first and calculates XP independently for meditation and breathing. It respects the last awarded timestamp for each category and the three-hour cooldown. Times up to five minutes ahead are capped at server time. Invalid times cause the transaction to roll back. A retry retains the original source IDs. Existing ledger entries keep their prior awards.

## Supabase and Gmail SMTP

The project uses Gmail SMTP for review. The host is smtp.gmail.com on port 587 with STARTTLS. Both the sender address and SMTP username are the dedicated Moments Gmail address. The sender name is Moments App. Google requires two-step verification to issue an app password. Enter that app password only in Supabase’s SMTP password field. Never put it in an Expo variable, source file, screenshot or chat. If the Google password changes, generate a replacement app password and update Supabase.

Supabase Auth has email, registration, confirmation, manual identity linking and anonymous sessions enabled. Phone auth is disabled. The six-digit email OTP expires in 600 seconds. The send interval is 60 seconds. All three live templates and subjects were verified against the local HTML. Confirm signup uses confirmation.html, Magic Link uses magic_link.html, and Change Email Address uses email_change.html. Each contains {{ .Token }}. Keep these messages free of sign-in links.

Check actual inbox delivery before launch. A stored SMTP credential alone cannot confirm that Google accepts it. The Site URL is still the localhost default and is unused by the code-only templates. Before using redirect flows, set the Site URL to the deployed Moments address and review the redirect allowlist. CAPTCHA is off. Integrate its token in the app before enabling it in Auth.

After approval, confirm the project ref and dry-run the migration plan. Apply only the reviewed migration and confirm history. Validate with controlled accounts before publishing the frontend.

## Verification

Run `npm test`, `npm run typecheck` and the clean web export. Browser tests with simulated responses covered mobile dark and desktop light layouts, input validation, full-code entry, expired code feedback, address editing, guest persistence, signup, profile save and tab reopening. Disposable PostgreSQL tests used synthetic auth identities and checked existing profiles, banner sync, badges, repeated activity IDs, stale writes and user isolation.

For live acceptance, use a controlled inbox. Verify signup, expiry, resend, existing-account conflict, sign-out and returning login. Record the anonymous UID and all progress before linking. Compare the UID, nickname, XP, streaks, history, companions, banners, badges and preferences after reopening and on another device. Practice offline across cooldown boundaries, reconnect, check totals and repeat the save. Edit another device first and verify a conflict preserves both copies. Test native keyboard autofill on iOS and Android. Never put real codes in test fixtures or logs.

[Supabase email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Anonymous account conversion](https://supabase.com/docs/guides/auth/auth-anonymous/convert) · [Google app passwords](https://support.google.com/accounts/answer/185833)
