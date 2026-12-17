# Deployment (Phase 6)

Production URL: **https://nectar.antonella.cloud**

| Piece | Where | Notes |
|---|---|---|
| Database, Auth, Storage | Supabase project `nectar` (ref `tjyiaobhgdzpflgkeoff`), region `sa-east-1`, free plan | Migrations in `supabase/migrations` applied in order, then `supabase/seed.sql`. Storage bucket `media` is created by migration 2. |
| Hosting | AWS Amplify Gen 3 app `nectar` (SSR), built from this repo | Settings in `amplify.jsonc`. |
| DNS | Cloudflare zone `antonella.cloud` | Only new records for `nectar` (CNAME to Amplify, plus Amplify's verification records), **DNS only** (not proxied) so Amplify can issue the HTTPS certificate. The 6 pre-existing records are untouched. |

## Environment variables (Amplify)

All three are public by design (inlined into the browser bundle):

```
NEXT_PUBLIC_SUPABASE_URL=https://tjyiaobhgdzpflgkeoff.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<sb_publishable_… from Supabase → Project Settings → API Keys>
NEXT_PUBLIC_SITE_URL=https://nectar.antonella.cloud
```

There is no service-role / secret key in Amplify. The build needs the database to be reachable,
because drink pages are pre-rendered from it (`/drinks/[slug]`).

## First owner account

The admin password is never handled by Claude or committed:

1. Supabase dashboard → Authentication → Users → **Add user** (email + password, auto-confirm).
2. Promote that user (SQL editor, or ask Claude to run it):
   `insert into public.staff_members (user_id, display_name, role) select id, 'Owner', 'owner' from auth.users where email = '<email>';`
3. Sign in at `/admin/login`.

Alternative: `scripts/create-owner.mjs` with the project's secret key, run from a trusted machine.

## Redeploying

Pushes to `main` deploy production once the repository is connected in Amplify; otherwise run
`aws amplifygen3 deploy -e production` from the repo root.
