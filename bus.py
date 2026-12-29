# old Indian hill bus, right-hand drive. x right, y forward, z up; cab floor z=0. Shots: gear | pedal
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit3d import *
SHOT = sys.argv[sys.argv.index('--') + 1]; random.seed(3)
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
    a0, a1 = sorted((s * .025, s * (W - .035))); gl = glass(f'ws{s}', .30, [(s * .62, .93, .16, .62)], scratch=.10); grid(lambda u, v: (a0 + (a1 - a0) * u, 1.150 - .172 * v, .955 + .735 * v), 2, 2, gl); c = [(a0, 1.150, .955), (a1, 1.150, .955), (a1, .978, 1.69), (a0, .978, 1.69)]
    for i in range(4): rod(c[i], c[(i + 1) % 4], .0085, blk)
    rod((s * .62, 1.185, .93), (s * .62 - .27, 1.150, 1.045), .0045, trim); web([(s * .62 - .52, 1.148, 1.005), (s * .62 - .27, 1.142, 1.045), (s * .62 - .02, 1.137, 1.080)], .012, .006, blk, (0, 1, 0))
grid(lambda u, v: (W - .01, .05 + 1.08 * u, .86 + 1.0 * v), 1, 1, glass('side', .16, scratch=.1))
# dashboard: vinyl shelf with foam showing, steel panel below, gauge box
n = 60; grid(lambda u, v: (-W + 2 * W * u, 1.14 - .34 * v, .945 - .035 * v + .004 * math.sin(u * 40) * v - (.03 * max(0, v - .86) / .14)), n, 12, dashm); web([(-W, .795, .895), (0, .79, .897), (W, .795, .895)], .055, .03, dashm, (0, 0, 1)); sheet([(-W, .80, .87), (W, .80, .87), (W, .92, .58), (-W, .92, .58)], wall)
G = bpy.data.objects.new('G', None); COL.objects.link(G); G.location = (.55, .790, .955); G.rotation_euler = (rad(66), 0, 0); G.scale = (1.12,) * 3
box((.52, .20, .10), (0, 0, -.052), trim, bev=.018, par=G); box((.50, .185, .004), (0, 0, .0), paint('plate', (.10, .105, .10), (.32, .31, .28), wear=.75, er=.003), par=G); light('AREA', (1.05, .20, 1.30), (.55, .79, .96), 1.3, .15, (1, .95, .85))
for x, y, r, t in ((-.085, .02, .058, 'g_speed'), (.085, .02, .058, 'g_rpm'), (-.200, .045, .032, 'g_oil'), (-.200, -.045, .032, 'g_temp'), (.200, .045, .032, 'g_fuel')):
    torus(r + .003, .006, (x, y, .005), chrome, par=G, sv=14); quad(2 * r, 2 * r, (x, y, .0045), decal(t, t + '.png', .5, 0, .10), par=G); g_ = cyl(r, .001, (x, y, .010), glass(t + 'gl', .05, scratch=.2), par=G, bev=0)
for i, x in enumerate((.155, .18, .205, .23)): cyl(.0065, .006, (x, -.05, .004), trim, par=G); rod((x, -.05, .004), (x, -.05 + (.008 if i % 2 else -.008), .028), .0025, chrome, .0038, par=G)
for i, c in enumerate(((.9, .05, .02), (.02, .25, .05), (.02, .25, .05), (.25, .15, .01))): cyl(.007, .006, (-.045 + i * .03, -.066, .004), plain(f'l{i}', c, .25, Emission_Color=(*c, 1), Emission_Strength=9. if i == 0 else .05), par=G)
quad(.14, .06, (.86, .855, .735), decal('chk', 's_check.png', wear=.6), rot=(rad(67), 0, rad(4))); quad(.27, .113, (-.5, .852, .74), decal('seats', 's_seats.png', wear=.8), rot=(rad(67.5), 0, 0))
quad(.17, .048, (-.12, .94, .947), tape, rot=(-.10, 0, .5)); quad(.055, .10, (.10, 1.0, .950), decal('tk2', 'ticket.png', .7), rot=(-.10, 0, -.4)); tube([(.86, .82, .93), (.92, .86, .955), (1.0, .95, .95), (1.10, 1.02, .955)], .003, blk); tube([(.28, .80, .93), (.20, .84, .935), (.17, .80, .90), (.19, .79, .78), (.24, .80, .70)], .0028, blk)
# steering: thin wheel 52 cm, black but rubbed shiny where hands hold, tape wound on
WC = V((.55, .47, .80)); S_ = bpy.data.objects.new('S', None); COL.objects.link(S_); S_.location = WC; S_.rotation_euler = (rad(33), 0, rad(-14)); bpy.context.view_layer.update(); wp = lambda p: tuple(S_.matrix_world @ V(p)); R = .258
rim = rubber('rim', (.016, .016, .017), .5, polish=[(wp((R, .05, 0)), .20), (wp((-R, .05, 0)), .20)], dust=.12); torus(R, .0145, (0, 0, 0), rim, par=S_, su=160, sv=24)
for i in range(150):  # moulded grips under the rim
    a = i / 150 * 2 * pi; ball(.0062, (R * math.cos(a), R * math.sin(a), -.0115), rim, S_, sc_=(1.25, .8, 1), seg=10)
for a in (90, 210, 330): a = rad(a); web([(.04 * math.cos(a), .04 * math.sin(a), -.030), (.14 * math.cos(a), .14 * math.sin(a), -.030), (R * math.cos(a), R * math.sin(a), 0)], .034, .010, trim, (-math.sin(a), math.cos(a), 0), S_)
cyl(.052, .045, (0, 0, -.022), blk, par=S_, r2=.044, bev=.008); cyl(.030, .012, (0, 0, .006), rubber('horn', (.02, .02, .02), .3, polish=[(wp((0, 0, .01)), .03)], dust=.05), par=S_, bev=.004); torus(.031, .0025, (0, 0, .004), chrome, par=S_, sv=10)
for a in [*range(118, 160, 3)] + [*range(28, 64, 2)]: torus(.0165, .0022, (R * math.cos(rad(a)), R * math.sin(rad(a)), 0), tape, rot=(pi / 2 + .12, 0, rad(a)), par=S_, su=20, sv=8)
rod(WC, (.475, 1.02, .02), .020, trim); rod((.52, .70, .52), (.475, 1.02, .0), .030, blk); rod(wp((.05, -.02, -.055)), wp((.19, -.05, -.05)), .006, trim); ball(.012, wp((.195, -.05, -.05)), blk)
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
GH = 1 if SHOT == 'gear' else 0; kn = V((.225, .445, .715)); tube([(.175, .20, .10), (.180, .205, .32), (.190, .245, .46), (.208, .345, .59), tuple(kn - V((.003, .018, .022)))], .0098, metal('lever', (.36, .36, .35), .3, .3), hi=GH); ball(.029, kn, rubber('knob', (.015, .015, .015), .4, polish=[(tuple(kn), .05)], dust=.02), hi=GH)
for i in range(6): torus(.060 - i * .007, .012, (.176, .20, .035 + i * .022), blk, sv=12)
# pedals: brake rubber worn through to steel in the middle
PD = SHOT == 'pedal'; press = 1 if PD else .3
for x, k in ((.40, 0), (.575, 1), (.745, 2)):
    dy, dz = (.085 * press, -.10 * press) if k == 1 else (0, 0); c = V((x, .84 + dy, .185 + dz)); w, h = (.10, .085) if k < 2 else (.065, .17); tl = rad(48 if k < 2 else 55); hi = 1 if (k == 1 and PD) else 0; up = V((0, math.cos(tl), math.sin(tl))); nn = V((0, -math.sin(tl), math.cos(tl)))
    box((w, h, .008), c, steel, (tl, 0, 0), .003, hi=hi); pr = rubber(f'pr{k}', (.022, .022, .022), .6, polish=[(tuple(c + nn * .008), .04)], dust=.5)
    for j in range(7 if k < 2 else 13):
        q = (j - (3 if k < 2 else 6)) * .0122
        if k == 1 and abs(q) < .015: [box((.026, .0055, .006), c + up * q + nn * .0065 + V((sx * .036, 0, 0)), pr, (tl, 0, 0), .0015, hi=hi) for sx in (-1, 1)]
        else: box((w - .006, .0072, .009), c + up * q + nn * .008, pr, (tl, 0, 0), .002, hi=hi)
    if k == 1: box((.040, .030, .0016), c + nn * .0046, clean, (tl, 0, 0), .0005, hi=hi)
    if k < 2: tube([tuple(c - nn * .006), (x, c.y + .10, c.z + .06), (x, 1.02, .40), (x, 1.05, .60)], .0105, steel, hi=hi)
    else: tube([tuple(c - nn * .01), (x, 1.0, .10), (x, 1.1, .06)], .008, steel)
for i in range(6): x = .28 + i * .05; tube([(x, .90, .60), (x + .02, .93, .47 - .02 * (i % 3)), (x + .10, .98, .52), (x + .17, 1.10, .40)], .0032 + .0015 * (i % 2), [blk, plain(f'w{i}', [(.4, .02, .02), (.35, .28, .02), (.02, .1, .3)][i % 3], .5)][i % 2])
tube([(.72, 1.13, .62), (.70, 1.12, .42), (.66, 1.12, .30), (.60, 1.12, .27)], .005, metal('pipe', (.45, .25, .12), .35, .2))
# you: seat edge, knees, shoes, arms
box((.50, .50, .13), (.55, -.10, .40), seat, bev=.045, seg=5); [wrinkle(bpy.data.objects[-1], 0, 1) for _ in ()]
sit = .515; kneeL, kneeR = V((.36, .40, .52)), V((.66, .42, .50)); footB = V((.575, .84 + .085 * press, .185 - .10 * press)); th, sh = .155, (.112 if PD else .135)
fr, fl = footB + V((0, -.075, .045)), V((.355, .60, .055))
if PD: fr = fr + V((.050, -.012, .006)); fl = V((.02, .34, .055)); kneeL = V((.05, .20, .52)); kneeR = V((.93, .52, .50))  # mid-pump: foot just lifting, worn pad visible
for hip, kn_, ft in ((V((.44, -.12, sit)), kneeL, fl + V((0, .0, .05))), (V((.66, -.12, sit)), kneeR, fr + V((.03 * PD, -.03 - .03 * PD, .05 + .075 * PD)))):
    for a, c, w in ((hip, kn_, th), (kn_, ft, sh)): d = c - a; o = box((w, w, d.length + w * .55), (a + c) / 2, jean, d.to_track_quat('Z', 'Y').to_euler(), .035, 5, sub=16); wrinkle(o, .012, .09, 4, lv=1, seed=int(w * 1000))
PD and box((.113, .264, .022), fr + V((0, .045, -.012)), blk, (rad(48), 0, 0), .008, 3); box((.11, .26, .085), fr + V((0, .02, .015)), shoe, (rad(48) if PD else rad(40), 0, 0), .028, 5); box((.11, .26, .085), fl, shoe, (0, 0, .05), .028, 5)
T_ = lambda a, b_: V(wp(a)) - V(wp(b_))
grip(wp((R * .985, .055, 0)), T_((R, .1, 0), (R, 0, 0)), T_((.55, 0, .8), (0, 0, 0)), (1.0, -.02, .70), skin, sleeve, redc, .0150, True, seed=2)
if GH: ax_ = kn - V((.208, .345, .59)); grip(kn - ax_.normalized() * .078, ax_, (-.30, -.70, .65), (-.06, .02, .60), skin, sleeve, redc, .0105, False, seed=5)
else: grip(wp((-R * .985, .055, 0)), T_((-R, .1, 0), (-R, 0, 0)), T_((-.55, 0, .8), (0, 0, 0)), (.12, -.05, .70), skin, sleeve, redc, .0150, False, seed=5)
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
for x in (-.35, .16): [flower((x + random.uniform(-.004, .004), .92 + random.uniform(-.006, .006), 1.66 - i * .021), i // 3) for i in range(12)]
cx = -.10; rod((cx, .93, 1.68), (cx + .02, .915, 1.40), .0012, blk); ball(.021, (cx + .021, .914, 1.375), plain('lemon', (.80, .62, .04), .42, Subsurface_Weight=.2), sc_=(1, 1, 1.18))
for i in range(6): z = 1.345 - i * .012; a = i * 1.1; tube([(cx + .021, .914, z), (cx + .021 + .03 * math.cos(a), .914 + .03 * math.sin(a), z - .006), (cx + .021 + .058 * math.cos(a), .914 + .058 * math.sin(a), z - .026)], .0052, plain('ch', (.035, .20, .015), .25), radii=[1, 1, .15], res=8)
quad(.62, .10, (.52, .972, 1.600), decal('nz', 's_nazar.png', .4, .35), rot=(rad(103), 0, 0))
# outside: the road runs down and turns left, hill on the left, valley on the right
RZ = -.95; SL = .0; xc = lambda y: 1.9 - max(0, y - 16) ** 2 / 70
fb = lambda p, o=5: sum(mnoise.noise(V(p) * 2 ** i) / 2 ** i for i in range(o))
def terr(x, y):
    s = x - xc(y); k = 1 / math.sqrt(1 + (max(0, y - 16) / 35) ** 2); s *= k; n_ = fb((x * .12, y * .12, 0))
    if s < -3.7: q = -3.7 - s; return RZ + min(q, .5) * -.3 + max(0, q - .5) * (1.15 + .35 * n_) + max(0, min(1, q)) * n_ * .9
    if s > 4.3: q = s - 4.3; return RZ - q * (.9 + .25 * n_) + min(1, q) * n_ * .8 
    return RZ + .02 * fb((x * .5, y * .5, 2)) - abs(s) * .012
HAZ = (.60, .72, .86)
def far(b, k, d0, d1, mx=.94, st=2.4, nrm=None): cd = b.n('ShaderNodeCameraData'); hz = b.f('MULTIPLY', b.f('POWER', b.rng(cd.outputs['View Distance'], d0, d1), .7), mx); em = b.n('ShaderNodeEmission'); b.set(em.inputs[0], HAZ); em.inputs[1].default_value = st; df = b.n('ShaderNodeBsdfDiffuse'); b.set(df.inputs[0], k); nrm is not None and b.set(df.inputs[2], nrm); b.surf(b.mixs(hz, df.outputs[0], em.outputs[0]))
b = N('terr'); at = b.n('ShaderNodeAttribute', attribute_name='s'); s_ = at.outputs['Fac']; big = b.noise(.25, 7, .65); fine = b.noise(6, 6, .7); soil = b.mix(b.rng(fine, .35, .7), (.20, .125, .065), (.36, .25, .15)); grass = b.mix(b.rng(fine, .3, .7), (.045, .085, .018), (.14, .17, .045)); rock = b.mix(b.rng(b.noise(2.2, 8, .72), .38, .62), (.075, .062, .050), (.30, .25, .19)); soil = b.mix(b.rng(b.noise(.5, 6, .7), .44, .56), soil, rock); land = b.mix(b.rng(big, .47, .60), soil, grass)
asp = b.mix(b.rng(fine, .3, .75), (.055, .054, .053), (.13, .125, .118)); asp = b.mix(b.rng(b.noise(.6, 5, .6), .52, .6, 0, .7), asp, (.035, .035, .036)); asp = b.mix(b.f('MULTIPLY', b.rng(b.f('ABSOLUTE', s_), 2.7, 3.5), b.rng(fine, .2, .6, .5, 1)), asp, (.34, .25, .16)); ln = b.f('MULTIPLY', b.rng(b.f('ABSOLUTE', s_), .055, .07, 1, 0), b.rng(b.noise(3, 6, .7), .42, .55)); asp = b.mix(ln, asp, (.62, .60, .55)); far(b, b.mix(b.rng(b.f('ABSOLUTE', s_), 3.5, 3.9), asp, land), 120, 3000, nrm=b.bump(b.f('ADD', b.noise(1.3, 9, .72), b.f('MULTIPLY', b.noise(14, 6, .7), .10)), .9, .5))
xs = np.concatenate([np.arange(-50, -8, 1.), np.arange(-8, 9, .22), np.arange(9, 90, 1.4)]); ys = np.concatenate([np.arange(0, 60, .35), np.arange(60, 150, 1.)]); vs = []; sv = []
for y in ys:
    k = 1 / math.sqrt(1 + (max(0, y - 16) / 35) ** 2)
    for x in xs: X = x / k + (xc(y) if y > 16 else 1.9); vs.append((X, y, terr(X, y))); sv.append((X - xc(y)) * k)
nx = len(xs); me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(len(ys) - 1) for i in range(nx - 1)]); a_ = me.attributes.new('s', 'FLOAT', 'POINT'); a_.data.foreach_set('value', np.array(sv, 'f4')); obj('terr', me, b.m)
b = N('mnt'); far(b, b.mix(b.rng(b.noise(.004, 7, .65), .40, .60), (.050, .085, .030), (.21, .17, .10)), 150, 5200)
def mnt(u, v): x = -4200 + 8400 * u; y = 260 + 6000 * v ** 1.6; r = 1 - abs(fb((x / 900, y / 900, 7), 7)); r2 = fb((x / 260, y / 260, 3), 5); return (x, y, -330 + r * (260 + 640 * v) + r2 * 70 - 260 * math.exp(-(x / 700 - .25) ** 2) * (1 - v))
grid(mnt, 230, 150, b.m)
yb = [paint('py', (.62, .42, .03), (.25, .22, .18), wear=.7, dirt=.8, er=.02), paint('pk', (.03, .03, .03), (.25, .22, .18), wear=.7, er=.02)]
y = 4.
while y < 75:
    k = math.sqrt(1 + (max(0, y - 16) / 35) ** 2); x = xc(y) + 3.95 * k; box((.34, .85, .62), (x, y, RZ + .24), yb[int(y / 1.5) % 2], (random.uniform(-.04, .04), random.uniform(-.05, .05), math.atan(max(0, y - 16) / 35) + random.uniform(-.05, .05)), .05, 3); y += 1.5 / k
tr = N('pine'); far(tr, tr.mix(tr.noise(1.5), (.025, .058, .020), (.075, .125, .040)), 60, 2500); trunk = plain('trunk', (.07, .045, .03), .9)
def pine(seed):
    random.seed(seed); bm = bmesh.new(); H_ = 9.
    for L in range(17):
        z = 1.6 + L * .45; r = 2.5 * (1 - L / 17.6) * random.uniform(.85, 1.1)
        for j in range(22):
            a = 2 * pi * (j + random.random()) / 22; R_ = r * random.uniform(.75, 1.1); w = .20 + .13 * r; c, s = math.cos(a), math.sin(a); p = [(0, 0, z + .22), (R_ * .55 * c - w * s, R_ * .55 * s + w * c, z - .02), (R_ * c, R_ * s, z - .28), (R_ * .55 * c + w * s, R_ * .55 * s - w * c, z - .02)]; bm.faces.new([bm.verts.new(q) for q in p])
    me = bm2(bm, 'pine'); me.materials.append(tr.m); return me
P = [pine(i) for i in range(4)]; random.seed(8); cnt = 0
while cnt < 420:
    y = random.uniform(9, 150); x = random.uniform(-55, 95); k = 1 / math.sqrt(1 + (max(0, y - 16) / 35) ** 2); s = (x - xc(y)) * k
    if -5.2 < s < 7 or fb((x * .05, y * .05, 5)) < -.12: continue
    o = bpy.data.objects.new('p', P[cnt % 4]); COL.objects.link(o); o.location = (x, y, terr(x, y) - .3); q = random.uniform(.55, 1.15); o.scale = (q, q, q * random.uniform(.9, 1.2)); o.rotation_euler = (0, 0, random.uniform(0, 6.3)); cnt += 1
# --- light: one hard sun ahead and to the right
sun, sd = sky(rad(28), rad(40), 1.6, clouds=.5, cs=.8, haze=(.66, .77, .88), lit=.55); sun.data.energy = 17
if SHOT == 'gear': cam((.470, -.330, 1.385), (.455, .62, .895), 88, 2.8, .72, roll=-1.5); light('AREA', (-.9, -.7, 1.6), (.2, .4, .6), 3.0, .7, (1, .93, .82)); ex = -.35
else: cam((.500, .40, .56), (.595, .905, .115), 50, 9., .55, roll=2); light('AREA', (.42, .52, .80), (.57, .90, .1), 14, .16, (1, .86, .66)); light('AREA', (.0, .3, .5), (.6, .9, .1), 1.6, .5, (.7, .85, 1)); ex = .3
render('bus_' + SHOT, float(os.environ.get('EXPO', ex)))
