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
    latin = {cp for cp in glyphs if cp < 0x3000}
    for key, chars in [("latin", latin), ("hangul", common),
                       ("other", glyphs - latin - common)]:
        font = TTFont(source)
        opts = subset.Options()
        opts.name_IDs = ["*"]
        sub = subset.Subsetter(options=opts)
        sub.populate(unicodes=chars)
        sub.subset(font)
        font.save(root / f"{key}-{face}.woff2")
