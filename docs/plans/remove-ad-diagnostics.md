# Remove ad diagnostics

## Behavior
- [x] While the rewarded ad plays, the green "تشخيص الإعلان" panel is no longer shown.
- [x] The ad flow itself is unchanged (loading, playing, skip/complete reward, error states).
- [x] When an ad fails, the short red error line and the console error still appear.

## Files and data
- `src/features/ads/RewardedAdModal.tsx`: remove the diagnostic state, log helper and panel.
- `src/features/ads/ads.css`: remove the unused diagnostics styles.
- No database, auth or dependency changes.

## Pieces
1. [x] Remove the diagnostics state, log calls and panel from the ad modal.
2. [x] Remove the unused diagnostics CSS.

## Validation
- Open a challenge with no hearts, start the ad, and check the green diagnostics panel is gone.
- Trigger a failed ad (for example with an ad blocker) and check the red error line still shows.
- Per the user's request, lint, typecheck, tests and build are skipped for this change.

## Questions
- None.
