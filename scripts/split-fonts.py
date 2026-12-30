"""Regenerate assets with fonttools[woff] from the repository's Pretendard files."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1] / 'src/assets/fonts/pretendard'
common = {ord(bytes([row, col]).decode("euc_kr"))
          for row in range(0xb0, 0xc9) for col in range(0xa1, 0xff)}
for face in ["Regular", "Bold"]:
    source = root / f"Pretendard-{face}.woff2"
    font = TTFont(source)
    if face == "Bold":
        # Satori reads WOFF, not WOFF2. Keep the complete server font.
        font.flavor = "woff"
        font.save(root / "share.woff")
    glyphs = set(font.getBestCmap())
    # Keep common punctuation and arrows with Latin. Greek, Cyrillic and
    # mathematical symbols should not cost a download on every page.
    western = {cp for cp in glyphs if cp < 0x3000}
    latin = {cp for cp in western if cp < 0x100 or 0x2000 <= cp <= 0x206f
             or 0x2190 <= cp <= 0x21ff}
    for key, chars in [("latin", latin), ("hangul", common),
                       ("symbols", western - latin),
                       ("other", glyphs - western - common)]:
        font = TTFont(source)
        opts = subset.Options()
        opts.name_IDs = ["*"]
        sub = subset.Subsetter(options=opts)
        sub.populate(unicodes=chars)
        sub.subset(font)
        font.save(root / f"{key}-{face}.woff2")
