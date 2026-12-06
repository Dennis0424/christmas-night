# The site loads the cutouts as WebP, about a sixth of the PNGs' size (34 MB -> ~5 MB to download); the PNGs stay the
# masters. Run it after cutting new art (it skips WebPs newer than their PNG):   python3 art/webp.py
# Lossy colour at q90, lossless alpha: the cut lines (alphaTest) stay exact.
import pathlib
from PIL import Image

n = 0
for png in sorted((pathlib.Path(__file__).parent / 'cutouts').rglob('*.png')):
    webp = png.with_suffix('.webp')
    if png.name.startswith('_') or (webp.exists() and webp.stat().st_mtime >= png.stat().st_mtime):
        continue
    Image.open(png).save(webp, 'WEBP', quality=90, method=4, alpha_quality=100)
    n += 1
print(f'{n} WebP written')
