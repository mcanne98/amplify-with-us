# Brand guidelines (website implementation)

Sources of truth, in order: the original Ribbon A artwork, `design/source/ribbon-a-palette-preview.png`, `design/source/explore-our-services.html` (content and service architecture only; its navy/blue/teal colours are superseded), and the approved website brief.

## Brand statements

Defined once in `src/config/site.ts` and reused everywhere:

| Statement | Text |
|---|---|
| Signature | Advise. Transform. Empower. |
| Tagline | Intelligence that moves you forward. |
| Supporting message | The right direction. The right technology. The right capabilities. |
| Philosophy | Technology is the enabler. / Intelligence is the advantage. / Business transformation is the outcome. |
| Primary CTA | Start a Conversation |
| Secondary CTA | Explore Our Services |
| Closing | Together, let's amplify what's possible. |

## Logo: Ribbon A

**Status: extracted assets approved by the founder for launch (December 6, 2026); replace with original artwork when available.** No standalone original Ribbon A file (SVG or high-resolution PNG) was found in the repository or source materials. The two other logo files located (`Amplify Intelligence Logo.png`, `Glossy Blue-to-Violet Ribbon A.png`) belong to the superseded blue/violet identity and are not used.

The website therefore uses variants **extracted, not redrawn,** from the approved palette sheet by `scripts/extract-logos.mjs`:

- each variant is cropped from its tile; the flat tile background is removed by flood-fill from the tile edge;
- anti-aliased edge pixels get partial transparency, and their colour is mathematically un-mixed from the known tile background, so there is no halo;
- every other pixel, including the original ribbon shading, the upward arrow and the gap where the arrow passes under the A, is copied unchanged. Geometry and proportions (282 × 210) are untouched.

| File | Use |
|---|---|
| `public/brand/ribbon-a-mist.{webp,png}` | Navigation and footer (dark surfaces) |
| `public/brand/ribbon-a-momentum-green.{webp,png}` | Hero and signature compositions on Graphite; email header; favicons; OG image |
| `public/brand/ribbon-a-graphite.{webp,png}` | Light backgrounds; structured-data logo |
| `public/brand/ribbon-a-carbon.{webp,png}` | Alternative light-background use |
| `public/brand/ribbon-a-slate.{webp,png}` | Secondary/supporting graphics |

**Limitation:** the source tiles are about 300 px wide, so the symbol is never displayed larger than its native 282 px (about 1× on high-density screens in the hero). When the original artwork is supplied, replace these files (same names) or update `BrandLogo.astro`, then run `node scripts/build-brand-images.mjs` to regenerate favicons and the OG image.

Rules: never recolour the symbol with CSS filters, stretch it, crop the arrow, or place the palette sheet itself on the site.

### Lockup

`src/components/BrandLogo.astro` renders the Ribbon A symbol beside the wordmark "**Amplify** Intelligence" (Plus Jakarta Sans, 750/500 weight), set in live text so it stays crisp. The symbol is unaltered; only spacing (0.7 rem gap) and height are set.

## Colour palette

```css
--brand-graphite: #191D26;        /* primary; navigation, hero, dark backgrounds */
--brand-momentum-green: #B6ED79;  /* accent; primary buttons, highlights */
--brand-mist: #F1F2F5;            /* light backgrounds; text on dark */
--brand-slate: #727986;           /* secondary graphics, borders */
--brand-carbon: #343C49;          /* secondary dark panels and cards */
```

Accessible derivatives (text and interaction only, never as brand colours):

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--mist-muted` | `#C9CDD5` | Supporting text on Graphite/Carbon | 10.6:1 on Graphite, 7.0:1 on Carbon |
| `--carbon-muted` | `#4A5261` | Supporting text on Mist/white | 7.0:1 on Mist |
| `--green-strong` | `#A3E05C` | Hover state of green buttons | n/a (Graphite text on it: 10.7:1) |

Contrast rules:

- Momentum Green is used as **text only on Graphite or Carbon** (12.4:1 on Graphite, 8.1:1 on Carbon). On light surfaces it appears only as fills, rules or accents, never as text.
- Slate (#727986) is about 3.9:1 on Mist and 3.8:1 on Graphite, so it is **not used for body text**, only for borders, hover outlines and decoration.
- Green buttons always use Graphite text.
- Focus rings: Momentum Green on dark surfaces, Graphite on light surfaces (set per surface via `--focus`).

No other hue families (navy, royal blue, teal, violet) are used; `scripts/lint-content.mjs` fails the build if superseded palette values appear in `src/`. Form error states use a conventional red (#B3261E) for accessibility; this is a functional colour, not a brand colour, and errors are also marked with text and an icon.

## Typography

Plus Jakarta Sans Variable (SIL Open Font License), self-hosted. Headings at 700–780 weight with tight tracking (-0.025 to -0.035 em); body at 400 with 1.65 line height. A fluid type scale (`--step--1` to `--step-5`) uses `clamp()` so text scales smoothly between mobile and desktop.

## Visual language

- Dark-first: Graphite hero and navigation, Carbon cards, Mist and white content sections.
- **Momentum lines** (`MomentumLines.astro`): faint diagonal strokes at the angle of the Ribbon A arrow, with one dashed Momentum Green line drifting slowly. They echo the logo's direction without creating a second symbol.
- Numbered sequences (01–03) express the Advise → Transform → Empower journey.
- Motion: short hero entrance, scroll reveals and hover transitions; all disabled under `prefers-reduced-motion`, and content is never hidden when JavaScript is unavailable.
- No stock photography, no fabricated imagery, no founder portrait until an approved photograph exists.
