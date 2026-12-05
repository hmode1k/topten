# Error and loading states (to-do item 17)

## Audit: what already existed
Loading and error messages with retry for categories, challenges and the daily button; start errors; guess errors; ad errors; sign-in errors.

## Gaps fixed
- [x] Raw English or network text shown to players: now `friendlyError` (`src/lib/errors.ts`) gives a clear Arabic message ("check your connection") or a safe fallback. Used for lists, start, retry, guess, ad reward and sign-in.
- [x] No offline notice: a red bar at the top while the device is offline (`OfflineBanner`).
- [x] A crash showed a blank page: `ErrorBoundary` shows a message with a reload button.
- [x] Hearts that failed to load stayed an empty box forever: the corner says "تعذّر التحميل" and the hearts retry every 8 seconds (not during a run).
- [x] Profile stats failure was silent: message with a retry button.

## Pieces
1. [x] Plan. 2. [x] Code. 3. [x] Docs.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: go offline in dev tools; open games, start a challenge, open the profile; come back online.

## Questions
- None. Auth error texts from Supabase (wrong password etc.) are left as they were; only connection errors are translated.
