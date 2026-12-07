# Hearts: 1 heart every 2 hours (to-do item 29)

## Behavior
- [x] One heart comes back every 2 hours after hearts drop below full (before: all 3 after 12 hours).
- [x] The timer shows the time to the NEXT heart as H:MM:SS (seconds are back so "1:59:59" is clearly hours, not minutes).
- [x] Watching an ad still gives 1 heart; when that fills the hearts the waiting time is cleared.
- [x] Players who were already waiting get the hearts their waiting time has earned.

## Files
`supabase/migrations/202612070008_two_hour_heart_refill.sql` (`refill_player_hearts`, `claim_ad_heart`), `src/features/hearts/useRefillCountdown.ts`, `HeartsContext.tsx`, `PlayerStatusBar.tsx`, `ProfilePage.tsx`.

## Notes
- `first_heart_lost_at` now means "when the current 2-hour wait started"; after each heart it moves forward by 2 hours.
- Infinite hearts (item 30) is moved to the end of the to-do list.
- Not run (skipped at the user's request): lint, typecheck, tests and build.
