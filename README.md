<div align="center">

# 食戟 · Shokugeki

**Recipe cards that read like a cookbook page.**<br>
One recipe file in. A printable one-page card and an interactive one out.

[![License: MIT](https://img.shields.io/badge/license-MIT-9a7b4f?style=flat-square)](LICENSE)
![Python 3.9+](https://img.shields.io/badge/python-3.9%2B-1d1a17?style=flat-square)
![No dependencies](https://img.shields.io/badge/build-no%20dependencies-1d1a17?style=flat-square)
![Works offline](https://img.shields.io/badge/cards-work%20offline-9a7b4f?style=flat-square)

<img src="docs/layouts.png" alt="The same recipe in the three layouts: editorial, refined and gallery" width="100%">

<sub>The same recipe file, three layouts: <b>Editorial</b> (the default) · <b>Refined</b> · <b>Gallery</b></sub>

</div>

---

## What you get

<table>
<tr>
<td width="33%" valign="top">

### 🖨 A card to print
Exactly one US Letter page, fitted automatically. Hairline rules, a Didot title, amounts set in Didot numerals, one muted gold accent.

</td>
<td width="33%" valign="top">

### 🍞 A card to cook from
Open it with `#live`. Change the batch and every gram, piece count and dough weight follows. Tap ingredients and steps as you go; your place is saved.

</td>
<td width="33%" valign="top">

### 📄 One file, no server
Photo, styles and script are inlined into a single HTML file. It opens from disk on a laptop, a tablet or a phone, with no internet.

</td>
</tr>
</table>

## The live card

<div align="center">
<img src="docs/live.gif" alt="Changing the batch from 12 to 24, 36 and 6 rolls, then switching typefaces" width="760">
<br><sub>Batch 12 → 24 → 36 → 6, then the five typefaces. Rise and bake times stay put, and the card says so.</sub>
</div>

<br>

<table>
<tr>
<td valign="top">

**Scales with the batch**
- every gram, to a tenth
- counts in names, headings and steps (`Cut 24 × 61 g pieces`)
- the total dough weight
- hands-on time, if the recipe says how it grows

**Remembers where you are**
- ticked ingredients and finished steps
- your batch, layout and typeface
- all of it survives a reload

**Fits any screen**
- one column on a phone, no sideways scrolling
- the print view hides every control

</td>
<td width="260" valign="top" align="center">
<img src="docs/phone.png" alt="The card on a phone" width="240">
</td>
</tr>
</table>

## Quick start

```bash
git clone https://github.com/erictweng/shokugeki && cd shokugeki
python3 build.py examples/milk-bread-rolls.json
open "out/milk-bread-rolls/card-editorial.html#live"
```

```
out/milk-bread-rolls/
├── card-editorial.html   ← open with #live
├── card-editorial.pdf    ← one page, ready to print
└── card-editorial.png    ← preview
```

`--layout all` builds all three layouts in parallel (about 4 seconds). You need Python 3.9+ and Google Chrome, which renders the PDF (set `CHROME=/path/to/chrome` if it's somewhere unusual). The PNG preview uses macOS Quick Look; on other systems you get the HTML and the PDF.

## How it works

```mermaid
flowchart LR
  J["recipe.json"] --> B["build.py"]
  T["templates/card.html<br>+ common.css / common.js"] --> B
  B --> H["card-&lt;layout&gt;.html<br>(self-contained)"]
  H -- "headless Chrome,<br>fit to one page" --> P["card-&lt;layout&gt;.pdf"]
  P -- "Quick Look" --> I["card-&lt;layout&gt;.png"]
```

`build.py` inlines the recipe, the photo and the shared code into the template. The page lays itself out and zooms to fill exactly one page. If Chrome's print layout still spills onto a second page, the build retries a touch smaller until it fits.

## Write a recipe

A recipe is plain JSON. The essentials:

```jsonc
{
  "slug": "milk-bread-rolls",
  "name": "Milk Bread Rolls",
  "yield": { "count": 12, "unit": "rolls", "each_g": 61 },
  "groups": [{ "id": "B", "name": "Bowl B · dry" }],
  "ingredients": [{ "id": "flour", "name": "bread flour", "g": 325, "group": "B" }],
  "steps": [{ "id": "s5", "title": "Divide + shape", "kind": "active", "min": 12,
              "range": "10–15 min", "short": "Cut {n} × 61 g pieces, round each into a ball." }],
  "events": [], "fill_ins": []
}
```

Add a `blurb`, `notes`, a `keep` line, oven `temps`, `gear` and a photo when you have them. Every field is in **[docs/recipe-format.md](docs/recipe-format.md)**, and [`examples/milk-bread-rolls.json`](examples/milk-bread-rolls.json) is a complete file.

## Layouts and typefaces

| | Layout | Looks like |
|---|---|---|
| ★ | `editorial` | a magazine opener: title left, tall photo right, a narrow ingredients column, the method in two columns |
| | `refined` | photo top right, ingredients in two columns, method and gear side by side |
| | `gallery` | a cookbook page: a wide photo band, with the title and facts underneath |

<img src="docs/typefaces.png" alt="The five typefaces: Didot, Bodoni 72, Baskerville, Cochin and Snell Roundhand" width="100%">

All five ship with macOS and iOS; other systems fall back to similar serifs. Switch between them from the bar above the live card.

## Design rules

The card follows a short list of rules, each one a fix for something that looked cheap in an earlier version:

1. **A white canvas.** Off-white paper with a fine grain. No notebook, spiral, tape or leather.
2. **Box only what needs it.** At most three gentle boxes and one tinted block. Hairlines and space do the rest.
3. **The photo is the biggest thing on the page.** No frame and no caption; the credit goes in the footer.
4. **Nothing on the card that isn't for the cook.** No version labels, and no buttons in print.
5. **Every count follows the batch.** If the card says 12 anywhere, it changes when you make 24.

The full list, plus the steps for turning a recipe link into a card, is in [`SKILL.md`](SKILL.md). It's written so an AI agent can follow it.

## Tests

```bash
npm install && npx playwright install chromium
python3 build.py examples/milk-bread-rolls.json --layout all
npm test                       # or: node tests/card.mjs <recipe.json> [out dir]
```

The test reads the recipe file and works out what the card should say. It doubles the batch and checks every amount, step count, heading count and the dough weight. It also checks ticking off, reloading, both switchers, phone width and the print view: 23 checks on the example.

The README images come from `node docs/make-readme-assets.mjs`.

## About the example

[`examples/milk-bread-rolls.json`](examples/milk-bread-rolls.json) was written for this repo from standard enriched-dough ratios, to show the format. It hasn't been kitchen-tested: bake it, then adjust. It has no photo, so the photo panel shows the dish name instead.

<div align="center">
<br>

<sub><b>食戟</b> (<i>shokugeki</i>): a "food war", after the cooking duels of <i>Food Wars! Shokugeki no Sōma</i>.<br>MIT licensed · made by <a href="https://github.com/erictweng">Eric Weng</a></sub>

</div>
