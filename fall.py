# parachute film, every shot. blender -b -P fall.py -- <shot>   (run.sh does this)
import sys, os, json; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_)
SHOT = sys.argv[sys.argv.index('--') + 1]; SRC = open(os.path.join(HERE_, 'para.py'), encoding='utf8').read()
GROUND = SHOT in ('q16', 'q17', 'q18', 'q19'); ALT0 = dict(q20=345, q13=300, q14=300, q15=340, q01=2400, q21=2400, q10=1500).get(SHOT, 1150)
head_ = SRC.split("if SHOT == 'up':")[0].replace("SHOT = sys.argv[sys.argv.index('--') + 1]; ", '').replace('ALT = 1150.', 'ALT = 0.').replace("rad(12) if SHOT != 'up' else rad(1)", "rad(1) if SHOT in ('q02', 'q04', 'q09', 'q12') else rad(-150) if SHOT in ('q06', 'q07', 'q11', 'q14') else rad(215) if SHOT in ('q01', 'q05', 'q21', 'q18', 'q19', 'q16') else rad(12)").replace('rad(57)', "rad(40 if SHOT in ('q06', 'q07', 'q11', 'q14', 'q16', 'q18', 'q19') else 57)")
head_ = head_.replace('-1 / 15000.', '-1 / 42000.' if SHOT in ('q01', 'q21', 'q05', 'q10') else '-1 / 19000.')
exec(head_); GR = [o for o in bpy.data.objects if o.name.startswith('quad')][0]; GR.location.z = -ALT0; ex = -.75; dyn = [RIG, GR]; live = None; LV = []
E_ = json.load(open(os.path.join(HERE, 'edit.json'))); T0 = E_['shots'][SHOT][0] / FPS; LEN = (E_['shots'][SHOT][1] - E_['shots'][SHOT][0]) / FPS
def cue(s): return next(c[0] for c in E_['caps'] if c[2].startswith(s) and c[0] > T0 - .1) - T0
wob = lambda t, f, p=0.: math.sin(t * f * 2 * pi + p) * .6 + math.sin(t * f * 3.7 * 2 * pi + 1.3 + p) * .4
def look(p, q, roll=0.): p, q = V(p), V(q); return Matrix.Translation(p) @ (q - p).to_track_quat('-Z', 'Y').to_matrix().to_4x4() @ RZ_(rad(roll))
def empty(par=None, p=(0, 0, 0), name='e'): e = bpy.data.objects.new(name, None); COL.objects.link(e); e.parent = par; e.location = p; dyn.append(e); return e
sk2 = plain('dummy', (.1, .1, .1)); orange = webm('orange', (.90, .30, .01), .4); padc = cloth('padc', (.70, .015, .012), (.45, .01, .01), 700); wht = plain('wht', (.8, .8, .78), .5); helm = paint('helm', (.92, .50, .02), (.5, .5, .48), rough=.3, wear=.35, dirt=.3, er=.01, dust=.1); eye = plain('eye', (.01, .01, .01), .3); mouthm = plain('mouth', (.25, .02, .02), .4); goggle = glass('gog', .03, col=(.75, .85, .95)); shoe = paint('shoe', (.85, .85, .82), (.3, .3, .3), rough=.6, wear=.3, er=.01); pant = cloth('pant', (.035, .06, .17), (.02, .035, .10), 700); yelc = plain('yelc', (.90, .60, .015), .3)
# ------------------------------------------------ canopies
def tangled(par, C0, R0, s=1., hi=1, top=None, bot=None):  # the frozen bad parachute (baked once in canopy.npz)
    z = np.load(os.path.join(HERE, 'canopy.npz')); me = bpy.data.meshes.new('canopy2'); me.from_pydata([tuple(p * s) for p in z['co'].astype(float)], [], [tuple(int(i) for i in f) for f in z['f']]); me.uv_layers.new().data.foreach_set('uv', z['uv'].astype('f4')); cn = obj('canopy', me, nylon(), C0, R0.to_euler(), par, hi=hi); m = cn.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.render_levels = 1
    ln = plain('line', (.42, .41, .38), .7); rnd = random.Random(7); ks = [(int(a), int(b), V(p) * s) for (a, b), p in zip(z['pk'], z['pv'].astype(float))]; rnd.shuffle(ks)
    for i, (c_, a, p) in enumerate(ks):
        q = V(C0) + R0 @ p; ph = (0 if c_ < 4 else pi) + rnd.uniform(-1.3, 1.3); pts = [tuple(q), tuple(q.lerp(top, .5) + V((rnd.uniform(-.05, .05), rnd.uniform(-.05, .05), 0)))]
        for n_ in range(41): t_ = n_ / 40; rr = .006 + .030 * (1 - t_) ** 3 + .010 * t_ ** 6 + .0035 * ((i * 7) % 5) / 5; an = ph + (1 - t_) * 2 * pi * 2.6; pts.append(tuple(V(top).lerp(bot, t_) + V((rr * math.cos(an), rr * math.sin(an), 0))))
        tube(pts, .00085 * (1 if s < 1.5 else 3.5), ln, par, res=4)
    return cn
class Ram:  # a good square parachute: 8 cells full of air, both back corners can be pulled down
    n, nu, nv, Wd, Ch = 8, 64, 18, 5.6, 2.3
    def __init__(s, par, H=3.1, hi=0, low=(.17, .02, .42), lw=.0016, ropes=True):
        s.H = H; s.low = low; nu, nv = s.nu, s.nv; q = (nu + 1) * (nv + 1); ix = lambda l, j, i: l * q + j * (nu + 1) + i; F = []
        for l in (0, 1): F += [(ix(l, j, i), ix(l, j, i + 1), ix(l, j + 1, i + 1), ix(l, j + 1, i)) for j in range(nv) for i in range(nu)]
        F += [(ix(0, j, i), ix(0, j + 1, i), ix(1, j + 1, i), ix(1, j, i)) for i in range(0, nu + 1, nu // s.n) for j in range(nv)] + [(ix(0, nv, i), ix(0, nv, i + 1), ix(1, nv, i + 1), ix(1, nv, i)) for i in range(nu)]
        P = s.shape(); s.me = bpy.data.meshes.new('ram'); s.me.from_pydata([tuple(p) for p in P], [], F); uv = s.me.uv_layers.new(); idx = np.zeros(len(s.me.loops), 'i4'); s.me.loops.foreach_get('vertex_index', idx); g = idx % q; uv.data.foreach_set('uv', np.stack([(g % (nu + 1)) / nu, 1 - (g // (nu + 1)) / nv], 1).astype('f4').ravel())
        src = SRC[SRC.index('def nylon()'):SRC.index('def altimeter')].replace("N('nylon')", "N('nylon2')").replace('(.72, .022, .018), (.92, .50, .02), (.02, .045, .22)', '(.88, .87, .82), (.95, .28, .015), (.86, .85, .80)'); G = dict(globals()); exec(src, G); s.o = obj('ram', s.me, G['nylon'](), par=par, hi=hi)
        s.cu = bpy.data.curves.new('lines', 'CURVE'); s.cu.dimensions = '3D'; s.cu.bevel_depth = lw; s.cu.bevel_resolution = 1; s.A = []
        if ropes:
            for i in range(0, nu + 1, nu // s.n):
                for j in (1, 6, 11, 18): s.A.append((ix(1, j, i), -1 if i < nu / 2 or (i == nu // 2 and j % 2) else 1, j)); sp = s.cu.splines.new('POLY'); sp.points.add(1)
            lo = bpy.data.objects.new('lines', s.cu); COL.objects.link(lo); lo.parent = par; s.cu.materials.append(plain('line2', (.62, .61, .57), .7))
        s.set()
    def shape(s, o=1., bl=0., br=0., t=0.):
        nu, nv = s.nu, s.nv; j, i = np.mgrid[0:nv + 1, 0:nu + 1].astype(float); u = i / nu * 2 - 1; v = j / nv; cell = np.abs(np.sin(pi * s.n * (u + 1) / 2)); k = .44; R = s.Wd / 2 / k; a = u * k; pr = np.maximum(2.6 * np.sqrt(v) * (1 - v) ** 1.1, .50 * (1 - v * 4)); w = np.where(u > 0, br, bl) * np.minimum(1, np.abs(u) * 2.2); w = np.maximum(w, min(bl, br)); d = np.maximum(0, (v - .60) / .40) ** 1.5; out = []
        fl = .012 * np.sin(v * 9 - t * 23 + u * 7) * v; ow = o ** .8; cr = (1 - o)
        for l in (0, 1):
            z = R * np.cos(a) - R + (.30 * pr * (.70 + .30 * cell) if l == 0 else -.035 * cell) * (.25 + .75 * o) - .85 * w * d + fl; x = R * np.sin(a) * (.06 + .94 * ow); y = (.30 - v * (1 - .10 * w)) * s.Ch * (.45 + .55 * o)
            z = z * (.4 + .6 * o) + cr * .30 * np.sin(u * 17 + v * 5 + t * 14) * np.cos(v * 11 + u * 3); y = y + cr * .12 * np.sin(u * 23 + t * 11); out.append(np.stack([x, y, z + s.H * (.80 + .20 * o)], -1).reshape(-1, 3))
        return np.concatenate(out)
    def set(s, o=1., bl=0., br=0., t=0.):
        P = s.shape(o, bl, br, t); s.me.vertices.foreach_set('co', P.astype('f4').ravel()); s.me.update()
        for sp, (k, sd, j) in zip(s.cu.splines, s.A): a = P[k]; b_ = (sd * s.low[0], s.low[1] - (.03 if j > 8 else 0), s.low[2]); sp.points[0].co = (*a, 1); sp.points[1].co = (*b_, 1)
        s.cu.update_tag()
# ------------------------------------------------ the blocky jumper: root = middle of the chest, front +y, head +z
class Man:
    def __init__(s, par=None, scared=True):
        s.root = empty(par, name='man'); r = s.root; box((.42, .25, .56), (0, 0, 0), suit, bev=.04, seg=4, par=r, sub=10); box((.38, .24, .16), (0, 0, -.34), suit, bev=.04, par=r)
        box((.37, .20, .60), (0, -.23, .02), blackc, bev=.06, seg=5, par=r, sub=8); box((.30, .05, .22), (0, -.335, .14), suit, bev=.03, par=r); box((.30, .05, .20), (0, -.335, -.13), strapG, bev=.03, par=r)
        for x in (-1, 1): box((.048, .014, .60), (x * .125, .130, .0), strap, bev=.004, par=r); box((.05, .30, .016), (x * .125, -.02, .29), strap, bev=.004, par=r); box((.17, .016, .05), (x * .12, .125, -.33), strap, bev=.004, par=r)
        box((.27, .014, .042), (0, .134, .10), strapG, bev=.004, par=r); box((.05, .05, .11), (.150, .155, -.10), padc, bev=.015, par=r); torus(.036, .008, (-.150, .155, -.10), steel, (0, pi / 2, 0), r, su=30, sv=10)
        s.head = empty(r, (0, .01, .31)); h = s.head; box((.27, .25, .27), (0, .0, .15), skin, bev=.035, seg=4, par=h); box((.31, .29, .20), (0, -.015, .235), helm, bev=.06, seg=5, par=h); box((.31, .16, .27), (0, -.080, .13), helm, bev=.05, par=h)
        for x in (-1, 1): box((.034, .010, .050), (x * .060, .126, .165), eye, bev=.003, par=h); box((.016, .012, .030), (x * .060 + .008, .1285, .175), wht, bev=.002, par=h)
        box((.21, .022, .085), (0, .138, .165), goggle, bev=.010, par=h); [box((.018, .15, .03), (x * .140, .06, .165), strap, bev=.003, par=h) for x in (-1, 1)]
        if scared: ball(.036, (0, .124, .065), mouthm, par=h, sc_=(1, .35, 1.2), seg=20)
        else: tube([(-.055, .128, .085), (0, .131, .050), (.055, .128, .085)], .009, mouthm, par=h)
        s.arm, s.elb, s.leg, s.knee = [], [], [], []
        for x in (-1, 1):
            a = empty(r, (x * .265, 0, .20)); box((.135, .14, .32), (0, 0, -.13), suit, bev=.03, par=a, sub=6); e = empty(a, (0, 0, -.28)); box((.125, .13, .27), (0, 0, -.12), suit, bev=.03, par=e, sub=6); box((.135, .14, .035), (0, 0, -.255), blackc, bev=.01, par=e); box((.095, .085, .11), (0, 0, -.32), skin, bev=.022, seg=4, par=e); [box((.020, .030, .075), (-.034 + .0227 * k, .012, -.40), skin, bev=.008, par=e) for k in range(4)]; box((.026, .03, .07), (-x * .058, .02, -.33), skin, (0, x * rad(-25), 0), .01, par=e); s.arm.append(a); s.elb.append(e)
            l = empty(r, (x * .105, 0, -.38)); box((.165, .18, .40), (0, 0, -.17), suit, bev=.035, par=l, sub=6); k = empty(l, (0, 0, -.36)); box((.150, .165, .36), (0, 0, -.16), suit, bev=.03, par=k, sub=6); box((.16, .27, .10), (0, .045, -.38), shoe, bev=.03, seg=4, par=k); s.leg.append(l); s.knee.append(k)
    def pose(s, arms=(8, 8), elb=(8, 8), fwd=(0, 0), legs=((0, 4), (0, 4)), knee=(5, 5), nod=0., turn=0.):
        for i, x in enumerate((-1, 1)): s.arm[i].rotation_euler = (rad(fwd[i]), -x * rad(arms[i]), 0); s.elb[i].rotation_euler = (0, -x * rad(elb[i]), 0); s.leg[i].rotation_euler = (rad(legs[i][0]), -x * rad(legs[i][1]), 0); s.knee[i].rotation_euler = (-rad(knee[i]), 0, 0)
        s.head.rotation_euler = (rad(nod), 0, rad(turn))
def hand_open(par, p, fwd, back, s, elbow):  # flat hand, fingers spread, thumb inside
    p = V(p); Y = V(fwd).normalized(); Z = V(back); Z = (Z - Y * Z.dot(Y)).normalized(); X = Y.cross(Z); M = Matrix((X, Y, Z)).transposed().to_4x4(); M.translation = p; H = empty(par, name='open'); H.matrix_basis = M; b_ = lambda sz, loc, rot=(0, 0, 0): box(sz, loc, skin, rot, .009, 5, H)
    b_((.086, .090, .034), (0, 0, 0)); [b_((.0195, .074, .024), (-.0345 + .023 * k, .070 - abs(k - 1.5) * .006, .002), (rad(-6), 0, rad(-(k - 1.5) * 7))) for k in range(4)]; b_((.024, .060, .025), (-s * .052, .010, -.004), (0, 0, rad(s * 38))); w = p - Y * .07; arm(elbow, w, p, skin, suit, blackc, .090, par, flap=.018, seed=5 + s); return H
def fp_legs(par, bend=0.):  # your own legs hanging below
    out = []
    for s in (-1, 1): e = empty(par, (s * .11, .02, -.78)); box((.16, .16, .44), (0, .19, -.04), suit, (rad(72), 0, 0), .035, par=e, sub=8); k = empty(e, (0, .40, -.10)); box((.145, .15, .40), (0, .02, -.18), suit, bev=.03, par=k, sub=8); box((.15, .28, .11), (0, .09, -.42), shoe, bev=.035, seg=4, par=k); box((.06, .10, .012), (0, .10, -.362), wht, bev=.004, par=k); out.append((e, k))
    return out
def spin_rig(): P2 = empty(None, name='SPIN'); RIG.parent = P2; return P2
# ------------------------------------------------ chest close-up: harness, two handles, hands that hold them
def chest():
    C = empty(None, name='CHEST'); dyn.append(C); CB_ = box((.50, .30, .74), (0, -.15, -.06), suit, bev=.06, seg=5, par=C, sub=22); wrinkle(CB_, .010, .10, 4, lv=1, seed=3); HP_ = box((.46, .28, .60), (0, -.14, -.70), suit, bev=.06, seg=5, par=C, sub=20); wrinkle(HP_, .014, .09, 4, lv=1, seed=8); SL = [box((.17, .20, .46), (x * .335, -.10, .02), suit, (0, x * rad(-14), 0), .05, 5, C, sub=16) for x in (-1, 1)]; [wrinkle(o_, .018, .08, 4, lv=1, seed=5 + i_) for i_, o_ in enumerate(SL)]; box((.42, .20, .62), (0, -.40, .02), blackc, bev=.07, par=C)
    for x in (-1, 1):
        pts = [(x * .150, .000, .40), (x * .148, .016, .22), (x * .140, .020, .0), (x * .135, .018, -.24), (x * .15, .006, -.46)]; web(pts, .046, .006, strap, (1, 0, 0), C); fuzz(pts, .046, 50, blackc, par=C); box((.064, .012, .030), (x * .1385, .030, -.085), steel, bev=.003, par=C); torus(.024, .0035, (x * .146, .028, .235), steel, (pi / 2, 0, 0), C); torus(.015, .0028, (x * .146, .036, .262), steel, (rad(78), 0, 0), C); web([(x * .146, .018, .27), (x * .146, .020, .36), (x * .146, .0, .46)], .032, .005, strapG, (1, 0, 0), C)
        P_ = [(x * .098 + .0055 * math.cos(k_ * .9), .030 + .0055 * math.sin(k_ * .9), .02 + .40 * k_ / 300) for k_ in range(300)]; tube(P_, .0014, steel, C, res=3)
    web([(-.13, .030, .09), (0, .036, .086), (.13, .030, .09)], .040, .005, strapG, (0, 0, 1), C); box((.055, .016, .052), (.02, .042, .087), steel, bev=.004, par=C)
    R_ = empty(C); L_ = empty(C)  # handles, origin at the chest
    pil = box((.046, .044, .150), (.150, .052, -.045), padc, bev=.018, seg=5, par=R_, hi=1, sub=6); quad(.040, .040, (.150, .0755, -.045), decal('pull', 'p_handle.png', .6, .1), (pi / 2, 0, pi), R_, hi=1); tube([(.140, .045, .02), (.110, .036, .03), (.098, .030, .06), (.098, .030, .40)], .0022, yelc, R_, hi=0)
    D = [(-.150, .044, .036), (-.182, .058, .026), (-.192, .064, -.045), (-.182, .058, -.116), (-.150, .044, -.126), (-.140, .040, -.045)]; tube(D, .0065, steel, L_, hi=2, cyc=True); L_.children[0].rotation_euler = (0, 0, 0); tube([(-.146, .036, .030), (-.112, .036, .035), (-.098, .030, .06), (-.098, .030, .40)], .0018, steel, L_)
    return C, R_, L_
def chest_hand(par, side):  # hand already closed on the handle; elbow out to the side
    H = empty(par); grip((side * (.150 if side > 0 else .188), .056 if side > 0 else .064, -.045), (0, 0, 1), (.25 * side, 1, .1), (side * .46, .16, -.30), skin, suit, blackc, .019 if side > 0 else .010, side > 0, H, .094, .014, 4 + side); return H

# ================================================ shots
if SHOT in ('q01', 'q21'):
    # one long take: q21 ends exactly where q01 begins, so the video loops
    m = Man(); CAM = cam((0, 0, 0), (0, 1, 0), 58); dyn.append(CAM); off = -LEN if SHOT == 'q21' else 0.; w_ = lambda t, a: a * wob(t, .55)
    def tick(t):
        q = t + off; r = m.root; r.matrix_basis = RZ_(rad(14 * math.sin(q * .9))) @ RX(rad(-78 + 9 * wob(q, .3))) @ RY(rad(12 * wob(q, .4, 1)))
        m.pose((112 + 14 * wob(q, 1.1), 108 + 14 * wob(q, 1.2, 2)), (50 + 16 * wob(q, 1.4), 54 + 16 * wob(q, 1.3, 1)), (-14, -14), ((-22 + 10 * wob(q, 1.2), 16), (-24 + 10 * wob(q, 1.1, 2), 16)), (52 + 14 * wob(q, 1.3), 50 + 14 * wob(q, 1.2, 1)), 62 + 5 * wob(q, .8), 10 * wob(q, .5))
        a = rad(24 - 7 * q); d = 2.75 + .10 * wob(q, .3) + (1.2 * ease(min(1, max(0, -q - .6) / 2.4))); CAM.matrix_basis = look((d * math.sin(a), d * math.cos(a), .95 + .05 * wob(q, .7)), (0, .12, -.02), 7 * math.sin(q * .8)); GR.location = (0, 0, -ALT0 + 52 * q)
elif SHOT in ('q02', 'q04', 'q09'):
    P2 = spin_rig(); K_ = empty(RIG, name='bad'); C0 = V((.02, 1.05, 2.55)); R0 = Euler((rad(-26), rad(9), rad(12))).to_matrix(); TOP = V((0, .30, .98)); BOT = V((0, .235, .43)); tangled(K_, C0, R0, 1., 1, TOP, BOT)
    for s in (-1, 1):
        for f in (0, 1):
            pts = [(s * .145, -.06 + f * .02, -.30), (s * .13, .05 + f * .03, -.05), (s * .075, .19 + f * .02, .16), (s * .045, .225 + f * .012, .28), (s * (.02 if f else -.016), .235 + (.02 if s > 0 else -.02), .40)]
            if SHOT == 'q09': pts = pts[1:]
            web(pts, .026, .0032, strap if f == 0 else strapG, (1, .2, 0), K_, twist=lambda t, s=s: s * 2.2 * max(0, t - .55) / .45); fuzz(pts, .026, 45, blackc, par=K_); torus(.010, .0022, V(pts[-1]) + V((0, 0, .012)), steel, (pi / 2, 0, f * .8 + s), par=K_, su=40, sv=10)
        web([(s * .058, .205, .235), (s * .085, .17, .20), (s * .105, .16, .13), (s * .085, .17, .08)], .022, .003, webm(f'tog{s}', (.80, .44, .02), .5), (0, 1, 0), K_)
        if SHOT != 'q09': grip((s * .068, .205, .190), (s * -.25, .25, 1), (s * .75, -.75, .1), (s * .36, -.02, -.24), skin, suit, blackc, .013, s > 0, RIG, .088, .022, 3 + s)
        else: hand_open(RIG, (s * .30, .30, .16), (s * .25, .45, 1), (0, -1, .3), s, (s * .48, .02, -.28))
    CAM = cam((0, -.07, .10), (.02, .75, .60), 142, fish=1, par=RIG, roll=11); rate = 95 if SHOT == 'q02' else 48 if SHOT == 'q04' else 25
    def tick(t):
        P2.rotation_euler = (0, 0, rad(rate * t)); RIG.rotation_euler = (rad(-13 + 3 * wob(t, .5)), rad(21 + 4 * wob(t, .4, 1)), 0); GR.location = (0, 0, -ALT0 + 30 * t); u = max(0, t - .12) if SHOT == 'q09' else 0
        about(K_, (0, .24, .42), RZ_(rad(9 * wob(t, .55))) @ RX(rad(4 * wob(t, .8)))) ; K_.matrix_basis = TR(.6 * u * u, 1.2 * u * u, 1.2 * u + 9 * u * u) @ K_.matrix_basis
elif SHOT in ('q03', 'q13'):
    P2 = spin_rig(); a_ = SRC[SRC.index("elif SHOT == 'alti':") + 21:SRC.index("RIG.rotation_euler = (rad(-8)")]; low = SHOT == 'q13'; V0 = 1.25 if low else 4.1; exec('\n'.join(l.strip() if not l.strip().startswith('for ') else l.strip() for l in a_.strip().split('\n')).replace('1, 4.1, 1.15', '1, V0, 1.15')); nd_ = next(o for o in bpy.data.objects if o.name == 'nd'); dyn.append(nd_)
    def tick(t): P2.rotation_euler = (0, 0, rad((55 if not low else 40) * t)); RIG.rotation_euler = (rad(-8 + 3 * wob(t, .6)), rad(-14 + 4 * wob(t, .5, 1)), 0); GR.location = (0, 0, -ALT0 + 30 * t); nd_.rotation_euler = (0, 0, rad(30 * ((.38 if not low else .30) * t + .02 * wob(t, 3))))
elif SHOT == 'q05':
    P2 = empty(None); m = Man(P2); C0 = V((.05, .55, 3.0)); R0 = Euler((rad(-26), rad(9), rad(12))).to_matrix(); TOP = V((0, .10, 1.75)); BOT = V((0, .02, .85)); tangled(P2, C0, R0, 1.15, 1, TOP, BOT)
    for s in (-1, 1): web([(s * .13, 0, .30), (s * .09, .01, .55), (s * .03, .02, .86)], .05, .006, strap, (1, 0, 0), P2)
    CAM = cam((0, 0, 0), (0, 1, 0), 62); dyn.append(CAM)
    def tick(t): P2.matrix_basis = RZ_(rad(20 + 150 * t)) @ TR(0, 0, 0) @ RX(rad(24)) @ RY(rad(8 * wob(t, .5))); m.pose((150, 152), (10, 12), (-20, -20), ((14 + 20 * wob(t, 1), 14), (14 + 20 * wob(t, 1.1, 2), 14)), (30 + 20 * wob(t, 1.2), 34 + 20 * wob(t, 1.1, 1)), 12, 12 * wob(t, .6)); CAM.matrix_basis = look((3.6, 4.6, 3.0), (0, 0, 1.45), 4 + 3 * wob(t, .4)); GR.location = (0, 0, -ALT0 + 30 * t)
elif SHOT in ('q06', 'q07', 'q11', 'q14'):
    P2 = empty(None); C, HR_, HL_ = chest(); C.parent = P2; CAM = cam((0, 0, 0), (0, 1, 0), 46, 6.3, .88); dyn.append(CAM); ex = .05; hd = ball(.001, (0, 0, .5), skin, par=C); box((.27, .26, .10), (0, -.06, .47), skin, bev=.035, par=C)
    if SHOT in ('q07',): hh = chest_hand(C, 1); act = HR_
    if SHOT in ('q11', 'q14'): hh = chest_hand(C, -1); act = HL_
    pullT = dict(q07=.42, q11=.50).get(SHOT, 99); app = dict(q07=-.05, q11=-.02).get(SHOT) if SHOT != 'q14' else cue('Seedha') - .10
    def tick(t):
        P2.matrix_basis = RZ_(rad(-14 + (30 * t if SHOT == 'q06' else 14 * t) * .5)) @ RX(rad(5 + 2 * wob(t, .8))) @ RY(rad(6 * wob(t, .5))); fx = dict(q07=(.13, -.06), q11=(-.16, -.06)).get(SHOT, (0, -.03)); fx = (-.13 * ease((t - app + .5) / .5), -.05) if SHOT == 'q14' else fx; CAM.matrix_basis = look((fx[0] * .6, .92 - .05 * t, .06 + .008 * wob(t, 1.2)), (fx[0] * .75, 0, fx[1]), 3 * wob(t, .4)); GR.location = (0, 0, -ALT0 + 30 * t)
        if SHOT != 'q06':
            s = 1 if act is HR_ else -1; e = ease((t - app) / .30); u = max(0, t - pullT); d = ease(u / .38); mv = V((s * .10, .20, -.20)) * d; act.location = mv; hh.location = V((s * .30, .16, -.34)) * (1 - e) + mv
elif SHOT == 'q08':
    big = metal('ring1', (.66, .65, .62), .17, .10); lp = plain('loop', (.80, .78, .70), .8); HB = [(0, .006, -.16), (0, .004, -.08), (0, .002, -.030)]; web(HB, .043, .0045, strap, (1, 0, 0)); web([(0, -.010, -.115), (0, -.0105, -.07), (0, -.008, -.028), (0, .003, -.0215)], .043, .0042, strap, (1, 0, 0)); fuzz(HB, .043, 60, blackc); torus(.0225, .0032, (0, -.002, 0), big, (rad(84), 0, 0), hi=2)
    with grp('riser') as RS:
        web([(0, .012, -.03), (0, .011, .04), (0, .010, .12), (0, .012, .26), (0, .012, .5)], .030, .0045, strap, (1, 0, 0)); fuzz([(0, .012, -.03), (0, .010, .12), (0, .012, .2)], .030, 60, blackc)
        with grp('mid') as MD: torus(.0145, .0025, (0, -.0075, .0265), big, (rad(75), 0, 0), hi=2); web([(0, .010, .002), (0, .004, .0085), (0, -.002, .0125), (0, .002, .016), (0, .0105, .020)], .017, .0022, strapG, (1, 0, 0))
        with grp('sml') as SM: torus(.0085, .0019, (0, -.0115, .0445), big, (rad(73), 0, 0), hi=2); web([(0, .009, .026), (0, -.001, .0312), (0, -.0072, .0362), (0, -.001, .0385), (0, .009, .042)], .010, .0018, strapG, (1, 0, 0))
        with grp('lp') as LP: tube([(-.0022, .012, .0585), (-.0022, -.004, .0580), (-.0020, -.0140, .0535), (-.0012, -.0135, .0495), (.0012, -.0135, .0495), (.0020, -.0140, .0535), (.0022, -.004, .0580), (.0022, .012, .0585)], .0011, lp)
        torus(.0058, .0016, (0, .0062, .0590), steel, (pi / 2, 0, 0)); torus(.0052, .0012, (0, -.0055, .0590), steel, (pi / 2, 0, 0))
    yc = N('yel'); yc.bsdf(yc.mix(yc.rng(yc.noise(300, 4), .45, .75, 0, .5), (.88, .60, .015), (.35, .25, .06)), .32, Coat_Weight=.3)
    with grp('cable') as CB: tube([(-.030, -.0078, .0600), (-.010, -.0078, .0600), (.0, -.0078, .0600), (.020, -.0076, .0606), (.055, -.006, .066), (.10, -.004, .078), (.17, 0, .10), (.30, 0, .16)], .0014, yc.m, hi=1)
    pad = box((.34, .10, .9), (.0, .085, -.05), blackc, bev=.04, sub=20); wrinkle(pad, .016, .05, 4, lv=1, seed=6); sd2 = box((.10, .05, .4), (-.105, .03, -.08), suit, bev=.02, sub=16); wrinkle(sd2, .014, .045, 4, lv=1, seed=2)
    CAM = cam((0, 0, 0), (0, 1, 0), 50, 5.6, .15); dyn += [CAM, RS, MD, SM, LP, CB]; ex = -.25; light('AREA', (-.3, -.4, .2), (0, 0, 0), 1.6, .3, (.8, .9, 1)); d_ = V((-.55, -.62, .62)).normalized(); sun.rotation_euler = d_.to_track_quat('Z', 'Y').to_euler(); r1 = min(.50, LEN * .5)
    def tick(t):
        CB.location = V((.075, 0, .022)) * ease((t - .06) / (r1 - .06)) + V((.10, 0, .04)) * max(0, t - r1); f = max(0, t - r1); about(LP, (0, .010, .0585), RX(rad(-75) * ease(f / .05))); about(SM, (0, .008, .033), RX(rad(135) * ease((f - .03) / .07))); about(MD, (0, .008, .010), RX(rad(140) * ease((f - .09) / .08))); g = max(0, f - .15); RS.matrix_basis = TR(.10 * g, -.05 * g, 1.0 * g + 4 * g * g) @ RY(rad(20) * min(1, g * 4))
        CAM.matrix_basis = look((.045 - .01 * t, -.155, .055), (.004, 0, .012 + .003 * wob(t, 1.5)), 4)
elif SHOT == 'q10':
    P2 = spin_rig(); [hand_open(RIG, (s * .205, .50, -.03), (s * .25, .9, .30), (0, -.5, 1), s, (s * .40, .14, -.30)) for s in (-1, 1)]; CAM = cam((0, -.02, .05), (0, .75, -.42), 118, fish=1, par=RIG); ex = -.75
    def tick(t): RIG.rotation_euler = (rad(-6 + 9 * wob(t, .45)), rad(20 * wob(t, .42, 1)), 0); P2.rotation_euler = (0, 0, rad(38 * t)); GR.location = (0, 0, -ALT0 + 190 * t); RIG.location = (.006 * wob(t, 5), 0, .006 * wob(t, 6, 1))
elif SHOT in ('q12', 'q15', 'q17'):
    P2 = spin_rig(); up = SHOT == 'q12'; rm = Ram(RIG, 3.1 if not up else 3.4, 1 if up else 0, (.20, .10, .52), .0014); TG = []; LN = []
    for s in (-1, 1):
        for f in (0, 1): pts = [(s * .17, -.08 + f * .05, -.35), (s * .19, .0 + f * .05, .0), (s * .20, .07 + f * .05, .30), (s * .20, .08 + f * .05, .54)]; web(pts, .026, .0032, strap if f == 0 else strapG, (1, .2, 0), RIG); fuzz(pts, .026, 30, blackc, par=RIG); torus(.010, .0022, V(pts[-1]) + V((0, 0, .012)), steel, (pi / 2, 0, s), par=RIG, su=40, sv=10)
        torus(.014, .003, (s * .20, .055, .43), steel, (0, 0, 0), RIG, su=30, sv=8); G_ = empty(RIG); TG.append(G_); hz_ = .30 if not SHOT == 'q17' else .22; hw = .30 if up else .185; hp = V((s * hw, .34, hz_)); a, c = hp + V((-.075, 0, .0)), hp + V((.075, 0, 0)); tp = V((s * (hw - .012), .31, hz_ + .15)); tube([tuple(a), tuple(hp + V((0, .004, -.004))), tuple(c), tuple(hp.lerp(tp, .55) + V((.045, 0, 0))), tuple(tp), tuple(hp.lerp(tp, .55) + V((-.045, 0, 0)))], .0115, orange, G_, 1, cyc=True); LN.append((rod(tp, V((s * .20, .055, .43)), .0024, wht, par=RIG if not up else G_), G_, tp, V((s * .20, .055, .43)))); dyn.append(LN[-1][0])
        grip(tuple(hp), (1, 0, 0), (0, -.75, .65), (s * .44, .0, -.16), skin, suit, blackc, .013, s > 0, G_, .088, .018, 5 + s)
    if SHOT == 'q17': LG = fp_legs(RIG)
    if up:
        CAM = cam((0, -.10, .06), (0, .62, .86), 128, fish=1, par=RIG, roll=5); [setattr(o, 'hide_render', True) for g in TG for o in g.children_recursive]
        def tick(t): P2.rotation_euler = (0, 0, rad(18 * t)); RIG.rotation_euler = (rad(-10 + 14 * math.exp(-t * 2) * math.cos(t * 6)), rad(5 * wob(t, .5)), 0); GR.location = (0, 0, -ALT0 + 20 * t)
        def lv(t): x = min(1, max(0, (t + .02) / .75)); o = 1 - (1 - x) ** 3; o = o + .10 * math.sin(min(1, max(0, (t - .55) / .6)) * pi) * 0; rm.set(max(.04, o), 0, 0, t)
        LV.append(lv)
    elif SHOT == 'q15':
        CAM = cam((0, -.08, .10), (0, .75, .16), 118, fish=1, par=RIG); r0, l0 = cue('Right kheencha'), cue('Left kheencha'); pr = lambda t: seg(t, r0 - .05, r0 + .40) * (1 - seg(t, l0 - .25, l0 + .05)); pl = lambda t: seg(t, l0 - .02, l0 + .38); gp = lambda t: 1 - seg(t, 0, .28); yw = [0.]; [yw.append(yw[-1] + (-(62 * pr(k / 240)) + 70 * pl(k / 240)) / 240) for k in range(3000)]
        def tick(t):
            RIG.rotation_euler = (rad(-2 + wob(t, .4)), rad(24 * seg(t, r0 + .05, r0 + .65) * (1 - seg(t, l0 - .1, l0 + .4)) - 26 * seg(t, l0 + .05, l0 + .65)), 0); P2.rotation_euler = (0, 0, rad(yw[max(0, min(2999, int(t * 240)))])); GR.location = (0, 0, -ALT0 + 6 * t)
            for g, p, s in zip(TG, (pl(t), pr(t)), (-1, 1)): g.location = V((s * .02, -.02, -.38)) * p + V((0, 0, -.05)) * gp(t)
        LV.append(lambda t: rm.set(1, pl(t) * .8, pr(t) * .8, t))
    else:
        GR.location.z = 0; CAM = cam((0, -.05, .10), (0, .75, -.24), 124, fish=1, par=RIG); f0 = max(.6, cue('dono toggle') - .02); f1 = cue('poore neeche') + .42; fl = lambda t: seg(t, f0, f1); P2.location = (0, 0, 0)
        def hgt(t): return 1.62 + 13.5 * (1 - min(1, t / f1)) ** 1.35 * 1. + .12 * (1 - fl(t))
        def tick(t):
            RIG.location = (0, 9.5 * t - 2.0 * max(0, t - f0) ** 2, hgt(t)); RIG.rotation_euler = (rad(1.5 * wob(t, .6) + 9 * fl(t)), rad(2 * wob(t, .5, 1)), 0)
            for g, s in zip(TG, (-1, 1)): g.location = V((s * .01, .0, -.36)) * fl(t)
            for (e, k), s in zip(LG, (-1, 1)): e.rotation_euler = (rad(-16 + 4 * wob(t, .9, s) + 12 * fl(t)), rad(-s * 3), 0); k.rotation_euler = (rad(48 + 5 * wob(t, .8, s) - 14 * fl(t)), 0, 0)
        LV.append(lambda t: rm.set(1, fl(t) * .95, fl(t) * .95, t))
elif SHOT == 'q20':
    m = Man(None, True); CAM = cam((0, 0, 0), (0, 1, 0), 52); dyn.append(CAM); [setattr(o, 'hide_render', True) for o in m.root.children if abs(o.location.y + .335) < .001 and abs(o.location.z - .14) < .001]
    for o in m.root.children:
        if abs(o.location.y + .335) < .001 and abs(o.location.z + .13) < .001: o.data.materials[0] = cloth('pouch', (.13, .14, .15), (.08, .09, .10), 600)
    PKG = grp('pack'); PK = PKG.__enter__(); box((.315, .006, .305), (0, .020, 0), cloth('lining', (.16, .17, .18), (.10, .11, .12), 600), bev=.002, sub=8); [web(p_, .016, .003, strapG, sd_) for p_, sd_ in (([(-.16, .016, .155), (0, .014, .155), (.16, .016, .155)], (0, 0, 1)), ([(-.16, .016, -.155), (0, .014, -.155), (.16, .016, -.155)], (0, 0, 1)), ([(-.16, .016, -.155), (-.16, .014, 0), (-.16, .016, .155)], (1, 0, 0)), ([(.16, .016, -.155), (.16, .014, 0), (.16, .016, .155)], (1, 0, 0)))]
    grey = paint('unit', (.10, .105, .11), (.4, .4, .38), rough=.4, wear=.55, dirt=.4, er=.004, dust=.2); tf = cue('reserve khud') + .06; t7 = cue('750') + .12
    box((.092, .030, .120), (-.072, .008, .005), grey, bev=.010, seg=5, hi=1); box((.070, .004, .034), (-.072, -.0085, .030), plain('scr', (.30, .38, .26), .25, Emission_Color=(.42, .56, .34, 1), Emission_Strength=.55), bev=.002, hi=1); btn = cyl(.0085, .006, (-.050, -.010, -.028), plain('btn', (.75, .03, .02), .35), (pi / 2, 0, 0), hi=1); LEDm = N('led'); LB = LEDm.bsdf((.5, .01, .01), .2, Emission_Color=(1, .03, .01, 1), Emission_Strength=0.); led = ball(.0045, (-.092, -.009, -.028), LEDm.m, seg=16, hi=1); FN = bpy.data.fonts.load(os.path.join(TEX, 'InterDisplay-Black.otf'))
    def text(s, p, size, mat): c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = FN; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .0002; o = bpy.data.objects.new('t', c); COL.objects.link(o); c.materials.append(mat); o.location = p; o.rotation_euler = (pi / 2, 0, 0); return o
    ink = plain('ink', (.01, .015, .01), .5); num = text('1000', (-.078, -.0110, .030), .025, ink); text('FT', (-.045, -.0110, .024), .009, ink); text('AUTO', (-.072, -.0078, -.050), .0095, wht); web([(-.125, -.002, -.072), (-.07, -.0125, -.066), (-.015, -.002, -.072)], .012, .002, strapG, (0, 0, 1))
    tube([(-.030, .004, -.02), (-.005, -.004, -.045), (.020, -.004, -.030), (.040, -.004, .0)], .0028, blk); cut_ = cyl(.0075, .040, (.060, -.008, .0), steel, (0, pi / 2, 0)); lpm = plain('loopw', (.85, .83, .75), .8); FA, FB = empty(None, (0, 0, .145)), empty(None, (0, 0, -.145))
    for e, s in ((FA, 1), (FB, -1)): f_ = box((.150, .008, .125), (.065, .012, -s * .066), suit if s > 0 else blackc, bev=.003, par=e, sub=14); torus(.0080, .0022, (.065, .004, -s * .112), steel, (pi / 2, 0, 0), e, su=30, sv=8); web([(-.005, .006, -s * .118), (.065, .006, -s * .126), (.135, .006, -s * .118)], .010, .002, strapG, (0, 0, 1), e)
    LA, LC = empty(None), empty(None); tube([(.065, .006, .034), (.0645, -.005, .024), (.064, -.009, .010), (.064, -.009, .001)], .0019, lpm, LA); tube([(.065, .006, -.034), (.0645, -.005, -.024), (.064, -.009, -.010), (.064, -.009, -.001)], .0019, lpm, LC); pin = rod((.030, -.004, .037), (.100, -.004, .037), .0016, steel, par=LA); sp = empty(None, (.065, .02, 0)); spk = N('spk'); spk.bsdf((1, .7, .2), Emission_Color=(1, .55, .12, 1), Emission_Strength=40.); sk_ = ball(.011, (.064, -.012, 0), spk.m, seg=12); dyn.append(sk_)
    pk = ball(.062, (0, 0, 0), cloth('res', (.92, .30, .02), (.80, .22, .01), 500, trans=.2), sp, sc_=(1, .9, 1), seg=48); wrinkle(pk, .022, .04, 4, lv=1, seed=4); [torus(.050 - .003 * k, .0016, (0, -.045 - .013 * k, 0), steel, (pi / 2, 0, 0), sp, su=40, sv=8) for k in range(4)]
    PKG.__exit__(); PK.parent = m.root; PK.location = (0, -.352, .055); KE = empty(None); rm = Ram(KE, 3.1, 0, (.17, -.06, .26), .006); ex = -.70
    def tick(t):
        u = max(0, t - tf); k = ease(u / .16); FA.rotation_euler = (rad(-128) * k, 0, 0); FB.rotation_euler = (rad(128) * k, 0, 0); LA.location = V((.02, -.10, .22)) * (u * 5) ** 1.3; LC.location = V((-.01, -.08, -.18)) * (u * 5) ** 1.3; s = (.02 + .98 * ease((u - .03) / .16)) * (1 - ease((u - .50) / .12)) + .001; sp.scale = (s, s, s); sp.location = V((.065, .035 - .09 * ease((u - .03) / .18) - 14 * max(0, u - .22) ** 2, .5 * max(0, u - .22))); sk_.scale = (max(.001, 1.6 * (1 - u / .10)) if 0 < u < .10 else .001,) * 3
        up_ = ease((u - .42) / .55); m.root.matrix_basis = RZ_(rad(5 * wob(t, .4) * (1 - up_))) @ RX(rad(-62 + 56 * up_)) @ RY(rad(5 * wob(t, .45, 1))); w_ = 1 - .6 * up_
        m.pose((138 + 6 * wob(t, 1.6), 136 + 6 * wob(t, 1.7, 1)), (92, 94), (-8, -8), ((-20 * w_ + 9 * wob(t, 1.3), 12), (-22 * w_ + 9 * wob(t, 1.2, 2), 12)), (54 * w_ + 10 * wob(t, 1.4), 50 * w_ + 10 * wob(t, 1.3, 1)), 14, 0)
        i_ = ease((t - .42) / .95); d_ = ease((t - 1.3) / 1.6) * (1 - ease((t - tf + .28) / .28)); P_ = V((.75, -3.15, -1.05)).lerp(V((0, -1.00, .045)), i_).lerp(V((-.045, -.86, .058)), d_); Q_ = V((0, -.15, .05)).lerp(V((0, -.35, .055)), i_).lerp(V((-.040, -.35, .062)), d_); M_ = m.root.matrix_basis; o_ = ease((u - .24) / .62)
        CAM.matrix_basis = look((M_ @ P_).lerp(V((4.5, -7.4, 2.5)), o_), (M_ @ Q_).lerp(V((0, 0, 1.35)), o_), 2 * wob(t, .3)); c_ = .85 * ease((u - .30) / .42) + .001; KE.scale = (c_, c_, c_); GR.location = (0, 0, -ALT0 + 45 * min(t, tf) + 14 * u)
    LV.append(lambda t: rm.set(max(.04, ease((t - tf - .40) / .50)), 0, 0, t))
    def lv(t): h = max(750, int(round((1130 - (380 * min(1, t / t7))) / 10) * 10)); num.data.body = str(h); LB.inputs['Emission Strength'].default_value = 14. if (t * 5) % 1 < .5 and t < tf else .1
    LV.append(lv)
else:
    # ------------------------------------------------ on the ground: grass field, trees, wind sock, landing
    GR.location.z = 0
if GROUND:
    b = N('grass'); gp_ = b.n('ShaderNodeNewGeometry').outputs['Position']; n1 = b.noise(.06, 5, .6, v=gp_); n2 = b.noise(1.3, 6, .65, v=gp_); n3 = b.noise(14, 5, .7, v=gp_); n4 = b.noise(90, 3, .6, v=gp_); k = b.mix(b.rng(n1, .35, .65), (.10, .19, .028), (.20, .23, .055)); k = b.mix(b.rng(n2, .40, .70, 0, .7), k, (.055, .12, .018)); k = b.mix(b.rng(n3, .45, .75, 0, .55), k, (.30, .28, .09)); k = b.mix(b.rng(b.f('ADD', b.f('MULTIPLY', n1, .5), b.f('MULTIPLY', n2, .5)), .58, .66, 0, .8), k, (.22, .145, .075)); hh_ = b.f('ADD', n4, b.f('MULTIPLY', n3, 1.5)); cd_ = b.n('ShaderNodeCameraData'); x_ = b.bsdf(k, .95, 0., b.bump(hh_, .9, .035)); hz_ = b.f('MULTIPLY', b.f('SUBTRACT', 1., b.f('EXPONENT', b.f('MULTIPLY', cd_.outputs['View Distance'], -1 / 4000.))), .97); em_ = b.n('ShaderNodeEmission'); em_.inputs[0].default_value = (.56, .69, .86, 1); em_.inputs[1].default_value = 1.6; b.surf(b.mixs(hz_, x_.outputs[0], em_.outputs[0])); quad(420, 420, (0, 120, .02), b.m)
    rnd = random.Random(3); bl = bmesh.new()  # one tuft, copied many times
    for i in range(16):
        a = rnd.uniform(0, 2 * pi); r = rnd.uniform(0, .05); h = rnd.uniform(.07, .17); ln_ = rnd.uniform(.02, .07); d = V((math.cos(a), math.sin(a), 0)); s_ = V((-d.y, d.x, 0)) * .0045; p = d * r; bl.faces.new([bl.verts.new(q) for q in (p - s_, p + s_, p + d * ln_ * .4 + s_ * .7 + V((0, 0, h * .6)), p + d * ln_ + V((0, 0, h)), p + d * ln_ * .4 - s_ * .7 + V((0, 0, h * .6)))])
    tm = bm2(bl, 'tuft'); GM = []; [GM.append(cloth(f'gr{i}', c, None, 200, trans=.35, big=1.)) for i, c in enumerate(((.19, .34, .045), (.32, .35, .08), (.13, .27, .03)))]; TM = [tm, tm.copy(), tm.copy()]; [m_.materials.append(g_) for m_, g_ in zip(TM, GM)]
    span = dict(q16=(-7, 9, -6, 14), q17=(-3.2, 3.2, 4, 30), q18=(-6, 8, -6, 7), q19=(-3, 4.5, -3.4, 4))[SHOT]; NT = dict(q17=11000, q19=4600).get(SHOT, 3600)
    for i in range(NT): o = bpy.data.objects.new('tf', TM[i % 3]); COL.objects.link(o); o.location = (rnd.uniform(*span[:2]), rnd.uniform(*span[2:]), .015) if SHOT != 'q17' else (rnd.gauss(0, 6.5), 3 + 38 * rnd.random() ** 1.5, .015); o.rotation_euler = (0, 0, rnd.uniform(0, 6.3)); s = rnd.uniform(.5, 1.15) * (.8 if SHOT == 'q19' else 1.); o.scale = (s, s, s)
    bark = paint('bark', (.13, .085, .05), (.05, .03, .02), rough=.9, wear=.4, er=.02); lf = [cloth(f'lf{i}', c, None, 60, trans=.25, big=1.2) for i, c in enumerate(((.035, .13, .016), (.055, .17, .02), (.10, .19, .03)))]; TS = []
    for v_ in range(3):
        with grp('tree') as T_:
            cyl(.22, 3.2, (0, 0, 1.6), bark, r2=.14, seg=12)
            for j in range(7): a = j * 2.4; w_ = ball(rnd.uniform(1.3, 1.9), (1.25 * math.cos(a) * (j > 0), 1.25 * math.sin(a) * (j > 0), 3.9 + .28 * j * (j % 3 > 0)), lf[(j + v_) % 3], sc_=(1, 1, .82), seg=28); wrinkle(w_, 1.1, .55, 4, lv=1, seed=j + v_ * 9)
        TS.append(T_)
    def tree(v_, p, s, yaw):
        e = bpy.data.objects.new('tr', None); COL.objects.link(e); e.location = p; e.scale = (s,) * 3; e.rotation_euler = (0, 0, yaw)
        for c in TS[v_].children: q = c.copy(); COL.objects.link(q); q.parent = e
    for i in range(64): u = rnd.uniform(-1, 1); far = rnd.uniform(48, 120); tree(i % 3, (u * 95, far + (0 if SHOT != 'q17' else 45), 0), rnd.uniform(.9, 1.8), rnd.uniform(0, 6))
    for T_ in TS: [setattr(c, 'hide_render', True) for c in T_.children]
    hm = N('hills'); e_ = hm.n('ShaderNodeEmission'); e_.inputs[0].default_value = (.42, .56, .74, 1); e_.inputs[1].default_value = 1.3; hm.surf(e_.outputs[0]); grid(lambda u, v: ((u - .5) * 9000, 3600, v * (110 + 190 * abs(mnoise.noise(V((u * 9, 2, 0)))) + 60 * abs(mnoise.noise(V((u * 31, 5, 0)))))), 160, 1, hm.m)
if SHOT == 'q16':
    rod((0, 0, 0), (0, 0, 4.9), .045, paint('pole', (.80, .80, .76), (.2, .1, .05), wear=.7, er=.01)); torus(.30, .014, (.06, 0, 4.62), steel, (0, pi / 2, 0), su=40, sv=10); [rod((.0, 0, 4.62 + s * .29), (.06, 0, 4.62 + s * .29), .012, steel) for s in (-1, 1)]
    wm = N('sock'); uv = wm.n('ShaderNodeSeparateXYZ'); wm.set(uv.inputs[0], wm.co('UV')); st = wm.f('GREATER_THAN', wm.f('FRACT', wm.f('MULTIPLY', uv.outputs[1], 2.5)), .5); kk = wm.mix(st, (.93, .26, .015), (.86, .85, .80)); kk = wm.mix(wm.rng(wm.noise(4, 6), .4, .75, 0, .35), kk, (.35, .25, .15)); x_ = wm.bsdf(kk, .8, 0., wm.bump(wm.noise(9, 4), .5, .02)); tl = wm.n('ShaderNodeBsdfTranslucent'); wm.set(tl.inputs[0], kk); wm.surf(wm.mixs(.4, x_.outputs[0], tl.outputs[0]))
    def sock(u, v, t=0.): a = u * 2 * pi; r = (.30 - .13 * v) * (1 + .05 * math.sin(v * 20 + t * 15 + a * 2)); bend = .16 * v * v; return (.06 + 2.5 * v, r * math.cos(a) + .16 * v * math.sin(v * 5 - t * 8), 4.62 + r * math.sin(a) - 2.5 * bend + .10 * v * math.sin(v * 6 - t * 9.5))
    so_ = grid(lambda u, v: sock(u, v), 40, 48, wm.m, hi=1); LV.append(lambda t: (so_.data.vertices.foreach_set('co', np.array([sock(i / 40, j / 48, t) for j in range(49) for i in range(41)], 'f4').ravel()), so_.data.update()))
    J = empty(None); m = Man(J, False); rm = Ram(J, 3.3, 0, (.17, .0, .34), .007); CAM = cam((0, 0, 0), (0, 1, 0), 60); dyn.append(CAM); mu = cue('Muh usi'); ex = -.7
    def tick(t): m.pose((158, 158), (22, 22), (12, 12), ((8, 5), (8, 5)), (14, 14), -10); m.root.rotation_euler = (rad(-4), 0, 0); yv = rad(-60 + 150 * seg(t, mu - .55, mu + .55)); J.matrix_basis = TR(4.9 - .95 * t, 8.0, 3.05 - .42 * t) @ RZ_(yv) @ RY(rad(-10 * math.sin(pi * seg(t, mu - .55, mu + .55)))); q = ease((t - .5) / max(1, LEN - .5)); CAM.matrix_basis = look((-.6, -7.2, 1.55), (1.35 + .2 * q, 0, 2.55 + .15 * q), 1.5 * wob(t, .2))
    LV.append(lambda t: rm.set(1, .12, .12 + .3 * math.sin(pi * seg(t, mu - .55, mu + .55)), t))
if SHOT == 'q18':
    J = empty(None); m = Man(J, True); rm = Ram(J, 3.1, 0, (.17, .0, .34), .006); CAM = cam((0, 0, 0), (0, 1, 0), 60); dyn.append(CAM); ex = -.7; fl = lambda t: ease((t + .10) / .75)
    def tick(t): d = fl(t); a = 160 - 118 * d; m.pose((a, a), (20 - 8 * d, 20 - 8 * d), (14, 14), ((20 * d + 6, 2), (20 * d + 6, 2)), (24, 24), -8); x = -2.6 + 4.6 * t - 1.05 * t * t; J.matrix_basis = TR(x, 0, 1.36 + 1.5 * (1 - ease((t + .1) / 1.1))) @ RZ_(rad(-90)) @ RX(rad(10 * d)); CAM.matrix_basis = look((x * .55 + 1.2, -7.4, 1.35), (x * .8 - .25, 0, 2.60), 1.5 * wob(t, .3))
    LV.append(lambda t: rm.set(1, fl(t), fl(t), t))
if SHOT == 'q19':
    m = Man(None, True); K2 = empty(None); rm = Ram(K2, 3.1, 0, ropes=False); CAM = cam((0, 0, 0), (0, 1, 0), 50); dyn.append(CAM); ex = -.7; tc = max(.45, cue('ghutne') - .22); tr = cue('aur ludhak') + .02; tk = cue('Khade')
    def tick(t):
        dn = min(1, t / tc); c = seg(t, tc, tc + .42); r = seg(t, tr, tr + .55); r2 = seg(t, tr + .32, tr + 1.0); up = math.sin(pi * seg(t, tk + .05, tk + 1.1)); x = -1.35 + 1.25 * min(t, tr) + .75 * (1 - math.exp(-1.6 * max(0, t - tr))); z = 1.21 + .95 * (1 - dn) ** 1.2 - .40 * c * (1 - r) - (1.21 - .23) * r + .10 * math.sin(pi * r2) * 0
        z = (1.21 + .95 * (1 - dn) ** 1.2 - .40 * c) * (1 - r) + .24 * r; m.root.matrix_basis = TR(x, 0, z) @ RY(rad(88 * r)) @ RZ_(rad(180 - 88 * r2 + 0)); a = 62 * (1 - .4 * r) + 40 * c * (1 - r); m.pose((62 - 22 * c + 20 * r2, 62 - 22 * c + 20 * r2), (70 + 30 * c - 60 * r2, 70 + 30 * c - 60 * r2), (30, 30), ((8 + 52 * c - 12 * r2 + 14 * up, 0), (8 + 52 * c - 26 * r2, 0)), (14 + 84 * c - 30 * r2, 14 + 84 * c - 45 * r2), -10 * c + 26 * up, 0)
        s_ = seg(t, tc, tc + 1.6); K2.matrix_basis = TR(x * .3 + 1.0, 4.6 + 1.2 * s_, .15 - 2.40 * s_) @ RZ_(rad(150)) @ RX(rad(-24 * s_)); CAM.matrix_basis = look((.15 + .25 * x, -4.4 + .5 * r, 1.30), (.10 + .75 * x - .16 * r, 0, .98 - .42 * r), 1.2 * wob(t, .3))
    LV.append(lambda t: rm.set(max(.42, 1 - .58 * seg(t, tc, tc + 1.6)), .3, .1, t))
if SHOT in ('q15', 'q17'):  # the steering line always runs from the ring to the handle
    tick0 = tick
    def tick(t):
        tick0(t)
        for o, g, tp, rg in LN: a = tp + g.location; d = rg - a; o.matrix_basis = Matrix.LocRotScale((a + rg) / 2, d.to_track_quat('Z', 'Y'), V((1, 1, d.length / (rg - tp).length)))
if SHOT == 'q11': [setattr(o, 'hide_render', True) for o in HR_.children_recursive]  # already pulled and thrown away
sun.data.energy = 9.5 if not GROUND else 6.5
def live(t): [f(t) for f in LV]
dyn = list(dict.fromkeys(dyn))
if os.environ.get('DRY'):
    [(tick(LEN * q), live(LEN * q)) for q in (0, .3, .6, .99)]; print('DRYOK', SHOT, len(bpy.data.objects), flush=True); os._exit(0)
film(SHOT, dyn, tick, float(os.environ.get('EXPO', ex)), live)
