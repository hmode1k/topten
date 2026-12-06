# Phone polish: home screen (to-do item 5, first round)

## Behavior
- [x] On phone-width screens (600px or less) the main box starts below the settings button and the player card, so they no longer overlap it and the box is shorter at the top (less empty space around the mascot).
- [x] Wider screens are not affected (all phone changes live in `src/mobile.css`, inside `@media (max-width: 600px)`).

## Round 2 (after the first look)
- [x] The main box hugs its content (shorter) and sits centered in the free space above the nav; its side padding is smaller; the hero area is a bit smaller.
- [x] The player card in the corner is smaller (avatar, name, hearts, timer) and the timer uses a plain font because a 0 looked like an 8 in the pixel font (so "06:37:29" read as "86:37:29").

## Files
- `src/mobile.css` (new, loaded last in `src/main.tsx`).

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: look at the home screen on a phone; the box should start under the corner row. Check a PC window: unchanged.

## Questions
- The amount (86px) matches the player card height; if it looks too much or too little, tell me.
