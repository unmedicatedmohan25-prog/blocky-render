# driver's cab of the bus film (made from bus.py). blender -b -P cab.py -- <shot>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit3d import *
SHOT = sys.argv[sys.argv.index('--') + 1]; random.seed(3); PEDAL = SHOT in ('b2', 'c1'); GEARH = SHOT in ('d1', 'e2', 'f1', 'l1'); KEYH = SHOT == 'f2'; HORN = SHOT == 'h1'; HBH = SHOT in ('g1', 'l1')
BL, UND = (.045, .20, .23), (.17, .070, .026)
wall = paint('wall', BL, UND, wear=.8, dirt=.9, er=.008, layer2=(.34, .30, .20)); cream = paint('cream', (.46, .41, .29), UND, wear=.7, dirt=.9, er=.007); lid = paint('lid', (.050, .17, .18), UND, wear=1.0, dirt=1., er=.012, touch=[((.0, .35, .56), .22)], dust=.5)
dashm = rubber('dash', (.030, .017, .012), .42, crack=13, dust=.22); blk = rubber('blk', dust=.35); trim = paint('trim', (.03, .03, .03), (.3, .28, .25), wear=.7, er=.003); steel = metal('steel', rust=.45); clean = metal('clean', rust=.05, rough=.2); chrome = metal('chrome', (.7, .69, .66), .16, .2); floor = rubber('floor', (.032, .030, .028), .75, crack=6, dust=.8)
seat = cloth('seat', (.16, .020, .028), (.075, .012, .018), fade=[((.55, -.05, .42), .35)]); skin = toy('skin', (.60, .33, .19), True); sleeve = cloth('sleeve', (.012, .035, .22), (.008, .022, .14), 700); redc = cloth('redc', (.55, .02, .025), None, 700); jean = cloth('jean', (.030, .055, .115), (.05, .085, .16), 800); shoe = rubber('shoe', (.36, .34, .31), .6, dust=.7); tape = rubber('tape', (.02, .02, .021), .32, dust=.15)
# --- shell
GP = 1.15; W = 1.18
def sheet(p, m, th=.004): bm = bmesh.new(); bm.faces.new([bm.verts.new(q) for q in p]); o = obj('sheet', bm2(bm, 'sheet'), m, smooth=False); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = th; s.offset = 0; return o
sheet([(-W, -1.2, 0), (W, -1.2, 0), (W, GP, 0), (-W, GP, 0)], floor); sheet([(-W, GP, 0), (W, GP, 0), (W, GP, .93), (-W, GP, .93)], wall)
sheet([(W, -1.2, 0), (W, GP, 0), (W, GP, .84), (W, -1.2, .84)], wall); sheet([(-W, -1.2, 0), (-W, GP, 0), (-W, GP, .84), (-W, -1.2, .84)], wall); sheet([(-W, -1.6, 1.93), (W, -1.6, 1.93), (W, .96, 1.86), (-W, .96, 1.86)], cream)
sheet([(-W, .97, 1.70), (W, .97, 1.70), (W, .96, 1.86), (-W, .96, 1.86)], cream)
for x in (-W, W): rod((x, GP, .84), (x * .99, .97, 1.88), .034, wall); rod((x, .05, .84), (x * .99, .05, 1.92), .024, wall); box((.05, 2.2, .045), (x, .05, .845), wall)
rod((0, 1.155, .92), (0, .98, 1.72), .022, wall); box((2.36, .05, .05), (0, 1.15, .93), wall); box((2.36, .05, .06), (0, .975, 1.71), wall)
for x in np.linspace(-1.1, 1.1, 23): ball(.007, (x, .945, 1.70), steel, sc_=(1, .5, 1), seg=12); ball(.007, (x, GP - .02, .895), steel, sc_=(1, .5, 1), seg=12)
for s in (-1, 1):  # split windscreen with rubber seal, wiper fan wiped cleaner
    a0, a1 = sorted((s * .025, s * (W - .035))); gl = glass(f'ws{s}', .20, [(s * .62, .93, .16, .62)], scratch=.10); grid(lambda u, v: (a0 + (a1 - a0) * u, 1.150 - .172 * v, .955 + .735 * v), 2, 2, gl); c = [(a0, 1.150, .955), (a1, 1.150, .955), (a1, .978, 1.69), (a0, .978, 1.69)]
    for i in range(4): rod(c[i], c[(i + 1) % 4], .0085, blk)
    rod((s * .62, 1.185, .93), (s * .62 - .27, 1.150, 1.045), .0045, trim); web([(s * .62 - .52, 1.148, 1.005), (s * .62 - .27, 1.142, 1.045), (s * .62 - .02, 1.137, 1.080)], .012, .006, blk, (0, 1, 0))
grid(lambda u, v: (W - .01, .05 + 1.08 * u, .86 + 1.0 * v), 1, 1, glass('side', .16, scratch=.1))
# dashboard: vinyl shelf with foam showing, steel panel below, gauge box
n = 60; grid(lambda u, v: (-W + 2 * W * u, 1.14 - .34 * v, .945 - .035 * v + .004 * math.sin(u * 40) * v - (.03 * max(0, v - .86) / .14)), n, 12, dashm); web([(-W, .795, .895), (0, .79, .897), (W, .795, .895)], .055, .03, dashm, (0, 0, 1)); sheet([(-W, .80, .87), (W, .80, .87), (W, .92, .58), (-W, .92, .58)], wall)
G = bpy.data.objects.new('G', None); COL.objects.link(G); G.location = (.55, .790, .955); G.rotation_euler = (rad(66), 0, 0); G.scale = (1.12,) * 3
box((.52, .20, .10), (0, 0, -.052), trim, bev=.018, par=G); box((.50, .185, .004), (0, 0, .0), paint('plate', (.10, .105, .10), (.32, .31, .28), wear=.75, er=.003), par=G); light('AREA', (1.05, .20, 1.30), (.55, .79, .96), 1.3, .15, (1, .95, .85))
for x, y, r, t in ((-.085, .02, .058, 'g_speed0'), (.085, .02, .058, 'g_rpm0'), (-.200, .045, .032, 'g_oil'), (-.200, -.045, .032, 'g_temp'), (.200, .045, .032, 'g_fuel')):
    torus(r + .003, .006, (x, y, .005), chrome, par=G, sv=14); h_ = 1 if (SHOT == 'e1' and t == 'g_speed0') else 0; quad(2 * r, 2 * r, (x, y, .0045), decal(t, t + '.png', .5, 0, .10, .35 if t == 'g_speed0' else .10) if 0 else decal(t, t + '.png', .5, 0, .35, .10), par=G); g_ = cyl(r, .001, (x, y, .012), glass(t + 'gl', .05, scratch=.2), par=G, bev=0, hi=h_)
ND = {}
for nm, x, y, L in (('v', -.085, .02, .043), ('r', .085, .02, .043)):  # live needles
    e = ND[nm] = bpy.data.objects.new('nd', None); COL.objects.link(e); e.parent = G; e.location = (x, y, .0075); nm_ = plain('ndl', (.95, .16, .03), .4, Emission_Color=(.95, .16, .03, 1), Emission_Strength=.6); o = box((L + .012, .0034, .0012), (L / 2 - .006, 0, 0), nm_, bev=.0004, par=e, hi=1 if (SHOT == 'e1' and nm == 'v') else 0); cyl(.0065, .003, (0, 0, .0006), chrome, par=e, hi=1 if (SHOT == 'e1' and nm == 'v') else 0)
for i, x in enumerate((.155, .18, .205, .23)): cyl(.0065, .006, (x, -.05, .004), trim, par=G); rod((x, -.05, .004), (x, -.05 + (.008 if i % 2 else -.008), .028), .0025, chrome, .0038, par=G)
for i, c in enumerate(((.9, .05, .02), (.02, .25, .05), (.02, .25, .05), (.25, .15, .01))): cyl(.007, .006, (-.045 + i * .03, -.066, .004), plain(f'l{i}', c, .25, Emission_Color=(*c, 1), Emission_Strength=9. if i == 0 else .05), par=G)
quad(.14, .06, (.86, .855, .735), decal('chk', 's_check.png', wear=.6), rot=(rad(67), 0, rad(4))); quad(.27, .113, (-.5, .852, .74), decal('seats', 's_seats.png', wear=.8), rot=(rad(67.5), 0, 0))
quad(.17, .048, (-.12, .94, .947), tape, rot=(-.10, 0, .5)); quad(.055, .10, (.10, 1.0, .950), decal('tk2', 'ticket.png', .7), rot=(-.10, 0, -.4)); tube([(.86, .82, .93), (.92, .86, .955), (1.0, .95, .95), (1.10, 1.02, .955)], .003, blk)
# steering: thin wheel 52 cm, black but rubbed shiny where hands hold, tape wound on
WC = V((.55, .47, .80)); S_ = bpy.data.objects.new('S', None); COL.objects.link(S_); S_.location = WC; S_.rotation_euler = (rad(33), 0, rad(-14)); bpy.context.view_layer.update(); wp = lambda p: tuple(S_.matrix_world @ V(p)); R = .258
rim = rubber('rim', (.016, .016, .017), .5, polish=[(wp((R, .05, 0)), .20), (wp((-R, .05, 0)), .20)], dust=.12); torus(R, .0145, (0, 0, 0), rim, par=S_, su=160, sv=24)
for i in range(150):  # moulded grips under the rim
    a = i / 150 * 2 * pi; ball(.0062, (R * math.cos(a), R * math.sin(a), -.0115), rim, S_, sc_=(1.25, .8, 1), seg=10)
for a in (90, 210, 330): a = rad(a); web([(.04 * math.cos(a), .04 * math.sin(a), -.030), (.14 * math.cos(a), .14 * math.sin(a), -.030), (R * math.cos(a), R * math.sin(a), 0)], .034, .010, trim, (-math.sin(a), math.cos(a), 0), S_)
hn_ = 1 if HORN else 0; cyl(.052, .045, (0, 0, -.022), blk, par=S_, r2=.044, bev=.008, hi=hn_); cyl(.030, .012, (0, 0, .006), rubber('horn', (.02, .02, .02), .3, polish=[(wp((0, 0, .01)), .03)], dust=.05), par=S_, bev=.004, hi=hn_); torus(.031, .0025, (0, 0, .004), chrome, par=S_, sv=10)
for a in [*range(118, 160, 3)] + [*range(28, 64, 2)]: torus(.0165, .0022, (R * math.cos(rad(a)), R * math.sin(rad(a)), 0), tape, rot=(pi / 2 + .12, 0, rad(a)), par=S_, su=20, sv=8)
cx_ = .33 if PEDAL else .475; rod(WC, (cx_, 1.02, .02), .020, trim); rod(((.55 + cx_) / 2, .70, .52), (cx_, 1.02, .0), .030, blk); rod(wp((.05, -.02, -.055)), wp((.19, -.05, -.05)), .006, trim); ball(.012, wp((.195, -.05, -.05)), blk)
# engine cover in the cab, rexine mat, things left on it
box((.66, .92, .50), (-.24, .52, .25), lid, bev=.035, seg=4)
for y in (.10, .94): box((.56, .025, .012), (-.24, y, .503), steel, bev=.004)
for x, y in ((-.52, .12), (.04, .12), (-.52, .92), (.04, .92)): cyl(.012, .014, (x, y, .505), steel, seg=6)
box((.05, .02, .06), (.095, .30, .36), steel, bev=.004); mat_ = grid(lambda u, v: (-.50 + .50 * u, .22 + .50 * v, .5025 + .012 * mnoise.noise(V((u * 4, v * 4, 1))) ** 2 + .003), 40, 40, rubber('mat', (.10, .016, .012), .6, crack=14, dust=.6)); m = mat_.modifiers.new('s', 'SOLIDIFY'); m.thickness = .004
B0 = (.02, .80, .512); prof = [(.0, 0), (.034, 0), (.037, .008), (.036, .05), (.034, .055), (.037, .06), (.037, .15), (.030, .19), (.0135, .215), (.0135, .235)]
def lathe(prof, loc, mat, seg=48, rot=(0, 0, 0)): bm = bmesh.new(); rr = [[bm.verts.new((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), z)) for i in range(seg)] for r, z in prof]; [bm.faces.new((a[i], a[(i + 1) % seg], c[(i + 1) % seg], c[i])) for a, c in zip(rr, rr[1:]) for i in range(seg)]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); return obj('lathe', bm2(bm, 'lathe'), mat, loc, rot)
pet = N('pet'); pet.bsdf((.93, .97, 1.), .06, Transmission_Weight=1., IOR=1.15); lathe(prof, B0, pet.m); cyl(.015, .018, (B0[0], B0[1], B0[2] + .240), plain('cap', (.03, .15, .6), .4))
lb = grid(lambda u, v: (B0[0] + .0378 * math.cos(2 * pi * u), B0[1] + .0378 * math.sin(2 * pi * u), B0[2] + .075 + .06 * v), 40, 1, decal('lb', 'bottle.png', wear=.3))
for i in range(7): quad(.050, .09, (-.12 + random.uniform(-.01, .01), .40 + random.uniform(-.01, .01), .514 + i * .0011), decal('tk', 'ticket.png', .8, 0, .3), rot=(random.uniform(-.03, .03), random.uniform(-.03, .03), .5 + random.uniform(-.25, .25)))
rod((-.17, .33, .521), (-.05, .37, .521), .0038, plain('pen', (.02, .06, .5), .3)); box((.055, .085, .024), (-.06, .64, .518), cloth('rag', (.45, .40, .32), None, 500), rot=(0, 0, .6), bev=.01)
# gear lever: long, bent, knob polished by hand, torn rubber boot
GH = 1 if GEARH else 0; GL = grp('GL'); GLe = GL.__enter__(); kn = V((.225, .445, .715)); tube([(.175, .20, .10), (.180, .205, .32), (.190, .245, .46), (.208, .345, .59), tuple(kn - V((.003, .018, .022)))], .0098, metal('lever', (.36, .36, .35), .3, .3), hi=GH); ball(.029, kn, rubber('knob', (.015, .015, .015), .4, polish=[(tuple(kn), .05)], dust=.02), hi=GH)
GL.__exit__()
for i in range(6): torus(.060 - i * .007, .012, (.176, .20, .035 + i * .022), blk, sv=12)
# pedals: brake rubber worn through to steel in the middle
PD = PEDAL; press = 1 if PD else .3; BP = bpy.data.objects.new('BP', None); COL.objects.link(BP); FT = bpy.data.objects.new('FT', None); COL.objects.link(FT)
for x, k in ((.40, 0), (.575, 1), (.745, 2)):
    pre_ = set(bpy.data.objects); dy, dz = (.085 * press, -.10 * press) if k == 1 else (0, 0); c = V((x, .84 + dy, .185 + dz)); w, h = (.10, .085) if k < 2 else (.065, .17); tl = rad(48 if k < 2 else 55); hi = 1 if (k == 1 and PD) else 0; up = V((0, math.cos(tl), math.sin(tl))); nn = V((0, -math.sin(tl), math.cos(tl)))
    box((w, h, .008), c, steel, (tl, 0, 0), .003, hi=hi); pr = rubber(f'pr{k}', (.022, .022, .022), .6, polish=[(tuple(c + nn * .008), .04)], dust=.5)
    for j in range(7 if k < 2 else 13):
        q = (j - (3 if k < 2 else 6)) * .0122
        if k == 1 and abs(q) < .015: [box((.026, .0055, .006), c + up * q + nn * .0065 + V((sx * .036, 0, 0)), pr, (tl, 0, 0), .0015, hi=hi) for sx in (-1, 1)]
        else: box((w - .006, .0072, .009), c + up * q + nn * .008, pr, (tl, 0, 0), .002, hi=hi)
    if k == 1: box((.040, .030, .0016), c + nn * .0046, clean, (tl, 0, 0), .0005, hi=hi)
    if k < 2: tube([tuple(c - nn * .006), (x, c.y + .10, c.z + .06), (x, 1.02, .40), (x, 1.05, .60)], .0105, steel, hi=hi)
    else: tube([tuple(c - nn * .01), (x, 1.0, .10), (x, 1.1, .06)], .008, steel)
    if k == 1: [setattr(o, 'parent', BP) for o in set(bpy.data.objects) - pre_ if o.parent is None and o is not BP]
for i in range(6): x = .28 + i * .05; tube([(x, .90, .60), (x + .02, .93, .47 - .02 * (i % 3)), (x + .10, .98, .52), (x + .17, 1.10, .40)], .0032 + .0015 * (i % 2), [blk, plain(f'w{i}', [(.4, .02, .02), (.35, .28, .02), (.02, .1, .3)][i % 3], .5)][i % 2])
tube([(.72, 1.13, .62), (.70, 1.12, .42), (.66, 1.12, .30), (.60, 1.12, .27)], .005, metal('pipe', (.45, .25, .12), .35, .2))
# you: seat edge, knees, shoes, arms
box((.50, .50, .13), (.55, -.10, .40), seat, bev=.045, seg=5); [wrinkle(bpy.data.objects[-1], 0, 1) for _ in ()]
sit = .515; kneeL, kneeR = V((.36, .40, .52)), V((.66, .42, .50)); footB = V((.575, .84 + .085 * press, .185 - .10 * press)); th, sh = .155, (.112 if PD else .135)
fr, fl = footB + V((0, -.075, .045)), V((.355, .60, .055))
if PD: fr = fr + V((.044, -.030, .010)); fl = V((.02, .34, .055)); kneeL = V((.05, .20, .52)); kneeR = V((.93, .52, .50))  # mid-pump: foot just lifting, worn pad visible
for hip, kn_, ft in ((V((.44, -.12, sit)), kneeL, fl + V((0, .0, .05))), (V((.66, -.12, sit)), kneeR, fr + V((.03 * PD, -.03 - .03 * PD, .05 + .075 * PD)))):
    for a, c, w in ((hip, kn_, th), (kn_, ft, sh)): d = c - a; o = box((w, w, d.length + w * .55), (a + c) / 2, jean, d.to_track_quat('Z', 'Y').to_euler(), .035, 5, sub=16); wrinkle(o, .012, .09, 4, lv=1, seed=int(w * 1000)); (kn_ is kneeR and a is kn_) and setattr(o, 'parent', FT)
def shoe_(p, rx, rz, par):  # canvas shoe: white sole, toe cap, laces, side stripe, sock
    e = bpy.data.objects.new('shoe', None); COL.objects.link(e); e.location = p; e.rotation_euler = (rx, 0, rz); e.parent = par; w = .092
    box((w, .235, .058), (0, .012, .012), shoe, bev=.022, seg=5, par=e, sub=8); box((w + .012, .262, .024), (0, .016, -.024), sole, bev=.009, seg=4, par=e); box((w + .015, .256, .004), (0, .016, -.022), redc, bev=.001, par=e); box((w + .006, .062, .040), (0, .112, .000), sole, bev=.018, seg=5, par=e)
    box((w * .80, .10, .07), (0, -.055, .045), shoe, bev=.018, seg=4, par=e); box((w * .70, .085, .10), (0, -.055, .075), sock, bev=.016, seg=4, par=e); box((.040, .125, .012), (0, .022, .043), sock, bev=.005, par=e)
    for q in range(5): y_ = -.028 + q * .024; [rod((-s_ * .026, y_, .048), (s_ * .026, y_ + .017, .049), .0036, sole, par=e, seg=10) for s_ in (-1, 1)]; [torus(.0052, .0018, (s_ * .029, y_, .047), steel, par=e, su=20, sv=8) for s_ in (-1, 1)]
    for s_ in (-1, 1): box((.003, .075, .016), (s_ * (w / 2 + .0005), .0, .012), sole, (rad(22), 0, 0), .001, par=e)
    return e
sole = rubber('sole', (.62, .59, .52), .6, dust=.6); sock = cloth('sock', (.70, .68, .62), (.5, .48, .44), 500); shoe = cloth('shoe', (.07, .10, .26), (.05, .07, .18), 700)
shoe_(fr + V((0, .02, .015)), rad(48) if PD else rad(40), 0, FT); shoe_(fl, 0, .05, None)
T_ = lambda a, b_: V(wp(a)) - V(wp(b_))
PW = bpy.data.objects.new('PW', None); COL.objects.link(PW); HR = bpy.data.objects.new('HR', None); COL.objects.link(HR); HL = bpy.data.objects.new('HL', None); COL.objects.link(HL); HR.parent = HL.parent = PW; AN = lambda: bpy.data.objects.new('AN', None)
if not HBH: grip(wp((R * .985, .055, 0)), T_((R, .1, 0), (R, 0, 0)), T_((.55, 0, .8), (0, 0, 0)), (1.0, -.02, .70), skin, sleeve, redc, .0150, True, par=HR, seed=2)
HG = bpy.data.objects.new('HG', None); COL.objects.link(HG); HG.parent = GLe
if GEARH: ax_ = kn - V((.208, .345, .59)); GPOS = kn - ax_.normalized() * .078; grip(kn - ax_.normalized() * .078, ax_, (-.30, -.70, .65), (-.06, .02, .60), skin, sleeve, redc, .0105, False, par=HG, seed=5)
elif KEYH or HORN: pass
else: grip(wp((-R * .985, .055, 0)), T_((-R, .1, 0), (-R, 0, 0)), T_((-.8, 0, .45), (0, 0, 0)), (-.12, .12, .55), skin, sleeve, redc, .0150, False, par=HL, seed=5)
# ignition lock and key on the steel panel
KP = V((.225, .846, .755)); kr = rad(67.5); KE = bpy.data.objects.new('KE', None); COL.objects.link(KE); KE.location = KP; KE.rotation_euler = (kr, 0, 0); KT = bpy.data.objects.new('KT', None); COL.objects.link(KT); KT.parent = KE; h_ = 1 if KEYH else 0
quad(.105, .105, (0, 0, .003), decal('kl', 's_key.png', .5, .3), par=KE); cyl(.023, .016, (0, 0, .008), chrome, par=KE); cyl(.017, .010, (0, 0, .020), metal('lock', (.72, .60, .30), .25, .1), par=KT, hi=h_); box((.0035, .013, .030), (0, 0, .036), chrome, bev=.001, par=KT, hi=h_); box((.0050, .032, .026), (0, 0, .062), blk, bev=.002, par=KT, hi=h_); torus(.013, .0012, (0, -.018, .070), chrome, (0, pi / 2, 0), par=KT, sv=8); KC = bpy.data.objects.new('KC', None); COL.objects.link(KC); KC.location = KP + V((0, -.066, .015)); rod((0, 0, 0), (0, 0, -.035), .0015, chrome, par=KC); box((.026, .006, .040), (0, 0, -.055), plain('tag', (.95, .30, .02), .35), bev=.003, par=KC)
KH = bpy.data.objects.new('KH', None); COL.objects.link(KH); KEYH and grip(KP + V((-.004, -.092, .034)), (0, 0, 1), (-1, -.05, .1), (-.10, .30, .40), skin, sleeve, redc, .006, False, par=KH, seed=5)
# horn fist, hazard box on the dash
HH = bpy.data.objects.new('HH', None); COL.objects.link(HH); HORN and grip(V(wp((-.010, -.005, .040))), T_((1, .15, 0), (0, 0, 0)), T_((0, -.25, 1), (0, 0, 0)), (.18, -.10, .92), skin, sleeve, redc, .010, False, par=HH, seed=5)
box((.105, .07, .085), (.155, .88, .985), trim, (rad(-12), 0, rad(-8)), bev=.008, hi=2 if HORN else 0); HZ = N('haz'); q_ = HZ.img('s_haz.png'); HZb = HZ.bsdf(q_.outputs[0], .35, Emission_Strength=0.); HZ.set(HZb.inputs['Emission Color'], q_.outputs[0]); quad(.080, .070, (.1505, .8435, .992), HZ.m, (rad(78), 0, rad(-8)), hi=2 if HORN else 0)
# handbrake by the side wall: ratchet plate, long lever, red button on top
HB = V((.93, .44, .06)); HT = HB + V((0, .115, .47)); hx = (HT - HB).normalized(); hbr = {'g1': (1, 2), 'l1': (2, 2)}.get(SHOT, (0, 0)); g_ = grp('HBG')
with g_ as HBe:
    rod(HB, HT - hx * .13, .0115, metal('hbs', (.60, .60, .58), .25, .25), .0105, hi=hbr[1]); rod(HT - hx * .15, HT, .0165, rubber('hbg', (.02, .02, .02), .5, dust=.1), hi=hbr[1]); cyl(.0185, .008, HT, chrome, hx.to_track_quat('Z', 'Y').to_euler(), hi=hbr[1])
    BT = bpy.data.objects.new('BT', None); COL.objects.link(BT); rod(HT, HT + hx * .024, .0115, plain('hbb', (.85, .02, .02), .3), par=BT, hi=hbr[0])
    if HBH:
        grip(HT - hx * .070, hx, (.75, -.55, .2), (1.02, -.18, .62), skin, sleeve, redc, .0165, True, seed=9, thumb=False); TH = bpy.data.objects.new('TH', None); COL.objects.link(TH); q = V((-.35, -.30, .0)); [box(sz, HT + d_, skin, r_, .010, 5, TH, name='hand') for sz, d_, r_ in (((.026, .030, .060), V((.026, -.030, -.012)), (rad(14), 0, 0)), ((.025, .052, .024), V((.008, -.012, .030)), (rad(-14), 0, rad(38))))]
box((.012, .20, .16), HB + V((-.022, .02, .06)), steel, bev=.004); [cyl(.006, .006, HB + V((-.030, -.06 + .025 * i, .115)), trim, (0, pi / 2, 0), seg=8) for i in range(7)]; box((.10, .22, .05), HB + V((0, .0, -.045)), blk, bev=.01)
# garland, lemon-chilli charm, sticker, mirror
fm = [N(f'fl{i}') for i in range(3)]; [f.bsdf(f.mix(f.noise(40), c, [x * .45 for x in c]), .8, Subsurface_Weight=.2, Subsurface_Scale=.004) for f, c in zip(fm, ((.95, .32, .01), (.95, .55, .02), (.80, .18, .005)))]
bm = bmesh.new()
for k in range(5):
    for j in range(13):
        a = 2 * pi * j / 13 + k * .3; r0, z0 = .017 * (1 - k * .17), (-.010 + k * .0052); vs = [bm.verts.new((r * math.cos(a + da), r * math.sin(a + da), z0 + dz)) for r, da, dz in ((r0 * .35, 0, 0), (r0 * .95, -.23, .001), (r0 * 1.1, 0, .0045), (r0 * .95, .23, .001))]; bm.faces.new(vs)
fme = bm2(bm, 'flower'); fms = [fme.copy() for _ in fm]; [m_.materials.append(f.m) for m_, f in zip(fms, fm)]
def flower(p, i): o = bpy.data.objects.new('f', fms[i % 3]); COL.objects.link(o); o.location = p; o.rotation_euler = (random.uniform(0, 6.3), random.uniform(0, 6.3), random.uniform(0, 6.3)); s = random.uniform(.8, 1.15); o.scale = (s, s, s)
for x0, x1, sag in ((-1.05, -.35, .13), (-.35, .16, .10), (.90, 1.05, .02)):
    for i in range(34): u = i / 33; flower((x0 + (x1 - x0) * u, .925 + random.uniform(-.006, .006), 1.675 - sag * 4 * u * (1 - u)), i // 2)
for x in ((.16,) if SHOT == 'i1' else (-.35, .16)): [flower((x + random.uniform(-.004, .004), .92 + random.uniform(-.006, .006), 1.66 - i * .021), i // 3) for i in range(12)]
CHg = grp('CH'); CH = CHg.__enter__(); cx = -.10; rod((cx, .93, 1.68), (cx + .02, .915, 1.40), .0012, blk); ball(.021, (cx + .021, .914, 1.375), plain('lemon', (.80, .62, .04), .42, Subsurface_Weight=.2), sc_=(1, 1, 1.18))
for i in range(6): z = 1.345 - i * .012; a = i * 1.1; tube([(cx + .021, .914, z), (cx + .021 + .03 * math.cos(a), .914 + .03 * math.sin(a), z - .006), (cx + .021 + .058 * math.cos(a), .914 + .058 * math.sin(a), z - .026)], .0052, plain('ch', (.035, .20, .015), .25), radii=[1, 1, .15], res=8)
CHg.__exit__()
quad(.62, .10, (.52, .972, 1.600), decal('nz', 's_nazar.png', .4, .35), rot=(rad(103), 0, 0))
SIGN_HI = 1 if SHOT == 'i1' else 0; exec(open(os.path.join(HERE, 'ghat.py')).read()); sun.parent = W0
D = {'a1': (2, 14), 'a3': (34, 14), 'd1': (176, 15), 'e1': (200, 15), 'e2': (196, 16), 'f1': (214, 16), 'f2': (220, 16), 'h1': (226, 16), 'i1': (47, 13), 'g1': (150, 15), 'b2': (150, 14), 'c1': (160, 14), 'l1': (122, 0)}[SHOT]
C = dict(a1=((.470, -.330, 1.385), (.455, .62, .930), 88, 2.8, .72, -1.5, -.35), a3=((.470, -.300, 1.370), (.455, .62, .900), 82, 2.8, .72, 1., -.35), d1=((.44, -.30, 1.36), (.36, .62, .83), 78, 2.8, .70, -1.5, -.25), e1=((.50, .36, 1.19), (.470, .79, .965), 36, 5., .45, 1.5, -.1),
  e2=((.33, -.16, 1.12), (.245, .46, .66), 50, 4., .62, -2, .1), f1=((.40, -.10, 1.02), (.215, .46, .67), 46, 4., .60, 2, .1), f2=((.10, .38, .98), (.215, .86, .720), 34, 6., .545, -2, .35), g1=((.70, .02, 1.02), (.925, .43, .47), 42, 5., .66, 2, .55), h1=((.44, -.14, 1.36), (.41, .60, .87), 56, 4., .75, 1, -.2), i1=((.40, -.20, 1.36), (.22, .75, 1.20), 66, 11., 9., -1, -.45), l1=((.52, -.42, 1.42), (.57, .55, .62), 84, 4., .85, 0, .1),
  b2=((.455, .40, .54), (.585, .905, .085), 50, 9., .55, 2, .3), c1=((.440, .40, .50), (.585, .905, .085), 50, 9., .58, -2, .3))[SHOT]
c_ = cam(C[0], C[1], C[2], C[3], C[4], roll=C[5]); CB = c_.matrix_basis.copy(); ex = C[6]
if PEDAL: light('AREA', (.42, .52, .80), (.57, .90, .1), 14, .16, (1, .86, .66)); light('AREA', (.0, .3, .5), (.6, .9, .1), 1.6, .5, (.7, .85, 1))
else: light('AREA', (-.9, -.7, 1.6), (.2, .4, .6), 3.0, .7, (1, .93, .82))
if SHOT in ('e2', 'f1', 'l1', 'd1'): light('AREA', (-.35, .0, 1.35), (.22, .44, .65), 5.0, .3, (1, .90, .74))
if SHOT == 'f2': light('AREA', (-.10, .25, 1.05), (.22, .86, .75), 2.6, .2, (1, .90, .74))
if HBH: light('AREA', (.45, .05, 1.45), (.93, .4, .4), 8.0, .25, (1, .90, .74))
if HORN: light('AREA', (.2, -.3, 1.7), (.5, .5, .8), 4.0, .4, (1, .93, .82))
SB = S_.matrix_basis.copy(); SBi = SB.inverted(); wob = lambda t, a: math.sin(t * 13.7 * a + 1) * .6 + math.sin(t * 21.3 * a) * .4; PV = V((.575, 1.05, .60)); GP_ = V((.177, .20, .06))
KM = {'b2': .15, 'c1': .15}
def needle(k, v, lo, hi): ND[k].rotation_euler = (0, 0, rad(225 - 270 * (v - lo) / (hi - lo)))
def tick(t):
    mv = D[1] > 0; W0.matrix_basis = place(D[0] + D[1] * t, 'ramp' if SHOT == 'l1' else 'road').inverted()
    a = rad(5) * wob(t, .35) + rad(2) * wob(t, 1) if mv else 0.
    if SHOT in ('a1', 'a3'): a += rad(16) * math.sin(t * 1.3)
    S_.matrix_basis = SB @ RZ_(a); PW.matrix_basis = SB @ RZ_(a) @ SBi
    sh = .0035 * mv * (.4 if PEDAL or SHOT in ('e1', 'f2') else 1); c_.matrix_basis = CB @ TR(sh * wob(t, 1.1), sh * wob(t + 3, 1.7), 0) @ RZ_(rad(.5) * wob(t, .4) * mv) @ RX(rad(.35) * wob(t + 1, .9) * mv)
    CH.matrix_basis = TR(cx, .93, 1.68) @ RY(rad(9) * math.sin(t * 5) * mv) @ RX(rad(8) * math.sin(t * 6.3 + 1) * mv + rad(5)) @ TR(-cx, -.93, -1.68)
    needle('v', {'e1': 58 + 34 * min(1, t / 1.5)}.get(SHOT, (0 if not mv else 74) + 1.2 * wob(t, .8) * mv), 0, 120); needle('r', (0 if not mv else 21) + .5 * wob(t, 1), 0, 30)
    k = 0.  # brake pedal: 1 = up, 0 = on the floor
    if SHOT == 'b2': k = 1 - ease((t - .25) / .9) - .10 * math.sin(max(0, t - 1.25) * 9) * (t > 1.25) * 0
    if SHOT == 'c1': k = .5 + .5 * math.cos(t * 2 * pi * 2.6)
    if PEDAL: q = rad(13) * k; about(BP, PV, RX(q)); w = V((.575, .925, .085)); d = (Matrix.Translation(PV) @ RX(q) @ Matrix.Translation(-PV)) @ w - w; FT.matrix_basis = Matrix.Translation(d) @ TR(*w) @ RX(q * .8) @ TR(*-w)
    if SHOT == 'a3': e = 1 - ease(t / .38); HR.location = (.16 * e, -.22 * e, -.05 * e); HL.location = (-.16 * e, -.22 * e, -.05 * e)
    gx = gy = 0.
    if SHOT == 'd1': gy = -3 + 12 * seg(t, .62, .86) - 11 * seg(t, 1.42, 1.68); gx = 3 * math.sin(pi * seg(t, .62, .86)) + 1.5 * seg(t, 1.42, 1.68); u = 1 - seg(t, .06, .54); HG.location = (V(wp((-R * .985, .055, 0))) - GPOS) * u + V((-.03, -.07, .03)) * math.sin(pi * u)
    if SHOT == 'e2': h = max(0, t - .25); gy = 7 * seg(t, .15, .4) + 1.3 * math.sin(t * 95) * (t > .4) * (1 if (t % .8) < .55 else .2) - 3.5 * abs(math.sin(t * 4.2)) * (t > .4)
    if SHOT == 'f1': gy = 9 * (1 - seg(t, .15, .55)); gx = 5 * math.sin(t * 16) * seg(t, .55, .7)
    if GEARH: about(GLe, GP_, RX(rad(gy + .4 * wob(t, 2) * mv)) @ RY(rad(gx)))
    if KEYH: e = 1 - ease(t / .55); KH.location = (-.040 - .07 * e + .006 * math.sin(t * 9), -.045 - .13 * e, -.050 - .06 * e); KH.rotation_euler = (0, 0, 0); KT.rotation_euler = (0, 0, rad(10) * abs(math.sin(t * 7)) * (t > .55)); KC.rotation_euler = (rad(8) * math.sin(t * 8), rad(16) * math.sin(t * 6.4), 0)
    if HORN: e = max(0, math.sin(t * 2 * pi * 2.1)) ** .5 if t > .12 else 0; HH.location = tuple((V(wp((0, 0, 1))) - V(wp((0, 0, 0)))) * (.105 * (1 - e) - .004) + V((-.17, -.10, .05)) * (1 - ease((t - .02) / .24)))
    if HBH:
        q = {'g1': 27 * ease((t - 1.35) / 1.95), 'l1': 27 * ease((t - 1.0) / .7)}[SHOT]; about(HBe, HB, RX(rad(q))); BT.location = tuple(hx * -.012 * (seg(t, .25, .5) if SHOT == 'g1' else 1)); TH.location = tuple(hx * .034 * (1 - (seg(t, .25, .5) if SHOT == 'g1' else 1)))
def live(t): HZb.inputs['Emission Strength'].default_value = 5. if HORN and t > .62 and (t * 2.6) % 1 < .55 else .15 if HORN else 0.
film(SHOT, [W0, S_, PW, c_, CH, ND['v'], ND['r'], BP, FT, HR, HL, GLe, HG, KH, KT, KC, HH, HBe, BT] + ([TH] if HBH else []), tick, float(os.environ.get('EXPO', ex)), live)
