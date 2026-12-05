# Limit free guesses (empty and already-found answers)

## Problem
Two kinds of guess cost nothing and have no limit: a guess that is empty after cleaning (for example only
punctuation) and a guess for an answer that was already found. A script could send them endlessly.
Normal guessing must stay fast, so there is no time-based limit on guesses.

## Behavior
- [x] Normal guesses (right or wrong) are not limited or slowed in any way.
- [x] Each run allows 10 free guesses of the two kinds above. After that, each one counts as a wrong guess (a strike).
- [x] Typing an answer that was already found shows a short "already guessed" message and does not cost anything (until the allowance is used up).
- [x] Empty guesses show no message (the app already ignores them before asking the server).
- [x] An already-found answer that matches the displayed answer exactly is caught in the app without asking the server.

## Files and data
- Migration `202612050001_limit_free_guesses.sql`: new column `challenge_runs.wasted_guesses` and the same
  `check_challenge_guess` as before with the allowance added. No new table, no policy change.
- `ChallengePlayPage.tsx` (duplicate result and instant check), `ChallengeGuessInput.tsx` (message), `games.css` (message style).

## Pieces
1. [x] Plan (this file).
2. [x] Migration.
3. [x] "Already guessed" message in the app.
4. [x] Docs (progress, to-do).

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: find an answer, type it again (message, no strike); type its alias (message, no strike);
  repeat more than 10 times in one run (strikes start).

## Questions
- None. The allowance of 10 is a number in the migration and can be changed later.
