# the bus from outside, on the hill road. blender -b -P ext.py -- <shot>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit3d import *
SHOT = sys.argv[sys.argv.index('--') + 1]; FIELD = SHOT == 'kR'; BACK = SHOT in ('a2', 'h2', 'j1', 'm1', 'kR'); SIGN_HI = 0
if SHOT == 'kL': GR_ = .17
YR_ = dict(a2=(-40, 200), f3=(130, 330), g2=(170, 360), h2=(150, 330), kL=(80, 330)).get(SHOT, (20, 260))
exec(open(os.path.join(HERE, 'ghat.py')).read()); random.seed(12)
BL, UND = (.02, .30, .34), (.17, .070, .026)
teal = paint('teal', BL, UND, wear=.55, dirt=.7, er=.02, dust=.3); cream = paint('cream', (.78, .68, .42), UND, wear=.45, dirt=.7, er=.02); red = paint('red', (.62, .025, .02), UND, wear=.5, dirt=.6, er=.015); yel = paint('yel', (.90, .55, .02), UND, wear=.4, dirt=.6, er=.015); steel = metal('steel', rust=.4); chrome = metal('chrome', (.75, .74, .71), .14, .15); blk = rubber('blk', dust=.5); dark = plain('dark', (.012, .012, .012), .9); trim = paint('trim', (.03, .03, .03), (.3, .28, .25), wear=.6, er=.006)
gl = glass('ws', .22, scratch=.05); lampm = N('lamp'); lampm.bsdf((.9, .9, .85), .1, Emission_Color=(1, .95, .8, 1), Emission_Strength=1.5); IND = N('ind'); INDb = IND.bsdf((.9, .30, .01), .2, Emission_Color=(1, .32, .01, 1), Emission_Strength=.2); tail = plain('tail', (.6, .01, .01), .25, Emission_Color=(1, .02, .01, 1), Emission_Strength=.6)
SK = [toy(f'sk{i}', c, True) for i, c in enumerate(((.62, .34, .19), (.46, .23, .12), (.74, .46, .29), (.34, .17, .09)))]; CL = [cloth(f'cl{i}', c, None, 300) for i, c in enumerate(((.75, .05, .05), (.95, .55, .02), (.04, .22, .65), (.03, .45, .20), (.75, .10, .45), (.85, .80, .70), (.35, .08, .50), (.02, .45, .55)))]; HA = [plain(f'ha{i}', c, .6) for i, c in enumerate(((.012, .010, .009), (.03, .018, .010), (.45, .43, .40)))]; eye = plain('eye', (.01, .01, .01), .3); mouth = plain('mouth', (.25, .02, .02), .4)
def head(par, p, sk, ha, s=.27, happy=True, yaw=0., turban=None):
    e = bpy.data.objects.new('hd', None); COL.objects.link(e); e.parent = par; e.location = p; e.rotation_euler = (0, 0, yaw); box((s, s * .92, s), (0, 0, 0), sk, bev=.035, seg=4, par=e); box((s * 1.06, s * .98, s * .34), (0, -.008, s * .40), turban or ha, bev=.035, seg=4, par=e); turban or box((s * 1.04, s * .5, s * .7), (0, -s * .27, s * .10), ha, bev=.03, par=e)
    for x in (-1, 1): box((.030, .008, .046), (x * s * .22, s * .462, .012), eye, bev=.003, par=e)
    if happy: tube([(-.052, s * .465, -.050), (0, s * .468, -.080), (.052, s * .465, -.050)], .0085, mouth, par=e)
    else: ball(.026, (0, s * .455, -.068), mouth, par=e, sc_=(1, .3, 1.25), seg=16)
    return e
def person(par, p, yaw, i, up=(0, 0), h=1.):  # blocky passenger, feet at p; up = arm angles in degrees
    e = bpy.data.objects.new('pe', None); COL.objects.link(e); e.parent = par; e.location = p; e.rotation_euler = (0, 0, yaw); e.scale = (h,) * 3; sk, c, l = SK[i % 4], CL[i % 8], CL[(i * 3 + 2) % 8]; jm = [plain('pant', (.05, .07, .16), .8), plain('pant2', (.16, .10, .06), .8), l][i % 3]; A = []
    for s in (-1, 1): box((.15, .17, .62), (s * .085, 0, .36), jm, bev=.02, par=e); box((.15, .25, .085), (s * .085, .04, .045), blk, bev=.02, par=e)
    box((.37, .22, .50), (0, 0, .90), c, bev=.035, seg=4, par=e); head(e, (0, .01, 1.30), sk, HA[2 if i % 7 == 4 else i % 2], turban=CL[(i + 1) % 8] if i % 5 == 2 else None)
    for s, a in zip((-1, 1), up): q = bpy.data.objects.new('ar', None); COL.objects.link(q); q.parent = e; q.location = (s * .235, 0, 1.10); q.rotation_euler = (0, -s * rad(a) if a else -s * rad(8), 0); box((.115, .13, .34), (0, 0, -.14), c, bev=.02, par=q); box((.095, .10, .20), (0, 0, -.37), sk, bev=.022, par=q); A.append(q)
    return e, A
def cutter(o, c): m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'; c.hide_render = True
# ---------------- bus body (cab floor z=0, road -.95, front y=1.2, back y=-7.7)
W, Y0, Y1 = 1.18, -7.7, 1.2; WR = .48; AX = (.02, -5.25); FL = -.02
with grp('BUS') as B:
    body = box((2 * W, Y1 - Y0, 1.32), (0, (Y0 + Y1) / 2, .19), teal, bev=.0); C1 = [cyl(.62, 5, (0, y, RZ + WR + .03), dark, (0, pi / 2, 0), bev=0) for y in AX]; [cutter(body, c) for c in C1]; body.modifiers.new('b', 'BEVEL').width = .02
    box((1.7, 8.2, .3), (0, -3.2, -.35), dark, bev=0)
    for z, h, m in ((.86, .05, cream), (.40, .10, red), (.30, .035, yel), (.50, .035, yel), (-.42, .06, trim)): [box((.016, Y1 - Y0 - .02, h), (s * (W + .006), (Y0 + Y1) / 2, z), m, bev=.004) for s in (-1, 1) if z > .2 or False]
    for y in AX: [torus(.635, .022, (s * (W + .004), y, RZ + WR + .03), red, (0, pi / 2, 0), a0=rad(-168) if 0 else rad(90 - 100), a1=rad(90 + 100), sv=10) if 0 else tube([(s * (W + .008), y + .64 * math.cos(rad(a)), RZ + WR + .03 + .64 * math.sin(rad(a))) for a in range(-8, 190, 18)], .020, red) for s in (-1, 1)]
    box((2 * W, Y1 - Y0 - .14, .26), (0, (Y0 + Y1) / 2 - .07, 1.80), cream, bev=.03); box((2 * W - .10, Y1 - Y0 - .30, .16), (0, (Y0 + Y1) / 2 - .10, 1.96), cream, bev=.07, seg=5); box((.02, Y1 - Y0 - .2, .05), (W + .004, (Y0 + Y1) / 2, 1.72), red, bev=.004); box((.02, Y1 - Y0 - .2, .05), (-W - .004, (Y0 + Y1) / 2, 1.72), red, bev=.004)
    ny = [1.08, .05] + [.05 - .80 * i for i in range(1, 10)]  # pillars
    for y in ny + [Y0 + .05]: [box((.05, .075, .86), (s * (W - .02), y, 1.27), teal, bev=.008) for s in (-1, 1)]
    for a, c in zip(ny[1:], ny[2:]): [[rod((s * (W - .02), a, z), (s * (W - .02), c, z), .008, steel, seg=10) for z in (1.02, 1.16, 1.30)] for s in (-1, 1)]
    box((2 * W - .1, Y1 - Y0 - .2, .02), (0, (Y0 + Y1) / 2, .55), dark, bev=0)
    for i, y in enumerate(np.arange(-.75, -7.2, -.80)):  # 40 passengers, scared faces
        for j, x in enumerate((-.86, -.42, .42, .86)):
            box((.40, .10, .55), (x, y - .28, .95), CL[0], bev=.03); k = i * 4 + j; box((.34, .2, .4), (x, y, .92), CL[(k * 5 + 1) % 8], bev=.04); head(B, (x + random.uniform(-.04, .04), y + .02, 1.27 + random.uniform(-.03, .03)), SK[k % 4], HA[k % 3 if k % 9 == 0 else k % 2], .25, SHOT in ('m1',), random.uniform(-.7, .7) - (.8 * (1 if x > 0 else -1)), CL[(k + 2) % 8] if k % 6 == 5 else None)
    head(B, (.55, .0, 1.24), SK[0], HA[0], .27, SHOT == 'm1'); box((.40, .24, .45), (.55, -.03, .88), CL[2], bev=.04); torus(.25, .015, (.55, .46, .86), blk, (rad(33), 0, 0), su=40, sv=10)
    # front
    box((2 * W - .02, .05, .40), (0, 1.19, .70), teal, bev=.01); box((2 * W, .06, .07), (0, 1.17, .92), cream, bev=.01)
    for s in (-1, 1): c = [(s * .03, 1.17, .96), (s * (W - .05), 1.17, .96), (s * (W - .05), 1.08, 1.68), (s * .03, 1.08, 1.68)]; [rod(c[i], c[(i + 1) % 4], .016, blk) for i in range(4)]; grid(lambda u, v: (s * (.03 + (W - .08) * u), 1.17 - .09 * v, .96 + .72 * v), 1, 1, gl); rod((s * .5, 1.20, .95), (s * .12, 1.175, 1.12), .008, trim)
    box((1.2, .05, .52), (0, 1.215, .08), trim, bev=.02); [box((1.12, .03, .022), (0, 1.245, -.13 + i * .06), chrome, bev=.004) for i in range(8)]; quad(.62, .17, (0, 1.29, -.36), decal('pl', 's_plate.png', .2), (pi / 2, 0, pi))
    for s in (-1, 1): cyl(.135, .07, (s * .86, 1.215, .06), chrome, (pi / 2, 0, 0)); ball(.115, (s * .86, 1.235, .06), lampm.m, sc_=(1, .35, 1)); box((.17, .05, .10), (s * .87, 1.215, .30), IND.m, bev=.015, hi=0); box((.10, .05, .16), (s * .95, Y0 - .02, .22), IND.m, bev=.012); box((.10, .05, .16), (s * .95, Y0 - .02, .02), tail, bev=.012)
    box((2 * W + .06, .10, .17), (0, 1.29, -.36 - .02), steel, bev=.03); box((2 * W + .02, .10, .17), (0, Y0 - .06, -.38), steel, bev=.03); box((1.5, .09, .24), (0, 1.12, 1.87), trim, bev=.02); quad(1.40, .20, (0, 1.170, 1.87), decal('rt', 's_route.png', .1, emit=.5), (pi / 2, 0, pi))
    for i in range(30): u = i / 29; z = .90 - .26 * 4 * u * (1 - u); ball(.045, (-.95 + 1.9 * u, 1.235, z), plain(f'mg{i % 2}', ((.95, .32, .01), (.95, .62, .02))[i % 2], .8), seg=10)  # marigold garland
    for s in (-1, 1): tube([(s * 1.1, 1.1, 1.5), (s * 1.42, 1.32, 1.5), (s * 1.42, 1.34, 1.3)], .013, blk); box((.20, .04, .30), (s * 1.42, 1.33, 1.25), blk, bev=.03)
    # back and sides
    box((2 * W, .05, .92), (0, Y0 + .03, 1.27), teal, bev=.01); box((1.3, .03, .48), (0, Y0 - .002, 1.34), blk, bev=.03); quad(1.9, .32, (0, Y0 - .032, .62), decal('hn', 's_horn.png', .3), (pi / 2, 0, 0)); quad(.62, .17, (0, Y0 - .115, -.38), decal('pl2', 's_plate.png', .2), (pi / 2, 0, 0)); quad(3.4, .45, (W + .018, -2.7, .12), decal('sd', 's_side.png', .4), (pi / 2, 0, pi / 2)); quad(3.4, .45, (-W - .018, -2.7, .12), decal('sd2', 's_side.png', .4), (pi / 2, 0, -pi / 2))
    for z in np.arange(-.2, 2.0, .3): rod((.72, Y0 - .10, z), (1.06, Y0 - .10, z), .013, steel, seg=10)
    [rod((x, Y0 - .10, -.3), (x, Y0 - .10, 2.15), .016, steel) for x in (.72, 1.06)]
    for s in (-1, 1): rod((s * .95, -7.2, 2.22), (s * .95, -1.6, 2.22), .016, steel); [rod((s * .95, y, 2.0), (s * .95, y, 2.22), .012, steel, seg=10) for y in np.arange(-7.2, -1.5, .8)]
    for i, (x, y, a, b_, h) in enumerate(((-.4, -6.5, .8, .6, .4), (.45, -6.4, .6, .8, .55), (-.3, -5.4, .9, .5, .35), (.5, -5.2, .5, .7, .45), (0, -4.2, 1.1, .7, .3), (.4, -3.2, .5, .6, .5), (-.5, -3.1, .6, .5, .35))): box((a, b_, h), (x, y, 2.05 + h / 2), [CL[1], CL[0], paint(f'tr{i}', (.05, .12, .35), wear=.6, er=.02), CL[3], CL[5], CL[4], CL[2]][i], (0, 0, random.uniform(-.2, .2)), bev=.09 if i % 2 == 0 else .03, seg=4); tube([(x - a / 2, y, 2.05), (x, y, 2.06 + h), (x + a / 2, y, 2.05)], .010, blk)
    # wheels
    WH = []; whh = 1 if SHOT in ('g2', 'j2') else 0; tyre = rubber('tyre', (.020, .020, .021), .75, dust=.45); rimm = paint('rim', (.70, .10, .02), UND, wear=.6, er=.01)
    for y in AX:
        for s in (-1, 1):
            e = bpy.data.objects.new('wh', None); COL.objects.link(e); e.location = (s * (W - .15), y, RZ + WR); torus(WR - .115, .115, (0, 0, 0), tyre, (0, pi / 2, 0), e, whh, su=72, sv=24, sq=1.15); cyl(.27, .15, (0, 0, 0), rimm, (0, pi / 2, 0), par=e, hi=whh); cyl(.20, .03, (s * .075, 0, 0), rimm, (0, pi / 2, 0), par=e, r2=.17, hi=whh); cyl(.085, .10, (s * .10, 0, 0), yel, (0, pi / 2, 0), par=e, hi=whh)
            for k in range(8): a = 2 * pi * k / 8; cyl(.016, .03, (s * .098, .135 * math.cos(a), .135 * math.sin(a)), chrome, (0, pi / 2, 0), par=e, seg=6, hi=whh); cyl(.022, .012, (s * .076, .228 * math.cos(a + .4), .228 * math.sin(a + .4)), dark, (0, pi / 2, 0), par=e, hi=whh)
            for k in range(44): a = 2 * pi * k / 44; box((.20, .030, .014), (0, (WR - .002) * math.cos(a), (WR - .002) * math.sin(a)), tyre, (a - pi / 2, 0, rad(12) * (1 if k % 2 else -1)), .003, 1, e, hi=whh)
            WH.append(e)
# ---------------- extras: flying stones, dust, traffic
dyn = [B, *WH]; ticks = []; lives = []
def stones(n, src, v0, t0, t1, seed=1, sz=(.012, .040), gy=None):  # src(t)->world point; ballistic
    random.seed(seed); m_ = [plain(f'gr{i}', c, .9) for i, c in enumerate(((.50, .45, .37), (.30, .26, .20), (.62, .57, .48)))]; me = []
    for i in range(3): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); [setattr(v, 'co', v.co * random.uniform(.7, 1.15)) for v in bm.verts]; q = bm2(bm, 'st'); q.materials.append(m_[i]); me.append(q)
    O = []
    for i in range(n): o = bpy.data.objects.new('st', me[i % 3]); COL.objects.link(o); s = random.uniform(*sz); q0 = random.uniform(t0, t1); O.append((o, s, q0, V((random.gauss(v0[0], .8), random.gauss(v0[1], 1.2), random.uniform(.5, 1) * v0[2])), V((random.uniform(-.1, .1), random.uniform(-.2, .2), 0)), random.randrange(2), random.uniform(3, 14))); dyn.append(o)
    def tk(t):
        for o, s, q0, v, j, k, w in O:
            u = t - q0; p0 = V(src(q0, k)) + j; p = p0 + v * max(0, u) + V((0, 0, -4.9 * max(0, u) ** 2)); lo = (gy or (lambda p: terr(p.x, p.y)))(p) + s * .5; o.scale = (s,) * 3 if 0 <= u else (.0001,) * 3
            if p.z < lo: p.z = lo
            o.location = p; o.rotation_euler = (w * u, w * .7 * u, 0)
    ticks.append(tk)
def puffs(n, src, t0, t1, col, size, life=1.3, rise=.5, dens=.55, drift=(0, 0, 0), seed=2):
    random.seed(seed); b = N('dust'); g = b.co('Object'); d = b.n('ShaderNodeVectorMath', operation='LENGTH'); b.set(d.inputs[0], g); oi = b.n('ShaderNodeObjectInfo'); nz = b.noise(2.6, 5, .6, v=(lambda a: (b.set(a.inputs[0], g), b.set(a.inputs[1], oi.outputs['Location']), a.outputs[0])[-1])(b.n('ShaderNodeVectorMath', operation='ADD')))
    al = b.f('MULTIPLY', b.f('MULTIPLY', b.rng(d.outputs['Value'], .12, .50, 1, 0), b.rng(nz, .34, .66)), b.f('MULTIPLY', oi.outputs['Alpha'], dens)); df = b.n('ShaderNodeBsdfDiffuse'); b.set(df.inputs[0], col); tl = b.n('ShaderNodeBsdfTranslucent'); b.set(tl.inputs[0], col); b.surf(b.mixs(al, b.n('ShaderNodeBsdfTransparent').outputs[0], b.mixs(.35, b.mixs(.5, df.outputs[0], tl.outputs[0]), (lambda q: (b.set(q.inputs[0], col), q.outputs[0])[1])(b.n('ShaderNodeEmission'))))); O = []
    for i in range(n): o = quad(1, 1, (0, 0, 0), b.m); o.visible_shadow = False; O.append((o, t0 + (t1 - t0) * i / n, random.randrange(2), V((random.uniform(-.25, .25), random.uniform(-.25, .25), random.uniform(0, .2))), random.uniform(0, 6.28), random.uniform(.7, 1.3))); dyn.append(o)
    def tk(t):
        cq = c_.matrix_basis.to_3x3().normalized()
        for o, q0, k, j, r_, z in O:
            u = max(0, t - q0); s = (size[0] + (size[1] - size[0]) * min(1, u / life) ** .6) * z if t >= q0 and u < life else .0001; o.matrix_basis = Matrix.Translation(V(src(q0, k)) + j * 1.5 + V((0, 0, rise * u + s * .22)) + V(drift) * u) @ (cq @ Matrix.Rotation(r_ + u * .3, 3, 'Z')).to_4x4() @ Matrix.Diagonal((s, s, s, 1))
    def lv(t):
        for o, q0, k, j, r_, z in O: u = (t - q0) / life; o.color = (1, 1, 1, max(0., min(1, u * 8) * (1 - u)) if 0 <= u < 1 else 0.)
    ticks.append(tk); lives.append(lv)
def scooter(i):
    with grp('SC') as e:
        box((.34, .75, .10), (0, .02, .22), CL[i], bev=.04); box((.36, .62, .34), (0, -.42, .50), [red, yel][i % 2], bev=.12, seg=5); box((.30, .62, .10), (0, -.36, .73), blk, bev=.04); box((.42, .07, .62), (0, .48, .55), [red, yel][i % 2], (rad(12), 0, 0), .03); rod((0, .52, .3), (0, .40, 1.0), .03, steel); rod((-.32, .38, 1.02), (.32, .38, 1.02), .018, blk); ball(.08, (0, .50, .92), lampm.m); box((.09, .04, .07), (0, -.75, .55), tail, bev=.01)
        for y in (.62, -.60): torus(.17, .055, (0, y, .22), blk, (0, pi / 2, 0), su=40, sv=12); cyl(.12, .06, (0, y, .22), steel, (0, pi / 2, 0))
        for s in (-1, 1): box((.14, .46, .15), (s * .13, -.08, .80), CL[2], bev=.03); box((.13, .14, .45), (s * .15, .16, .55), CL[2], bev=.03); box((.10, .52, .10), (s * .27, .14, 1.13), CL[i + 3], (rad(-8), 0, 0), .025)
        box((.38, .24, .50), (0, -.28, 1.05), CL[i + 3], bev=.04); head(e, (0, -.24, 1.48), SK[i], HA[0], happy=False, turban=[CL[1], CL[0]][i % 2])
    return e
def auto():
    with grp('AU') as e:
        gm, ym = paint('ag', (.02, .32, .10), UND, wear=.4, er=.015), paint('ay', (.92, .62, .03), UND, wear=.4, er=.015); box((1.30, 1.7, .55), (0, -.25, .55), gm, bev=.10, seg=4); box((.80, .6, .62), (0, .85, .58), gm, bev=.16, seg=5); box((1.34, 1.9, .10), (0, -.15, 1.72), ym, bev=.05); [rod((s * .60, y, .8), (s * .60, y, 1.70), .03, ym) for s in (-1, 1) for y in (-1.0, .70)]; box((1.30, .06, .80), (0, -1.08, 1.25), ym, bev=.03); box((.7, .02, .3), (0, -1.12, 1.35), blk, bev=.02); ball(.10, (0, 1.17, .70), lampm.m, sc_=(1, .4, 1)); head(e, (0, .15, 1.32), SK[1], HA[0], happy=False); box((.42, .26, .45), (0, .12, .95), CL[5], bev=.04)
        [box((.14, .05, .10), (s * .55, -1.11, .60), tail, bev=.01) for s in (-1, 1)]
        for x, y in ((0, 1.0), (-.58, -.7), (.58, -.7)): torus(.20, .065, (x, y, .26), blk, (0, pi / 2, 0), su=40, sv=12); cyl(.13, .07, (x, y, .26), steel, (0, pi / 2, 0))
    return e
look = lambda a, b, r=0: Matrix.Translation(V(a)) @ ((V(b) - V(a)).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(rad(r), 3, 'Z')).to_4x4()
wob = lambda t, a: math.sin(t * 13.7 * a + 1) * .6 + math.sin(t * 21.3 * a) * .4
rel = lambda M, p: M @ V(p); hz = SHOT in ('h2', 'i2', 'j1', 'j2', 'kL', 'kR'); ex = -.35; c_ = cam((0, 0, 0), (0, 1, 0), dict(a2=58, f3=48, g2=52, h2=46, i2=56, j1=58, j2=52, kL=44, kR=44, l2=46, m1=44)[SHOT], 9. if SHOT in ('f3', 'l2', 'j2') else 0, {'f3': 3.2, 'l2': 2.6, 'j2': 3.6}.get(SHOT)); dyn.append(c_)
sway = lambda t: RY(rad(.8) * math.sin(t * 4.3)) @ RX(rad(.35) * math.sin(t * 7.1)) @ TR(0, 0, .012 * wob(t, 1.2))
def bus(y, mode='road', t=0, dist=None, sink=0, yaw=0, steer=0, alive=1):
    M = place(y, mode); bpy.context.view_layer  # wheels stay on the road, the body rocks on its springs
    B.matrix_basis = M @ TR(0, 0, -sink) @ RZ_(yaw) @ (sway(t) if alive else TR(0, 0, 0)); d = y if dist is None else dist
    for i, e in enumerate(WH): e.matrix_basis = TR((W - .15) * (1 if i % 2 else -1), AX[i // 2], RZ + WR) @ RZ_(steer if i < 2 else 0) @ RX(-d / WR)
    return M
wheelp = lambda y, k, mode='ramp', a=0: place(y, mode) @ V(((W - .15) * (1 if k else -1), AX[a], RZ + .06))
if SHOT == 'a2':
    puffs(16, lambda t, k: place(6 + 14 * t) @ V((.8 * (1 if k else -1), -7.4, RZ)), -.8, 1.1, (.62, .50, .36), (.5, 2.2))
    def tick(t): M = bus(6 + 14 * t, t=t, steer=rad(-4)); N_ = place(6 + 13.2 * t); c_.matrix_basis = look(rel(N_, (4.3, 6.2, .75 + .02 * wob(t, 1))), rel(M, (.1, -1.7, .75)), 3)
elif SHOT == 'f3':
    puffs(14, lambda t, k: place(205 + 17 * t) @ V((W - .1, -5.7, RZ)), -.5, 1.8, (.60, .50, .38), (.3, 1.5), .8)
    def tick(t): M = bus(205 + 17 * t, t=t); c_.matrix_basis = look(rel(M, (3.35 + .02 * wob(t, 1), -7.9, -.45)), rel(M, (1.0, -4.75, -.22)), 4)
elif SHOT == 'g2':
    YG = lambda t: 205 + 13 * t - 1.6 * t * t; sl = lambda t: rad(13) * seg(t, .75, 2.6)
    puffs(46, lambda t, k: place(YG(t)) @ RZ_(sl(t)) @ V(((W - .15) * (1 if k else -1), AX[1] - .5, RZ + .05)), .05, 3.0, (.86, .84, .80), (.35, 2.3), 1.5, .55, .75)
    mk = plain('mark', (.012, .012, .012), .8); MK = []
    for i in range(110):
        for k in (0, 1): u = i / 110 * 3.0; M = place(YG(u)) @ RZ_(sl(u)); p = M @ V(((W - .15) * (1 if k else -1), AX[1], RZ + .035)); o = quad(.20, .44, p, mk, (-math.atan(GR), 0, math.atan(-dxc(p.y)))); MK.append((o, u)); dyn.append(o)
    ticks.append(lambda t: [setattr(o, 'scale', (1, 1, 1) if u <= t else (.0001,) * 3) for o, u in MK])
    def tick(t): M = bus(YG(t), t=t * 2, dist=YG(0) + 13 * .12 * (1 - math.exp(-t / .12)), yaw=sl(t)); N_ = place(YG(t) + .2 * t); c_.matrix_basis = look(rel(N_, (5.0, -11.8 + .2 * t, .05 + .03 * wob(t, 1.4))), rel(N_, (1.25, -5.0, .12)), 3)
elif SHOT == 'h2':
    S1, S2, AU = scooter(0), scooter(1), auto(); dyn += [S1, S2, AU]; box((.01,) * 3, (0, 0, -50), dark)
    def tick(t):
        y = 212 + 14 * t; M = bus(y, t=t); e = ease((t - .10) / .75); g = lambda q, l: place(q, 'road', l) @ TR(0, 0, RZ)
        S1.matrix_basis = g(y + 5.2 + 1.0 * t, 1.9 - 1.6 + 1.6 * (1 - e) - 2.6 * e) @ RZ_(rad(-16) * math.sin(pi * e)) @ RY(rad(14) * math.sin(pi * e)); S2.matrix_basis = g(y + 8.6 - t, 1.4 + 2.0 * e) @ RZ_(rad(12) * math.sin(pi * e)) @ RY(rad(-12) * math.sin(pi * e)); AU.matrix_basis = g(y + 12.2 - 4.5 * t, 2.1 - 4.6 * e) @ RZ_(rad(-14) * math.sin(pi * e)); c_.matrix_basis = look(rel(M, (2.0, 19.5, 2.25)), rel(M, (.55, 2, .30)), -1.5)
elif SHOT == 'i2':
    YB = lambda t: 73 + 13.5 * t - .4 * t * t; puffs(26, lambda t, k: place(YB(t), 'ramp') @ V((.8 * (1 if k else -1), -7.3, RZ)), 1.3, 3.2, (.66, .56, .42), (.6, 3.2), 1.4)
    def tick(t): bus(YB(t), 'ramp', t); p = V((xc(66) + 1.2, 63 + 3.0 * t, RZ - GR * 66 + 6.0)); q = place(min(YB(t), 100) * .55 + 98 * .45, 'ramp').translation; c_.matrix_basis = look(p, (q.x + 1.2, q.y + 5, q.z - .3), 0)
elif SHOT in ('j1', 'j2'):
    if SHOT == 'j1': YB = lambda t: 103 + 11.5 * t - 1.8 * t * t; T1 = 1.1; SI = lambda t: .10 + .10 * t
    else: YB = lambda t: 113.2 + 6.4 * (1 - (1 - min(1, t / 1.75)) ** 2); T1 = 1.6; SI = lambda t: .17 + .17 * ease(t / 1.7)
    AXs = 0
    stones(230 if SHOT == 'j1' else 260, lambda t, k: wheelp(YB(t), k, a=0) + V((0, .35, 0)), (0, 3.2, 3.4) if SHOT == 'j1' else (.3, 1.8, 2.6), -.5, T1, sz=(.014, .045))
    puffs(40, lambda t, k: wheelp(YB(t), k, a=random.Random(int(t * 997)).randrange(2)) + V((0, 0, .1)), -.6, T1 + .3, (.72, .62, .48), (.5, 2.6), 1.5, .55, .62)
    MD = []
    for k in (0, 1): o = grid(lambda u, v: ((u - .5) * .95, (v - .5) * 1.5, .26 * math.exp(-((u - .5) * 5) ** 2 - ((v - .5) * 4.4) ** 2) * (1 + .5 * fb((u * 6, v * 6, k))) - .03), 30, 40, TERR.data.materials[0]); at_ = o.data.attributes.new('g', 'FLOAT', 'POINT'); at_.data.foreach_set('value', np.ones(len(o.data.vertices), 'f4')); a2_ = o.data.attributes.new('s', 'FLOAT', 'POINT'); a2_.data.foreach_set('value', np.full(len(o.data.vertices), -9., 'f4')); MD.append(o); dyn.append(o)
    def tick(t):
        y = YB(t); M = bus(y, 'ramp', t, sink=SI(t), alive=1 if SHOT == 'j1' else max(0, 1 - t / 1.8) > .01)
        for k, o in enumerate(MD): s = .7 + .6 * SI(t) / .34; o.matrix_basis = M @ TR((W - .15) * (1 if k else -1), AX[0] + .52, RZ) @ Matrix.Diagonal((s, s, s, 1))
        E = place(119.6, 'ramp') if SHOT == 'j2' else place(114.5, 'ramp')
        c_.matrix_basis = look(rel(E, (3.05, 3.3, -.28)), rel(E, (.75, -.55 - 1.2 * (1 - ease(t / 1.6)), -.30)), -3) if SHOT == 'j2' else look(rel(E, (2.5, 9.5, -.25)), rel(M, (.1, 0, .45)), 3)
elif SHOT == 'kL':
    def tick(t): y = 236 - 6.5 * t + .85 * t * t; bus(y, 'up', t, dist=-y); q = place(228, 'up').translation; c_.matrix_basis = look((q.x + 17.0, q.y + 1.5, q.z + 1.6), (q.x, y + 3.3, B.matrix_basis.translation.z + .9), 0)
elif SHOT == 'kR':
    YB = lambda t: 2 + 8 * t - 1.05 * t * t; puffs(34, lambda t, k: V((.9 * (1 if k else -1), YB(t) - 7.2, RZ + .1)), -1, 3.3, (.70, .58, .40), (.6, 3.0), 1.6)
    def tick(t): bus(YB(t), 'field', t * 1.6); c_.matrix_basis = look((10.5, 20.5, 1.3), (.2, YB(t) * .5 + 3.5, .55), 0)
elif SHOT == 'l2':
    M = place(121, 'ramp'); bus(121, 'ramp', alive=0, sink=.05); RK = bpy.data.objects.new('RK', None); COL.objects.link(RK); rk = N('rock'); rk.bsdf(rk.mix(rk.noise(9, 7, .7), (.22, .19, .16), (.52, .47, .41)), .85, 0., rk.bump(rk.noise(14, 6, .7), .8, .02)); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=.185); [setattr(v, 'co', V((v.co.x * 1.3, v.co.y * .95, v.co.z * .95)) * (1 + .28 * fb(v.co * 5, 3))) for v in bm.verts]; obj('rock', bm2(bm, 'rock'), rk.m, par=RK, hi=1)
    sk_, sl_, cu_ = SK[0], cloth('sleeve', (.012, .05, .30), (.008, .03, .18), 700), CL[0]
    grip((-.13, -.10, .125), (1, 0, 0), (0, -.35, 1), (-.22, -.95, .62), sk_, sl_, cu_, .012, False, par=RK, seed=3); grip((.15, -.10, .125), (1, 0, 0), (0, -.35, 1), (.36, -.95, .62), sk_, sl_, cu_, .012, True, par=RK, seed=4); dyn.append(RK)
    def tick(t): e = ease((t - .15) / 1.0); y = -7.15 + (7.15 - 5.25 - .575) * e; RK.matrix_basis = M @ TR(W - .15, y, RZ + .13 + .02 * abs(math.sin(e * 9))) @ RX(rad(5) * math.sin(e * 9)); c_.matrix_basis = look(rel(M, (3.0, -7.55, .10)), rel(M, (.98, -5.62, -.60)), -2)
elif SHOT == 'm1':
    ex = -.45; M = place(121, 'ramp'); bus(121, 'ramp', alive=0, sink=.05); random.seed(6); AR = []
    PP = [(-1.75, 2.5, (150, 0)), (-1.15, 3.3, (0, 155)), (-.55, 2.45, (150, 150)), (.05, 3.7, (8, 150)), (.62, 2.6, (150, 0)), (1.15, 3.4, (155, 155)), (1.75, 2.5, (0, 150)), (-1.5, 1.95, (140, 140)), (1.45, 1.95, (150, 140)), (0, 1.95, (0, 160))]
    for i, (x, y, u) in enumerate(PP): p = M @ V((x, y, 0)); e, A = person(None, (p.x, p.y, terr(p.x, p.y)), random.uniform(-.2, .2), i + (0 if i != 3 else 0), u, random.uniform(.92, 1.06)); AR.append((e, A, u, i)); dyn += [e, *A]
    E0 = {e.name: e.location.copy() for e, *_ in AR}
    def tick(t):
        for e, A, u, i in AR:
            j = abs(math.sin(t * 5.2 + i)) * .10 if i % 2 == 0 else 0; e.location = E0[e.name] + V((0, 0, j))
            for s, a, q in zip((-1, 1), u, A): q.rotation_euler = (0, -s * rad(a + (13 * math.sin(t * 9 + i * 1.3) if a > 60 else 0)), 0)
        c_.matrix_basis = look(rel(M, (.7 - .2 * t, 9.9 - .28 * t, .35)), rel(M, (0, 1.5, -.22)), 1)
T0 = tick
def tick(t): T0(t); [k(t) for k in ticks]
def live(t): INDb.inputs['Emission Strength'].default_value = 14. if hz and (t * 2.6 + .1) % 1 < .55 else .2; [k(t) for k in lives]
film(SHOT, dyn, tick, float(os.environ.get('EXPO', ex)), live)
