# Deploy rewarded ad hearts

## 1. Configure the ad tag

Copy `.env.example` to `.env.local` if needed and set `VITE_REWARDED_AD_TAG_URL` to the VAST tag URL. This value is public because the browser's IMA player must request it.

## 2. Apply the database migration

From the repository root, link the Supabase CLI to the intended project, then apply migrations:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

The migration is [202612030001_rewarded_ad_hearts.sql](../supabase/migrations/202612030001_rewarded_ad_hearts.sql). It creates an RLS-enabled session table with no client table grants, an authenticated session-start RPC, and an atomic one-heart claim RPC with a one-per-UTC-day limit.

## 3. Deploy the Edge Function

```powershell
npx supabase functions deploy rewarded-ad
```

The function uses Supabase's project URL and anon key in its authenticated request context. No service-role key or additional secret is needed.

## 4. Verify in the app

Set `.env.local`, restart Vite, sign in, and use an account with zero hearts. Select a challenge. The reward claim is sent only after IMA emits `SKIPPED` or `COMPLETE`; closing the ad does not claim. A successful claim starts the same challenge.

The server checks the signed-in user, session ownership, one-time use, five-second minimum, available heart capacity, and daily limit. Generic VAST/IMA client events are not signed server proof. A modified browser can forge the claim request after five seconds; use an ad provider's signed server-side verification callback before treating rewarded ads as cheat-proof.
