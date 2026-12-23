# Decisions

## 2026-08-29 — Prototype architecture

- Decision: Start with a lightweight single-shell navigator for the first prototype, then migrate the app onto Expo Router before the screen count grows.
- Reason: The app needed a working, web-testable core flow quickly, and the product risks are timer reliability, streak logic, and gentle onboarding rather than route complexity.
- Alternatives considered: Expo Router immediately; tab-heavy navigation with more files; delaying implementation until routing was fully formalized.
- Consequences: The initial build was simpler to reason about and verify, and the project now has the Expo Router scaffold in place without rewriting functioning feature logic.

## 2026-08-29 — Persistence strategy

- Decision: Keep local persistence for the first prototype while preserving a backend contract and Supabase client placeholder for later wiring.
- Reason: Supabase project credentials were not available in this session, but the product still needed a usable local build and a clean path to production data.
- Alternatives considered: Hard-stop until Supabase setup; mock-only in-memory state.
- Consequences: The current build can be tested immediately on web, while production multi-user/auth/social features still require backend setup.

## 2026-08-29 — Backend preparation

- Decision: Define the initial Supabase schema, RLS policy shape, auth identity model, and client environment placeholders before live credentials exist.
- Reason: This lets the team connect the project later as a wiring step rather than a fresh design exercise.
- Consequences: The foundation is ready for Phase 1 integration once the human supplies the project URL and publishable key.
