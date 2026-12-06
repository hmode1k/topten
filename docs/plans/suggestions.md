# Suggestions page (to-do item 14)

## Behavior
- [ ] The nav button "اليوم" becomes "اقتراحات" and opens a page listing player suggestions (headlines only, never answers).
- [ ] Tabs: challenges / categories. For challenges, filter chips: all + one per public category. Sort: top voted (default) or newest.
- [ ] Each card: headline, short description, category tag, "اقترحه: name" (hidden when there is no name), vote up / vote down with the score. One vote per player per suggestion; tapping the same arrow again removes it. Players cannot vote on their own suggestion.
- [ ] Guests can vote but cannot suggest: the "اقترح" button shows a dialog "you need an account" with a button to sign in / sign up.
- [ ] Suggest form (accounts only): toggle challenge / category.
  - Challenge: headline, searchable category list (public categories only) with a last option "can't find it? suggest a category" that reveals a field for the new category name, optional description, optional answers (0 to 10).
  - Category: name, optional description.
- [ ] Limits (server side): 5 suggestions per player per 24 hours, headline 100 chars, description 300, category name 60, answer 60, max 10 answers; the same headline cannot be sent twice by the same player; a category that already exists cannot be suggested.
- [ ] New suggestions are visible right away (status pending). Approved or rejected ones disappear from the list. The admin dashboard (item 24) will approve, edit and reject; until then see `docs/reviewing-suggestions.md`.

## Data (migration 202612060002_suggestions.sql, RLS on everything, no direct table access)
- `public.suggestions` (kind, title, description, category_id or new_category_name, author_id, author_name copied at creation (max 30 chars), status, score, review_note, reviewed_at, created_at).
- `private.suggestion_answers` (answers live here, unreadable from the browser).
- `public.suggestion_votes` (+1 / -1, one per player) with a trigger keeping `score` right, also when a voter's account is deleted.
- Functions: `create_suggestion`, `list_suggestions`, `vote_on_suggestion`.

## Files
- `src/features/suggestions/` (api, page, card, form, guest dialog, css), `BottomNavigation`, `App.tsx`.

## Pieces
1. [x] Plan.
2. [ ] Migration.
3. [ ] Data layer.
4. [ ] Page: list, filters, sort, voting.
5. [ ] Suggest form and guest dialog.
6. [ ] Nav button and wiring.
7. [ ] Docs.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: run the migration; as a guest vote and tap "اقترح" (dialog); as an account suggest a challenge and a category, check limits and duplicates, vote with a second account.

## Questions
- None. The nav keeps the old "today" icon for now; a dedicated icon can replace it.
