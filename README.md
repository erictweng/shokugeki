# Shokugeki

Editorial recipe cards from one JSON file. Shokugeki turns a recipe into a card that reads like a cookbook page: a big Didot title, the photo, a row of key facts, ingredients with dotted leaders, a numbered method and notes. The same file gives you:

- **A printable card**: exactly one US Letter page (PDF), auto-fitted.
- **An interactive card**: open the HTML with `#live`. A serving counter rescales every gram, the piece counts in steps and headings, the dough weight and the hands-on time. Tap ingredients and steps to tick them off; your place is saved. Switch layout and typeface from the bar above the page.
- **One self-contained HTML file**: the photo, styles and script are inlined, so it opens from disk with no server and no internet.

![The example card](docs/example-card.png)

## Quick start
```bash
python3 build.py examples/milk-bread-rolls.json            # → out/milk-bread-rolls/card-editorial.{html,pdf,png}
python3 build.py examples/milk-bread-rolls.json --layout all   # editorial, refined and gallery, rendered in parallel
open "out/milk-bread-rolls/card-editorial.html#live"
```
Needs Python 3.9+ and Google Chrome (set `CHROME=/path` if it isn't in the usual place). The PNG preview uses macOS Quick Look; elsewhere you get the HTML and PDF.

Write your own recipe file with [docs/recipe-format.md](docs/recipe-format.md).

## Layouts and typefaces
| Layout | Looks like |
|---|---|
| `editorial` (default) | a magazine opener: title left, tall photo right, narrow ingredients column, method in two columns |
| `refined` | photo top right, ingredients in two columns, method and gear side by side |
| `gallery` | a cookbook page: wide photo band, title and facts under it |

Didot + Avenir Next is the default. The live bar also offers Bodoni + Gill Sans, Baskerville, Cochin + Optima and Snell Roundhand + Palatino. Every typeface ships with macOS and iOS; other systems fall back to similar serifs.

## Tests
```bash
npm install && npx playwright install chromium
python3 build.py examples/milk-bread-rolls.json --layout all
npm test        # or: node tests/card.mjs <recipe.json> [out dir]
```
The test works out the expected numbers from the recipe file: it doubles the batch and checks every amount, the step and heading counts and the dough weight, then checks ticking, reload, the layout and typeface switches, phone width (no sideways scroll) and the print view.

## Design rules
In [`SKILL.md`](SKILL.md), the instructions an AI agent follows to make cards. A short version: a white canvas with fine grain, at most three gentle boxes, the photo as the largest object, no captions or build labels on the card, amounts in Didot numerals, and one muted gold accent.

## About the example
`examples/milk-bread-rolls.json` was written for this repo from standard enriched-dough ratios. It shows the format; it has not been kitchen-tested.

## Name
食戟 (*shokugeki*): a "food war", the cooking duels of *Food Wars! Shokugeki no Sōma*.

## License
MIT
