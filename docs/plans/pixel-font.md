# Pixel font for Arabic and English (to-do item 12)

## Behavior
- [x] One pixel-style font, Handjet (Google Fonts, supports Arabic and Latin), used across the app.
- [x] Fallback is Tahoma / Arial while it loads (`display=swap`) or if it cannot load.
- [x] The font is defined once (`--font-pixel` in `src/index.css`); every old font-family now uses it. The Google "G" mark keeps Arial.

## Files
- `index.html`: loads the font. `src/index.css` and the other `.css` files: use `var(--font-pixel)`.
- The static legal pages (`public/privacy.html`, `terms.html`) are not changed.

## Pieces
1. [x] Plan.
2. [x] Load the font and switch the CSS.
3. [x] Docs.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: look at every screen for sizes (Handjet looks smaller than Tahoma at the same size) and readability of Arabic.

## Questions
- The font comes from Google's servers at runtime. Self-hosting needs the font files (no network here); a later step.
