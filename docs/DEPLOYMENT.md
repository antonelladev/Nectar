# Deployment (Phase 6)

Production URL: **https://nectar.antonella.cloud**

| Piece | Where | Notes |
|---|---|---|
| Database, Auth, Storage | Supabase project `nectar` (ref `tjyiaobhgdzpflgkeoff`), region `sa-east-1`, free plan | Migrations in `supabase/migrations` applied in order, then `supabase/seed.sql`. Storage bucket `media` is created by migration 2. |
| Hosting | AWS Amplify Gen 3 app `nectar` (SSR), account 226335388075, region **us-east-2** | Settings in `amplify.jsonc`. The AWS organization's SCP denies Amplify in every other region. Environments `production` (https://nectar.amplify.app) and `preview`, each with its own IAM role `Amplify-nectar-<env>-role-*` (PowerUserAccess, assumable only by Amplify for that environment). |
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

## Custom domain

`nectar.antonella.cloud` is a MANUAL-DNS domain association routed to the production alias. Cloudflare holds two
records for it, both DNS only: `nectar` CNAME `nectar.amplify.app`, and the ACM validation CNAME
`_a47479cf8d7574e102eb18f7272705b4.nectar`. Amplify manages the HTTPS certificate.

## Redeploying

The first deploys (Dec 2026) were source uploads (`CreateSourceUpload` + `CreateDeployment`), the same thing
`aws amplifygen3 deploy` does: from the repo root, `aws amplifygen3 deploy --region us-east-2` (preview) or
`aws amplifygen3 deploy -e production --region us-east-2`.

The GitHub repository is **not connected yet**: connecting needs the owner to authorize the AWS Amplify GitHub
app once. After that, `aws amplifygen3 app edit --app nectar --git . --git-branch main --region us-east-2`
makes pushes to `main` deploy production.
