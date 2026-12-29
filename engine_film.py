# old diesel, cut open. crank along x, cut face towards -y. Shot: brake (wheels turn the crank, pistons squeeze trapped air)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit3d import *
random.seed(2); B_, ST, PIT, RL, NC = .054, .068, .138, .225, 3
cast = paint('cast', (.075, .085, .075), (.17, .075, .03), rough=.5, wear=.6, dirt=1., er=.006, dust=.4); cut = paint('cut', (.46, .022, .018), (.40, .39, .37), rough=.36, wear=.45, dirt=.45, er=.003, dust=.15)
bore = metal('bore', (.50, .50, .49), .16, .05, .35); alu = metal('alu', (.63, .62, .60), .30, 0, .45); steel = metal('steel', (.50, .50, .49), .20, .10, .45); forged = metal('forged', (.30, .295, .285), .38, .22, .6); ring_ = metal('ring_', (.20, .20, .20), .22, 0, .5); brass = metal('brass', (.55, .38, .12), .28, 0, .3); blk = rubber('blk', dust=.5)
TOP = ST + RL + .066  # deck height over crank centre
LX = NC * PIT + .05; X = [(i - (NC - 1) / 2) * PIT for i in range(NC)]


def cutter(o, c):
    m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'; c.hide_render = True


def slab(sz, loc, name):  # cast part, painted red where it was sawn through
    o = box(sz, loc, cast, bev=0, name=name); o.data.materials.append(cut)
    for p in o.data.polygons:
        if p.normal.y < -.5: p.material_index = 1
    return o


block = slab((LX, .16, TOP - .098), (0, .08, (TOP + .098) / 2), 'block'); case_ = slab((LX, .19, .235), (0, .095, -.0195), 'case'); head = slab((LX, .15, .085), (0, .075, TOP + .0435), 'head')
for x in X:
    cutter(block, cyl(B_, 1, (x, 0, TOP), bore, bev=0, seg=96))
    for s in (-1, 1): cutter(block, box((.010, .10, .125), (x + s * (B_ + .0085), 0, TOP - .085), cast, bev=0))
cutter(case_, box((LX - .04, .32, .20), (0, 0, -.015), cast, bev=0)); cutter(block, box((LX - .04, .26, .05), (0, 0, .11), cast, bev=0))
for x in X:
    for s in (-1, 1):
        cutter(head, cyl(.0215, .05, (x + s * .026, 0, TOP + .020), cast, bev=0)); cutter(head, cyl(.0165, .2, (x + s * .026, .10, TOP + .044), cast, (pi / 2, 0, 0), bev=0))
box((LX, .162, .0025), (0, .079, TOP + .0005), plain('gasket', (.10, .085, .06), .6), bev=0)
crank = bpy.data.objects.new('CR', None); COL.objects.link(crank); ANG = [0, 2 * pi / 3, 4 * pi / 3]; th0 = rad(24)


def cheek(x, a):  # crank web with counterweight
    vs = [(.030 * math.cos(t), ST + .030 * math.sin(t)) for t in np.linspace(0, pi, 14)] + [(-.036, 0.)] + [(.098 * math.cos(t), .098 * math.sin(t)) for t in np.linspace(pi * 1.10, pi * 1.90, 24)] + [(.036, 0.)]
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((-.010, p, q)) for p, q in vs]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(.020, 0, 0))
    o = obj('cheek', bm2(bm, 'cheek'), forged, (x, 0, 0), (a, 0, 0), crank); m = o.modifiers.new('b', 'BEVEL'); m.width = .004; m.segments = 3; m.limit_method = 'ANGLE'; m.angle_limit = rad(40); flatn(o, 40)


for i, x in enumerate(X):
    a = ANG[i]; cyl(.030, .044, (x, -math.sin(a) * ST, math.cos(a) * ST), steel, (0, pi / 2, 0), par=crank); [cheek(x + s * .034, a) for s in (-1, 1)]
for i in range(NC + 1):
    x = (i - NC / 2) * PIT; cyl(.036, .052, (x, 0, 0), steel, (0, pi / 2, 0), par=crank); torus(.043, .008, (x, 0, 0), brass, (0, pi / 2, 0), su=60); slab((.030, .09, .10), (x, .062, 0), 'main')
cyl(.040, .10, (LX / 2 + .045, 0, 0), steel, (0, pi / 2, 0), par=crank); cyl(.165, .036, (LX / 2 + .085, 0, 0), forged, (0, pi / 2, 0), par=crank, bev=.004, seg=120)
for k in range(110): a = 2 * pi * k / 110; box((.018, .0055, .010), (LX / 2 + .085, .168 * math.cos(a), .168 * math.sin(a)), steel, (a - pi / 2, 0, 0), .001, 1, crank)
for k in range(8): a = 2 * pi * k / 8; cyl(.0085, .012, (LX / 2 + .063, .075 * math.cos(a), .075 * math.sin(a)), steel, (0, pi / 2, 0), par=crank, seg=6)


def lathe(prof, mat, seg=96, par=None, hi=0):
    bm = bmesh.new(); rr = [[bm.verts.new((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), z)) for i in range(seg)] for r, z in prof]
    for a, c in zip(rr, rr[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], c[(i + 1) % seg], c[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); return flatn(obj('lathe', bm2(bm, 'lathe'), mat, par=par, hi=hi), 30)


P_, R_ = [], []
for x in X:
    E_ = bpy.data.objects.new('P', None); COL.objects.link(E_); r = B_ - .0007; g = r - .0035; prof = [(1e-5, .050), (.012, .053), (.026, .046), (.034, .047), (.038, .060), (r - .001, .060), (r, .059)]
    for z in (.050, .041, .032): prof += [(r, z), (g, z), (g, z - .0036), (r, z - .0036)]
    prof += [(r, -.040), (r - .004, -.040), (r - .004, .015), (1e-5, .018)]; lathe(prof, alu, par=E_, hi=1)
    for z in (.050, .041, .032): torus(r - .0012, .0016, (0, 0, z - .0018), ring_, par=E_, sv=8, hi=1)
    cyl(.0165, .098, (0, 0, 0), steel, (pi / 2, 0, 0), par=E_, bev=.002, hi=1); P_.append(E_); Q = bpy.data.objects.new('R', None); COL.objects.link(Q); R_.append(Q)
    box((.014, .030, RL - .07), (0, 0, RL / 2 + .006), forged, bev=.003, par=Q); [box((.024, .008, RL - .075), (0, s * .015, RL / 2 + .006), forged, bev=.003, par=Q) for s in (-1, 1)]
    torus(.0365, .0115, (0, 0, 0), forged, (0, pi / 2, 0), Q, sq=1.25); torus(.0215, .0075, (0, 0, RL), forged, (0, pi / 2, 0), Q, sq=1.5)
    for s in (-1, 1): box((.026, .020, .046), (0, s * .045, 0), forged, bev=.004, par=Q); cyl(.0075, .010, (0, s * .046, -.028), steel, par=Q, seg=6); cyl(.0055, .070, (0, s * .046, 0), steel, par=Q)


def pose(th):
    crank.rotation_euler = (th, 0, 0)
    for i, x in enumerate(X):
        a = th + ANG[i]; py, pz = -math.sin(a) * ST, math.cos(a) * ST; ph = math.asin(py / RL); P_[i].location = (x, 0, pz + RL * math.cos(ph)); R_[i].location = (x, py, pz); R_[i].rotation_euler = (ph, 0, 0)


for x in X:  # valves shut: the air above the pistons is trapped
    for s in (-1, 1):
        vx = x + s * .026; o = lathe([(1e-5, 0), (.021, 0), (.0215, .003), (.012, .009), (.0048, .020), (.0045, .13), (1e-5, .13)], steel); o.location = (vx, 0, TOP + .002)
        tube([(vx + .0125 * math.cos(q), .0125 * math.sin(q), TOP + .088 + .034 * q / (2 * pi * 5.5)) for q in np.linspace(0, 2 * pi * 5.5, 90)], .0021, steel, res=3); cyl(.0155, .005, (vx, 0, TOP + .1245), steel); cyl(.0065, .012, (vx, 0, TOP + .128), brass)
        box((.013, .075, .014), (vx, .022, TOP + .141), forged, (rad(4), 0, 0), .004); cyl(.011, .020, (vx, .030, TOP + .141), forged, (0, pi / 2, 0)); cyl(.0045, .20, (vx, .056, TOP + .045), steel)
    cyl(.0095, .09, (x, 0, TOP + .062), brass); tube([(x, 0, TOP + .105), (x, .01, TOP + .16), (x + .03, .05, TOP + .19), (x + .06, .12, TOP + .18)], .0032, steel)
cyl(.008, LX, (0, .030, TOP + .141), steel, (0, pi / 2, 0)); pose(th0)
AIR = []
for i, x in enumerate(X):  # trapped air, hotter as the piston comes up
    b = N(f'air{i}'); em = b.n('ShaderNodeEmission'); tr = b.n('ShaderNodeBsdfTransparent'); mx = b.n('ShaderNodeMath', operation='MULTIPLY'); b.set(mx.inputs[0], b.rng(b.noise(40, 4), .3, .7, .4, 1.)); b.surf(b.mixs(mx.outputs[0], tr.outputs[0], em.outputs[0])); o = cyl(B_ - .0012, 1., (x, 0, 0), b.m, bev=0); o.visible_shadow = False; l_ = light('POINT', (x, -.01, TOP - .02), (x, 0, 0), .0, .01, (1, .5, .18)); AIR.append((o, em, mx, l_))
oil = N('oil'); oil.bsdf((.010, .005, .002), .04, 0., oil.bump(oil.noise(14, 3), .15, .003), Coat_Weight=1.); box((LX - .045, .15, .03), (0, .075, -.100), oil.m, bev=.002)
for x in np.linspace(-LX / 2 + .02, LX / 2 - .02, 9): cyl(.0065, .008, (x, -.003, -.128), steel, (pi / 2, 0, 0), seg=6); cyl(.008, .012, (x, .125, TOP + .092), steel, seg=6)
box((LX + .02, .20, .012), (0, .10, -.142), cast, bev=.003)
for k in range(3): tube([(-.30, .06 + k * .03, .28 - k * .06), (-.22, .02 + k * .02, .33 - k * .05), (-.26, .05, .10 - k * .05), (-.28, .10, -.06)], .006 + .003 * k, blk)
# workshop behind, soft and out of focus
fl = N('floor'); fl.bsdf(fl.mix(fl.rng(fl.noise(3, 7, .65), .35, .7), (.05, .047, .043), (.13, .12, .105)), fl.rng(fl.noise(5, 5), .4, .6, .15, .6)); quad(8, 8, (0, 0, -.62), fl.m); quad(8, 4, (0, 2.6, 1.0), paint('bwall', (.10, .15, .15), wear=.8, layer2=(.35, .32, .25)), (pi / 2, 0, 0))
for x in (-.22, .22): box((.045, .10, .48), (x, .08, -.38), paint(f'st{x}', (.55, .33, .02), wear=.7), bev=.005)
box((2.4, .5, .06), (.2, 2.1, .02), paint('bench', (.18, .10, .05), wear=.8))
for k in range(9): box((random.uniform(.08, .25), .2, random.uniform(.08, .35)), (-.9 + k * .24, 2.05, .2), paint(f'bx{k}', random.choice([(.4, .05, .03), (.05, .12, .3), (.4, .3, .05), (.1, .1, .1)]), wear=.7))
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.25, .32, .42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .10
light('AREA', (-.9, -.9, 1.15), (0, 0, .15), 34, .35, (1, .90, .76)); light('AREA', (1.1, .5, .9), (.1, 0, .2), 26, .30, (.62, .80, 1)); light('AREA', (.3, -1.1, -.1), (0, 0, .1), 5, .7, (1, .8, .6)); light('AREA', (-.6, 1.6, 1.6), (0, 2.6, .5), 30, .4, (1, .75, .5))
c_ = cam((-.34, -1.10, .44), (.004, 0, .165), 50, 4., 1.0, roll=1.5); look = lambda a, b, r=0: Matrix.Translation(V(a)) @ ((V(b) - V(a)).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(rad(r), 3, 'Z')).to_4x4()
def sq_(i): zc = P_[i].location.z + .060; H_ = TOP - zc; return zc, H_, max(0., min(1., 1 - H_ / .11))
def tick(t):
    pose(th0 + rad(400) * t - rad(38) * t * t); c_.matrix_basis = look((-.36 + .10 * t, -1.10, .44 - .03 * t), (.004, 0, .150), 1.5 - .6 * t)
    for i, (o, *_) in enumerate(AIR): zc, H_, q = sq_(i); o.scale = (1, 1, max(.004, H_ - .003)); o.location = (X[i], 0, zc + H_ / 2)
def live(t):
    tick(t)
    for i, (o, em, mx, l_) in enumerate(AIR): zc, H_, q = sq_(i); u = ease((q - .25) / .5); em.inputs[0].default_value = (.25 + .75 * u, .55 - .15 * u, 1 - .92 * u, 1); em.inputs[1].default_value = .6 + 1.6 * q; mx.inputs[1].default_value = .14 + .28 * q; l_.data.energy = .16 * u
film('d2', [crank, c_, *P_, *R_, *[a[0] for a in AIR]], tick, float(os.environ.get('EXPO', .2)), live, blur=.35)
