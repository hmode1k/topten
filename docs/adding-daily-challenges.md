# Adding a daily challenge

A daily challenge is a normal challenge with a date. Add it in the Supabase SQL editor
(answers stay out of the repo, like the other challenges). The day changes at midnight
Damascus time. You can add days ahead of time: a future daily stays hidden until its day.

Replace the id, title, description, difficulty, date and the ten answers, then run it.

```sql
-- 1. The challenge, unpublished first (a challenge needs 10 answers before it can be published).
--    The category ('daily') and list order are filled in from the date.
insert into public.challenges (id, category_id, title, description, difficulty, daily_date, is_published)
values ('daily-2026-12-06', 'daily', 'توب 10 ...', 'وصف قصير للتحدي', 'medium', '2026-12-06', false);

-- 2. Its ten answers (slot 1 to 10). accepted_aliases are other spellings that count as correct.
insert into private.challenge_answers (challenge_id, slot, answer_label, accepted_aliases) values
  ('daily-2026-12-06', 1, 'Answer 1', array['بديل']),
  ('daily-2026-12-06', 2, 'Answer 2', array[]::text[]),
  ('daily-2026-12-06', 3, 'Answer 3', array[]::text[]),
  ('daily-2026-12-06', 4, 'Answer 4', array[]::text[]),
  ('daily-2026-12-06', 5, 'Answer 5', array[]::text[]),
  ('daily-2026-12-06', 6, 'Answer 6', array[]::text[]),
  ('daily-2026-12-06', 7, 'Answer 7', array[]::text[]),
  ('daily-2026-12-06', 8, 'Answer 8', array[]::text[]),
  ('daily-2026-12-06', 9, 'Answer 9', array[]::text[]),
  ('daily-2026-12-06', 10, 'Answer 10', array[]::text[]);

-- 3. Publish it.
update public.challenges set is_published = true where id = 'daily-2026-12-06';
```

Rules to remember:

- One daily per date (the date is unique).
- Today's daily can be played once per player. A player who leaves it unfinished counts as a loss.
- The next day it moves to the "التحديات اليومية" category (newest first). From then on it follows
  the normal rules: replays are allowed, games and losses are counted, and nothing changes after a win.
  Its tick or x carries over.
- If no daily is scheduled for today, the home button says there is no challenge yet.
