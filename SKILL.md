---
name: shokugeki
description: "Use when someone wants a recipe card. Build the Shokugeki card."
version: 1.0.0
author: Eric Weng
license: MIT
metadata:
  hermes:
    tags: [recipes, cooking, print, pdf, html, design]
---

# Shokugeki: editorial recipe cards

Turn a recipe (a link, a reel caption, a photo of a handwritten card, pasted text) into one elegant card: a 1-page printable PDF and an interactive HTML page with a serving counter. Code: this repo (`build.py`, `templates/card.html`). Data format: `docs/recipe-format.md`.

## When to use
Someone shares a recipe and wants it as a card, a printable, or something to cook from on a phone or tablet.

## Steps
1. **Get the real recipe.** Quantities, temperatures and steps come from the source (a recipe page's JSON-LD `@type: Recipe` is the most reliable); tips can come from the caption or text. Convert to grams. Never invent an amount: if the source says "until doubled", give a typical range and set `est: true`.
2. **Write `<slug>.json`** in the shape of `examples/milk-bread-rolls.json`:
   - Group ingredients by container or stage (`"Bowl A · dry"`), in the order they're used.
   - `steps[].short` is one line each, with `{n}` wherever the piece count appears ("Cut {n} × 80 g pieces").
   - Name things in plain words in steps ("the dry mix", "the pear liquid"), never by group letter ("Blend B"). The card hides the `Bowl B ·` prefix, so a reader never sees what the letter means.
   - Add `blurb` (1–2 sentences on what makes the dish special), `notes` (3–4 tips worth a cook's attention), `keep` (storage and reheating) and `scaling.extra_active_min` if hands-on time grows with the batch.
   - Credit the source in `author` and `source`. Put a photo next to the file and point `original.image` at it, but only if you're allowed to use it.
3. **Build:** `python3 build.py <slug>.json` (the Editorial layout). `--layout all` renders all three in parallel when the person wants to compare. Each line must say `1 page(s)` with no `JS ERROR`.
4. **Check:** `node tests/card.mjs <slug>.json` must say ALL PASS. Then look at the PNG yourself, at full size and as a thumbnail: text running into the photo, an empty column, a heading that didn't scale.
5. **Deliver** the PDF, the PNG and the HTML (tell them to add `#live` for the interactive version).

## Design rules (don't drift back)
These came from rounds of feedback; each fixes something that looked cheap.
- **A white canvas**: off-white `#fdfcf9` with fine noise grain only. No notebook, spiral, leather, kraft paper, tape or stitching. No woven or linen gradient: it turns into plaid in thumbnails.
- **Box only what needs it**: at most 3 gentle boxes (1px hairline `rgba(60,45,25,.14)`, 12px radius) plus 1 tinted block for notes. Separate everything else with hairlines and space. No drop shadows on the printable: they print as grey blocks.
- **The photo is the biggest object** (≥ 3 in tall, or a full-width band): no frame, no caption. The credit lives in the footer.
- **No build labels on the card** ("V14 · Editorial"). A byline like "From Grandma's kitchen" instead; layout and typeface switchers only appear in `#live`.
- **Type**: Didot title, small letterspaced uppercase labels in muted gold `#9a7b4f`, amounts in Didot numerals with a small unit, italic Didot for group names and times.
- **Stats row**: 4 cells at most (Makes, Hands-on, Start to table, Oven), separated by hairlines, labels never wrap. The total dough weight sits on the Ingredients label instead.
- **Every count follows the batch**: grams, `12 ×` in names, counts in group headings, `{n}` in steps. Say that cooking times don't scale.

## Pitfalls
- Screen and print layouts differ by a few percent. `fitPage()` zooms the page to fit, and `build.py` retries at smaller fits until the PDF is one page. Don't hand-tune font sizes.
- Each parallel build gets its own Chrome `--user-data-dir`, otherwise headless Chromes collide.
- `h()` in `common.js` flattens only one level of child arrays: return flat arrays from helpers, or text shows as `[object HTMLElement]`.
- A media query below ~760 px also fires in the PDF (printables lay out at about 730 px). Scope phone rules under `.live`.
- When a stats row wraps, the first cell of each row keeps its left divider: clip it with a negative left margin and `overflow: hidden`.
