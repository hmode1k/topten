# Volume slider (replaces the sound on/off switch)

## Behavior
- [x] Settings has a slider from 0 to 100 (steps of 5) with the value shown ("مغلق" at 0). It replaces the on/off switch.
- [x] The win / lose sound and the result video use that volume. At 0 nothing plays.
- [x] Saved on the device. People who had turned sound off before start at 0; everyone else starts at 100.

## Files
- `src/features/settings/soundSettings.ts` (volume store), `SettingsModal.tsx`, `settings.css`, `src/features/games/ChallengePlayPage.tsx`.

## Not covered
- iPhones ignore a web page's volume setting for audio and video (only the phone's volume buttons work), so on iOS the slider only matters at 0 (silent) versus above 0.
- The rewarded ad video has its own sound; it is not controlled by this slider.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: open settings, move the slider, win or lose a challenge at 100, 30 and 0.
