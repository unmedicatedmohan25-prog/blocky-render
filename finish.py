# python finish.py : out/<name>.png + mask -> final/<name>.jpg with camera look, yellow outline, caption
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
W, H = 1080, 1920; HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(HERE + '/final', exist_ok=True)
FONT = os.environ.get('CAPFONT') or next((os.path.join(d, f) for d, _, fs in os.walk(os.path.join(HERE, '..')) for f in fs if f.startswith('InterDisplay-Black') and not f.startswith('InterDisplay-BlackItalic')), 'C:/Windows/Fonts/ariblk.ttf')
CAP = {'bus_gear': 'Gear neeche, ek ek karke', 'bus_pedal': 'Brake pedal: baar baar dabao', 'engine_brake': 'Engine hi gaadi ko rokega', 'para_up': 'Parachute ulajh gaya', 'para_alti': 'Altimeter dekh: 4,000 foot', 'para_ring': 'Teen ring, ek peeli taar'}


def tidy(n, mb):
    """clean outline shapes: round dial for the altimeter, no scraps inside the canopy"""
    if n == 'para_alti':  # ellipse with the same middle and spread as the dial, spikes removed first
        o = np.asarray(mb.resize((W // 4, H // 4)).filter(ImageFilter.MinFilter(25)).filter(ImageFilter.MaxFilter(25)).resize((W, H))) > 127; y, x = np.nonzero(o); c = np.cov(x, y); i = np.linalg.inv(c); Y, X = np.mgrid[0:H, 0:W]; X = X - x.mean(); Y = Y - y.mean(); return Image.fromarray(((i[0, 0] * X * X + 2 * i[0, 1] * X * Y + i[1, 1] * Y * Y < 4.0) * 255).astype('u1'))
    if n == 'para_up':
        a = mb.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.MinFilter(31)); ImageDraw.floodfill(a, (2, 2), 128); return a.point(lambda v: 0 if v == 128 else 255)
    return mb


def finish(n):
    im = Image.open(f'{HERE}/out/{n}.png').convert('RGB').resize((W, H), Image.LANCZOS); m = Image.open(f'{HERE}/out/{n}_mask.png').convert('L').resize((W, H), Image.LANCZOS); a = np.asarray(im).astype('f4') / 255
    y, x = np.mgrid[0:H, 0:W].astype('f4'); r2 = ((x - W / 2) ** 2 + (y - H / 2) ** 2) / (W * W / 4 + H * H / 4)
    for c, k in ((0, 1.0012), (2, .9988)):  # lens colour fringe towards the corners
        ch = Image.fromarray((a[..., c] * 255).astype('u1')); w, h = W / k, H / k; a[..., c] = np.asarray(ch.transform((W, H), Image.AFFINE, (1 / k, 0, (W - w) / 2, 0, 1 / k, (H - h) / 2), Image.BICUBIC)).astype('f4') / 255
    hot = Image.fromarray((np.clip(a - .82, 0, 1) * 5.5 * 255).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(26)); a = 1 - (1 - a) * (1 - np.asarray(hot).astype('f4') / 255 * .22)
    a *= (1 - .30 * r2)[..., None]; rng = np.random.default_rng(3); lum = a.mean(-1); g = (np.asarray(Image.fromarray((rng.normal(0, 1, (H, W)) * 40 + 128).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(.6))).astype('f4') - 128) / 40; a += (g * (.040 * (1 - lum) + .012))[..., None] + rng.normal(0, .008, a.shape)
    a = np.pad(a[4:-4, 4:-4], ((4, 4), (4, 4), (0, 0)), 'edge')  # no colour line at the border
    im = Image.fromarray((a.clip(0, 1) * 255).astype('u1')).filter(ImageFilter.UnsharpMask(1.4, 45, 2))
    mb = m.point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.MedianFilter(5)); mb = tidy(n, mb); ring = ImageChops.subtract(mb.filter(ImageFilter.MaxFilter(9)), mb).filter(ImageFilter.GaussianBlur(.8)); glow = ring.filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * .9))
    im.paste((255, 212, 40), (0, 0), glow); im.paste((255, 212, 40), (0, 0), ring); s = 72; d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, s)
    while d.textlength(CAP[n], font=f) > 960: s -= 2; f = ImageFont.truetype(FONT, s)
    d.text((W / 2, 1475), CAP[n], font=f, fill='#fff', stroke_width=9, stroke_fill='#111', anchor='ms'); im.save(f'{HERE}/final/{n}.jpg', quality=93); print(n, 'mask', round(float(np.asarray(mb).mean() / 255), 4))


for n in sys.argv[1:] or [k for k in CAP if os.path.exists(f'{HERE}/out/{k}.png')]: finish(n)
