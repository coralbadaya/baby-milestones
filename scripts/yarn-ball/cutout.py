"""Step 1 of 2 for public/images/yarn/: cut the ball of wool out of the
photograph and save it grey, with its own edge (cut-grey.png).

The photograph: "Ball of orange yarn" by Philip Estrada, 2015, CC0 (Unsplash),
https://commons.wikimedia.org/wiki/File:Ball_of_orange_yarn_(Unsplash).jpg
Download it 2400 px wide or more. Needs Pillow.

usage: python3 cutout.py <photo> <out-dir> [cx cy r]   then tint.py"""
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
im = im.resize((1920, round(1920 * im.height / im.width)), Image.LANCZOS)
h, s, v = im.convert('HSV').split()
hue = h.point(lambda x: 255 if (x <= 30 or x >= 248) else 0)
sat = s.point(lambda x: 255 if x >= 92 else 0)
mask = ImageChops.multiply(hue, sat)
mask = mask.filter(ImageFilter.MedianFilter(5))
mask = mask.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.MinFilter(13))

# Bounding box of the wool, to find the ball.
box = mask.getbbox()
print('wool box', box)
cx, cy, r = [int(x) for x in sys.argv[3:6]] if len(sys.argv) > 5 else (1304, 590, 455)
inner = Image.new('L', mask.size, 0)
ImageDraw.Draw(inner).ellipse((cx - r * .86, cy - r * .86, cx + r * .86, cy + r * .86), fill=255)
outer = Image.new('L', mask.size, 0)
ImageDraw.Draw(outer).ellipse((cx - r * 1.04, cy - r * 1.04, cx + r * 1.04, cy + r * 1.04), fill=255)
mask = ImageChops.multiply(ImageChops.lighter(mask, inner), outer)
mask = mask.filter(ImageFilter.MaxFilter(61)).filter(ImageFilter.MinFilter(61)).filter(ImageFilter.GaussianBlur(7)).point(lambda x: 255 if x >= 128 else 0).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(2.4))

m = round(r * 1.1)
crop = (cx - m, cy - m, cx + m, cy + m)
grey = ImageOps.autocontrast(ImageOps.grayscale(im).crop(crop), cutoff=(1, 1))
rgb = im.crop(crop)
a = mask.crop(crop)
rgb.putalpha(a)
rgb.save(f'{out}/cut-colour.png')
g = grey.convert('RGBA'); g.putalpha(a); g.save(f'{out}/cut-grey.png')
# Preview on a loud background, to judge the edge.
bg = Image.new('RGBA', rgb.size, (60, 200, 120, 255)); bg.alpha_composite(rgb); bg.convert('RGB').resize((600, 600)).save(f'{out}/cut-preview.jpg', quality=85)
