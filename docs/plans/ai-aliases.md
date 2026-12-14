# AI alias suggestions (admin)

Goal: the admin types an answer (e.g. "spider") and one click fills the aliases field with accepted alternatives.

## Pieces
- Edge function `supabase/functions/suggest-aliases` (admin-only: checks `is_admin()` with the caller's session). Sends only the answer word to Groq with a fixed prompt and returns at most 15 cleaned aliases. Secrets: `GROQ_API_KEY`, optional `GROQ_MODEL` (default `llama-3.3-70b-versatile`). The key never touches the frontend or the repo.
- Prompt asks for: the Arabic translation; the word spelled as it sounds in Arabic letters; variants of the translation (with/without ال, plural, other forms); up to 3 realistic misspellings of the original. No variants the game already folds (diacritics, hamza forms, case, spaces).
- Server cleans the reply: JSON parse, trim, drop items equal to the answer, de-duplicate with the game's own folding, drop long items, cap 15.
- Admin editor: "اقترح بدائل" beside each answer and "اقترح بدائل للكل" (one request per answer, one after another). Results are merged into the existing aliases (never replaced), max 20 per answer, and stay editable before saving.

## Check
Deploy the function, add the secrets, open a challenge in the admin, type "spider", press the button: expect عنكبوت, سبايدر, العنكبوت, a few misspellings.
