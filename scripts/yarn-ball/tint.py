"""Step 2 of 2: tint the grey cut-out (cutout.py) into each wool colour and
save ball-<tone>.webp, 288 px. A new tone here also needs a row in
src/components/yarn/yarnGeometry.js.

usage: python3 tint.py <cut-grey.png> public/images/yarn <preview.jpg>"""
import sys
from PIL import Image, ImageOps, ImageEnhance, ImageChops
src, out, preview = sys.argv[1:4]
TONES = {
    'coral': ('#96301a', '#ff6f4f', '#ffd0c0'),
    'peach': ('#8a3320', '#ff8763', '#ffe0d2'),
    'lilac': ('#3a2485', '#9173ea', '#ebe2ff'),
    'butter': ('#7d5206', '#efb233', '#fff1c4'),
    'mint': ('#0e573b', '#35b684', '#d6f7e7'),
}
im = Image.open(src)
grey, alpha = im.convert('L'), im.getchannel('A')
grey = ImageEnhance.Contrast(grey).enhance(1.12)
# Light from the upper left, the far side in shade, as on the rest of the site.
w, h = grey.size
glow = ImageOps.invert(Image.radial_gradient('L')).resize((int(w * 2.1), int(h * 2.1)))
light = Image.new('L', (w, h), 40)
light.paste(glow, (int(w * .36 - glow.width / 2), int(h * .3 - glow.height / 2)))
grey = ImageChops.overlay(grey, light.point(lambda x: 70 + x * 150 // 255))
sheet = Image.new('RGB', (5 * 300, 300), '#f6ece6')
for i, (name, (dark, base, light)) in enumerate(TONES.items()):
    c = ImageOps.colorize(grey, dark, light, mid=base, midpoint=98).convert('RGBA')
    c.putalpha(alpha)
    small = c.resize((288, 288), Image.LANCZOS)
    small.save(f'{out}/ball-{name}.webp', quality=80, method=6)
    sheet.paste(small, (i * 300 + 6, 6), small)
    tiny = c.resize((56, 56), Image.LANCZOS); sheet.paste(tiny, (i * 300 + 240, 240), tiny)
sheet.save(preview, quality=88)
