# Accessibility pass (to-do item 27), without changing any look or flow

## Audit: already fine
Page language and direction, dialog roles and labels, Escape on the main dialogs, labels on icon buttons and inputs, image alts, `aria-current` on the nav, focus rings on the main controls, the guess shake already respects reduced motion, the pinch-zoom is not blocked.

## Changes (nothing visual for normal users)
- [x] Dialogs (sign-in, new password, expired link, settings, no-hearts) move keyboard focus into themselves, keep Tab inside, and give focus back on close (`src/lib/useDialogFocus.ts`). This also makes Escape in settings work from the start.
- [x] Screen readers: spoken "correct / wrong" after a guess, found answers announced, the countdown has a spoken label (`.sr-only` text).
- [x] Reduced motion: people who set it get no animations or transitions (one global rule). Videos still play; they are the result screen.

## Not done on purpose
- Contrast, focus-ring looks, tap sizes: they need visual changes, which were ruled out for now.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: open settings, press Tab around (it should stay inside), Escape closes it and focus returns to the gear.
