# python comp.py <raw dir with NNNNN.jpg/.png> <out dir> edit.json <hi.json> [workers] -> outline + captions, 1080x1920
import sys, os, json, glob
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
src, out, ed, hj = sys.argv[1:5]; E = json.load(open(ed)); HI = json.load(open(hj)); os.makedirs(out, exist_ok=True); Y = (255, 212, 40)
FP = next(p for p in ('engine/fonts/InterDisplay-Black.otf', os.path.expanduser('~/.claude/skills/blocky-shorts/engine/fonts/InterDisplay-Black.otf')) if os.path.exists(p))
ease = lambda x: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, x)))
ZOOM = [(7.0, 9.1, .07, .70, .50), (39.6, 41.2, .06, .62, .52)]  # slow push where the 3D camera holds still: from, to, amount, centre x, y
def push(im, t, L=Image.LANCZOS):
    for a, b, k, x, y in ZOOM:
        if a <= t < b - 1e-6:
            q = (t - a) / (b - a); z = 1 / (1 + k * (q * q * (1.6 - .6 * q))); w, h = im.size; l, u = x * w * (1 - z), y * h * (1 - z); return im.resize((1080, 1920), L, box=(l, u, l + w * z, u + h * z))
    return im.resize((1080, 1920), L)
def one(p):
    n = int(os.path.basename(p)[:-4]); t = n / E['fps']; im = push(Image.open(p).convert('RGB'), t)
    sh = next((k for k, (a, b) in E['shots'].items() if a - 1e-6 <= t < b - 1e-6), None); mp = p[:-4] + '.png'
    if sh and HI.get(sh) and os.path.exists(mp):
        M = Image.open(mp).split()
        for i, (a, b) in enumerate(HI[sh]):
            al = ease((t - a) / .14) * ease((b - t) / .12 if b < E['shots'][sh][1] - .01 else 1); pop = 1 + .8 * (1 - ease((t - a) / .3))
            if t < a or al < .01: continue
            m = push(M[i], t)
            if not m.getbbox(): continue
            inv = ImageChops.invert(m); big = m.filter(ImageFilter.MaxFilter(9 if pop < 1.3 else 13)).filter(ImageFilter.GaussianBlur(.9)); glow = ImageChops.multiply(big.filter(ImageFilter.GaussianBlur(10)), inv).point(lambda v: int(v * .5 * al * pop if v * .5 * al * pop < 255 else 255)); im.paste(Y, mask=glow); im.paste(Y, mask=ImageChops.multiply(big, inv).point(lambda v: int(v * al)))
    c = [q for q in E['caps'] if q[0] - .03 <= t]
    if c:
        i = E['caps'].index(c[-1]); a, b, s = c[-1]; nx = E['caps'][i + 1][0] if i + 1 < len(E['caps']) else 99
        shot = lambda x: next((k for k, (p0, p1) in E['shots'].items() if p0 <= x < p1), None)
        if t < min(nx, b + .35) and (t <= b or shot(t) == shot(a) or shot(t) == shot(b - .05)):
            k = .86 + .14 * ease((t - a + .03) / .11); sz = 72; f = ImageFont.truetype(FP, sz)
            while f.getlength(s) > 940: sz -= 2; f = ImageFont.truetype(FP, sz)
            ImageDraw.Draw(im).text((540, 1475), s, font=ImageFont.truetype(FP, int(sz * k)), fill='#fff', stroke_width=9, stroke_fill='#111', anchor='ms')
    im.save(f'{out}/{n:05d}.jpg', quality=95, subsampling=0)
if __name__ == '__main__':
    F = sorted(glob.glob(src + '/*.jpg'))
    with ProcessPoolExecutor(int(sys.argv[5]) if len(sys.argv) > 5 else None) as x: list(x.map(one, F, chunksize=8))
    print(len(F), 'frames')
