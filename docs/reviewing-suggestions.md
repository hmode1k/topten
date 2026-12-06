# Reviewing player suggestions (until the admin dashboard exists)

Run these in the Supabase SQL editor. Approved and rejected suggestions disappear from the players' list.

## 1. See what is waiting (best votes first)
```sql
select s.id, s.kind, s.title, s.description, s.difficulty,
       coalesce(c.name, s.new_category_name) as category,
       s.author_name, s.score, a.answers
from public.suggestions s
left join public.categories c on c.id = s.category_id
left join private.suggestion_answers a on a.suggestion_id = s.id
where s.status = 'pending'
order by s.score desc, s.created_at;
```

## 2. Approve a challenge
Replace the ids, the category and the suggestion id (the difficulty comes from what the player chose; change it here if you disagree). Step 2 is only for a suggested new category.
The suggestion must have all 10 answers (add or edit them first with an update on `private.suggestion_answers`).
```sql
-- 2. (only if the category is new)
insert into public.categories (id, name, sort_order, is_published)
values ('movies', 'أفلام', (select coalesce(max(sort_order), 0) + 1 from public.categories), true);

-- 3. The challenge, unpublished first.
insert into public.challenges (id, category_id, title, description, difficulty, sort_order, is_published)
select 'movies-01', 'movies', s.title, s.description, coalesce(s.difficulty, 'medium'),
       (select coalesce(max(sort_order), 0) + 1 from public.challenges where category_id = 'movies'), false
from public.suggestions s where s.id = 'SUGGESTION-ID';

-- 4. Its ten answers, copied from the suggestion.
insert into private.challenge_answers (challenge_id, slot, answer_label)
select 'movies-01', n, a.answers[n]
from private.suggestion_answers a, generate_series(1, 10) n
where a.suggestion_id = 'SUGGESTION-ID';

-- 5. Publish it and close the suggestion.
update public.challenges set is_published = true where id = 'movies-01';
update public.suggestions set status = 'approved', reviewed_at = now() where id = 'SUGGESTION-ID';
```
Add `accepted_aliases` for other spellings later with an update on `private.challenge_answers`.

## 3. Approve a suggested category on its own
```sql
insert into public.categories (id, name, sort_order, is_published)
select 'movies', s.title, (select coalesce(max(sort_order), 0) + 1 from public.categories), true
from public.suggestions s where s.id = 'SUGGESTION-ID';
update public.suggestions set status = 'approved', reviewed_at = now() where id = 'SUGGESTION-ID';
```

## 4. Reject
```sql
update public.suggestions
set status = 'rejected', reviewed_at = now(), review_note = 'optional reason'
where id = 'SUGGESTION-ID';
```
Rejected suggestions stay in the table (hidden). Delete old ones with
`delete from public.suggestions where status = 'rejected' and reviewed_at < now() - interval '30 days';`.
