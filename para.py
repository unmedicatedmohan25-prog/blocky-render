# skydive, helmet camera. metres, z up, jumper near the origin, ground 1,100 m below. Shots: up | alti | ring
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit3d import *
SHOT = sys.argv[sys.argv.index('--') + 1]; random.seed(5); ALT = 1150.
RIG = bpy.data.objects.new('RIG', None); COL.objects.link(RIG)
skin = toy('skin', (.60, .33, .19), True); suit = cloth('suit', (.42, .018, .016), (.28, .012, .012), 700, trans=.10); blackc = cloth('blackc', (.016, .016, .018), (.028, .028, .030), 700); steel = metal('steel', (.62, .62, .61), .20, .12); blk = rubber('blk', dust=.2)
def webm(name, col, fray=.5):  # woven strap: ribs across, stitched edges, fuzzy worn borders
    b = N(name); uv = b.n('ShaderNodeSeparateXYZ'); b.set(uv.inputs[0], b.co('UV')); u, v = uv.outputs[0], uv.outputs[1]; rib = b.f('ABSOLUTE', b.f('SINE', b.f('MULTIPLY', v, 105))); wv = b.f('ABSOLUTE', b.f('SINE', b.f('MULTIPLY', u, 70))); h = b.f('ADD', rib, b.f('MULTIPLY', wv, .5)); ed = b.rng(b.f('ABSOLUTE', b.f('SUBTRACT', u, .5)), .38, .5); wn = b.f('MULTIPLY', b.f('ADD', b.f('MULTIPLY', ed, .8), .18), b.rng(b.noise(60, 6, .7), .38, .62)); k = b.mix(b.rng(h, .2, 1.2), [c * .35 for c in col], col); k = b.mix(b.f('MULTIPLY', wn, fray), k, [min(1, .22 + c) for c in col])
    st = b.f('MULTIPLY', b.rng(b.f('ABSOLUTE', b.f('SUBTRACT', b.f('ABSOLUTE', b.f('SUBTRACT', u, .5)), .34)), .012, .02, 1, 0), b.rng(b.f('SINE', b.f('MULTIPLY', v, 40)), -.2, .1)); k = b.mix(b.f('MULTIPLY', st, .8), k, (.30, .29, .26)); b.bsdf(k, .88, 0., b.bump(b.f('ADD', h, b.f('MULTIPLY', b.noise(900, 3), .8)), .6, .0007), Sheen_Weight=.3); return b.m
strap = webm('strap', (.030, .030, .034)); strapG = webm('strapG', (.12, .125, .13)); redweb = webm('redweb', (.62, .03, .03), .3)
def fuzz(o_pts, w, n, mat, side=(1, 0, 0), par=None):  # loose threads on a strap edge
    for _ in range(n):
        i = random.randrange(len(o_pts) - 1); p = V(o_pts[i]).lerp(V(o_pts[i + 1]), random.random()) + V(side) * w * .5 * random.choice((-1, 1)); d = V((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))) * random.uniform(.004, .014); tube([tuple(p), tuple(p + d * .5 + V((0, 0, .002))), tuple(p + d)], .00022, mat, par, res=4)
# --- ground from the air, sky, sun
b = N('ground'); g = b.n('ShaderNodeNewGeometry'); mp = b.map(g.outputs['Position'], (1 / 3000,) * 3, (0, 0, .5), (.35, .62, 0)); t = b.img('ground.jpg', mp, extension='REPEAT', interpolation='Cubic'); mp2 = b.map(g.outputs['Position'], (1 / 7400,) * 3, (0, 0, 1.9)); t2 = b.img('ground.jpg', mp2, extension='REPEAT'); k = b.mix(b.rng(b.noise(1 / 2600, 4, .6, v=g.outputs['Position']), .52, .56), t.outputs[0], t2.outputs[0]); k = b.mix(b.rng(b.noise(1 / 1500, 5, .6, v=g.outputs['Position']), .35, .7, 0, .5), k, (.10, .15, .055), 'MULTIPLY' if False else 'MIX')
cd = b.n('ShaderNodeCameraData'); hz = b.f('MULTIPLY', b.f('SUBTRACT', 1., b.f('EXPONENT', b.f('MULTIPLY', cd.outputs['View Distance'], -1 / 15000.))), .97); df = b.n('ShaderNodeBsdfDiffuse'); b.set(df.inputs[0], b.mix(1., k, (.80, .80, .80), 'MULTIPLY')); em = b.n('ShaderNodeEmission'); em.inputs[0].default_value = (.56, .69, .86, 1); em.inputs[1].default_value = 1.75; b.surf(b.mixs(hz, df.outputs[0], em.outputs[0])); quad(240000, 240000, (0, 0, -ALT), b.m)
sun, sd = sky((rad(12) if SHOT != 'up' else rad(1)), rad(57), 1.55, clouds=.75, cs=.7, haze=(.60, .73, .89), lit=.9); sun.data.energy = 9.5

def canopy():
    """square parachute that opened wrong: cloth pinned where the lines are sewn, pulled into a bad shape, blown by the wind, then frozen"""
    nu, nv, Wd, Ch = 112, 44, 5.6, 2.3; rows = [1, 15, 29, 43]; cols = [i * 14 for i in range(9)]; bm = bmesh.new(); vv = [[bm.verts.new(((i / nu - .5) * 2.3, (j / nv - .5) * 1.5, 0)) for i in range(nu + 1)] for j in range(nv + 1)]; bm.faces.ensure_lookup_table()
    me = bpy.data.meshes.new('canopy'); fs = [(vv[j][i], vv[j][i + 1], vv[j + 1][i + 1], vv[j + 1][i]) for j in range(nv) for i in range(nu)]; [bm.faces.new(f) for f in fs]; bm.to_mesh(me); bm.free(); uv = me.uv_layers.new(); idx = np.zeros(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', idx); uv.data.foreach_set('uv', np.stack([(idx % (nu + 1)) / nu, (idx // (nu + 1)) / nv], 1).astype('f4').ravel())
    r = np.random.RandomState(11); co0 = np.array([((i / nu - .5) * Wd * .8, (j / nv - .5) * Ch * .9, .25 * math.sin(i * .9) * math.sin(j * .8) * .3) for j in range(nv + 1) for i in range(nu + 1)], 'f4'); me.vertices.foreach_set('co', co0.ravel()); tgt = co0.copy(); pins = {}
    for a, j in enumerate(rows):
        for c_, i in enumerate(cols):
            u = c_ / 8 - .5; vq = a / 3 - .5; x = 2.55 * u + .10 * r.randn(); y = 1.35 * vq * (1 - .35 * abs(u)) + .10 * r.randn(); z = -.95 * u * u * 2 + .10 * r.randn()
            if c_ >= 6: x = .62 + (c_ - 6) * .10 + .06 * r.randn(); z += -.42 - .20 * (c_ - 6); y = y * .45 - .1
            if c_ == 2 and a < 2: z -= .38
            pins[(c_, a)] = j * (nu + 1) + i; tgt[j * (nu + 1) + i] = (x, y, z)
    o = obj('canopy', me, None); vg = o.vertex_groups.new(name='pin'); vg.add(list(pins.values()), 1., 'ADD'); o.shape_key_add(name='b'); sk = o.shape_key_add(name='t'); sk.data.foreach_set('co', tgt.ravel()); sk.value = 0; sk.keyframe_insert('value', frame=1); sk.value = 1; sk.keyframe_insert('value', frame=22)
    m = o.modifiers.new('cl', 'CLOTH'); q = m.settings; q.quality = 6; q.mass = .06; q.air_damping = .8; q.tension_stiffness = q.compression_stiffness = 14; q.shear_stiffness = 4; q.bending_stiffness = .012; q.vertex_group_mass = 'pin'; m.collision_settings.use_collision = False; m.collision_settings.use_self_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = 46; q.effector_weights.gravity = 0
    bpy.ops.object.effector_add(type='WIND', location=(0, 0, -3)); w = bpy.context.object; w.field.strength = 260; w.field.noise = 1.5; w.field.seed = 3; w.hide_render = True
    for f in range(1, 44): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg).to_mesh(); co = np.zeros(len(ev.vertices) * 3, 'f4'); ev.vertices.foreach_get('co', co); co = co.reshape(-1, 3).copy(); print('canopy span', co.min(0), co.max(0)); uvd = np.zeros(len(me.loops) * 2, 'f4'); me.uv_layers[0].data.foreach_get('uv', uvd)
    m2 = bpy.data.meshes.new('canopy2'); m2.from_pydata([tuple(p) for p in co], [], [tuple(p.vertices) for p in me.polygons]); m2.uv_layers.new().data.foreach_set('uv', uvd); bpy.data.objects.remove(o); bpy.data.objects.remove(w); sc.frame_set(1); return m2, {k_: V(co[v_]) for k_, v_ in pins.items()}

def nylon():  # thin ripstop: light comes through, darker where two layers are sewn
    b = N('nylon'); uv = b.n('ShaderNodeSeparateXYZ'); b.set(uv.inputs[0], b.co('UV')); u, v = uv.outputs[0], uv.outputs[1]; cell = b.f('FLOOR', b.f('MULTIPLY', u, 8)); red, wht, nav = (.72, .022, .018), (.92, .50, .02), (.02, .045, .22); k = b.mix(b.f('MULTIPLY', b.f('COMPARE', b.f('PINGPONG', cell, 4), 2.), 1.), red, wht); k = b.mix(b.f('LESS_THAN', b.f('PINGPONG', cell, 4), .5), k, nav); k = b.mix(b.f('GREATER_THAN', u, .875), k, nav)
    fu = b.f('FRACT', b.f('MULTIPLY', u, 8)); seam = b.rng(b.f('ABSOLUTE', b.f('SUBTRACT', fu, .5)), .475, .485); seam = b.f('MAXIMUM', seam, b.rng(b.f('ABSOLUTE', b.f('SUBTRACT', v, .5)), .488, .492)); g1 = b.f('MAXIMUM', b.rng(b.f('ABSOLUTE', b.f('SUBTRACT', b.f('FRACT', b.f('MULTIPLY', u, 560)), .5)), .40, .46), b.rng(b.f('ABSOLUTE', b.f('SUBTRACT', b.f('FRACT', b.f('MULTIPLY', v, 230)), .5)), .40, .46)); dirt = b.rng(b.noise(3, 6, .65), .4, .75, 0, .35); k = b.mix(dirt, k, (.30, .24, .17), 'MULTIPLY')
    kd = b.mix(seam, k, b.mix(1., k, (.35, .35, .35), 'MULTIPLY')); n_ = b.bump(b.f('ADD', b.noise(28, 5, .6), b.f('MULTIPLY', g1, .10)), .35, .010); x = b.bsdf(kd, .50, 0., n_, Sheen_Weight=.2); tl = b.n('ShaderNodeBsdfTranslucent'); b.set(tl.inputs[0], b.mix(b.f('MULTIPLY', g1, .25), kd, b.mix(1., kd, (.5, .5, .5), 'MULTIPLY'))); b.set(tl.inputs[1], n_); b.surf(b.mixs(b.f('SUBTRACT', .58, b.f('MULTIPLY', seam, .3)), x.outputs[0], tl.outputs[0])); return b.m
def altimeter(p, q, hi=1, val=3.6, s=1.):
    A = bpy.data.objects.new('ALT', None); COL.objects.link(A); A.location = p; A.rotation_euler = q; A.scale = (s,) * 3; A.parent = RIG; case = paint('case', (.022, .022, .024), (.42, .41, .39), rough=.35, wear=.9, dirt=.4, er=.004, dust=.3)
    cyl(.036, .017, (0, 0, .006), case, bev=.004, par=A, hi=hi); torus(.0345, .0036, (0, 0, .0155), case, par=A, hi=hi); quad(.064, .064, (0, 0, .0148), decal('dial', 'alti.png', .55, 0, .12), par=A, hi=hi)
    a = rad(90 - 30 * val); nd = plain('nd', (.02, .02, .02), .35); d = V((math.cos(a), math.sin(a), 0)); sheetn = bmesh.new(); s_ = V((-d.y, d.x, 0)); sheetn.faces.new([sheetn.verts.new(q_) for q_ in (d * .027, d * .004 + s_ * .0022, -d * .008 + s_ * .0014, -d * .008 - s_ * .0014, d * .004 - s_ * .0022)]); o = obj('nd', bm2(sheetn, 'nd'), nd, (0, 0, .0162), par=A, hi=hi, smooth=False); o.modifiers.new('s', 'SOLIDIFY').thickness = .0006; cyl(.0032, .002, (0, 0, .0166), steel, par=A, hi=hi, bev=.0004)
    lens = glass('lens', .10, scratch=.55); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=.09); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < .0835], context='VERTS'); obj('lens', bm2(bm, 'lens'), lens, (0, 0, -.0655), par=A, hi=hi); cyl(.0045, .010, (.040, 0, .006), case, (0, pi / 2, 0), par=A, hi=hi); return A

if SHOT == 'up':
    me, pins = canopy(); C0 = V((.02, 1.05, 2.55)); R0 = Euler((rad(-26), rad(9), rad(12))).to_matrix(); TOP = V((0, .30, .98)); BOT = V((0, .235, .43))
    cn = obj('canopy', me, nylon(), C0, R0.to_euler(), RIG, hi=1); m = cn.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.render_levels = 2; ln = plain('line', (.42, .41, .38), .7); tie = webm('tie', (.5, .5, .48), .4)
    ks = list(pins.items()); random.shuffle(ks)
    for i, ((c_, a), p) in enumerate(ks):  # each line: canopy -> fan -> twisted bundle
        q = C0 + R0 @ p; side = 0 if c_ < 4 else pi; ph = side + random.uniform(-1.3, 1.3); pts = [tuple(q)]; sagv = V((random.uniform(-.05, .05), random.uniform(-.05, .05), 0)); pts.append(tuple(q.lerp(TOP, .5) + sagv))
        for n_ in range(41): t_ = n_ / 40; rr = .006 + .030 * (1 - t_) ** 3 + .010 * t_ ** 6 + .0035 * ((i * 7) % 5) / 5; an = ph + (1 - t_) * 2 * pi * 2.6; pts.append(tuple(TOP.lerp(BOT, t_) + V((rr * math.cos(an), rr * math.sin(an), 0))))
        tube(pts, .00085, ln, RIG, res=5, hi=0)
    for s in (-1, 1):  # risers, twisted once round each other, metal links on top
        for f in (0, 1):
            pts = [(s * .145, -.06 + f * .02, -.30), (s * .13, .05 + f * .03, -.05), (s * .075, .19 + f * .02, .16), (s * .045, .225 + f * .012, .28), (s * (.02 if f else -.016), .235 + (.02 if s > 0 else -.02), .40)]; web(pts, .026, .0032, strap if f == 0 else strapG, (1, .2, 0), RIG, twist=lambda t, s=s: s * 2.2 * max(0, t - .55) / .45); fuzz(pts, .026, 45, blackc, par=RIG)
            p = V(pts[-1]); torus(.010, .0022, p + V((0, 0, .012)), steel, (pi / 2, 0, f * .8 + s), par=RIG, su=40, sv=10)
        web([(s * .058, .205, .235), (s * .085, .17, .20), (s * .105, .16, .13), (s * .085, .17, .08)], .022, .003, webm(f'tog{s}', (.80, .44, .02), .5), (0, 1, 0), RIG)
        grip((s * .068, .205, .190), (s * -.25, .25, 1), (s * .75, -.75, .1), (s * .36, -.02, -.24), skin, suit, blackc, .013, s > 0, RIG, .088, .022, 3 + s)
    c_ = V((-.158, .120, .060)); n_ = (V((0, -.07, .10)) - c_).normalized(); altimeter(tuple(c_ + n_ * .050), (n_.to_track_quat('Z', 'Y').to_matrix() @ Matrix.Rotation(rad(-25), 3, 'Z')).to_euler(), hi=0, val=3.6, s=.95); web([tuple(c_ + n_ * .044 + V((-.045, -.01, .035))), tuple(c_ + n_ * .050), tuple(c_ + n_ * .044 + V((.045, .01, -.035)))], .026, .003, strap, (.5, .4, .75), RIG); CAM = cam((0, -.07, .10), (.02, .75, .60), 142, fish=1, par=RIG, roll=11)
    RIG.rotation_euler = (rad(-13), rad(21), 0); spin = 1.7; ex = -.75
elif SHOT == 'alti':
    w0 = V((.030, .30, -.150)); arm((.30, .03, -.40), w0 + V((.050, -.055, -.055)), w0 + V((-.012, .016, .018)), skin, suit, blackc, .086, RIG, flap=.024, seed=9); grip(tuple(w0 + V((-.085, .105, .110))), (.60, .55, -.05), tuple(-w0), tuple(w0 + V((.06, -.07, -.07))), skin, suit, blackc, .007, False, RIG, .080, 0)
    n_ = (V((0, 0, 0)) - w0).normalized(); dr = V((-.095, .11, .115)).normalized(); xax = (dr - n_ * dr.dot(n_)).normalized(); zax = n_; yax = zax.cross(xax); M = Matrix((xax, yax, zax)).transposed() @ Matrix.Rotation(rad(-62), 3, 'Z'); altimeter(tuple(w0 + n_ * .046 + dr * -.012), M.to_euler(), 1, 4.1, 1.15)
    for k_ in (-1, 1): web([tuple(w0 + yax * .050 * k_ + n_ * -.03 + xax * -.010), tuple(w0 + yax * .049 * k_ + n_ * .018 + xax * -.010), tuple(w0 + yax * .030 * k_ + n_ * .047 + xax * -.010)], .030, .003, strap, tuple(xax), RIG)
    for s in (-1, 1): pts = [(s * .115, .02, -.42), (s * .125, .05, -.20), (s * .15, .045, -.02), (s * .13, .02, .30)]; web(pts, .043, .004, strap, (1, 0, 0), RIG); fuzz(pts, .043, 30, blackc, par=RIG)
    grip((-.150, .33, -.27), (1, .25, .1), (-.1, -.55, .85), (-.36, .04, -.42), skin, suit, blackc, .008, False, RIG, .084, .018, 4)
    CAM = cam((0, -.02, .03), (.03, .75, -.20), 122, fish=1, par=RIG); RIG.rotation_euler = (rad(-8), rad(-14), 0); spin = 1.6; ex = -.75
else:
    # the three-ring release on the shoulder: every ring holds the next, smaller one. One soft loop and a yellow cable hold them all
    big = metal('ring1', (.66, .65, .62), .17, .10); D = -.004; HB = [(0, .006, -.16), (0, .004, -.08), (0, .002, -.030)]; web(HB, .043, .0045, strap, (1, 0, 0)); web([(0, -.010, -.115), (0, -.0105, -.07), (0, -.008, -.028), (0, .003, -.0215)], .043, .0042, strap, (1, 0, 0)); fuzz(HB, .043, 60, blackc)
    web([(0, .012, -.03), (0, .011, .04), (0, .010, .12), (0, .012, .26)], .030, .0045, strap, (1, 0, 0)); fuzz([(0, .012, -.03), (0, .010, .12), (0, .012, .2)], .030, 60, blackc)
    torus(.0225, .0032, (0, -.002, 0), big, (rad(84), 0, 0), hi=1); torus(.0145, .0025, (0, -.0075, .0265), big, (rad(75), 0, 0), hi=1); torus(.0085, .0019, (0, -.0115, .0445), big, (rad(73), 0, 0), hi=1)
    web([(0, .010, .002), (0, .004, .0085), (0, -.002, .0125), (0, .002, .016), (0, .0105, .020)], .017, .0022, strapG, (1, 0, 0)); web([(0, .009, .026), (0, -.001, .0312), (0, -.0072, .0362), (0, -.001, .0385), (0, .009, .042)], .010, .0018, strapG, (1, 0, 0))
    lp = plain('loop', (.80, .78, .70), .8); tube([(-.0022, .012, .0585), (-.0022, -.004, .0580), (-.0020, -.0140, .0535), (-.0012, -.0135, .0495), (.0012, -.0135, .0495), (.0020, -.0140, .0535), (.0022, -.004, .0580), (.0022, .012, .0585)], .0011, lp); torus(.0058, .0016, (0, .0062, .0590), steel, (pi / 2, 0, 0)); torus(.0052, .0012, (0, -.0055, .0590), steel, (pi / 2, 0, 0))
    yc = N('yel'); yc.bsdf(yc.mix(yc.rng(yc.noise(300, 4), .45, .75, 0, .5), (.88, .60, .015), (.35, .25, .06)), .32, Coat_Weight=.3); tube([(-.030, .0005, .064), (-.010, -.0068, .0610), (.0, -.0078, .0600), (.012, -.0072, .0612), (.034, -.006, .078), (.050, -.002, .115), (.056, .004, .17)], .0014, yc.m, hi=2)
    cf = []; [cf.append((.050 + .006 * k_ / 260, -.002 + .006 * k_ / 260 , .113 + .11 * k_ / 260)) for k_ in range(260)]; P_ = [tuple(V(p) + V((.0045 * math.cos(k_ * .9), .0045 * math.sin(k_ * .9), 0))) for k_, p in enumerate(cf)]; tube(P_, .0012, steel, res=4)
    for z in (-.055, -.06, -.095, -.10): [box((.0032, .0007, .0009), (x, -.0131 if z > -.09 else -.0125, z), lp, bev=.0002) for x in np.arange(-.018, .019, .0045)]
    box((.34, .10, .5), (.0, .085, -.05), blackc, bev=.04, sub=20); wrinkle(bpy.data.objects[-1], .022, .06, 4, lv=2, seed=6) if False else None; pad = [o for o in bpy.data.objects if o.name.startswith('box')][-1]; wrinkle(pad, .016, .05, 4, lv=1, seed=6); box((.10, .05, .4), (-.105, .03, -.08), suit, bev=.02, sub=16); wrinkle([o for o in bpy.data.objects if o.name.startswith('box')][-1], .014, .045, 4, lv=1, seed=2)
    CAM = cam((.045, -.150, .050), (.002, 0, .004), 50, 5.6, .149, par=None, roll=4); RIG.rotation_euler = (0, 0, 0); spin = 0; ex = -.9; so = sun; light('AREA', (-.3, -.4, .2), (0, 0, 0), .8, .3, (.8, .9, 1))
if SHOT == 'ring':  # sun comes over the wearer's front so the metal catches it
    d_ = V((-.55, -.62, .62)).normalized(); sun.rotation_euler = d_.to_track_quat('Z', 'Y').to_euler()
if spin:
    RIG.rotation_mode = 'XYZ'; e0 = RIG.rotation_euler.copy(); P2 = bpy.data.objects.new('SPIN', None); COL.objects.link(P2); RIG.parent = P2; P2.rotation_euler = (0, 0, rad(-spin)); P2.keyframe_insert('rotation_euler', frame=0); P2.rotation_euler = (0, 0, rad(spin)); P2.keyframe_insert('rotation_euler', frame=2); sc.frame_set(1)
render('para_' + SHOT, float(os.environ.get('EXPO', ex)), blur=.5 if spin else 0)
