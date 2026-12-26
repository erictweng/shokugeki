#!/usr/bin/env python3
"""Shokugeki: build an editorial recipe card from one recipe JSON file.

  python3 build.py examples/milk-bread-rolls.json                 # the house card: Editorial layout
  python3 build.py my-recipe.json --layout all                    # all 3 layouts, built in parallel
  python3 build.py my-recipe.json --layout gallery --out ~/cards  # one layout, somewhere else

Writes <out>/<slug>/card-<layout>.html (self-contained: works from file://, open with #live for the
interactive version), card-<layout>.pdf (exactly one US Letter page) and card-<layout>.png (a preview).
A photo path in "original.image" is read relative to the recipe file and embedded.

Needs Google Chrome (headless, for the PDF) and, for the PNG preview, macOS Quick Look (qlmanage).
"""
import argparse, base64, json, mimetypes, os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LAYOUTS = ["editorial", "refined", "gallery"]
CHROME_PATHS = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "google-chrome", "chromium", "chromium-browser"]


def find_chrome() -> str:
    env = os.environ.get("CHROME")
    for c in ([env] if env else []) + CHROME_PATHS:
        if Path(c).exists() or shutil.which(c):
            return c
    sys.exit("Chrome not found: set CHROME=/path/to/chrome")


def inline(recipe: dict, recipe_dir: Path, layout: str) -> str:
    html = (ROOT / "templates/card.html").read_text()
    css = (ROOT / "templates/common.css").read_text()
    js = (ROOT / "templates/common.js").read_text()
    img = (recipe.get("original") or {}).get("image")
    if img and not img.startswith("data:"):  # embed the photo so the file stays self-contained
        path = (recipe_dir / img).resolve()
        mime = mimetypes.guess_type(path.name)[0] or "image/jpeg"
        recipe = {**recipe, "original": {**recipe["original"], "image": f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()}}
    data = json.dumps(recipe, ensure_ascii=False).replace("</", "<\\/")
    inject = f"<style>{css}</style>\n<script>window.RECIPE={data};window.LIBRARY=[];</script>\n<script>{js}</script>"
    assert "<!--INJECT-->" in html and "<!--VARIANT-->" in html
    return html.replace("<!--VARIANT-->", f'<script>window.VARIANT="{layout}";</script>').replace("<!--INJECT-->", inject)


def pages(pdf: Path) -> int:
    return len(re.findall(rb"/Type\s*/Page[^s]", pdf.read_bytes()))


def build(recipe_file: Path, out_root: Path, layout: str, chrome: str) -> str:
    recipe = json.loads(recipe_file.read_text())
    out = out_root / recipe["slug"]
    out.mkdir(parents=True, exist_ok=True)
    dst = out / f"card-{layout}.html"
    dst.write_text(inline(recipe, recipe_file.parent, layout))
    profile = tempfile.mkdtemp(prefix="shokugeki-chrome-")  # own Chrome profile per build, so layouts can build in parallel
    run = lambda *a, **kw: subprocess.run([chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={profile}", *a],
                                          timeout=120, **kw)
    pdf = dst.with_suffix(".pdf")
    for fit in (0.97, 0.94, 0.91, 0.88, 0.85):  # screen and print layout differ slightly; shrink until it is one page
        run("--no-pdf-header-footer", "--virtual-time-budget=3000", f"--print-to-pdf={pdf}", dst.as_uri() + f"#fit={fit}",
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if pages(pdf) == 1:
            break
    if shutil.which("qlmanage"):
        subprocess.run(["qlmanage", "-t", "-s", "1700", "-o", str(out), str(pdf)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        (out / (pdf.name + ".png")).rename(dst.with_suffix(".png"))
    dom = run("--virtual-time-budget=3000", "--dump-dom", dst.as_uri() + f"#fit={fit}", capture_output=True, text=True).stdout
    shutil.rmtree(profile, ignore_errors=True)
    err = re.search(r'data-err="([^"]*)"', dom)
    z = re.search(r'data-zoom="([\d.]+)"', dom)
    return f"{dst}: {pages(pdf)} page(s), fit zoom {z.group(1) if z else 'n/a'}" + (f"  JS ERROR: {err.group(1)}" if err else "")


def main():
    ap = argparse.ArgumentParser(description="Build an editorial recipe card (HTML + 1-page PDF + PNG) from a recipe JSON.")
    ap.add_argument("recipe", type=Path, help="recipe JSON file (see docs/recipe-format.md)")
    ap.add_argument("--layout", default="editorial", choices=LAYOUTS + ["all"])
    ap.add_argument("--out", type=Path, default=ROOT / "out")
    a = ap.parse_args()
    chrome = find_chrome()
    layouts = LAYOUTS if a.layout == "all" else [a.layout]
    with ThreadPoolExecutor(len(layouts)) as pool:  # every layout renders at once
        lines = list(pool.map(lambda l: build(a.recipe.resolve(), a.out.resolve(), l, chrome), layouts))
    print("\n".join(lines))
    if any("JS ERROR" in l or " 1 page(s)" not in l for l in lines):
        sys.exit(1)


if __name__ == "__main__":
    main()
