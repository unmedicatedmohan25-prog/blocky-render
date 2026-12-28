# python cap.py <folder of raw stills> <out folder>  -> thin yellow outline + caption
import sys, os, json, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); Y = (255, 212, 40)
F = next(p for p in ('engine/fonts/InterDisplay-Black.otf', os.path.expanduser('~/.claude/skills/blocky-shorts/engine/fonts/InterDisplay-Black.otf')) if os.path.exists(p))
for j in glob.glob(f'{src}/*.json'):
    k = j[:-5]; im = Image.open(k + '.png').convert('RGB'); s = im.width / 1080
    if os.path.exists(k + '_mask.png'):
        m = Image.open(k + '_mask.png').convert('L'); inv = ImageChops.invert(m); n = max(3, int(4 * s) * 2 + 1); big = m.filter(ImageFilter.MaxFilter(n)).filter(ImageFilter.GaussianBlur(.8 * s))
        glow = ImageChops.multiply(big.filter(ImageFilter.GaussianBlur(9 * s)), inv).point(lambda v: int(v * .45)); im.paste(Y, mask=glow); im.paste(Y, mask=ImageChops.multiply(big, inv))
    d = ImageDraw.Draw(im); f = ImageFont.truetype(F, int(66 * s)); d.text((im.width / 2, 1475 * s), json.load(open(j))['cap'], font=f, fill='#fff', stroke_width=int(8 * s), stroke_fill='#111', anchor='ms')
    im.save(f'{out}/707_{os.path.basename(k)}.jpg', quality=94)
