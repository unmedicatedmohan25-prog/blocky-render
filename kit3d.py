# small bpy kit: shapes in metres, worn materials, blocky people, outline masks, render. Z up.
import bpy, bmesh, math, os, sys, random, time
import numpy as np
from mathutils import Vector as V, Matrix, Euler, noise as mnoise
HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.path.join(HERE, 'tex'); rad = math.radians; pi = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; COL = sc.collection; HI = {}

class N:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.n('ShaderNodeOutputMaterial')
    def n(s, k, **a):
        x = s.t.nodes.new(k)
        for q, v in a.items(): setattr(x, q, v)
        return x
    def set(s, sock, v):
        if v is None: return
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        elif sock.type == 'RGBA': sock.default_value = (v, v, v, 1) if isinstance(v, (int, float)) else (*v[:3], 1)
        else: sock.default_value = v
    def co(s, k='Object'): return s.n('ShaderNodeTexCoord').outputs[k]
    def map(s, v, scale=(1, 1, 1), rot=(0, 0, 0), loc=(0, 0, 0)): x = s.n('ShaderNodeMapping'); s.set(x.inputs[0], v); x.inputs['Scale'].default_value = scale; x.inputs['Rotation'].default_value = rot; x.inputs['Location'].default_value = loc; return x.outputs[0]
    def noise(s, sc_, det=5, rough=.55, st=None, v=None, dist=0): x = s.n('ShaderNodeTexNoise'); v = v or s.co(); v = s.map(v, st) if st else v; s.set(x.inputs['Vector'], v); x.inputs['Scale'].default_value = sc_; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist; return x.outputs[0]
    def crack(s, sc_, w=.02, v=None):  # thin dark lines between broken cells
        x = s.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); a = s.n('ShaderNodeVectorMath', operation='ADD'); s.set(a.inputs[0], v or s.co()); q = s.n('ShaderNodeTexNoise'); s.set(q.inputs[0], v or s.co()); q.inputs['Scale'].default_value = sc_ * 1.5; m = s.n('ShaderNodeVectorMath', operation='SCALE'); s.set(m.inputs[0], q.outputs[1]); m.inputs['Scale'].default_value = .5 / sc_; s.set(a.inputs[1], m.outputs[0]); s.set(x.inputs['Vector'], a.outputs[0]); x.inputs['Scale'].default_value = sc_; return s.rng(x.outputs[0], 0, w, 1, 0)
    def rng(s, v, a, b, lo=0., hi=1.): x = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.set(x.inputs[0], v); [s.set(x.inputs[i + 1], q) for i, q in enumerate((a, b, lo, hi))]; return x.outputs[0]
    def f(s, op, a, b=0.): x = s.n('ShaderNodeMath', operation=op); s.set(x.inputs[0], a); s.set(x.inputs[1], b); return x.outputs[0]
    def mix(s, k, a, b, mode='MIX'): x = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.set(x.inputs[0], k); s.set(x.inputs[6], a); s.set(x.inputs[7], b); return x.outputs[2]
    def edge(s, r=.004, lo=.01, hi=.09): bv = s.n('ShaderNodeBevel', samples=4); bv.inputs[0].default_value = r; g = s.n('ShaderNodeNewGeometry'); d = s.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); s.set(d.inputs[0], bv.outputs[0]); s.set(d.inputs[1], g.outputs['Normal']); return s.rng(s.f('SUBTRACT', 1., d.outputs['Value']), lo, hi)
    def ao(s, d=.03): x = s.n('ShaderNodeAmbientOcclusion', samples=6); x.inputs['Distance'].default_value = d; return x.outputs['AO']
    def bump(s, h, st=.3, d=.001, nrm=None): x = s.n('ShaderNodeBump'); x.inputs['Strength'].default_value = st; x.inputs['Distance'].default_value = d; s.set(x.inputs['Height'], h); s.set(x.inputs['Normal'], nrm); return x.outputs[0]
    def near(s, p, r, soft=.5):  # 1 close to a world point: wear only where hands and feet touch
        g = s.n('ShaderNodeNewGeometry'); d = s.n('ShaderNodeVectorMath', operation='DISTANCE'); s.set(d.inputs[0], g.outputs['Position']); d.inputs[1].default_value = p; return s.rng(d.outputs['Value'], r * (1 - soft), r, 1, 0)
    def img(s, f, v=None, **k): x = s.n('ShaderNodeTexImage', **k); x.image = bpy.data.images.load(os.path.join(TEX, f), check_existing=True); s.set(x.inputs[0], v or s.co('UV')); return x
    def bsdf(s, col, rough=.5, metal=0., nrm=None, **k):
        x = s.n('ShaderNodeBsdfPrincipled'); s.set(x.inputs['Base Color'], col); s.set(x.inputs['Roughness'], rough); s.set(x.inputs['Metallic'], metal); s.set(x.inputs['Normal'], nrm)
        for q, v in k.items(): s.set(x.inputs[q.replace('_', ' ')], v)
        s.t.links.new(x.outputs[0], s.out.inputs[0]); return x
    def surf(s, sh): s.t.links.new(sh, s.out.inputs[0])
    def mixs(s, k, a, b): x = s.n('ShaderNodeMixShader'); s.set(x.inputs[0], k); s.t.links.new(a, x.inputs[1]); s.t.links.new(b, x.inputs[2]); return x.outputs[0]

def paint(name, col, under=(.16, .07, .03), rough=.42, wear=.6, dirt=.7, er=.006, touch=(), layer2=None, dust=.25):
    """20-year-old gloss paint: rust chips on edges, an older coat below, streaks, grease in corners, polished where touched"""
    b = N(name); big = b.noise(4, 6, .6); mid = b.noise(22, 6, .65); fine = b.noise(140, 4)
    e = b.edge(er); chip = b.f('MULTIPLY', e, b.rng(b.f('ADD', b.f('MULTIPLY', mid, .8), b.f('MULTIPLY', big, .3)), .60 - wear * .2, .66 - wear * .16)); spots = b.rng(b.f('ADD', b.f('MULTIPLY', mid, .7), b.f('MULTIPLY', big, .5)), .80 - .10 * wear, .82 - .10 * wear); chip = b.f('MAXIMUM', chip, spots)
    for p, r in touch: chip = b.f('MAXIMUM', chip, b.f('MULTIPLY', b.near(p, r), b.rng(mid, .42, .52)))
    k = b.mix(b.rng(big, .3, .7, 0, .4), col, [c * .62 for c in col]); k = b.mix(b.rng(fine, .4, .8, 0, .18), k, [min(1, c * 1.3 + .05) for c in col])
    halo = b.rng(chip, .0, .5); 
    if layer2: k = b.mix(b.f('MULTIPLY', b.rng(b.f('ADD', b.f('MULTIPLY', mid, .7), b.f('MULTIPLY', big, .5)), .68, .70), .9), k, layer2)
    rust = b.mix(b.rng(fine, .3, .7), under, [c * .35 for c in under]); k = b.mix(chip, k, rust)
    grime = b.f('MULTIPLY', b.rng(b.ao(.05), .35, .95, 1, 0), dirt); k = b.mix(grime, k, (.022, .017, .012)); st = b.noise(3, 5, .6, (14, 14, .8)); k = b.mix(b.rng(st, .5, .75, 0, .35 * dirt), k, (.05, .035, .02))
    g = b.n('ShaderNodeNewGeometry'); z = b.n('ShaderNodeSeparateXYZ'); b.set(z.inputs[0], g.outputs['Normal']); k = b.mix(b.f('MULTIPLY', b.rng(z.outputs[2], .4, .95), b.rng(mid, .3, .7, dust * .5, dust)), k, (.42, .34, .24))
    r = b.mix(chip, b.rng(mid, .3, .7, rough - .1, rough + .16), .85); h = b.f('SUBTRACT', b.f('MULTIPLY', b.noise(60, 3), .4), chip); b.bsdf(k, r, 0., b.bump(h, .35, .0012)); return b.m
def metal(name, col=(.55, .55, .54), rough=.28, rust=.25, oil=0.):
    b = N(name); mid = b.noise(30, 6, .65); fine = b.noise(200, 3, .6, (1, 1, 14)); rs = b.rng(b.f('ADD', b.f('MULTIPLY', mid, .8), b.f('MULTIPLY', b.rng(b.ao(.03), .3, .9, 1, 0), .25)), .66 - rust * .25, .74 - rust * .2)
    if rust <= 0: rs = 0.
    k = b.mix(b.rng(mid, .3, .7, 0, .35), col, [c * .55 for c in col]); k = b.mix(rs, k, (.13, .055, .022)); 
    if oil: k = b.mix(b.rng(b.f('ADD', b.noise(9, 5), b.rng(b.ao(.06), .3, .9, .3, 0)), .55, .8, 0, oil), k, (.018, .010, .004))
    b.bsdf(k, b.f('ADD', b.mix(rs, b.rng(fine, .3, .7, rough - .06, rough + .12), .8), 0.), b.mix(rs, 1., 0.), b.bump(b.f('ADD', b.f('MULTIPLY', fine, .3), b.f('MULTIPLY', rs, .8)), .18, .0006), Coat_Weight=.6 * oil, Coat_Roughness=.12); return b.m
def rubber(name, col=(.018, .018, .019), rough=.62, polish=(), crack=0., dust=.3):
    b = N(name); mid = b.noise(25, 5); fine = b.noise(500, 3); k = b.mix(b.rng(mid, .35, .75, 0, dust), col, (.20, .165, .12)); r = b.rng(mid, .3, .7, rough - .08, rough + .15); h = b.f('MULTIPLY', fine, .5)
    for p, rr in polish: q = b.near(p, rr, .7); r = b.mix(q, r, .16); k = b.mix(q, k, [c * 1.4 for c in col]); h = b.f('MULTIPLY', h, b.f('SUBTRACT', 1., q))
    if crack: c = b.f('MULTIPLY', b.crack(crack, .03), b.rng(b.noise(5), .42, .58)); k = b.mix(c, k, (.16, .12, .075)); h = b.f('SUBTRACT', h, b.f('MULTIPLY', c, 2.5))
    b.bsdf(k, r, 0., b.bump(h, .5, .0012)); return b.m
def cloth(name, col, col2=None, sc_=900, fade=(), fray=0., trans=0., rough=.9, big=3.):
    b = N(name); u = b.co(); w1 = b.n('ShaderNodeTexWave', bands_direction='X'); w2 = b.n('ShaderNodeTexWave', bands_direction='Z'); 
    for w in (w1, w2): b.set(w.inputs[0], u); w.inputs['Scale'].default_value = sc_ / 6.3; w.inputs['Distortion'].default_value = .6
    wv = b.f('MULTIPLY', w1.outputs[1], w2.outputs[1]); bg = b.noise(big, 6, .6); k = b.mix(b.rng(bg, .35, .7), col, col2 or [c * .6 for c in col]); k = b.mix(b.f('MULTIPLY', wv, .35), k, [min(1, c * 1.7 + .03) for c in col])
    for p, r in fade: k = b.mix(b.f('MULTIPLY', b.near(p, r, .8), .7), k, [min(1, .18 + c * .8) for c in col])
    k = b.mix(b.rng(b.ao(.04), .3, .9, .5, 0), k, (.02, .016, .012)); k = b.mix(b.rng(b.noise(14, 5), .55, .75, 0, .3), k, (.12, .09, .06)); s = b.bsdf(k, rough, 0., b.bump(b.f('ADD', wv, b.f('MULTIPLY', b.noise(35, 4), 1.2)), .5, .0012), Sheen_Weight=.25)
    if trans: t = b.n('ShaderNodeBsdfTranslucent'); b.set(t.inputs[0], k); b.surf(b.mixs(trans, s.outputs[0], t.outputs[0]))
    return b.m
def plain(name, col, rough=.5, metal=0., **k): b = N(name); b.bsdf(col, rough, metal, **k); return b.m
def toy(name, col, skin=False): b = N(name); b.bsdf(col, .45, 0., b.bump(b.noise(300, 3), .06, .0006), Subsurface_Weight=.12 if skin else 0., Subsurface_Scale=.02); return b.m
def decal(name, f, rough=.45, wear=.3, emit=0., dirt=.35):  # printed picture with alpha, scuffed
    b = N(name); t = b.img(f); k = b.mix(b.rng(b.noise(12, 6), .4, .8, 0, dirt), t.outputs[0], (.14, .11, .07)); a = t.outputs[1]
    if wear: a = b.f('MULTIPLY', a, b.rng(b.noise(45, 6, .7), .30 + wear * .12, .36 + wear * .12))
    x = b.bsdf(k, rough); b.set(x.inputs['Alpha'], a)
    if emit: b.set(x.inputs['Emission Color'], t.outputs[0]); x.inputs['Emission Strength'].default_value = emit
    return b.m
def glass(name, dust=.0, arcs=(), col=(.95, .98, .97), scratch=.0):
    b = N(name); tr = b.n('ShaderNodeBsdfTransparent'); b.set(tr.inputs[0], col); gl = b.n('ShaderNodeBsdfGlossy'); gl.inputs[1].default_value = .02; fr = b.n('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.35; s = b.mixs(b.f('MULTIPLY', fr.outputs[0], .7), tr.outputs[0], gl.outputs[0])
    if dust or scratch:
        d = b.f('MULTIPLY', b.rng(b.f('ADD', b.f('MULTIPLY', b.noise(3, 7, .65), .6), b.f('MULTIPLY', b.noise(160, 3), .4)), .34, .68, .25, 1), dust); g = b.n('ShaderNodeNewGeometry'); z = b.n('ShaderNodeSeparateXYZ'); b.set(z.inputs[0], g.outputs['Position'])
        for (px, pz, r0, r1) in arcs:  # wiper sweep: cleaner fan with streaks
            dx = b.f('SUBTRACT', z.outputs[0], px); dz = b.f('SUBTRACT', z.outputs[2], pz); q = b.f('SQRT', b.f('ADD', b.f('MULTIPLY', dx, dx), b.f('MULTIPLY', dz, dz))); inn = b.f('MULTIPLY', b.rng(q, r0, r0 + .01), b.rng(q, r1 - .008, r1, 1, 0)); w = b.n('ShaderNodeTexNoise'); cv = b.n('ShaderNodeCombineXYZ'); b.set(cv.inputs[0], b.f('MULTIPLY', q, 90)); b.set(w.inputs[0], cv.outputs[0]); d = b.f('MULTIPLY', d, b.f('SUBTRACT', 1., b.f('MULTIPLY', inn, b.rng(w.outputs[0], .4, .6, .55, .9))))
        if scratch: d = b.f('MAXIMUM', d, b.f('MULTIPLY', b.f('MAXIMUM', b.rng(b.noise(20, 3, .6, (1, 30, 30)), .70, .72), b.rng(b.noise(17, 3, .6, (26, 1.5, 26)), .70, .72)), scratch))
        df = b.n('ShaderNodeBsdfDiffuse'); b.set(df.inputs[0], (.75, .66, .52)); tl = b.n('ShaderNodeBsdfTranslucent'); b.set(tl.inputs[0], (.85, .76, .60)); s = b.mixs(d, s, b.mixs(.55, df.outputs[0], tl.outputs[0]))
    b.surf(s); return b.m

def obj(name, me, mat, loc=(0, 0, 0), rot=(0, 0, 0), par=None, hi=0, smooth=True):
    o = bpy.data.objects.new(name, me); COL.objects.link(o); o.location = loc; o.rotation_euler = rot
    if mat is not None: me.materials.append(mat)
    if smooth and hasattr(me, 'polygons'): me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    if par: o.parent = par
    if hi: HI.setdefault(hi, []).append(o)
    return o
def bm2(bm, name): bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return me
def flatn(o, ang=35): o.data.set_sharp_from_angle(angle=rad(ang)); return o
def box(sz, loc=(0, 0, 0), mat=None, rot=(0, 0, 0), bev=.006, seg=3, par=None, hi=0, taper=None, sub=0, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        t = 1 if not taper or v.co.z < 0 else taper; v.co = V((v.co.x * sz[0] * t, v.co.y * sz[1] * t, v.co.z * sz[2]))
    if sub: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True)
    me = bm2(bm, name); o = obj(name, me, mat, loc, rot, par, hi); b = min(bev, min(sz) * .49)
    if b > 0: m = o.modifiers.new('b', 'BEVEL'); m.width = b; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = rad(40)
    flatn(o, 40); return o
def cyl(r, h, loc=(0, 0, 0), mat=None, rot=(0, 0, 0), r2=None, seg=48, bev=.0015, par=None, hi=0, name='cyl'):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); o = obj(name, bm2(bm, name), mat, loc, rot, par, hi)
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = 2; m.limit_method = 'ANGLE'; m.angle_limit = rad(50)
    flatn(o, 40); return o
def rod(a, c, r, mat, r2=None, par=None, hi=0, seg=24, bev=.001): a, c = V(a), V(c); return cyl(r, (c - a).length, (a + c) / 2, mat, (c - a).to_track_quat('Z', 'Y').to_euler(), r2, seg, bev, par, hi, 'rod')
def ball(r, loc, mat, par=None, hi=0, sc_=(1, 1, 1), seg=32): bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r); [setattr(v, 'co', V((v.co.x * sc_[0], v.co.y * sc_[1], v.co.z * sc_[2]))) for v in bm.verts]; return obj('ball', bm2(bm, 'ball'), mat, loc, (0, 0, 0), par, hi)
def torus(R, r, loc, mat, rot=(0, 0, 0), par=None, hi=0, a0=0, a1=2 * pi, su=96, sv=20, sq=1.):
    full = abs(a1 - a0 - 2 * pi) < 1e-6; nu = su if full else su + 1; vs = [((R + r * math.cos(t)) * math.cos(a), (R + r * math.cos(t)) * math.sin(a) , r * sq * math.sin(t)) for i in range(nu) for a in [a0 + (a1 - a0) * i / su] for j in range(sv) for t in [2 * pi * j / sv]]
    fs = [(i * sv + j, ((i + 1) % nu) * sv + j, ((i + 1) % nu) * sv + (j + 1) % sv, i * sv + (j + 1) % sv) for i in range(su) for j in range(sv)]; me = bpy.data.meshes.new('torus'); me.from_pydata(vs, [], fs); return obj('torus', me, mat, loc, rot, par, hi)
def tube(pts, r, mat, par=None, hi=0, res=12, cyc=False, radii=None, flat=1., name='tube'):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.resolution_u = res; cu.use_fill_caps = True; s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = cyc
    for i, (q, p) in enumerate(zip(s.bezier_points, pts)): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'; q.radius = radii[i] if radii else 1
    o = bpy.data.objects.new(name, cu); COL.objects.link(o); cu.materials.append(mat); o.parent = par
    if hi: HI.setdefault(hi, []).append(o)
    return o
def quad(w, h, loc, mat, rot=(0, 0, 0), par=None, hi=0, nx=1, ny=1, name='quad'):  # faces +Z, UV 0..1
    vs = [((i / nx - .5) * w, (j / ny - .5) * h, 0) for j in range(ny + 1) for i in range(nx + 1)]; fs = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); uv = me.uv_layers.new(); [setattr(uv.data[l.index], 'uv', (vs[l.vertex_index][0] / w + .5, vs[l.vertex_index][1] / h + .5)) for l in me.loops]; return obj(name, me, mat, loc, rot, par, hi)
def grid(fn, nu, nv, mat, uvfn=None, name='grid', par=None, hi=0):  # fn(u,v)->xyz for u,v in 0..1
    vs = [tuple(fn(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]; fs = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); uv = me.uv_layers.new(); idx = np.zeros(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', idx); U = np.stack([(idx % (nu + 1)) / nu, (idx // (nu + 1)) / nv], 1).astype('f4'); uv.data.foreach_set('uv', U.ravel()); return obj(name, me, mat, par=par, hi=hi)
def web(pts, w, th, mat, side=(1, 0, 0), par=None, hi=0, twist=None, n=80, name='web'):  # flat strap along points
    P = [V(p) for p in pts]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    def at(t):
        t = t * L[-1]; i = max(0, min(len(P) - 2, next((k for k in range(len(L) - 1) if t <= L[k + 1]), len(P) - 2))); q = (t - L[i]) / max(1e-9, L[i + 1] - L[i]); p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; return .5 * ((2 * p1) + (p2 - p0) * q + (2 * p0 - 5 * p1 + 4 * p2 - p3) * q * q + (3 * p1 - p0 - 3 * p2 + p3) * q ** 3)
    vs, fs = [], []; pr = [(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)]
    for i in range(n + 1):
        t = i / n; c = at(t); d = (at(min(1, t + .01)) - at(max(0, t - .01))).normalized(); s = V(side); s = (s - d * s.dot(d)).normalized()
        if twist: s = Matrix.Rotation(twist(t), 3, d) @ s
        nn = d.cross(s); vs += [tuple(c + s * a * w + nn * b * th) for a, b in pr]
    fs = [(i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j) for i in range(n) for j in range(4)] + [(3, 2, 1, 0), tuple(n * 4 + j for j in range(4))]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); uv = me.uv_layers.new(); ux = [0, 1, 1, 0]; [setattr(uv.data[l.index], 'uv', (ux[l.vertex_index % 4], (l.vertex_index // 4) / n * L[-1] / w)) for l in me.loops]; o = obj(name, me, mat, par=par, hi=hi); m = o.modifiers.new('b', 'BEVEL'); m.width = th * .3; m.segments = 2; m.limit_method = 'ANGLE'; m.angle_limit = rad(50); flatn(o, 50); return o
def wrinkle(o, st, size, depth=3, axis='NORMAL', lv=0, seed=0):
    if lv: m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = lv; m.subdivision_type = 'SIMPLE'
    t = bpy.data.textures.new('w', 'CLOUDS'); t.noise_scale = size; t.noise_depth = depth; m = o.modifiers.new('d', 'DISPLACE'); m.texture = t; m.strength = st; m.mid_level = .5; m.direction = axis; m.texture_coords = 'OBJECT'; e = bpy.data.objects.new('e', None); COL.objects.link(e); e.location = (seed * 1.7, seed * .9, seed * 2.3); m.texture_coords_object = e; return o
def arm(elbow, wrist, tip, skin, sleeve, cuff=None, w=.105, par=None, sl=.62, hi=0, flap=.008, seed=1, up=(0, 0, 1), hl=None):
    """blocky arm: square sleeve, coloured cuff, one square hand with no fingers"""
    e, r, t = V(elbow), V(wrist), V(tip); d = (r - e); q = d.to_track_quat('Z', 'Y').to_euler(); s = box((w, w, d.length), (e + r) / 2, sleeve, q, .022, 5, par, hi, sub=18, name='sleeve'); s.modifiers.remove(s.modifiers['b']) if False else None
    if flap: wrinkle(s, flap, .055, 4, lv=1, seed=seed)
    if cuff: box((w * 1.1, w * 1.1, .035), r, cuff, q, .012, 4, par, hi, name='cuff')
    h = t - r; return box((w * .86, w * .86, h.length + .05), r + h * .5 - h.normalized() * .02, skin, h.to_track_quat('Z', 'Y').to_euler(), .026, 6, par, hi, name='hand')
def grip(p, axis, back, elbow, skin, sleeve, cuff, r=.012, right=True, par=None, w=.098, flap=.008, seed=1, thumb=True):
    """blocky hand that really holds something: palm, four chunky fingers folded round the bar, thumb closing from the other side"""
    p = V(p); X = V(axis).normalized(); Z = V(back); Z = (Z - X * Z.dot(X)).normalized(); Y = Z.cross(X)
    if (V(elbow) - p).dot(Y) > 0: X = -X; Y = -Y
    M = Matrix((X, Y, Z)).transposed().to_4x4(); M.translation = p; H = bpy.data.objects.new('hand', None); COL.objects.link(H); H.parent = par; H.matrix_basis = M; t = .027; g = r + t / 2
    b_ = lambda sz, loc, rot=(0, 0, 0), bv=.0085: box(sz, loc, skin, rot, bv, 5, H, name='hand')
    b_((.088, .082, .034), (0, -.036, g + .002), (rad(6), 0, 0), .012); b_((.074, .040, .034), (0, -.088, g + .006), (rad(4), 0, 0), .011)
    for k in range(4):
        x = (-1.5 + k) * .0218; L = (.040, .048, .050, .046)[k if right else 3 - k]; j = (k * 7 % 3 - 1) * .0015
        b_((.0205, .034, t), (x, .012 + r * .35, g + .001 + j), (rad(-24), 0, 0)); b_((.0202, t * .94, r * 2 + t * .95), (x, g + .004 + j, -.002), (rad(6), 0, 0)); b_((.0198, L * .8, t * .9), (x, r * .15 + .002, -g + .001), (rad(4), 0, 0))
    s = -1 if right else 1; thumb and b_((.024, .052, .027), (s * .047, -.040, g - .020), (rad(-18), 0, s * rad(-14)), .010); thumb and b_((.023, .046, .024), (s * .040, .000, -r * .2 - .006), (rad(-52), 0, s * rad(16)), .010)
    wr = M @ V((0, -.112, g + .006)); wr2 = wr + (V(elbow) - wr).normalized() * .035; d = V(elbow) - wr2; q = (-d).to_track_quat('Z', 'Y').to_euler(); o = box((w, w, d.length), (V(elbow) + wr2) / 2, sleeve, q, .022, 5, par, sub=18, name='sleeve')
    if flap: wrinkle(o, flap, .055, 4, lv=1, seed=seed)
    box((.066, .060, .07), (wr + wr2) / 2, skin, q, .014, 4, par, name='wrist'); box((w * 1.08, w * 1.08, .032), wr2, cuff, q, .012, 4, par, name='cuff'); return wr2
def light(kind, loc, look, e, size=.5, col=(1, 1, 1), cam=False): l = bpy.data.lights.new('l', kind); l.energy = e; l.color = col; o = bpy.data.objects.new('l', l); COL.objects.link(o); o.location = loc; o.rotation_euler = (V(look) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); (setattr(l, 'size', size) if kind == 'AREA' else setattr(l, 'angle', size) if kind == 'SUN' else setattr(l, 'shadow_soft_size', size)); o.visible_camera = cam; return o
def sky(az, el, strength=.12, turb=1.5, sun=True, clouds=0., cs=1., haze=None, lit=1.):
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; t = w.node_tree; t.nodes.clear(); b = N('tmp'); b.t = t; b.out = b.n('ShaderNodeOutputWorld'); g = b.co('Generated'); s = b.n('ShaderNodeSeparateXYZ'); b.set(s.inputs[0], g); z = b.f('MAXIMUM', s.outputs[2], 0.)
    k = b.mix(b.f('POWER', b.rng(z, 0, .8), .5), haze or (.62, .74, .88), (.055, .17, .52)); d = b.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); b.set(d.inputs[0], g); sd = V((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))); d.inputs[1].default_value = sd; c = d.outputs['Value']; k = b.mix(b.f('MULTIPLY', b.f('POWER', b.f('MAXIMUM', c, 0.), 24.), .55), k, (1., .95, .85))
    if clouds:
        q = b.f('ADD', z, .12); cv = b.n('ShaderNodeCombineXYZ'); b.set(cv.inputs[0], b.f('DIVIDE', s.outputs[0], q)); b.set(cv.inputs[1], b.f('DIVIDE', s.outputs[1], q)); nz = b.noise(cs, 9, .58, v=cv.outputs[0]); cl = b.f('MULTIPLY', b.rng(nz, .52, .70), b.rng(z, .01, .10)); k = b.mix(b.f('MULTIPLY', cl, clouds), k, b.mix(b.rng(nz, .58, .8), (1, 1, 1), (.62, .67, .76)))
    lp = b.n('ShaderNodeLightPath'); bg = b.n('ShaderNodeBackground'); disc = b.f('MULTIPLY', b.rng(c, .99990, .99996), lp.outputs['Is Camera Ray']); b.set(bg.inputs[0], b.mix(disc, k, (1, .96, .88))); b.set(bg.inputs[1], b.f('ADD', b.f('MULTIPLY', strength, b.rng(lp.outputs['Is Camera Ray'], 0, 1, lit, 1.)), b.f('MULTIPLY', disc, 60.))); t.links.new(bg.outputs[0], b.out.inputs[0])
    if sun: l = light('SUN', (0, 0, 0), -sd, 1, .0093, (1, .93, .80)); return l, sd
    return None, sd
def cam(loc, look, fov, dof=0., focus=None, roll=0., fish=0., par=None):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); COL.objects.link(o); sc.camera = o; o.location = loc; o.rotation_euler = ((V(look) - V(loc)).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(rad(roll), 3, 'Z')).to_euler(); c.clip_start = .01; c.clip_end = 1e5; c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; c.sensor_width = 36; o.parent = par
    if fish: c.type = 'PANO'; (c if hasattr(c, 'panorama_type') else c.cycles).panorama_type = 'FISHEYE_EQUISOLID'; k = c if hasattr(c, 'fisheye_lens') else c.cycles; k.fisheye_lens = 36 / (4 * math.sin(rad(fov) / 4)); k.fisheye_fov = 2 * pi
    else: c.lens = 18 / math.tan(rad(fov) / 2)
    if dof: c.dof.use_dof = True; c.dof.focus_distance = focus or (V(look) - V(loc)).length; c.dof.aperture_fstop = dof; c.dof.aperture_blades = 0
    return o
def render(name, expo=0., look='AgX - Medium High Contrast', blur=0.):
    pct, spp = int(os.environ.get('PCT', 100)), int(os.environ.get('SPP', 160)); out = os.path.join(HERE, 'out', name); r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = spp; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .015; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; cy.max_bounces = 8; cy.diffuse_bounces = 4; cy.glossy_bounces = 4; cy.transparent_max_bounces = 32; cy.sample_clamp_indirect = 6; cy.caustics_reflective = cy.caustics_refractive = False
    r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('THREADS', 3)); r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, pct; cy.use_auto_tile = False; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = look; sc.view_settings.exposure = expo
    if blur: r.use_motion_blur = True; r.motion_blur_shutter = blur
    vl = sc.view_layers[0]; keys = sorted(HI)
    for q in keys:
        a = vl.aovs.add(); a.name = f'h{q}'; a.type = 'VALUE'
        for o in HI[q]:
            for s in o.material_slots: s.material = s.material.copy(); av = s.material.node_tree.nodes.new('ShaderNodeOutputAOV'); av.aov_name = f'h{q}'; av.inputs['Value'].default_value = 1.
    t0 = time.time(); bpy.ops.render.render(); im = bpy.data.images['Render Result']; st = r.image_settings
    if hasattr(st, 'media_type'): st.media_type = 'IMAGE'
    st.file_format = 'PNG'; st.color_mode = 'RGB'; im.save_render(out + '.png', scene=sc); print('RENDER', name, round(time.time() - t0), 's', flush=True)
    if keys:
        import OpenImageIO as oiio
        if hasattr(st, 'media_type'): st.media_type = 'MULTI_LAYER_IMAGE'
        st.file_format = 'OPEN_EXR_MULTILAYER'; im.save_render(out + '.exr', scene=sc); ex = oiio.ImageInput.open(out + '.exr'); k = 0; m = None
        while ex.seek_subimage(k, 0):
            sp = ex.spec(); px = ex.read_image(k, 0, 0, sp.nchannels, 'float')
            for c, nm in enumerate(sp.channelnames):
                full = ((sp.getattribute('name') or '') + '.' + nm).replace('/', '.').split('.')
                if any(f'h{q}' in full for q in keys): m = np.clip(px[:, :, c], 0, 1) if m is None else np.maximum(m, np.clip(px[:, :, c], 0, 1))
            k += 1
        ex.close(); os.remove(out + '.exr'); u = (m[..., None] * 255 + .5).astype('u1'); w = oiio.ImageOutput.create(out + '_mask.png'); w.open(out + '_mask.png', oiio.ImageSpec(u.shape[1], u.shape[0], 1, 'uint8')); w.write_image(u.copy(order='C')); w.close()
    sys.stdout.flush(); os._exit(0)

# ---------------------------------------------------------------- moving pictures
FPS = 24
def grp(name='g'):  # `with grp() as g:` -> everything made inside hangs on empty g (built at the origin, so world numbers stay valid)
    class G_:
        def __enter__(s): s.old = set(bpy.data.objects); s.e = bpy.data.objects.new(name, None); COL.objects.link(s.e); return s.e
        def __exit__(s, *a):
            for o in set(bpy.data.objects) - s.old:
                if o is not s.e and o.parent is None: o.parent = s.e
    return G_()
def about(e, p, M): e.matrix_basis = Matrix.Translation(V(p)) @ (M.to_4x4() if len(M) == 3 else M) @ Matrix.Translation(-V(p))  # turn a group about a point
RX = lambda a: Matrix.Rotation(a, 4, 'X'); RY = lambda a: Matrix.Rotation(a, 4, 'Y'); RZ_ = lambda a: Matrix.Rotation(a, 4, 'Z'); TR = lambda *p: Matrix.Translation(V(p))
def ease(x): x = min(1., max(0., x)); return x * x * (3 - 2 * x)
def seg(t, a, b): return ease((t - a) / (b - a))
def film(shot, dyn, tick, expo=0., live=None, blur=.45, look='AgX - Medium High Contrast'):
    """tick(t) poses `dyn` objects at t seconds after the cut; live(t) changes anything else. FR=a-b global frames, else TS=list of seconds for stills"""
    import json
    S = json.load(open(os.path.join(HERE, 'shots.json')))[shot]; f0 = S['f'][0]; K = S.get('k', 1.) / FPS; out = os.path.join(HERE, 'raw'); os.makedirs(out, exist_ok=True)
    if os.environ.get('FR'): a, b = map(int, os.environ['FR'].split('-')); F = list(range(max(a, f0), min(b, S['f'][1] - 1) + 1))
    else: L = S['f'][1] - f0; F = [f0 + int(L * q) for q in map(float, os.environ.get('TS', '.15,.85').split(','))]
    pct, spp = int(os.environ.get('PCT', 50)), int(os.environ.get('SPP', 20)); r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = spp; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    cy.max_bounces = 6; cy.diffuse_bounces = 3; cy.glossy_bounces = 3; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 5; cy.caustics_reflective = cy.caustics_refractive = False; cy.use_auto_tile = False; r.use_persistent_data = True
    r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('THREADS', 3)); r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, S.get('h', 1920), pct; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = look; sc.view_settings.exposure = expo; r.use_motion_blur = blur > 0; r.motion_blur_shutter = max(.01, blur)
    vl = sc.view_layers[0]; keys = sorted(HI)
    for q in keys:
        a = vl.aovs.add(); a.name = f'h{q}'; a.type = 'VALUE'
        for o in HI[q]:
            for s in o.material_slots: s.material = s.material.copy(); av = s.material.node_tree.nodes.new('ShaderNodeOutputAOV'); av.aov_name = f'h{q}'; av.inputs['Value'].default_value = 1.
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'; need = sorted({g + d for g in F for d in (-1, 0, 1)}); prev = {}
    for g in need:
        tick((g - f0) * K)
        for o in dyn:
            e = o.matrix_basis.to_euler('XYZ', prev[o.name]) if o.name in prev else o.rotation_euler.copy(); o.rotation_euler = e; prev[o.name] = e.copy()
            for k in ('location', 'rotation_euler', 'scale'): o.keyframe_insert(k, frame=g)
    import OpenImageIO as oiio; st = r.image_settings; tot = 0
    for g in F:
        t0 = time.time(); sc.frame_set(g); live and live((g - f0) * K); bpy.ops.render.render(); im = bpy.data.images['Render Result']; p = os.path.join(out, f'{S.get("pre", "")}{g:05d}')
        st.media_type = 'IMAGE'; st.file_format = 'JPEG'; st.quality = 96; st.color_mode = 'RGB'; im.save_render(p + '.jpg', scene=sc)
        if keys:
            st.media_type = 'MULTI_LAYER_IMAGE'; st.file_format = 'OPEN_EXR_MULTILAYER'; im.save_render(p + '.exr', scene=sc); ex = oiio.ImageInput.open(p + '.exr'); k = 0; m = None
            while ex.seek_subimage(k, 0):
                sp = ex.spec(); px = ex.read_image(k, 0, 0, sp.nchannels, 'float'); m = np.zeros((sp.height, sp.width, 3), 'f4') if m is None else m
                for c, nm in enumerate(sp.channelnames):
                    full = ((sp.getattribute('name') or '') + '.' + nm).replace('/', '.').split('.')
                    for q in keys:
                        if f'h{q}' in full: m[..., q - 1] = np.maximum(m[..., q - 1], np.clip(px[:, :, c], 0, 1))
                k += 1
            ex.close(); os.remove(p + '.exr'); u = (m * 255 + .5).astype('u1'); w = oiio.ImageOutput.create(p + '.png'); w.open(p + '.png', oiio.ImageSpec(u.shape[1], u.shape[0], 3, 'uint8')); w.write_image(u.copy(order='C')); w.close()
        print('FRAME', g, round(time.time() - t0, 1), flush=True)
    sys.stdout.flush(); os._exit(0)
