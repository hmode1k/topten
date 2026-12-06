# Admin: daily challenges section

## Idea
A third tab "اليومية" in `/admin` to schedule daily challenges ahead and see what is coming. A daily is a normal
challenge with a date (one per day, Damascus time; it shows to players on its day, and in the list after the day).

## Behavior
- [ ] Calendar list: today and the next 30 days, one row per day: the scheduled challenge (title, difficulty, published or hidden, answers count) or "فارغ" with an "add" button. Today is marked.
- [ ] Per day: add a new daily (opens the challenge form with the date filled in and "published" on), edit, delete (with the usual warning), unschedule (moves it back to a category, hidden).
- [ ] Schedule many in one go: pick a start date, tick existing challenges (in the order to play), and they take consecutive free days from that date (days already taken are skipped). They move out of their category into the daily one.
- [ ] Past dailies: list of the last days, read only except edit/delete.
- [ ] A day that already has a daily gives a clear message instead of a database error.

## Data (migration `202612070002_admin_dailies.sql`)
- `admin_list_dailies()`: today (Damascus) and all dailies.
- `admin_schedule_dailies(start, ids[])`: assigns consecutive free days, needs 10 answers each, publishes them.
- `admin_unschedule_daily(id, category)`.

## Files
- `supabase/migrations/202612070002_admin_dailies.sql`, `src/admin/DailySection.tsx`, `api.ts`, `AdminApp.tsx`, `admin.css`, `CatalogSection.tsx` (small fix: editing a daily picks a category by default).

## Pieces
1. [x] Plan. 2. [ ] Migration. 3. [ ] Section. 4. [ ] Docs.
