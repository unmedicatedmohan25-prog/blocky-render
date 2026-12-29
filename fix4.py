s=open('comp.py',encoding='utf8').read()
def r(a,b):
    global s
    assert a in s,a[:60]; s=s.replace(a,b)
r("def one(n):","""HAZY = ('q01', 'q05', 'q10', 'q21'); CHEST = ('q06', 'q07', 'q11', 'q14')
def grade(im, sh):  # clears the grey air in the wide sky shots, lifts the dark red chest shots
    if sh not in HAZY + CHEST: return im
    a = np.asarray(im).astype('f4') / 255
    if sh in HAZY: a = np.clip((a - np.array([.13, .085, .045], 'f4')) / np.array([.80, .84, .90], 'f4'), 0, 1); g = a.mean(-1, keepdims=True); a = g + (a - g) * 1.32
    else: a = np.clip(a, 0, 1) ** .80; g = a.mean(-1, keepdims=True); a = g + (a - g) * 1.08
    return Image.fromarray((a.clip(0, 1) * 255).astype('u1'))
def solid(m):  # fill small holes inside a part (thin lines, digits), keep big real openings
    a = np.asarray(m) > 128; P = Image.fromarray(np.pad((~a).astype('u1') * 255, 1, constant_values=255)); ImageDraw.floodfill(P, (0, 0), 0); h = np.asarray(P)[1:-1, 1:-1] > 0
    return Image.fromarray(((a | h) * 255).astype('u1'))
def one(n):""")
r("im = cam_look(im, n);","im = cam_look(grade(im, sh), n);")
r(".filter(ImageFilter.MaxFilter(9)).resize((W, H), Image.LANCZOS)",".filter(ImageFilter.MaxFilter(9)); m = (solid(m) if sh in ('q02', 'q03', 'q04', 'q12', 'q13', 'q16', 'q20') else m).resize((W, H), Image.LANCZOS)")
open('comp.py','w',encoding='utf8').write(s)
