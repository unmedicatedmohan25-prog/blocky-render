# python comp_bus.py <raw> <out> : camera look, yellow/red outline, captions, split picture -> 1080x1920 jpg
import sys, os, json, glob, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
src, out = sys.argv[1:3]; H_ = os.path.dirname(os.path.abspath(__file__)); E = json.load(open(H_ + '/edit.json')); os.makedirs(out, exist_ok=True); W, H = 1080, 1920; FP = H_ + '/tex/InterDisplay-Black.otf'; FPS = E['fps']
ease = lambda x: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, x))); y_, x_ = np.mgrid[0:H, 0:W].astype('f4'); R2 = (((x_ - W / 2) ** 2 + (y_ - H / 2) ** 2) / (W * W / 4 + H * H / 4))[..., None]
def cam_look(im, n):
    a = np.asarray(im.filter(ImageFilter.UnsharpMask(1.6, 55, 2))).astype('f4') / 255; hot = Image.fromarray((np.clip(a - .84, 0, 1) * 5 * 255).clip(0, 255).astype('u1')).resize((270, 480)).filter(ImageFilter.GaussianBlur(7)).resize((W, H), Image.BICUBIC); a = 1 - (1 - a) * (1 - np.asarray(hot).astype('f4') / 255 * .18)
    g = a.mean(-1, keepdims=True); a = (g + (a - g) * 1.14).clip(0, 1); a *= 1 - .20 * R2; r = np.random.default_rng(n); q = np.asarray(Image.fromarray((r.normal(0, 1, (H // 2 + 1, W // 2 + 1)) * 40 + 128).clip(0, 255).astype('u1')).resize((W, H), Image.BICUBIC)).astype('f4'); a += ((q - 128) / 40 * .017)[..., None] * (1.25 - g); return Image.fromarray((a.clip(0, 1) * 255).astype('u1'))
def one(n):
    t = n / FPS; sh = next(k for k, (a, b) in E['shots'].items() if a <= n < b); L = lambda p: Image.open(f'{src}/{p}{n:05d}.jpg').convert('RGB')
    if sh == 'k1':
        im = Image.new('RGB', (W, H)); im.paste(L('L').resize((W, H // 2), Image.LANCZOS), (0, 0)); c0 = next(c[0] for c in E['caps'] if c[2].startswith('ya khula')); e = ease((t - c0 + .12) / .22); lo = L('R').resize((W, H // 2), Image.LANCZOS); up = L('L').resize((W, H // 2), Image.LANCZOS)
        full = L('L').resize((1920 * 1080 // 960, 1920), Image.LANCZOS); full = full.crop(((full.width - W) // 2, 0, (full.width - W) // 2 + W, H)); im = full if e <= 0 else im
        if e > 0: im.paste(up, (0, 0)); im.paste(lo, (int(W * (1 - e)), H // 2)); im.paste(full.crop((0, H // 2, int(W * (1 - e)), H)), (0, H // 2)) if e < 1 else None; ImageDraw.Draw(im).rectangle((int(W * (1 - e)), H // 2 - 7, W, H // 2 + 7), fill='#fff')
    else: im = L('').resize((W, H), Image.LANCZOS)
    im = cam_look(im, n); mp = f'{src}/{n:05d}.png'
    if os.path.exists(mp):
        M = Image.open(mp).split()
        for h in E['hi']:
            if h['s'] != sh or t < h['a'] or t > h['b'] + .12: continue
            al = ease((t - h['a'] + .03) / .12) * (ease((h['b'] + .12 - t) / .12)); pop = 1 + .8 * (1 - ease((t - h['a']) / .3)); C = (255, 38, 28) if h['red'] else (255, 212, 40); m = M[h['n'] - 1].point(lambda v: 255 if v > 100 else 0).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: max(0, min(255, (v - 96) * 4)))
            if not m.getbbox() or al < .01: continue
            inv = ImageChops.invert(m); big = m.filter(ImageFilter.MaxFilter(9 if pop < 1.3 else 13)).filter(ImageFilter.GaussianBlur(.9)); gl = ImageChops.multiply(big.filter(ImageFilter.GaussianBlur(11)), inv).point(lambda v: int(min(255, v * .55 * al * pop))); im.paste(C, mask=gl); im.paste(C, mask=ImageChops.multiply(big, inv).point(lambda v: int(v * al)))
    c = [q for q in E['caps'] if q[0] - .03 <= t]
    if c and t < c[-1][1] + .30:
        s = c[-1][2]; k = .86 + .14 * ease((t - c[-1][0] + .03) / .11); z = 74; f = ImageFont.truetype(FP, z)
        while f.getlength(s) > 940: z -= 2; f = ImageFont.truetype(FP, z)
        ImageDraw.Draw(im).text((540, 1475), s, font=ImageFont.truetype(FP, int(z * k)), fill='#fff', stroke_width=9, stroke_fill='#111', anchor='ms')
    im.save(f'{out}/{n:05d}.jpg', quality=94, subsampling=0)
if __name__ == '__main__':
    F = [n for n in range(E['total']) if os.path.exists(f'{src}/{n:05d}.jpg') or (os.path.exists(f'{src}/L{n:05d}.jpg') and os.path.exists(f'{src}/R{n:05d}.jpg'))]
    with ProcessPoolExecutor() as x: list(x.map(one, F, chunksize=4))
    print(len(F), 'frames of', E['total'])
    if len(sys.argv) > 3:
        G = [Image.open(f'{out}/{n:05d}.jpg').resize((360, 640)) for n in F]
        for i in range(0, len(G), 10):
            S = Image.new('RGB', (5 * 366, 2 * 646), '#111'); [(S.paste(g, ((j % 5) * 366, (j // 5) * 646)), ImageDraw.Draw(S).text(((j % 5) * 366 + 8, (j // 5) * 646 + 6), f'{F[i + j]} {next(k for k, (a, b) in E["shots"].items() if a <= F[i + j] < b)}', fill='yellow')) for j, g in enumerate(G[i:i + 10])]; S.save(f'{sys.argv[3]}_{i // 10 + 1}.jpg', quality=88)
