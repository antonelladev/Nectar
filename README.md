# NECTAR

Premium, immersive drink ordering experience: six flavour universes, live customization,
real orders in Postgres and a private admin dashboard.

**Docs:** [Audit](docs/AUDIT.md) · [Asset inventory](docs/ASSET_INVENTORY.md) · [Brand](docs/BRAND.md) · [Architecture](docs/ARCHITECTURE.md)

## Local development

```bash
npm install
npx supabase start          # local Postgres + Auth + Storage (Docker)
npx supabase db reset       # apply migrations + seed
cp .env.example .env.local  # fill URL + publishable key printed by `supabase status`
npm run dev
```

Re-process source art from the owner's `Documents/Drinks` folder:

```bash
python3 -I scripts/process_assets.py ~/Documents/Drinks public/assets
```
