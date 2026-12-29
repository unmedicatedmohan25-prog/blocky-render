# worn materials and modelling helpers, shared
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh, numpy as np
from mathutils import Matrix, noise as nz
rng=np.random.default_rng(3); VIEW=os.environ.get('SC','full')
# ---------- materials ----------
def N_(M,t,**k):
    n=M.node_tree.nodes.new(t)
    for a,v in k.items():
        if a in n.inputs: n.inputs[a].default_value=v
        else: setattr(n,a,v)
    return n
def base(name,c,r,**k):
    M=mat(name,c,r); b=M.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return M,M.node_tree.links,b
def ramp(M,a,b,ca,cb):
    k=N_(M,'ShaderNodeValToRGB'); k.color_ramp.elements[0].position=a; k.color_ramp.elements[1].position=b; k.color_ramp.elements[0].color=(*ca,1); k.color_ramp.elements[1].color=(*cb,1); return k
def mix(M,f,a,b,mode='MIX'):
    L=M.node_tree.links; m=N_(M,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for i,v in((0,f),(6,a),(7,b)):
        if isinstance(v,(int,float)): m.inputs[i].default_value=v
        elif isinstance(v,tuple): m.inputs[i].default_value=(*v,1)
        else: L.new(v,m.inputs[i])
    return m.outputs[2]
def wool(name='wool',c=(.030,.030,.034),mud=True):
    M,L,b=base(name,c,.86,Sheen_Weight=.35,Sheen_Roughness=.45); g=N_(M,'ShaderNodeNewGeometry'); P=g.outputs['Position']
    n1=N_(M,'ShaderNodeTexNoise',Scale=7,Detail=8); L.new(P,n1.inputs['Vector']); n2=N_(M,'ShaderNodeTexNoise',Scale=60,Detail=5); L.new(P,n2.inputs['Vector'])
    col=mix(M,n1.outputs['Fac'],tuple(x*.5 for x in c),tuple(x*1.7 for x in c)); fz=ramp(M,.60,.74,(0,0,0),(1,1,1)); L.new(n2.outputs['Fac'],fz.inputs[0]); col=mix(M,fz.outputs[0],col,tuple(x*2.6 for x in c))
    ed=ramp(M,.515,.56,(0,0,0),(.7,.7,.7)); L.new(g.outputs['Pointiness'],ed.inputs[0]); col=mix(M,ed.outputs[0],col,(.12,.112,.10))
    if mud:
        s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); a=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(n1.outputs['Fac'],a.inputs[0]); a.inputs[1].default_value=.75; L.new(s.outputs[2],a.inputs[2]); k=ramp(M,.72,.98,(1,1,1),(0,0,0)); L.new(a.outputs[0],k.inputs[0]); col=mix(M,k.outputs[0],col,(.085,.062,.040))
    L.new(col,b.inputs['Base Color']); w1=N_(M,'ShaderNodeTexWave',Scale=170,Distortion=1.2); w1.bands_direction='DIAGONAL'; L.new(P,w1.inputs['Vector']); u=N_(M,'ShaderNodeBump',Strength=.35,Distance=.0012); L.new(w1.outputs['Fac'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.5,Distance=.004); L.new(n2.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal'])
    rr=ramp(M,.42,.62,(.55,.55,.55),(.95,.95,.95)); L.new(n1.outputs['Fac'],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness']); return M
def leather(name,c,wear=(.16,.10,.06),r=.38,sc=1):
    M,L,b=base(name,c,r); g=N_(M,'ShaderNodeNewGeometry'); o=N_(M,'ShaderNodeTexCoord').outputs['Object']; n=N_(M,'ShaderNodeTexNoise',Scale=26*sc,Detail=9,Roughness=.7); L.new(o,n.inputs['Vector']); v=N_(M,'ShaderNodeTexVoronoi',Scale=330*sc); L.new(o,v.inputs['Vector'])
    k=ramp(M,.58,.70,(0,0,0),(1,1,1)); L.new(n.outputs['Fac'],k.inputs[0]); e=ramp(M,.52,.60,(0,0,0),(1,1,1)); L.new(g.outputs['Pointiness'],e.inputs[0]); col=mix(M,k.outputs[0],c,tuple(x*.35 for x in c)); col=mix(M,e.outputs[0],col,wear); L.new(col,b.inputs['Base Color'])
    rr=ramp(M,.35,.7,(r*.6,)*3,(min(1,r*2),)*3); L.new(n.outputs['Fac'],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness']); u=N_(M,'ShaderNodeBump',Strength=.3,Distance=.0008); L.new(v.outputs['Distance'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.35,Distance=.003); L.new(n.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal']); return M
def M_(bm,m,name,solid=0,smooth=True):
    me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); o.data.materials.append(m)
    if smooth: me.shade_smooth()
    if solid: d=o.modifiers.new('s','SOLIDIFY'); d.thickness=solid; d.offset=0
    return o
def spl(P,sub):
    P=[Vector(q) for q in P]; out=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for k in range(sub): t=k/sub; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[P[-1]]
def tube(P,R,m,n=24,sub=8,name='tube',close=True,solid=0):
    c=spl(P,sub); r=[x[0] for x in spl([(q,0,0) for q in R],sub)]; bm=bmesh.new(); prev=None; T=(c[1]-c[0]).normalized(); u=T.orthogonal().normalized(); ring0=None
    for i,q in enumerate(c):
        T=(c[min(i+1,len(c)-1)]-c[max(i-1,0)]).normalized(); u=(u-T*u.dot(T)).normalized(); v=T.cross(u); ring=[bm.verts.new(q+(u*math.cos(a)+v*math.sin(a))*r[i]) for a in[j/n*6.28319 for j in range(n)]]
        if prev: [bm.faces.new((prev[j],prev[(j+1)%n],ring[(j+1)%n],ring[j])) for j in range(n)]
        else: ring0=ring
        prev=ring
    if close: bm.faces.new(ring0); bm.faces.new(prev)
    return M_(bm,m,name,solid)
def fuse(objs,m,vox,smooth=6,name='fused'):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; r.use_smooth_shade=True; s=o.modifiers.new('sm','SMOOTH'); s.iterations=smooth; s.factor=.5; bpy.ops.object.convert(target='MESH'); o=bpy.context.object; o.data.materials.clear(); o.data.materials.append(m); o.name=name; return o
def collide(o,th=.006):
    o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=th; o.collision.cloth_friction=8; return o
def cloth(o,pin,frames,shrink=0,mass=.55,bend=1.2,q=7,selfc=False):
    vg=o.vertex_groups.new(name='pin')
    for i,w in enumerate(pin):
        if w>0: vg.add([i],w,'REPLACE')
    c=o.modifiers.new('cl','CLOTH'); s=c.settings; s.quality=q; s.mass=mass; s.tension_stiffness=30; s.compression_stiffness=22; s.shear_stiffness=10; s.bending_stiffness=bend; s.air_damping=1.2; s.vertex_group_mass='pin'; s.pin_stiffness=1; s.shrink_min=-shrink
    c.collision_settings.use_collision=True; c.collision_settings.distance_min=.006; c.collision_settings.collision_quality=3; c.collision_settings.use_self_collision=selfc; c.collision_settings.self_distance_min=.004; c.point_cache.frame_start=1; c.point_cache.frame_end=frames; return o
