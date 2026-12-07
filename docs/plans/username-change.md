# Username change

- A player with an account (not a guest) can change their name from a pencil next to it on the profile. Once every 14 days; 2 to 20 characters, no control characters. Names are not required to be unique (they never were).
- Server side: migration `202612070013_username_change.sql`: `private.name_changes` (last change), a trigger on `auth.users` that blocks changing an existing display name except through the functions (so a modified app cannot skip the cooldown), `change_display_name(name)` and `get_name_change_status()`. `admin_set_user_name` is recreated to pass the trigger (admins have no cooldown).
- A first name (for a player with none) can still be set freely, as the sign-up form does.
- App: `NameDialog.tsx`; after saving, the session is refreshed so the name updates everywhere.
- Also: the how-to-play page now scrolls as a whole.
