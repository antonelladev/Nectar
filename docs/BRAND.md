# NECTAR — Visual identity

**Tagline:** EVERY SIP, A NEW EXPERIENCE.
**Voice:** confident, sensory, a little playful. Short declarative lines in caps for headlines,
warm and specific sentences for descriptions. Never generic ("delicious drinks").

## Logo

Original mark designed for NECTAR (`src/components/brand/Logo.tsx`, `public/brand/*.svg`):

- **The Drop:** a single nectar drop whose inner highlight is cut as a crescent, which reads as a
  drop of liquid catching light *and* as a stylised "N" counter-curve. It works alone at 16 px
  (favicon, app icon, loading states).
- **Wordmark:** `NECTAR` set in Big Shoulders 900 at optical size 72, tracking +0.04em. The
  counter of the **A** is replaced by the Drop, which ties the two together.
- Lock-ups: horizontal (drop + wordmark), wordmark only, drop only. Always one colour on a flavour
  background (the universe's text colour), or Forest/Cream on neutral surfaces.

No elements are borrowed from SIP THEORY, MATCHA MOOD or any other brand.

## Typography

| Role | Typeface | Use |
|---|---|---|
| Display | **Big Shoulders** 800–900, opsz 72 (condensed) | Giant flavour words, section titles, prices on hero |
| Editorial accent | **Instrument Serif** italic | Headlines' emotional words, pull quotes, "Thank you" |
| Interface | **Manrope** 400–800 | Navigation, body copy, controls, admin |

## Core palette (brand, outside flavour universes)

| Token | Hex | Use |
|---|---|---|
| `forest` | #12261A | Intro screen, admin sidebar, deep surfaces |
| `forest-600` | #294D32 | Primary brand green |
| `cream` | #F5F0E3 | Light surfaces, text on dark |
| `ink` | #141210 | Body text on light |
| `nectar` | #E9B949 | Brand accent (the "drop" gold), focus rings on dark |

Each flavour universe brings its own primary / secondary / accent / text colours (stored in the
database per product, see ARCHITECTURE.md). UI chrome adapts to the active universe's text colour,
so contrast is always computed from data rather than hard-coded.

## Motion principles

1. **The cup is the anchor.** Everything moves around it; it only floats, tilts and settles.
2. **Direction has meaning.** Next = content travels left, previous = right; masks and particles follow.
3. **Expensive, not busy.** Long eases (`expo.out`, `power3.inOut`), 0.9–1.3 s for universe
   changes, 0.2–0.35 s for UI feedback.
4. **Reduced motion is a first-class mode:** cross-fades only, no parallax, no floating.
