# hill road that never stops: exec'd after kit3d. Road frame = bus frame at y=0. x right, y forward. Everything hangs on empty W0
RZ = -.95; GR = globals().get('GR_', .07); AMP, LEN = 14., 28.; YR = 88.  # road height under the cab floor, slope down, bends, y where the escape ramp starts
FIELD = globals().get('FIELD', False); YLO, YHI = globals().get('YR_', (-60, 330)); random.seed(5)
xc = lambda y: 1.9 - AMP * (1 - math.cos(y / LEN)); dxc = lambda y: -AMP / LEN * math.sin(y / LEN); kk = lambda y: 1 / math.sqrt(1 + dxc(y) ** 2)
fb = lambda p, o=5: sum(mnoise.noise(V(p) * 2 ** i) / 2 ** i for i in range(o))
XR0 = xc(YR) - 1.9
def ramp(y): u = max(0., y - YR); a = max(0., u - 6); b = min(a, 14.); return XR0 - .10 * u, -GR * min(y, YR + 6) + (-GR * b + (GR + .13) * b * b / 28) + .13 * max(0., a - 14)  # centre x, height
def terr(x, y):
    if FIELD: return RZ + .10 * fb((x * .10, y * .10, 0)) + .03 * fb((x * .9, y * .9, 4))
    s = (x - xc(y)) * kk(y); n_ = fb((x * .12, y * .12, 0)); z = RZ - GR * y
    if s < -3.7: q = -3.7 - s; h = z + min(q, .5) * -.3 + max(0, q - .5) * (1.15 + .35 * n_) + max(0, min(1, q)) * n_ * .9
    elif s > 4.3: q = s - 4.3; h = z - q * (.9 + .25 * n_) + min(1, q) * n_ * .8
    else: return z + .02 * fb((x * .5, y * .5, 2)) - abs(s) * .012
    if y > YR - 6 and s < -3.4:
        rx, rz = ramp(y); d = abs(x - rx) - 2.7; fade = min(1., max(0., (190 - y) / 14)); w = (1 - ease(d / 5.5)) * ease((y - YR + 6) / 7) * fade; g = RZ + rz + (.05 * fb((x * 1.6, y * 1.6, 3)) if d < .4 else .10 * n_); h = h + (g - h) * w
        if s > -5.2: h = z + (h - z) * ease((-3.4 - s) / 1.8)
    return h
HAZ = (.60, .72, .86)
def far(b, k, d0, d1, mx=.94, st=2.4, nrm=None): cd = b.n('ShaderNodeCameraData'); hz = b.f('MULTIPLY', b.f('POWER', b.rng(cd.outputs['View Distance'], d0, d1), .7), mx); em = b.n('ShaderNodeEmission'); b.set(em.inputs[0], HAZ); em.inputs[1].default_value = st; df = b.n('ShaderNodeBsdfDiffuse'); b.set(df.inputs[0], k); nrm is not None and b.set(df.inputs[2], nrm); b.surf(b.mixs(hz, df.outputs[0], em.outputs[0]))
with grp('W0') as W0:
    b = N('terr'); at = b.n('ShaderNodeAttribute', attribute_name='s'); s_ = at.outputs['Fac']; ag = b.n('ShaderNodeAttribute', attribute_name='g').outputs['Fac']; big = b.noise(.25, 7, .65); fine = b.noise(6, 6, .7); soil = b.mix(b.rng(fine, .35, .7), (.20, .125, .065), (.36, .25, .15)); grass = b.mix(b.rng(fine, .3, .7), (.040, .105, .014), (.14, .21, .035)); rock = b.mix(b.rng(b.noise(2.2, 8, .72), .38, .62), (.075, .062, .050), (.30, .25, .19)); soil = b.mix(b.rng(b.noise(.5, 6, .7), .44, .56), soil, rock)
    land = b.mix(b.rng(big, .40, .54) if FIELD else b.rng(big, .45, .58), soil, grass)
    asp = b.mix(b.rng(fine, .3, .75), (.055, .054, .053), (.13, .125, .118)); asp = b.mix(b.rng(b.noise(.6, 5, .6), .52, .6, 0, .7), asp, (.035, .035, .036)); asp = b.mix(b.f('MULTIPLY', b.rng(b.f('ABSOLUTE', s_), 2.7, 3.5), b.rng(fine, .2, .6, .5, 1)), asp, (.34, .25, .16)); ln = b.f('MULTIPLY', b.rng(b.f('ABSOLUTE', s_), .055, .07, 1, 0), b.rng(b.noise(3, 6, .7), .42, .55)); asp = b.mix(ln, asp, (.62, .60, .55))
    vo_ = b.n('ShaderNodeTexVoronoi'); b.set(vo_.inputs['Vector'], b.co()); vo_.inputs['Scale'].default_value = 14.; gv = b.mix(b.rng(vo_.outputs['Color'], .1, .9), (.24, .20, .15), (.62, .56, .46)); gv = b.mix(b.rng(vo_.outputs['Distance'], .25, .75), gv, (.10, .08, .06))
    k = land if FIELD else b.mix(ag, b.mix(b.rng(b.f('ABSOLUTE', s_), 3.5, 3.9), asp, land), gv); far(b, k, 120, 3000, nrm=b.bump(b.f('ADD', b.f('ADD', b.noise(1.3, 9, .72), b.f('MULTIPLY', b.noise(14, 6, .7), .10)), b.f('MULTIPLY', b.f('MULTIPLY', b.f('SUBTRACT', 1., vo_.outputs['Distance']), .12), ag)), .9, .5))
    if FIELD: xs = np.concatenate([np.arange(-120, -12, 3.), np.arange(-12, 12, .3), np.arange(12, 121, 3.)]); ys = np.concatenate([np.arange(-20, 30, .35), np.arange(30, 220, 2.5)])
    else: xs = np.concatenate([np.arange(-60, -30, 1.2), np.arange(-30, -8, .5), np.arange(-8, 9, .22), np.arange(9, 90, 1.5)]); ys = np.arange(YLO, YHI, .45)
    vs, sv, gg = [], [], []
    for y in ys:
        k = kk(y)
        for x in xs:
            X = x if FIELD else x / k + xc(y); vs.append((X, y, terr(X, y))); s = (X - xc(y)) * k; sv.append(s); gg.append(0. if FIELD or y < YR - 2 or y > 178 or s > -3.55 else 1. - ease((abs(X - ramp(y)[0]) - 2.4) / .5))
    nx = len(xs); me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(len(ys) - 1) for i in range(nx - 1)])
    for nm, d_ in (('s', sv), ('g', gg)): a_ = me.attributes.new(nm, 'FLOAT', 'POINT'); a_.data.foreach_set('value', np.array(d_, 'f4'))
    TERR = obj('terr', me, b.m)
    b = N('mnt'); far(b, b.mix(b.rng(b.noise(.004, 7, .65), .40, .60), (.050, .095, .028), (.21, .17, .10)), 150, 5200)
    def mnt(u, v): x = -4200 + 8400 * u; y = 380 + 6000 * v ** 1.6; r = 1 - abs(fb((x / 900, y / 900, 7), 7)); r2 = fb((x / 260, y / 260, 3), 5); return (x, y, -350 + r * (260 + 640 * v) + r2 * 70 - 260 * math.exp(-(x / 700 - .25) ** 2) * (1 - v))
    grid(mnt, 200, 130, b.m)
    MB = grid(lambda u, v: (lambda p: (p[0], -p[1], p[2] + 60))(mnt(u, v)), 160, 100, b.m) if globals().get('BACK') else None
    yb = [paint('py', (.70, .46, .02), (.25, .22, .18), wear=.7, dirt=.8, er=.02), paint('pk', (.03, .03, .03), (.25, .22, .18), wear=.7, er=.02)]
    BK = [box((.34, .85, .62), (0, 0, -900), m_, bev=.05, seg=3) for m_ in yb]
    y = YLO + 1.
    while y < YHI - 60 and not FIELD: o = bpy.data.objects.new('bk', BK[int(y / 1.5) % 2].data); COL.objects.link(o); m_ = o.modifiers.new('b', 'BEVEL'); m_.width = .05; m_.segments = 3; o.location = (xc(y) + 3.95 / kk(y), y, RZ - GR * y + .24); o.rotation_euler = (random.uniform(-.04, .04), random.uniform(-.05, .05), math.atan(-dxc(y)) + random.uniform(-.05, .05)); y += 1.5 * kk(y)
    tr = N('pine'); far(tr, tr.mix(tr.noise(1.5), (.022, .066, .018), (.070, .145, .034)), 60, 2500); trunk = plain('trunk', (.07, .045, .03), .9)
    def pine(seed):
        random.seed(seed); bm = bmesh.new(); H_ = 9.
        for L in range(17):
            z = 1.6 + L * .45; r = 2.5 * (1 - L / 17.6) * random.uniform(.85, 1.1)
            for j in range(22):
                a = 2 * pi * (j + random.random()) / 22; R_ = r * random.uniform(.75, 1.1); w = .20 + .13 * r; c, s = math.cos(a), math.sin(a); p = [(0, 0, z + .22), (R_ * .55 * c - w * s, R_ * .55 * s + w * c, z - .02), (R_ * c, R_ * s, z - .28), (R_ * .55 * c + w * s, R_ * .55 * s - w * c, z - .02)]; bm.faces.new([bm.verts.new(q) for q in p])
        for i in range(8): a, c_ = 2 * pi * i / 8, 2 * pi * (i + 1) / 8; bm.faces.new([bm.verts.new(q) for q in ((.16 * math.cos(a), .16 * math.sin(a), 0), (.16 * math.cos(c_), .16 * math.sin(c_), 0), (.05 * math.cos(c_), .05 * math.sin(c_), 6), (.05 * math.cos(a), .05 * math.sin(a), 6))])
        me = bm2(bm, 'pine'); me.materials.append(tr.m); return me
    P = [pine(i) for i in range(4)]; random.seed(8); cnt = 0; tries = 0
    while cnt < (260 if FIELD else 1000) and tries < 9000:
        tries += 1; y = random.uniform(60, 215) if FIELD else random.uniform(YLO, YHI - 5); x = random.uniform(-110, 110) if FIELD else random.uniform(-58, 80) + xc(y); s = 99 if FIELD else (x - xc(y)) * kk(y)
        if SHOT == 'kL' and s > 0 and 190 < y < 262: continue
        if not FIELD and (-6 < s < 7 or fb((x * .05, y * .05, 5)) < -.12 or (s < 0 and YR - 8 < y < 195 and abs(x - ramp(y)[0]) < 5.5) or s < -26): continue
        o = bpy.data.objects.new('p', P[cnt % 4]); COL.objects.link(o); o.location = (x, y, terr(x, y) - .3); q = random.uniform(.55, 1.15); o.scale = (q, q, q * random.uniform(.9, 1.2)); o.rotation_euler = (0, 0, random.uniform(0, 6.3)); cnt += 1
    if not FIELD:  # yellow board before the ramp, white posts along its mouth
        SY = YR - 9; sx = xc(SY) - 4.7; sz = RZ - GR * SY; ps = metal('post', (.6, .6, .6), .4, .3); [rod((sx + d, SY, sz - .4), (sx + d, SY, sz + 1.3), .045, ps) for d in (-.6, .6)]; box((1.96, .05, 2.0), (sx, SY + .03, sz + 2.2), ps, bev=.01); quad(1.90, 1.94, (sx, SY - .002, sz + 2.2), decal('esc', 's_escape.png', .4, .12, .25, .1), (pi / 2, 0, 0), hi=globals().get('SIGN_HI', 0))
        for i in range(20): y = YR + 5 + i * 3.4; rx, rz = ramp(y); [box((.13, .13, 1.0), (rx + s * 3.0, y, RZ + rz + .4), plain('wp', (.8, .78, .74), .6) if i % 2 else plain('rp', (.7, .04, .03), .6), bev=.02) for s in ((-1, 1) if y > YR + 14 else (-1,))]
def place(y, mode='road', lane=1.9):  # matrix of a bus standing at y. mode: road | ramp | up (climbing, other lane) | field
    if mode == 'field': return TR(0, y, 0)
    f = lambda q: V((xc(q) - lane / kk(q), q, -GR * q)) if (mode != 'ramp' or q < YR) else V((ramp(q)[0], q, ramp(q)[1]))
    if mode == 'up': f = lambda q: V((xc(q) + lane / kk(q), q, -GR * q)); d = f(y - 1.2) - f(y + 1.2)
    else: d = f(y + .6) - f(y - 4.4)
    d.normalize(); X_ = d.cross(V((0, 0, 1))).normalized(); return Matrix.Translation(f(y)) @ Matrix((X_, d, X_.cross(d))).transposed().to_4x4()
sun, sd = sky(rad(28), rad(40), 1.6, clouds=.5, cs=.8, haze=(.66, .77, .88), lit=.55); sun.data.energy = 17
