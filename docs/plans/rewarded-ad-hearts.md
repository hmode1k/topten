# Rewarded ad hearts

## Behavior
- [x] Selecting a challenge with no hearts opens the rewarded ad flow.
- [x] IMA `SKIPPED` (player used the skip control) or `COMPLETE` can claim one heart.
- [x] After a successful claim, the originally selected challenge starts.
- [x] Closing the modal or an ad error does not call the claim action.
- [x] Authenticated users can claim an ad heart whenever their hearts are not full (no daily limit).

## Files and data
- React ad modal, challenge selection, and Supabase API.
- RLS-protected ad session table and atomic claim function.
- Authenticated Supabase Edge Function with start/claim actions.
- VAST provider tag configured in `src/features/ads/adConfig.ts`.

## Pieces
1. [x] Add server-side session and atomic reward migration.
2. [x] Add deployable Edge Function.
3. [x] Claim only after IMA skip or completion events.
4. [x] Add no-hearts flow and resume the selected challenge.
5. [x] Remove leaderboard ad test entry point and hardcoded ad tag.

## Validation
- Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
- Apply the SQL migration and deploy the Edge Function as documented in `docs/rewarded-ad-hearts-deploy.md`.

## Known limitation
The browser reports IMA's skip/completion event. The current generic VAST setup has no signed server-to-server impression/skip callback, so a modified client could call the claim endpoint after the five-second minimum. The database guarantees authenticated ownership, one-use sessions, and atomic heart updates, but cannot independently prove the ad event.
