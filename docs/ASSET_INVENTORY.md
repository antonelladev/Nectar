# NECTAR — Asset inventory

Source: `~/Documents/Drinks/` on the owner's Mac (inspected 2026-12-17, read-only).
Processed copies live in `public/assets/` and are regenerated with
`python3 -I scripts/process_assets.py <Drinks dir> public/assets`.

## Findings

- **16 files found** (plus `.DS_Store`). `01_Brand/`, `05_Desserts/` and `06_UI_Assets/` are **empty**.
- **File extensions lie:** every `.webp` in `02_Drinks/` is really PNG data, and every
  `.webp` in `04_Backgrounds/` is really JPEG. The pipeline re-encodes all of them as real WebP
  (drinks 1.5–1.7 MB → ~100 KB each, backgrounds ~500 KB → ~15 KB).
- **None are damaged.** Every file decodes cleanly.
- **Five drinks (Matcha, Caramel, Strawberry, Tropical, Vanilla) use the same glass template**:
  same 895×1120 canvas and an identical glass bounding box (205,100)–(690,1042). Keeping the
  original canvas therefore gives a consistent cup scale with no resizing or stretching.
  Berry Dream and Vanilla Cloud include floating garnish (berries / vanilla pods) baked into the image.
- **Midnight Mocha is missing** (no drink image, no background).
- **Vanilla Cloud exists but is not in the specification.** It is integrated as a Seasonal Special.
- **Strawberry Crush does not match its brief.** The image shows a *matcha* + strawberry layered
  drink (green top, matcha powder on the cream), not the "Strawberry Cream Frappé" described.
  It is used provisionally; a replacement is requested below.
- The ingredient sheet is a clean 4×4 grid of 256 px cells with real alpha. It was sliced into 16
  independent particles, so particles animate separately (never as one flat sheet).
- Particles are small (101–247 px). They are fine for background/middle layers. In the foreground
  they are shown at most ~1.6× with depth blur, which hides the upscaling. Larger sources would help.

## Drinks — `public/assets/drinks/`

| File | Source | Size | Format (real) | Alpha | Product | Hero | Particle |
|---|---|---|---|---|---|---|---|
| matcha-ritual.webp | 02_Drinks/matcha-ritual.webp | 895×1120 | PNG → WebP | yes (66% transparent) | 01 Matcha Ritual | ✅ | — |
| caramel-cloud.webp | 02_Drinks/caramel-cloud.webp | 895×1120 | PNG → WebP | yes | 02 Caramel Cloud | ✅ | — |
| strawberry-crush.webp | 02_Drinks/strawberry-crush.webp | 895×1120 | PNG → WebP | yes | 03 Strawberry Crush | ⚠️ provisional (wrong recipe) | — |
| tropical-escape.webp | 02_Drinks/tropical-escape.webp | 895×1120 | PNG → WebP | yes | 04 Tropical Escape | ✅ | — |
| berry-dream.webp | 02_Drinks/berry-dream.webp | 895×1120 | PNG → WebP | yes (73%), garnish baked in | 05 Berry Dream | ✅ | — |
| vanilla-cloud.webp | 02_Drinks/vanilla-cloud.webp | 895×1120 | PNG → WebP | yes (74%), vanilla pods baked in | Vanilla Cloud (seasonal) | ✅ | — |

## Backgrounds — `public/assets/backgrounds/`

Soft, out-of-focus wave gradients matched to each palette. They have no alpha and no detail, so they
are used as an atmospheric layer *under* the procedural colour field, not as the whole background.

| File | Size | Format (real) | Universe |
|---|---|---|---|
| matcha-bg.webp | 1344×756 | JPEG → WebP | Matcha Ritual |
| caramel-bg.webp | 1344×756 | JPEG → WebP | Caramel Cloud |
| strawberry-bg.webp | 1344×756 | JPEG → WebP | Strawberry Crush |
| tropical-bg.webp | 1344×756 | JPEG → WebP | Tropical Escape |
| berry-bg.webp | 1344×756 | JPEG → WebP | Berry Dream |

1344 px wide is below a full-HD viewport. Because the images are pure blur this is acceptable
(they are scaled with `object-fit: cover` and an extra blur), but 2560×1440 versions would be better.

## Particles — `public/assets/particles/` (sliced from 03_Ingredients/ingredients-sprite.png, 1024×1024 PNG RGBA)

| Particle | Size | Universes | Customizer layer |
|---|---|---|---|
| strawberry | 146×177 | Strawberry | Fresh strawberries topping |
| strawberry-halves | 214×158 | Strawberry | Fresh strawberries topping |
| blueberry | 130×126 | Berry | — |
| mango-slice | 164×155 | Tropical | — |
| passion-fruit | 202×164 | Tropical | — |
| tea-leaf | 133×165 | Matcha | — |
| matcha-powder | 247×223 (soft alpha) | Matcha | Matcha powder topping |
| ice-cube | 150×150 | Matcha, Caramel, Tropical, Berry | — |
| coffee-bean | 145×139 | Caramel, Mocha | Extra espresso shot |
| lavender | 147×201 | Berry | — |
| whipped-cream | 186×169 | Caramel, Strawberry, Vanilla | Whipped cream |
| caramel-splash | 224×183 | Caramel | Extra syrup |
| milk-splash | 229×203 (soft halo) | Matcha, Vanilla | Cold foam |
| tapioca-pearl | 124×123 | — | Tapioca pearls topping |
| white-chocolate | 145×132 | Vanilla | White chocolate topping |
| cookie-crumb | 106×101 | Mocha | Cookie crumbs topping |

## Missing assets — please generate with Gemini

All as **transparent PNG**, subject centred, generous padding, soft studio light from upper-left,
no drop shadow, no text or logos unless stated.

| # | File name to deliver | Folder | Spec | Priority |
|---|---|---|---|---|
| 1 | `midnight-mocha.png` | 02_Drinks | Dark chocolate iced coffee in **the same glass, angle, crop and 895×1120 canvas** as the other drinks; chocolate drizzle, cream top, chocolate shavings | **Blocker** for universe 06 |
| 2 | `mocha-bg.png` (opaque, 2560×1440) | 04_Backgrounds | Same soft wave style as the other backgrounds, palette #2B1610 / #48261D / #E6C6A5 | High |
| 3 | `strawberry-crush.png` | 02_Drinks | Replace current image: **pink strawberry cream frappé**, no matcha, same glass template | High |
| 4 | `chocolate-chunk.png`, `chocolate-shavings.png`, `cocoa-powder.png` | 03_Ingredients | Individual pieces, ~512 px | High (Mocha) |
| 5 | `pineapple-piece.png`, `blackberry.png`, `raspberry.png` | 03_Ingredients | Individual pieces, ~512 px | Medium |
| 6 | `strawberry-milk-splash.png`, `purple-splash.png`, `golden-splash.png`, `chocolate-splash.png` | 03_Ingredients | Liquid crown/ribbon splashes, ~1024 px | Medium |
| 7 | `liquid-ribbon-{green,caramel,pink,purple,chocolate}.png` | 03_Ingredients | Long flowing liquid ribbon, horizontal, ~1600×600 | Medium |
| 8 | Larger versions (≥512 px) of the 16 existing particles | 03_Ingredients | Same objects, one per file | Nice to have |
| 9 | Customizer layers on the **same glass template, 895×1120, transparent except the layer**: `layer-whipped-cream.png`, `layer-cold-foam.png`, `layer-strawberries.png`, `layer-tapioca.png`, `layer-cookie-crumbs.png`, `layer-white-chocolate.png`, `layer-matcha-dust.png` | 06_UI_Assets | Only the topping, positioned exactly where it sits on the cup | High for the realistic customizer |
| 10 | Desserts & bites photography (e.g. matcha cheesecake, brownie, croissant) | 05_Desserts | Transparent PNG, 1024×1024 | Needed for the Desserts/Bites menu categories |
| 11 | Lifestyle/brand photography for *Our Story* (3–4 images, 2400×1600) | 01_Brand | Hands holding NECTAR cups, ingredients on a table, café counter | Medium |

The NECTAR logo was designed in code (see `docs/BRAND.md`), so no logo file is needed.
