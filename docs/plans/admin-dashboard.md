# Admin dashboard (to-do item 24)

## Idea
A page at `/admin` for the owner: review player suggestions, and add / edit / delete challenges and categories (with answer aliases).
Security lives in the database: every admin action is a database function that first checks that the signed-in
account is in the `private.admins` table. The page itself has no secret; the service-role key is never used in the browser.

## Behavior
- [ ] `/admin` shows a sign-in form (email + password of the admin account). A signed-in account that is not an admin sees "not allowed" and a sign-out button.
- [ ] Suggestions section: list (pending / approved / rejected) with the suggester's name, category, difficulty, votes, answers. Buttons: approve, reject (optional note), edit.
  - Edit opens a form filled with the suggestion (title, description, category or new category name, difficulty, 10 answers each with aliases); saving updates the suggestion.
  - Approve creates the category if it is new, then the challenge with its 10 answers and aliases (published), and closes the suggestion. A challenge needs exactly 10 answers.
- [ ] Challenges section: list with filter by category and search; edit, delete (with a warning that player history for it is deleted), publish / unpublish, add new (including an optional daily date). Answers have aliases.
- [ ] Categories (inside the challenges section): add, rename, reorder number, publish / hide, delete (refused while it has challenges or suggestions; the daily category cannot be deleted).
- [ ] Same dark theme and fonts; plain and readable; works on a phone.

## Data (migration `202612070001_admin_dashboard.sql`)
- `private.admins`, `private.is_admin()`, `public.is_admin()`.
- `suggestion_answers.items` (answers with aliases), `challenges.suggested_by` (the suggester's name).
- Functions (all refuse non-admins): list / update / approve / reject suggestions; list / save / delete categories; list / get / save / delete / publish challenges.

## Files
- `src/admin/` (new), `src/main.tsx` (loads the admin code only on `/admin`), `vercel.json` (`/admin` opens the app, not indexed).

## Pieces
1. [x] Plan.
2. [ ] Migration.
3. [ ] Admin shell: routing, sign-in, access check, API layer, styles.
4. [ ] Suggestions section and the shared challenge editor.
5. [ ] Challenges and categories section.
6. [ ] Docs (setup steps, progress, to-do).

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: run the migration, add the admin account, sign in at `/admin`; approve, edit and reject a suggestion; add, edit and delete a challenge and a category; check a normal account is refused.

## Questions
- None. Challenge and category ids are generated automatically (they are not shown to players).
