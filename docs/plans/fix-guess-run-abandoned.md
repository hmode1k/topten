# Fix: guesses fail because the run is closed right after it starts

## Problem
Commit `6681353` calls `refreshHearts()` right after a challenge run starts. That reads `get_player_hearts`
on the server, and that function also closes every open run (`private.abandon_open_challenge_runs`),
including the run that was just started. Every guess then fails with "This challenge run has ended."
and a false loss is recorded for the challenge.

## Fix (client only, no database change)
- [x] Do not read the hearts from the server right after a run starts (4 places). The saved hearts are
      already lowered by `adjustHearts(-1)`, and they are refreshed when the run ends (win or lose).
- [x] The automatic refresh when the tab comes back is paused while a run is open.

## Pieces
1. [x] Pause the automatic hearts refresh while a run is open (`HeartsContext`, `ChallengePlayPage`).
2. [x] Stop refreshing the hearts right after a run starts (`GamesPage`, `ChallengePlayPage`).
3. [x] Docs.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: start a challenge, type a guess, and it is accepted; in Supabase the new `challenge_runs` row stays
  `in_progress`. Switch to another tab for over a minute and back: the run is still open.

## Questions
- None. A stronger fix on the server (reading hearts should never close a run that is being played) is possible later.
