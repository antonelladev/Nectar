"""Normalize NECTAR source art (Documents/Drinks) into web-ready assets.

Usage: python3 -I scripts/process_assets.py <source Drinks dir> <repo public/assets dir>

- Re-encodes every file as real WebP (source files had .webp names but PNG/JPEG data).
- Drinks keep their original 895x1120 canvas so every cup shares one scale (no stretching).
- The ingredient sprite (4x4 grid of 256px cells) is sliced into individual
  transparent particles, trimmed to their alpha bounds plus padding.
- Writes a JSON manifest with dimensions/transparency for the asset inventory.
"""
import json
import sys
from pathlib import Path

from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
SPRITE_GRID = [
    ["strawberry", "strawberry-halves", "blueberry", "mango-slice"],
    ["passion-fruit", "tea-leaf", "matcha-powder", "ice-cube"],
    ["coffee-bean", "lavender", "whipped-cream", "caramel-splash"],
    ["milk-splash", "tapioca-pearl", "white-chocolate", "cookie-crumb"],
]
manifest = []


def record(path: Path, im: Image.Image, source: str, kind: str):
    manifest.append({
        "file": str(path.relative_to(OUT.parent.parent)),
        "source": source,
        "kind": kind,
        "width": im.width,
        "height": im.height,
        "alpha": im.mode == "RGBA",
        "bytes": path.stat().st_size,
    })


def save(im: Image.Image, dest: Path, source: str, kind: str, quality=88):
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=quality, method=6, exact=im.mode == "RGBA")
    record(dest, im, source, kind)


for f in sorted((SRC / "02_Drinks").glob("*.webp")):
    im = Image.open(f).convert("RGBA")
    save(im, OUT / "drinks" / f"{f.stem}.webp", f"02_Drinks/{f.name}", "drink", 90)

for f in sorted((SRC / "04_Backgrounds").glob("*.webp")):
    im = Image.open(f).convert("RGB")
    save(im, OUT / "backgrounds" / f"{f.stem}.webp", f"04_Backgrounds/{f.name}", "background", 86)

sprite = SRC / "03_Ingredients" / "ingredients-sprite.png"
if sprite.exists():
    im = Image.open(sprite).convert("RGBA")
    cell = im.width // 4
    for r, row in enumerate(SPRITE_GRID):
        for c, name in enumerate(row):
            tile = im.crop((c * cell, r * cell, (c + 1) * cell, (r + 1) * cell))
            bbox = tile.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
            pad = 6
            bbox = (max(bbox[0] - pad, 0), max(bbox[1] - pad, 0),
                    min(bbox[2] + pad, cell), min(bbox[3] + pad, cell))
            save(tile.crop(bbox), OUT / "particles" / f"{name}.webp",
                 f"03_Ingredients/ingredients-sprite.png#r{r}c{c}", "particle", 90)

(OUT / "manifest.json").write_text(json.dumps(manifest, indent=2))
print(f"wrote {len(manifest)} assets")
