# old oil brake, cut open on a workbench. cut face towards -y. Shots: b1 (oil leaks, shoes stay off), c2 (pumping, pressure comes back)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit3d import *
SHOT = sys.argv[sys.argv.index('--') + 1]; random.seed(2); FIX = SHOT == 'c2'
cast = paint('cast', (.10, .12, .12), (.17, .075, .03), rough=.5, wear=.6, dirt=1., er=.004, dust=.3); cut = paint('cut', (.56, .022, .018), (.40, .39, .37), rough=.36, wear=.35, dirt=.35, er=.002, dust=.1); alu = metal('alu', (.66, .65, .63), .28, 0, .3); steel = metal('steel', (.55, .55, .54), .2, .1, .3); drumm = metal('drum', (.42, .41, .40), .34, .25, .3); lining = rubber('lin', (.10, .065, .045), .8, dust=.4); blk = rubber('blk', dust=.4); brass = metal('brass', (.60, .42, .14), .26, 0, .2); copper = metal('copper', (.62, .30, .14), .25, .05, .2); chrome = metal('chrome', (.75, .74, .72), .14, 0)
OIL = N('oil'); OILb = OIL.bsdf((.95, .42, .02), .08, Emission_Color=(1., .40, .02, 1), Emission_Strength=.55, Coat_Weight=1.); wet = N('wet'); wet.bsdf((.70, .26, .01), .05, 0., wet.bump(wet.noise(9, 3), .1, .002), Emission_Color=(1, .35, .01, 1), Emission_Strength=.22, Coat_Weight=1.)
def cutter(o, c): m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'; c.hide_render = True
def slab(sz, loc):
    o = box(sz, loc, cast, bev=0); o.data.materials.append(cut)
    for p in o.data.polygons:
        if p.normal.y < -.5: p.material_index = 1
    return o
# master cylinder
ZC, X0, X1, BR = .42, -.150, .085, .030; mb = slab((X1 - X0 + .05, .065, .118), ((X0 + X1) / 2 + .012, .0325, ZC)); cutter(mb, cyl(BR, X1 - X0, ((X0 + X1) / 2 - .001, 0, ZC), steel, (0, pi / 2, 0), bev=0, seg=80)); cutter(mb, cyl(BR * .8, .2, (X0 - .02, 0, ZC), steel, (0, pi / 2, 0), bev=0)); cutter(mb, cyl(.0075, .1, (X1 + .03, 0, ZC), steel, (0, pi / 2, 0), bev=0)); cutter(mb, cyl(.007, .1, (-.045, 0, ZC + .06), steel, bev=0))
box((.12, .10, .012), (-.045, .035, ZC + .066), cast, bev=.004); tank = glass('tank', .06, col=(.90, .96, .97)); box((.125, .085, .085), (-.045, .035, ZC + .115), tank, bev=.010); lev = box((.114, .074, 1.), (-.045, .035, 0), OIL.m, bev=.0); cyl(.030, .016, (-.045, .035, ZC + .166), blk); cyl(.024, .010, (-.045, .035, ZC + .178), blk, seg=12)
PI = bpy.data.objects.new('PI', None); COL.objects.link(PI); cyl(BR - .0008, .034, (0, 0, 0), alu, (0, pi / 2, 0), par=PI, hi=2); [torus(BR - .002, .0036, (x, 0, 0), blk, (0, pi / 2, 0), par=PI, sv=10, hi=2) for x in (-.009, .011)]; rod((-.017, 0, 0), (-.150, 0, 0), .0085, steel, par=PI)
FL = cyl(BR - .0009, 1., (0, 0, 0), OIL.m, (0, pi / 2, 0), bev=0, seg=64)
# pedal arm
PP = V((-.300, .0, .70)); PA = grp('PA')
with PA as PE: web([PP, (-.302, 0, .55), (-.312, 0, .42), (-.350, 0, .285)], .030, .013, steel, (0, 1, 0)); box((.016, .085, .070), (-.362, 0, .262), blk, (0, rad(-22), 0), .006); [box((.020, .08, .006), (-.366 + .004 * i, 0, .238 + .012 * i), blk, (0, rad(-22), 0), .001) for i in range(5)]; cyl(.013, .05, (-.309, 0, ZC), brass, (pi / 2, 0, 0))
cyl(.018, .07, PP, chrome, (pi / 2, 0, 0)); box((.07, .05, .06), PP + V((0, .045, .02)), cast, bev=.006)
# pipe: cut open so the oil shows
PTS = [(X1 + .035, 0, ZC), (.17, 0, ZC), (.215, 0, .375), (.215, 0, .27), (.215, 0, .20), (.15, 0, .155), (.06, 0, .150), (.028, 0, .118)]; CRK = V((.215, 0, .285))
pg = glass('pipe', .0, col=(.97, .93, .88)); tube(PTS, .0105, pg); tube([V(p) + V((0, .004, 0)) for p in PTS], .0112, copper) if 0 else None; PO = tube(PTS, .0066, OIL.m, hi=0 if FIX else 1); [cyl(.016, .020, p, brass, r_, seg=6) for p, r_ in (((X1 + .045, 0, ZC), (0, pi / 2, 0)), ((.030, 0, .118), (0, 0, 0)), ((.215, 0, .325), (0, 0, 0)), ((.215, 0, .235), (0, 0, 0)))]
if not FIX: rod(CRK + V((-.004, 0, -.028)), CRK + V((.002, 0, .028)), .0122, metal('rusty', (.35, .20, .12), .5, 1.), hi=1); tube([CRK + V((.004, -.0125, .020)), CRK + V((-.003, -.0128, .006)), CRK + V((.005, -.0128, -.004)), CRK + V((-.002, -.0125, -.020))], .0016, plain('crk', (.01, .005, .002), .9))
else: box((.036, .034, .05), CRK, steel, bev=.005); [cyl(.004, .040, CRK + V((x, 0, z)), brass, (pi / 2, 0, 0), seg=6) for x in (-.012, .012) for z in (-.015, .015)]
# drum brake
DC = V((0, 0, -.085)); RD = .205; DR = bpy.data.objects.new('DR', None); COL.objects.link(DR); DR.location = DC
torus(RD, .016, (0, .012, 0), drumm, (pi / 2, 0, 0), DR, sq=2.2, su=160); [box((.022, .055, .010), ((RD + .017) * math.cos(a), .012, (RD + .017) * math.sin(a)), drumm, (0, -a, 0), .002, 1, DR) for a in np.linspace(0, 2 * pi, 36, endpoint=False)]; cyl(RD, .012, (0, .052, 0), paint('dback', (.10, .13, .15), wear=.6, er=.004), (pi / 2, 0, 0), par=DR, seg=120); [cyl(.013, .02, (.075 * math.cos(a), .042, .075 * math.sin(a)), steel, (pi / 2, 0, 0), seg=6, par=DR) for a in np.linspace(0, 2 * pi, 5, endpoint=False)]; [cyl(.017, .016, (.135 * math.cos(a), .046, .135 * math.sin(a)), blk, (pi / 2, 0, 0), par=DR) for a in np.linspace(.3, 2 * pi + .3, 6, endpoint=False)]
[box((.05, .004, .012), (RD * math.cos(a) * .82, .043, RD * math.sin(a) * .82), plain('mark', (.95, .75, .05), .5), (0, -a, 0), .001, par=DR) for a in (.3, .3 + 2 * pi / 3, .3 + 4 * pi / 3)]
SHO = []
for s in (-1, 1):  # shoes hinge at the bottom
    e = bpy.data.objects.new('SH', None); COL.objects.link(e); e.location = DC + V((s * .022, 0, -.140)); a0, a1 = (rad(-58), rad(58)) if s > 0 else (rad(122), rad(238)); off = V((-s * .022, 0, .140))
    torus(RD - .031, .0062, off, lining, (pi / 2, 0, 0), e, 1 if FIX else 0, a0, a1, 60, 14, 2.6); torus(RD - .040, .0050, off, cut, (pi / 2, 0, 0), e, 0, a0, a1, 60, 14, 2.9); torus(RD - .062, .017, off, cast, (pi / 2, 0, 0), e, 0, a0 * 1. if s > 0 else a0, a1, 60, 12, .22); cyl(.012, .03, (0, 0, 0), brass, (pi / 2, 0, 0), par=e); SHO.append(e)
wc = slab((.120, .045, .052), DC + V((0, .0225, .150))); cutter(wc, cyl(.0165, .2, DC + V((0, 0, .150)), steel, (0, pi / 2, 0), bev=0, seg=60)); cutter(wc, cyl(.006, .06, DC + V((.028, 0, .180)), steel, bev=0)); WP = [cyl(.0160, .026, (0, 0, 0), alu, (0, pi / 2, 0)) for _ in (0, 1)]; WR_ = [cyl(.0065, .040, (0, 0, 0), steel, (0, pi / 2, 0)) for _ in (0, 1)]; WF = cyl(.0159, 1., DC + V((0, 0, .150)), OIL.m, (0, pi / 2, 0), bev=0)
tube([(-.13 + .26 * i / 60, -.004, DC.z + .075 + .010 * math.sin(i * 1.3)) for i in range(61)], .0024, chrome, res=3); cyl(.05, .03, DC + V((0, .02, 0)), steel, (pi / 2, 0, 0)); cyl(.030, .05, DC + V((0, .01, 0)), brass, (pi / 2, 0, 0))
# frame, bench, workshop behind
for x in (-.40, .30): box((.045, .03, 1.5), (x, .115, .12), paint(f'fr{x}', (.70, .42, .02), wear=.6), bev=.004)
box((.75, .02, .045), (-.05, .112, .74), paint('fr3', (.70, .42, .02), wear=.6), bev=.004); box((.75, .02, .045), (-.05, .112, .30), paint('fr4', (.70, .42, .02), wear=.6), bev=.004)
wd = N('wood'); wn = wd.noise(3, 7, .65, (1.5, 14, 14)); wd.bsdf(wd.mix(wd.rng(wn, .3, .7), (.16, .085, .035), (.36, .22, .11)), .6, 0., wd.bump(wn, .3, .002)); box((2.6, .9, .05), (0, .25, -.36), wd.m, bev=.006)
quad(8, 4, (0, 2.4, 1.0), paint('bwall', (.05, .16, .18), wear=.7, layer2=(.35, .32, .25)), (pi / 2, 0, 0)); [box((random.uniform(.08, .22), .2, random.uniform(.10, .40)), (-1.1 + k * .25, 1.5, -.2), paint(f'bx{k}', random.choice([(.5, .05, .03), (.05, .16, .4), (.55, .36, .05), (.1, .1, .1)]), wear=.6)) for k in range(10)]
PUD = grid(lambda u, v: (u - .5, v - .5, 0), 1, 1, wet.m) if 0 else None; bm = bmesh.new(); n_ = 80; vv = [bm.verts.new(((1 + .22 * math.sin(3 * a) + .13 * math.sin(5 * a + 1)) * math.cos(a), .62 * (1 + .2 * math.sin(4 * a + 2)) * math.sin(a), 0)) for a in np.linspace(0, 2 * pi, n_, endpoint=False)]; bm.faces.new(vv); PUD = obj('pud', bm2(bm, 'pud'), wet.m, (.235, .0, -.3335)); PUD.visible_shadow = False
DROPS = []; dm = bpy.data.meshes.new('d')
if not FIX:
    for i in range(130): o = ball(1., (0, 0, 0), OIL.m, seg=12); DROPS.append((o, i / 130 * 3.6 - .9, V((random.uniform(-.05, .42), random.uniform(-.75, -.12), random.uniform(-.1, .75))), random.uniform(.0024, .0060)))
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.25, .32, .42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .16
light('AREA', (-.9, -1.1, 1.35), (0, 0, .2), 36, .35, (1, .91, .78)); light('AREA', (1.1, .4, 1.0), (.1, 0, .2), 22, .30, (.62, .80, 1)); light('AREA', (.3, -1.3, -.05), (0, 0, .1), 7, .7, (1, .85, .7)); light('AREA', (-.6, 1.4, 1.6), (0, 2.4, .5), 26, .4, (1, .75, .5))
c_ = cam((0, -1, 0), (0, 0, 0), 47, 5., 1.15); look = lambda a, b, r=0: Matrix.Translation(V(a)) @ ((V(b) - V(a)).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(rad(r), 3, 'Z')).to_4x4()
XP0 = X0 + .022; ST = .150; spin = 0.
def tick(t):
    if FIX: ph = max(0, t - .1) * 2.6; k = (.5 - .5 * math.cos(2 * pi * ph)) if ph < 4 else 0; n = min(4., ph); amp = 1 - .13 * n; k = k * amp if ph < 4 else .42 * ease((ph - 4) * 1.2) ; pr = min(1, max(0, n - 1.2) / 2.4)
    else: k = ease((t - .25) / 1.6); pr = 0.
    xp = XP0 + ST * k; PI.location = (xp, 0, ZC); a = math.asin(max(-1, min(1, (xp - XP0) / .28))); about(PE, PP, RY(-a)); L = X1 - (xp + .017); FL.location = (xp + .017 + L / 2, 0, ZC); FL.scale = (1, 1, max(.02, L))
    h = (.070 - (.040 * ease(t / 2.4) if not FIX else 0)) if not FIX else .058; lev.scale = (1, 1, h); lev.location = (-.045, .035, ZC + .078 + h / 2)
    sp = rad(3.0) * pr; [setattr(e, 'rotation_euler', (0, s * sp, 0)) for e, s in zip(SHO, (-1, 1))]; g = .021 + .007 * pr
    for s, p, r in zip((-1, 1), WP, WR_): p.location = DC + V((s * (g + .013), 0, .150)); r.location = DC + V((s * (g + .046), 0, .150))
    WF.scale = (1, 1, 2 * g); T_ = t if not FIX else min(t, 1.2 + (1 - math.exp(-(max(0, t - 1.2)) * 1.6)) / 1.6); DR.rotation_euler = (0, rad(330) * T_, 0)
    q = ease((t + .5) / 3.2); PUD.scale = (.001,) * 3 if FIX else (.05 + .16 * q, .05 + .16 * q, 1)
    for o, q0, v, s in DROPS:
        u = t - q0; press = .35 + .9 * seg(t, .2, .9); p = CRK + V((0, -.014, 0)) + v * press * .8 * max(0, u) + V((0, 0, -4.9 * max(0, u) ** 2)); on = u >= 0 and p.z > -.333; o.location = p; o.scale = (s, s, s * 1.8) if on else (.00001,) * 3
    if FIX: c_.matrix_basis = look((-.10 + .05 * t, -1.32, .34 - .05 * t), (-.045, 0, .20 - .012 * t), 1)
    else: c_.matrix_basis = look((.02 + .04 * t, -1.36 + .10 * t, .36), (-.045 + .03 * t, 0, .205), -1)
film(SHOT, [PI, PE, FL, lev, *SHO, *WP, *WR_, WF, DR, PUD, c_, *[d[0] for d in DROPS]], tick, float(os.environ.get('EXPO', .25)))
