# Recipe format

One JSON file per recipe. The card reads these fields; anything else is ignored (so a richer file can drive other tools too).
A complete example: [`examples/milk-bread-rolls.json`](../examples/milk-bread-rolls.json).

## Required
| Field | What it is |
|---|---|
| `slug` | folder name for the output, e.g. `milk-bread-rolls` |
| `name` | the title, set large in Didot |
| `yield.count`, `yield.unit` | the original batch, e.g. `12` `rolls`. The serving counter scales from this. |
| `groups[]` | `{id, name}`: how ingredients are grouped (`"Bowl B · dry"`). The part after `·` is the heading on the card. A heading that starts with the batch count (`"Plate D · 12 filling chunks"`) follows the counter. |
| `ingredients[]` | `{id, name, group}` plus either `g` (grams, scales) or `qty` (text, shown as-is, e.g. `"a pinch"`). A name containing `12 ×` follows the counter. |
| `steps[]` | `{id, title, kind, min, range}` plus `short` (one line for the card; `{n}` becomes the batch count) or `do`. `kind` is `active`, `machine`, `wait` or `oven`; `active` minutes add up to "Hands-on". Set `est: true` when the source gives no time ("until doubled"). |
| `events[]`, `fill_ins[]` | may be empty lists. `events` = `{at_step, offset_min, title}` (e.g. "Oven on" 25 min into a step). |

## Optional
| Field | What it does |
|---|---|
| `subtitle`, `blurb` | italic line under the title; one or two sentences about the dish |
| `byline` | small caps above the title. Default: "From <author>'s kitchen" |
| `author`, `source` | credit in the footer. `author` like `"Name · @handle"` |
| `yield.each_g`, `yield.mass_label` | grams per piece: shows the total next to "Ingredients" (`960 g dough`) |
| `temps.preheat_f`, `temps.bake_f` | the Oven cell (°F). Left out when there is no `bake_f`. |
| `scaling.extra_active_min` | hands-on minutes added per extra batch (shaping 24 rolls takes longer than 12). An estimate. |
| `scaling.note` | shown when the batch changes. Default: "Cooking times and temperatures stay the same." |
| `gear[]` | `{id, name}`. Icons for `scale`, `mixer`, `bowl`, `bench`, `pin`, `tray`, `spray`, `thermo`; any other id gets the bowl. |
| `notes[]` or `tips[]` | the numbered Notes block (`notes` wins if both exist) |
| `keep` | the last line of Notes: storage and reheating |
| `original.image`, `original.alt` | a photo, path relative to the recipe file. Embedded into the HTML. Without one, the photo panel shows the dish name. |

## Rules that keep a card honest
- Quantities, temperatures and steps come from the recipe's source. Mark any time you estimated `est: true`.
- If you didn't write the recipe, credit it (`author`, `source`) and keep the card private unless you have permission to share it.
