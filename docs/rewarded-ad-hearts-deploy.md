# Deploy rewarded ad hearts

## 1. Apply the database migration

From the repository root, link the Supabase CLI to the intended project, then apply migrations:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

The migration is [202612030001_rewarded_ad_hearts.sql](../supabase/migrations/202612030001_rewarded_ad_hearts.sql). It creates an RLS-enabled session table with no client table grants, an authenticated session-start RPC, and an atomic one-heart claim RPC with a one-per-UTC-day limit.

## 2. Deploy the Edge Function

```powershell
npx supabase functions deploy rewarded-ad
```

The function uses Supabase's project URL and anon key in its authenticated request context. No service-role key or additional secret is needed.

## 3. Verify in the app

The VAST tag is configured in `src/features/ads/adConfig.ts`, so no ad-tag environment variable is needed. After deployment, sign in and use an account with zero hearts. Select a challenge. The reward claim is sent only after IMA emits `SKIPPED` or `COMPLETE`; closing the ad does not claim. A successful claim starts the same challenge.

The server checks the signed-in user, session ownership, one-time use, five-second minimum, and available heart capacity (there is no daily limit). Generic VAST/IMA client events are not signed server proof. A modified browser can forge the claim request after five seconds; use an ad provider's signed server-side verification callback before treating rewarded ads as cheat-proof.
