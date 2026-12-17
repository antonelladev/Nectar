# NECTAR — Architecture

## Stack (confirmed after audit)

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, `cacheComponents`, Turbopack), React 19.3, TypeScript | Next 16 renames `middleware` → `proxy.ts`; uncached data must sit inside `<Suspense>` or `"use cache"`. |
| Styling | **Tailwind CSS 4** + CSS variables per universe | Universe colours are runtime CSS variables fed from the database. |
| Motion | **GSAP 3** (core + ScrollTrigger) for cinematic sequences; **Framer Motion** only for small UI (drawer, toasts, option chips) | One library per animation, never both on the same element. |
| Data | **Supabase**: Postgres 17, Auth, Storage | Local dev uses the Supabase CLI stack (Docker). Production needs a Supabase cloud project (pending credentials). |
| Hosting | **AWS Amplify** (SSR compute) | Pending valid AWS credentials. |
| DNS | **Cloudflare** zone `antonella.cloud` → `nectar` CNAME to Amplify | `nectar` name is free; existing 6 records untouched. |

## Folder structure

```
src/
  app/
    (site)/                 public experience (navbar, bag drawer, intro)
      page.tsx              intro + immersive hero + drink explorer
      menu/                 full menu with filters/search/sort
      drinks/[slug]/        product page + live customizer
      checkout/             checkout form (server-validated)
      order/[number]/       THANK YOU confirmation (token-protected)
      story/                Our Story (CMS content)
    admin/                  private dashboard (Supabase Auth + roles)
    sitemap.ts, robots.ts, icon.svg, opengraph-image.tsx
  components/
    brand/  hero/  universe/  explorer/  customizer/  bag/  menu/  admin/  ui/
  lib/
    supabase/               server / browser clients (anon key only)
    catalog/                typed queries + mapping DB → Universe config
    pricing.ts              display-side price calculator (server recomputes)
    cart/                   client cart store, localStorage persistence
  proxy.ts                  refreshes Supabase session, guards /admin
supabase/
  migrations/               SQL schema, RLS, functions
  seed.sql                  initial six universes, options, schedules, content
scripts/process_assets.py   asset normalisation pipeline
```

## Centralised flavour configuration

Every product row owns a `theme` (jsonb, validated by a Postgres CHECK and a TypeScript type):

```ts
type UniverseTheme = {
  word: string;              // "MATCHA"
  colors: { primary; secondary; accent; text; surface };
  background?: string;       // atmospheric image path
  particles: Array<{ src; layer: "back"|"mid"|"front"; count; scale: [min,max]; drift; spin }>;
  splash?: string;           // optional splash asset
  motion: { float: number; tilt: number; enter: "rise"|"swirl"|"burst" };
};
```

The hero, explorer, product page and confirmation screen all render from this one object, so a
new drink created in the admin (with images uploaded to Storage) becomes a new universe with no code.

## Pricing & orders (trust boundary)

- The browser computes prices **only for display** (`lib/pricing.ts`).
- Checkout calls a server action, which validates the form, then calls the Postgres function
  **`place_order(jsonb)`** (`SECURITY DEFINER`). In one transaction it:
  re-reads products/options, rejects unavailable or archived items, enforces option-group rules
  (required / max selections / product eligibility), recomputes every line price, checks the
  pickup slot against schedules + blocked dates + per-slot capacity, allocates the official order
  number from `order_counters` (`NECTAR-2026-0001`), and stores order, items and a JSON snapshot.
- Prices sent by the browser are ignored.
- The confirmation page reads the order through `get_public_order(number, token)`; the token is a
  random UUID returned only to the customer who placed the order.

## Security

- RLS enabled on every table. Anonymous role: read published catalog/content/settings only.
- Staff roles: `owner` > `manager` > `staff` in `staff_members`; helper `has_role(min)` used in policies.
  Staff can manage orders; managers manage catalog/content/schedules; owners manage settings and staff.
- No service-role key in the app runtime. The only privileged path is `place_order`, which validates everything itself.
- Storage bucket `media`: public read, write restricted to managers.

## Assets

Assets in `public/assets` are the normalised originals. Assets uploaded through the admin go to the
Supabase Storage `media` bucket; the `theme`/`image_path` columns accept either form.

## Admin dashboard (Phase 5)

- `/admin/*` is protected twice: `src/proxy.ts` redirects signed-out visitors, and every page/action checks the staff role (`requirePage` / `requireRole`). Postgres RLS enforces the same roles a third time, so a forged request still fails.
- Roles: **staff** (overview, orders), **manager** (+ products, categories, customization, schedule, content), **owner** (+ store settings, payment methods).
- All admin queries run as the signed-in user through `serverClient()`; there is no service-role key at runtime. `scripts/create-owner.mjs` is the only code that uses `SUPABASE_SECRET_KEY`, run by hand to create the first owner.
- Every mutation calls `updateTag()` for the affected cache tag (catalog, content, settings). The editor sees the change immediately; other visitors get it on their next request (stale-while-revalidate).
- Option prices edited here are the prices `price_line()` charges; the browser never sends prices.
- Product exclusions: the form posts all option ids plus the ticked ones; the action stores the difference.

Create the first owner (never commit the password):

```bash
SUPABASE_URL=https://<project>.supabase.co SUPABASE_SECRET_KEY=<secret> NECTAR_ADMIN_PASSWORD='<strong password>' \
  node scripts/create-owner.mjs you@example.com "Your Name" owner
```
