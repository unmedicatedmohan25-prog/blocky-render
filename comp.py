# python comp_bus.py <raw> <out> : camera look, yellow/red outline, captions, split picture -> 1080x1920 jpg
import sys, os, json, glob, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
src, out = sys.argv[1:3]; H_ = os.path.dirname(os.path.abspath(__file__)); E = json.load(open(H_ + '/edit.json')); os.makedirs(out, exist_ok=True); W, H = 1080, 1920; FP = H_ + '/tex/InterDisplay-Black.otf'; FPS = E['fps']
ease = lambda x: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, x))); y_, x_ = np.mgrid[0:H, 0:W].astype('f4'); R2 = (((x_ - W / 2) ** 2 + (y_ - H / 2) ** 2) / (W * W / 4 + H * H / 4))[..., None]
def cam_look(im, n):
    a = np.asarray(im.filter(ImageFilter.UnsharpMask(1.6, 55, 2))).astype('f4') / 255; hot = Image.fromarray((np.clip(a - .84, 0, 1) * 5 * 255).clip(0, 255).astype('u1')).resize((270, 480)).filter(ImageFilter.GaussianBlur(7)).resize((W, H), Image.BICUBIC); a = 1 - (1 - a) * (1 - np.asarray(hot).astype('f4') / 255 * .18)
    g = a.mean(-1, keepdims=True); a = (g + (a - g) * 1.14).clip(0, 1); a *= 1 - .20 * R2; r = np.random.default_rng(n); q = np.asarray(Image.fromarray((r.normal(0, 1, (H // 2 + 1, W // 2 + 1)) * 40 + 128).clip(0, 255).astype('u1')).resize((W, H), Image.BICUBIC)).astype('f4'); a += ((q - 128) / 40 * .017)[..., None] * (1.25 - g); return Image.fromarray((a.clip(0, 1) * 255).astype('u1'))
HAZY = ('q01', 'q05', 'q10', 'q21'); CHEST = ('q06', 'q07', 'q11', 'q14')
def grade(im, sh):  # clears the grey air in the wide sky shots, lifts the dark red chest shots
    if sh not in HAZY + CHEST: return im
    a = np.asarray(im).astype('f4') / 255
    if sh in HAZY: a = np.clip((a - np.array([.115, .090, .070], 'f4')) / np.array([.83, .86, .88], 'f4'), 0, 1); g = a.mean(-1, keepdims=True); a = g + (a - g) * 1.32
    else: a = np.clip(a, 0, 1) ** .80; g = a.mean(-1, keepdims=True); a = g + (a - g) * 1.08
    return Image.fromarray((a.clip(0, 1) * 255).astype('u1'))
def solid(m):  # fill small holes inside a part (thin lines, digits), keep big real openings
    a = np.asarray(m) > 128; P = Image.fromarray(np.pad((~a).astype('u1') * 255, 1, constant_values=255)).copy(); ImageDraw.floodfill(P, (0, 0), 0); h = np.asarray(P)[1:-1, 1:-1] > 0
    return Image.fromarray(((a | h) * 255).astype('u1'))
def one(n):
    t = n / FPS; sh = next(k for k, (a, b) in E['shots'].items() if a <= n < b); L = lambda p: Image.open(f'{src}/{p}{n:05d}.jpg').convert('RGB')
    if False:
        c0 = next(c[0] for c in E['caps'] if c[2].startswith('ya khula')); e = ease((t - c0 + .14) / .28); im = L('L').resize((W, H), Image.LANCZOS)
        if e > 0: o = int(430 * e); im = im.crop((0, o, W, o + H)); im.paste(L('R').resize((W, H // 2), Image.LANCZOS), (0, H - int(H / 2 * e))); ImageDraw.Draw(im).rectangle((0, H - int(H / 2 * e) - 7, W, H - int(H / 2 * e) + 7), fill='#fff')
    else: im = L('').resize((W, H), Image.LANCZOS)
    im = cam_look(grade(im, sh), n); mp = f'{src}/{n:05d}.png'
    if os.path.exists(mp):
        M = Image.open(mp).split()
        for h in E['hi']:
            if h['s'] != sh or t < h['a'] or t > h['b'] + .12: continue
            al = ease((t - h['a'] + .03) / .12) * (ease((h['b'] + .12 - t) / .12)); pop = 1 + .8 * (1 - ease((t - h['a']) / .3)); C = (255, 38, 28) if h['red'] else (255, 212, 40); m = M[h['n'] - 1].point(lambda v: 255 if v > 100 else 0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9)); m = solid(m) if sh in ('q02', 'q03', 'q04', 'q12', 'q13', 'q16', 'q20') else m; m = m.filter(ImageFilter.GaussianBlur(11)).point(lambda v: 255 if v > 128 else 0) if sh in ('q03', 'q13') else m; m = m.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: max(0, min(255, (v - 96) * 4)))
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
