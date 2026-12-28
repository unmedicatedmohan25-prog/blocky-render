# blender -b --factory-startup -P scene.py -- shot1.bin out.png <percent> <samples> [border x0 y0 x1 y1]
import bpy, sys, json, struct, base64, tempfile, os, math, time
import numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; src, out, pct, spp = A[0], A[1], int(A[2]), int(A[3]); bord = [float(x) for x in A[4:8]]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
FILM = None; d = open(src, 'rb').read(); n = struct.unpack('<I', d[:4])[0]; H = json.loads(d[8:8 + n]); base = 8 + n; tmp = tempfile.mkdtemp()
f32 = lambda a, k: np.frombuffer(d, '<f4', a[1], base + a[0]).reshape(-1, k); u32 = lambda a: np.frombuffer(d, '<u4', a[1], base + a[0])
yup = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1).astype('f4'); Y = lambda p: Vector((p[0], -p[2], p[1]))

class B:  # small node helper
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.o = s.n('ShaderNodeOutputMaterial')
    def n(s, k, **a):
        x = s.t.nodes.new(k)
        for q, v in a.items(): setattr(x, q, v)
        return x
    def set(s, sock, v):
        if v is None: return
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        else: sock.default_value = (v, v, v, 1.) if sock.type == 'RGBA' and isinstance(v, (int, float)) else v
    def obj(s): return s.n('ShaderNodeTexCoord').outputs['Object']
    def noise(s, sc_, det=4, rough=.55, stretch=None):
        x = s.n('ShaderNodeTexNoise'); v = s.obj()
        if stretch: mp = s.n('ShaderNodeMapping'); s.set(mp.inputs['Vector'], v); mp.inputs['Scale'].default_value = stretch; v = mp.outputs[0]
        s.set(x.inputs['Vector'], v); x.inputs['Scale'].default_value = sc_; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rough; return x.outputs[0]
    def ramp(s, v, a, b, lo=0., hi=1.): x = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.set(x.inputs[0], v); [s.set(x.inputs[i + 1], q) for i, q in enumerate((a, b, lo, hi))]; return x.outputs[0]
    def math(s, op, a, b=0.): x = s.n('ShaderNodeMath', operation=op); s.set(x.inputs[0], a); s.set(x.inputs[1], b); return x.outputs[0]
    def mix(s, k, a, b, mode='MIX'): x = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.set(x.inputs[0], k); s.set(x.inputs[6], a); s.set(x.inputs[7], b); return x.outputs[2]
    def edge(s, r=.0022):  # 0 on flat, 1 on worn corners
        bv = s.n('ShaderNodeBevel', samples=4); bv.inputs[0].default_value = r; g = s.n('ShaderNodeNewGeometry'); dt = s.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); s.set(dt.inputs[0], bv.outputs[0]); s.set(dt.inputs[1], g.outputs['Normal']); return s.ramp(s.math('SUBTRACT', 1., dt.outputs['Value']), .008, .07)
    def ao(s, dist=.02): x = s.n('ShaderNodeAmbientOcclusion', samples=4); x.inputs['Distance'].default_value = dist; return x.outputs['AO']
    def fres(s, f0=.04):  # same from both sides, so sunlight gets in
        g = s.n('ShaderNodeNewGeometry'); d_ = s.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); s.set(d_.inputs[0], g.outputs['Incoming']); s.set(d_.inputs[1], g.outputs['Normal']); return s.math('ADD', f0, s.math('MULTIPLY', s.math('POWER', s.math('SUBTRACT', 1., s.math('ABSOLUTE', d_.outputs['Value'])), 5.), 1 - f0))
    def bump(s, h, st, dist=.001, nrm=None): x = s.n('ShaderNodeBump'); x.inputs['Strength'].default_value = st; x.inputs['Distance'].default_value = dist; s.set(x.inputs['Height'], h); s.set(x.inputs['Normal'], nrm); return x.outputs[0]
    def img(s, h): p = os.path.join(tmp, f'{id(h)}.png'); open(p, 'wb').write(base64.b64decode(h['tex'])); x = s.n('ShaderNodeTexImage', image=bpy.data.images.load(p)); x.image.pack(); return x
    def pr(s, col, rough=.5, metal=0., nrm=None, alpha=None, **k):
        x = s.n('ShaderNodeBsdfPrincipled'); s.set(x.inputs['Base Color'], col); s.set(x.inputs['Roughness'], rough); s.set(x.inputs['Metallic'], metal); s.set(x.inputs['Normal'], nrm); s.set(x.inputs['Alpha'], alpha)
        for q, v in k.items(): s.set(x.inputs[q.replace('_', ' ')], v)
        s.t.links.new(x.outputs[0], s.o.inputs[0]); return x
c4 = lambda c, k=1.: (c[0] * k, c[1] * k, c[2] * k, 1.)

def painted(b, col, metal_col=(.42, .43, .44), rough=.45, wear=.5, dirt=.6, grain=900, er=.002, bstr=.18):
    """old aircraft paint: chipped corners, grime in the joints, scratches, uneven sheen, orange-peel"""
    big = b.noise(7, 5); fine = b.noise(60, 6, .65); scr = b.noise(9, 3, .6, (1, 34, 34)); scr2 = b.noise(8, 3, .6, (30, 30, 1.3))
    chip = b.math('MULTIPLY', b.edge(er), b.ramp(b.math('ADD', b.math('MULTIPLY', fine, .75), b.math('MULTIPLY', big, .35)), .62 - wear * .22, .70 - wear * .16))
    lines = b.math('MAXIMUM', b.ramp(scr, .635, .66), b.ramp(scr2, .645, .67)); lines = b.math('MULTIPLY', lines, b.ramp(big, .42, .62, 0., .45 * wear + .1))
    k = b.mix(b.ramp(big, .3, .7, .0, .30), c4(col), c4(col, .62)); k = b.mix(b.ramp(fine, .45, .75, 0., .16), k, c4([x * 1.25 + .05 for x in col]))
    joint = b.math('MULTIPLY', b.ramp(b.ao(.018), .35, .95, 1., 0.), dirt); k = b.mix(joint, k, (.035, .028, .020, 1.)); k = b.mix(lines, k, c4([min(1, x * 1.7 + .10) for x in col])); k = b.mix(chip, k, c4(metal_col))
    r = b.math('ADD', b.ramp(big, .3, .7, rough - .10, rough + .14), b.math('MULTIPLY', b.ramp(fine, .4, .7), .10)); r = b.mix(chip, r, .32); h = b.math('SUBTRACT', b.math('MULTIPLY', b.noise(grain, 2), .5), b.math('MULTIPLY', chip, .8))
    return b.pr(k, r, b.math('MULTIPLY', chip, .9), b.bump(h, bstr, .0006))

def material(i, h):
    DAY = H['day']
    nme, col, pp, tx = h['name'], h['col'], h['pp'], h['tex']; b = B(nme or f'm{i}'); tris = h['I'][1] // 3
    if pp:  # the people stay clean blocky toys: smooth, soft, no wear
        if tx:
            t = b.img(h); b.pr(t.outputs[0], .5, alpha=t.outputs[1] if h['tr'] else None)
        else:
            skin = col[0] > .6 and col[2] < .45; hair = max(col) < .06 and col[0] > col[2]
            b.pr(c4(col), .42 if not hair else .5, nrm=None if skin or hair else b.bump(b.noise(700, 2), .12, .0008), Subsurface_Weight=.12 if skin else 0., Subsurface_Scale=.02, Coat_Weight=.12 if skin else 0., Coat_Roughness=.3)
        return b.m
    if nme == 'pane':
        g = b.n('ShaderNodeBsdfGlossy'); g.inputs[1].default_value = .02; tr = b.n('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.93, .97, .96, 1); m = b.n('ShaderNodeMixShader'); b.set(m.inputs[0], b.fres(.05)); b.set(m.inputs[1], tr.outputs[0]); b.set(m.inputs[2], g.outputs[0])
        df = b.n('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value = (.8, .82, .82, 1); sm = b.math('ADD', b.ramp(b.noise(5, 6, .65), .52, .85, 0., .06), b.math('MULTIPLY', b.ramp(b.noise(10, 3, .6, (28, 28, 1)), .72, .75), .12)); m2 = b.n('ShaderNodeMixShader'); b.set(m2.inputs[0], sm); b.set(m2.inputs[1], m.outputs[0]); b.set(m2.inputs[2], df.outputs[0]); b.t.links.new(m2.outputs[0], b.o.inputs[0]); return b.m
    if nme == 'glass':
        g = b.n('ShaderNodeBsdfGlossy'); b.set(g.inputs[1], b.ramp(b.noise(45, 5), .4, .75, .008, .07)); tr = b.n('ShaderNodeBsdfTransparent'); m = b.n('ShaderNodeMixShader'); b.set(m.inputs[0], b.math('MULTIPLY', b.fres(.045), .4)); b.set(m.inputs[1], tr.outputs[0]); b.set(m.inputs[2], g.outputs[0]); b.t.links.new(m.outputs[0], b.o.inputs[0]); return b.m
    if h['sp'] or h['basic']:  # smoke, radio beams, rushing air
        em = b.n('ShaderNodeEmission'); em.inputs[0].default_value = c4(col); em.inputs[1].default_value = .8; al = h['op']
        if tx: al = b.math('MULTIPLY', b.img(h).outputs[1], h['op'])
        if h['sp']: z_ = b.n('ShaderNodeSeparateXYZ'); b.set(z_.inputs[0], b.obj()); al = b.math('MULTIPLY', al, b.ramp(z_.outputs[2], .5, 2.4))
        tr = b.n('ShaderNodeBsdfTransparent'); m = b.n('ShaderNodeMixShader'); b.set(m.inputs[0], al); b.set(m.inputs[1], tr.outputs[0]); b.set(m.inputs[2], em.outputs[0]); b.t.links.new(m.outputs[0], b.o.inputs[0]); return b.m
    if nme in ('ground', 'grass', 'runway', 'tree'):  # outside world, fading into haze with distance
        if nme == 'ground': k = b.mix(.18, b.img(h).outputs[0], (.34, .50, .10, 1))
        elif nme == 'runway': k = b.mix(b.ramp(b.noise(.35, 6, .65), .35, .7, 0., .35), b.img(h).outputs[0], (.035, .036, .038, 1))
        elif nme == 'grass': k = b.mix(b.ramp(b.noise(.12, 7, .7), .3, .7), (.15, .26, .045, 1), (.30, .38, .10, 1))
        else: g = b.n('ShaderNodeNewGeometry'); k = b.mix(g.outputs['Random Per Island'], (.035, .10, .018, 1), (.11, .20, .035, 1)); k = b.mix(b.ramp(b.noise(1.4, 5), .35, .7, 0., .6), k, (.015, .045, .008, 1))
        cd = b.n('ShaderNodeCameraData'); hz = b.math('POWER', b.ramp(cd.outputs['View Distance'], 900., 11000., 0., .92), .8)
        if DAY: df = b.n('ShaderNodeBsdfDiffuse'); b.set(df.inputs[0], k)
        else: df = b.n('ShaderNodeEmission'); b.set(df.inputs[0], k); df.inputs[1].default_value = CAMSKY * (1.75 if nme != 'tree' else 1.3)
        em = b.n('ShaderNodeEmission'); em.inputs[0].default_value = HAZE; em.inputs[1].default_value = CAMSKY; m = b.n('ShaderNodeMixShader'); b.set(m.inputs[0], hz); b.set(m.inputs[1], df.outputs[0]); b.set(m.inputs[2], em.outputs[0]); b.t.links.new(m.outputs[0], b.o.inputs[0]); return b.m
    if nme == 'fab':  # deep red seat cloth, fine weave, slightly worn on the edges
        wv = b.noise(750, 2, .7); k = b.mix(b.ramp(wv, .3, .7), (.085, .0012, .003, 1), (.30, .004, .008, 1)); k = b.mix(b.ramp(b.noise(6, 5), .4, .7, 0., .22), k, (.15, .012, .012, 1)); k = b.mix(b.math('MULTIPLY', b.edge(.02), .15), k, (.40, .05, .045, 1)); b.pr(k, .92, nrm=b.bump(wv, .5, .0012)); return b.m
    if nme in ('shell', 'shellD'): painted(b, (.50, .50, .455) if nme == 'shell' else (.33, .345, .33), rough=.62, wear=.3, dirt=.75, grain=260, er=.006, bstr=.35); return b.m
    if nme == 'panel': painted(b, (.115, .165, .20), rough=.48, wear=1.0, dirt=.85, er=.007, bstr=.28); return b.m
    if nme == 'plate': painted(b, (.030, .034, .038), rough=.46, wear=.95, er=.005, dirt=.35, bstr=.28); return b.m
    if nme == 'frame': painted(b, (.30, .325, .33), rough=.42, wear=.95, dirt=.7, er=.005); return b.m
    if nme in ('bez', 'rim', 'yoke', 'blk'): painted(b, (.012, .012, .013) if nme != 'rim' else (.03, .031, .033), (.30, .30, .30) if nme != 'yoke' else (.16, .15, .14), rough=.36 if nme != 'yoke' else .3, wear=.55, dirt=.15, er=.0012, bstr=.12); return b.m
    if nme == 'knobW': painted(b, (.66, .58, .40), (.36, .27, .16), rough=.34, wear=.55, dirt=.75, er=.0014, bstr=.08); return b.m
    if nme == 'red': painted(b, (.42, .012, .012), (.5, .5, .5), rough=.36, wear=.45, dirt=.5, er=.0012); return b.m
    if nme in ('steel', 'rivet'): r = b.ramp(b.noise(90, 5), .35, .7, .30, .37); k = (.56, .56, .55, 1) if nme == 'steel' else (.36, .37, .365, 1); b.pr(k, r, .95 if nme == 'steel' else .5); return b.m
    if nme == 'floor': f = b.noise(420, 3); k = b.mix(b.ramp(b.noise(5, 5), .35, .7), (.050, .054, .062, 1), (.115, .110, .102, 1)); k = b.mix(b.ramp(f, .4, .7, 0., .4), k, (.12, .115, .105, 1)); b.pr(k, .95, nrm=b.bump(f, .9, .003)); return b.m
    if nme == 'leather': b.pr((.014, .013, .013, 1), b.ramp(b.noise(40), .3, .7, .38, .62), nrm=b.bump(b.noise(380, 4), .35, .001)); return b.m
    if nme == 'belt': w = b.n('ShaderNodeTexWave', bands_direction='DIAGONAL'); b.set(w.inputs['Vector'], b.obj()); w.inputs['Scale'].default_value = 160; b.pr(b.mix(w.outputs[1], (.014, .02, .032, 1), (.05, .06, .08, 1)), .8, nrm=b.bump(w.outputs[1], .4, .001)); return b.m
    if nme == 'wood': b.pr(b.mix(b.noise(12, 5, .6, (1, 9, 1)), (.10, .045, .015, 1), (.26, .13, .05, 1)), .5); return b.m
    if nme in ('dark', 'blkf', 'seal') or (not tx and nme == '' and max(col) < .02 and h['ei'] == 0): b.pr(c4(col, .8), .8, nrm=b.bump(b.noise(300), .3, .001)); return b.m
    if tx:
        t = b.img(h); wh = max(col) if not h['tr'] else 1
        if nme in ('print', 'glowprint', 'paper') or h['tr']:
            fade = b.ramp(b.noise(70, 5, .7), .28, .42) if nme != 'paper' else None; al = b.math('MULTIPLY', t.outputs[1], fade) if fade is not None else t.outputs[1]
            x = b.pr(b.mix(b.ramp(b.noise(14), .4, .8, 0., .35), t.outputs[0], (.45, .36, .22, 1)) if nme == 'paper' else b.mix(.18, t.outputs[0], (.30, .27, .20, 1)), .6, alpha=al)
            if nme == 'glowprint': b.set(x.inputs['Emission Color'], t.outputs[0]); x.inputs['Emission Strength'].default_value = 1.5
            return b.m
        dust = b.ramp(b.noise(28, 6, .7), .45, .85, 0., .10) if not DAY else 0.; x = b.pr(b.mix(dust, t.outputs[0], (.35, .31, .25, 1)), .55)
        if h['emap']: b.set(x.inputs['Emission Color'], t.outputs[0]); x.inputs['Emission Strength'].default_value = {1.5: 1.05, .5: .8}.get(h['ei'], .16)
        return b.m
    e = h['emi'] if h['ei'] > 0 and h['emi'] and max(h['emi']) > 0 else None
    if e: hot = h['ei'] > 1; b.pr(c4(col), .3, Emission_Color=c4([x ** 1.35 for x in e]), Emission_Strength=min(h['ei'] * .4, 1.1) if hot else h['ei'] * .5, Coat_Weight=.5); return b.m
    if DAY:  # aircraft skin: slightly uneven shine
        b.pr(c4(col), b.ramp(b.noise(.9, 6, .6), .3, .7, max(.12, h['rough'] - .10), h['rough'] + .12), h['metal'] * .8, Coat_Weight=.35 if max(col) > .4 else 0.); return b.m
    if nme == 'seatgrey' or tris == 588: painted(b, tuple(col) if nme != 'seatgrey' else (.20, .215, .215), rough=.45, wear=.6, dirt=.6, er=.003); return b.m
    b.pr(c4(col), h['rough'], h['metal']); return b.m

FR = H.get('frames'); DARK = H.get('dark')
SKY, CAMSKY, HAZE = (3.0, .72, (.36, .58, .88, 1.)) if not H['day'] else (1.0, .85, (.40, .60, .88, 1.))
if DARK: SKY, CAMSKY = .03, .0
HI = []
for i, h in enumerate(H['m']):
    P, N, UV, I = yup(f32(h['P'], 3)), yup(f32(h['N'], 3)), f32(h['U'], 2), u32(h['I']); me = bpy.data.meshes.new(f'g{i}'); nt = len(I) // 3
    me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(len(I)); me.loops.foreach_set('vertex_index', I.astype('i4')); me.polygons.add(nt); me.polygons.foreach_set('loop_start', np.arange(0, len(I), 3, dtype='i4')); me.polygons.foreach_set('use_smooth', np.ones(nt, bool))
    uv = me.uv_layers.new(); uv.data.foreach_set('uv', UV[I].ravel()); me.update(calc_edges=True); me.validate(clean_customdata=False)
    if len(me.loops) == len(I): me.normals_split_custom_set_from_vertices(N.tolist())
    o = bpy.data.objects.new(h['name'] or f'm{i}', me); sc.collection.objects.link(o); mt = material(i, h); me.materials.append(mt); HI.append((o, h))
    if FR and h['hi']: av = mt.node_tree.nodes.new('ShaderNodeOutputAOV'); av.aov_name = f"h{h['hi'] - 1}"; av.inputs['Value'].default_value = 1.
    if h['sp'] or h['basic']: o.visible_shadow = False
    if h['name'] in ('paper', 'wood', 'pencil'): o.visible_glossy = False

# sky: clear blue, soft clouds, hazy horizon, tilted with the plane
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; t = w.node_tree; t.nodes.clear(); b = B('tmp'); b.t = t; b.o = b.n('ShaderNodeOutputWorld')
g = b.n('ShaderNodeTexCoord').outputs['Generated']; mp = b.n('ShaderNodeMapping'); b.set(mp.inputs[0], g); mp.inputs['Rotation'].default_value = (0, H.get('tilt') or (.16 if H['cap'].startswith('Pilot behosh') else 0), 0); s = b.n('ShaderNodeSeparateXYZ'); b.set(s.inputs[0], mp.outputs[0]); z = b.math('MAXIMUM', s.outputs[2], 0.)
k = b.mix(b.math('POWER', b.ramp(z, .0, .75), .55), HAZE, (.035, .15, .56, 1)); q = b.math('ADD', z, .16); cv = b.n('ShaderNodeCombineXYZ'); b.set(cv.inputs[0], b.math('DIVIDE', s.outputs[0], q)); b.set(cv.inputs[1], b.math('DIVIDE', s.outputs[1], q))
nz = b.n('ShaderNodeTexNoise'); b.set(nz.inputs['Vector'], cv.outputs[0]); nz.inputs['Scale'].default_value = 1.1; nz.inputs['Detail'].default_value = 9; nz.inputs['Roughness'].default_value = .56; cl = b.math('MULTIPLY', b.ramp(nz.outputs[0], .50, .66), b.ramp(z, .004, .05)); k = b.mix(b.math('MULTIPLY', cl, .92), k, b.mix(b.ramp(nz.outputs[0], .56, .78), (1.0, 1.0, 1.0, 1), (.66, .71, .80, 1)))
bg = b.n('ShaderNodeBackground'); b.set(bg.inputs[0], k); lp = b.n('ShaderNodeLightPath'); b.set(bg.inputs[1], b.ramp(lp.outputs['Is Camera Ray'], 0., 1., SKY, CAMSKY)); t.links.new(bg.outputs[0], b.o.inputs[0])
sd = Y((.64, .50, -.30) if not H['day'] else (.5, .62, .45)).normalized(); L = bpy.data.lights.new('sun', 'SUN'); L.energy = 0 if DARK else 15 if not H['day'] else 4.2; L.angle = .012; L.color = (1, .90, .74); so = bpy.data.objects.new('sun', L); so.rotation_euler = sd.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so)
# daylight from the cabin door behind, plus faint panel floodlight
def area(p, look, size, e, c): l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = c; q = bpy.data.objects.new('a', l); q.location = Y(p); q.rotation_euler = (Y(look) - Y(p)).to_track_quat('-Z', 'Y').to_euler(); q.visible_camera = q.visible_glossy = False; sc.collection.objects.link(q)
if DARK: area((-.9, 2.2, 1.2), (0, 1.1, 0), .8, 14, (.55, .78, 1.)); area((.9, .7, 1.0), (0, 1.0, 0), .5, 4, (1., .62, .35))
elif not H['day']:
    area((0, 1.75, 2.35), (0, 1.1, .4), .7, 16, (1, .90, .78)); area((0, 1.155, .16), (0, .85, .02), .25, .5, (1, .78, .52))
    if 'Pedal' in H['cap'] or H.get('feet'): area((.38, .80, .42), (.60, .18, 0), .25, 3.5, (1, .88, .72))
    if 'zinda' in H['cap'] or H.get('wake'): area((.25, 1.62, .15), (-.56, 1.05, 1.0), .5, 9, (1, .92, .82))
C = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', C); sc.collection.objects.link(co); sc.camera = co; co.location = Y(H['cam']); co.rotation_euler = (Y(H['look']) - Y(H['cam'])).to_track_quat('-Z', 'Y').to_euler(); C.sensor_fit = 'VERTICAL'; C.sensor_height = 36; C.lens = 18 / math.tan(math.radians(H['fov']) / 2); C.clip_start = .02; C.clip_end = 2e4; FD = (Y(H['look']) - Y(H['cam'])).length; C.dof.use_dof = not H['day']; C.dof.focus_distance = FD if FD < 1.6 else 2.0; C.dof.aperture_fstop = C.lens / 1000 / (2 * (H['ap'] or .0022) * .8)
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = spp; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 7; cy.diffuse_bounces = 4; cy.glossy_bounces = 3; cy.transparent_max_bounces = 64; cy.sample_clamp_indirect = 4; cy.caustics_reflective = cy.caustics_refractive = False
r = sc.render; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('THREADS', '3')); r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, pct; r.filepath = os.path.abspath(out); r.image_settings.file_format = 'PNG'; cy.use_auto_tile = True; cy.tile_size = 1024
if bord: r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = bord
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EXPO', '.8' if not H['day'] else '.15'))
if FR:  # film: move the parts and the camera, frame by frame; masks for the outlines come from the same render
    from mathutils import Matrix
    import OpenImageIO as oiio
    Cv = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); Ci = Cv.inverted(); vl = sc.view_layers[0]; nh = H['nh']
    for q in range(nh): a_ = vl.aovs.add(); a_.name = f'h{q}'; a_.type = 'VALUE'
    r.use_persistent_data = True; cy.seed = 7; cy.adaptive_threshold = .04; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; r.resolution_x, r.resolution_y = 1080, 1920
    for f in FR:
        t0 = time.time()
        for o, h in HI:
            if h['dy']:
                e = f['d'][h['dy'] - 1]; o.hide_render = not e
                if e: o.matrix_world = Cv @ Matrix([e[k::4] for k in range(4)]) @ Ci
        co.location = Y(f['cam']); co.rotation_euler = (Y(f['look']) - Y(f['cam'])).to_track_quat('-Z', 'Y').to_euler(); C.lens = 18 / math.tan(math.radians(f['fov']) / 2)
        if not H['day']: fd = (Y(f['look']) - Y(f['cam'])).length; C.dof.focus_distance = fd if fd < 1.6 else 2.0
        base_ = os.path.join(os.path.abspath(out), f"{f['n']:05d}"); bpy.ops.render.render(); im = bpy.data.images['Render Result']; st = r.image_settings
        if hasattr(st, 'media_type'): st.media_type = 'IMAGE'
        st.file_format = 'JPEG'; st.quality = 96; st.color_mode = 'RGB'; im.save_render(base_ + '.jpg', scene=sc)
        if nh:
            if hasattr(st, 'media_type'): st.media_type = 'MULTI_LAYER_IMAGE'
            st.file_format = 'OPEN_EXR_MULTILAYER'; im.save_render(base_ + '.exr', scene=sc); ex = oiio.ImageInput.open(base_ + '.exr'); found = {}; k = 0
            while ex.seek_subimage(k, 0):
                sp = ex.spec(); px = ex.read_image(k, 0, 0, sp.nchannels, 'float')
                for c, nm in enumerate(sp.channelnames):
                    full = (sp.getattribute('name') or '') + '.' + nm
                    for q in range(nh):
                        if f'h{q}' in full.replace('/', '.').split('.'): found[q] = px[:, :, c]
                k += 1
            ex.close(); os.remove(base_ + '.exr'); assert len(found) == nh, (sorted(found), nh)
            m = np.zeros((*found[0].shape, 4), 'f4')
            for q in range(nh): m[..., q] = np.clip(found[q], 0, 1)
            m[..., 3] = 1; u = (m[..., :3] * 255 + .5).astype('u1'); w_ = oiio.ImageOutput.create(base_ + '.png'); w_.open(base_ + '.png', oiio.ImageSpec(u.shape[1], u.shape[0], 3, 'uint8')); w_.write_image(u.copy(order='C')); w_.close()
        print('FRAME', f['n'], round(time.time() - t0, 1), 's', flush=True)
    sys.stdout.flush(); os._exit(0)
t0 = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', round(time.time() - t0), 's', flush=True)

# second quick pass: white where the named part can be seen, black elsewhere
if any(h['hi'] for _, h in HI):
    def flat(v): b = B('flat'); e = b.n('ShaderNodeEmission'); e.inputs[0].default_value = (v, v, v, 1); b.t.links.new(e.outputs[0], b.o.inputs[0]); return b.m
    W_, K_ = flat(1.), flat(0.)
    for o, h in HI:
        if h['hi']: o.data.materials[0] = W_
        elif h['name'] in ('glass', 'pane') or h['tr'] or h['sp']: o.hide_render = True
        else: o.data.materials[0] = K_
    bg.inputs[1].default_value = 0
    for l in list(bg.inputs[1].links): t.links.remove(l)
    C.dof.use_dof = False; cy.samples = 16; cy.use_denoising = False; cy.max_bounces = 0; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; r.filepath = os.path.abspath(out).replace('.png', '_mask.png'); bpy.ops.render.render(write_still=True)
json.dump({'cap': H['cap']}, open(out.replace('.png', '.json'), 'w'))
