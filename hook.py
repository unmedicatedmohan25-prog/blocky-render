import bpy, math, sys, os
from mathutils import Vector
out=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def mat(n,c,r=.6,m=0,e=0,noise=0):
    M=bpy.data.materials.new(n); M.use_nodes=True; nt=M.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if e: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
    if noise:
        t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=noise; t.inputs['Detail'].default_value=8
        k=nt.nodes.new('ShaderNodeValToRGB'); k.color_ramp.elements[0].position=.35; k.color_ramp.elements[1].position=.7
        k.color_ramp.elements[0].color=(*[x*.45 for x in c],1); k.color_ramp.elements[1].color=(*c,1)
        nt.links.new(t.outputs['Fac'],k.inputs[0]); nt.links.new(k.outputs[0],b.inputs['Base Color'])
    return M
wall=mat('wall',(.30,.31,.30),.8,noise=2.5); tile=mat('tile',(.42,.43,.41),.25,noise=5); grout=mat('grout',(.06,.06,.06),.9)
fl=mat('floor',(.16,.16,.16),.22,noise=4); iron=mat('iron',(.62,.60,.55),.35,.3,noise=30); cloth=mat('cloth',(.72,.70,.64),.95,noise=12)
red=mat('red',(.62,.003,.006),.65,e=.10); string=mat('string',(.5,.45,.35),.9); black=mat('black',(0,0,0),1)
def box(l,s,m,b=.005):
    bpy.ops.mesh.primitive_cube_add(size=1,location=l); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b: d=o.modifiers.new('b','BEVEL'); d.width=b; d.segments=2
    o.data.materials.append(m); return o
def rod(a,b,r,m):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,location=(a+b)/2,vertices=20); o=bpy.context.object
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def ball(l,r,m,s=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=l,segments=28,ring_count=16); o=bpy.context.object; o.scale=s; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
box((0,-1,-.05),(9,9,.1),fl,0); box((0,1.6,2.5),(9,.1,5),wall,0); box((0,1.545,.7),(9,.02,1.4),grout,0)
me=box((0,0,-9),(.182,.03,.182),tile,.012)
for i in range(-9,10):
    for j in range(7):
        o=me.copy(); o.location=(i*.2,1.53,.1+j*.2); S.collection.objects.link(o)
box((0,1.52,1.42),(9,.05,.05),iron)
# cot
W,D,B,T=.62,.36,.52,1.12
for x in(-W,W):
    for y in(-D,D): rod((x,y,.06),(x,y,T+.05),.022,iron); ball((x,y,T+.08),.036,iron); ball((x,y,.045),.045,black)
for y in(-D,D):
    for z in(B-.03,T): rod((-W,y,z),(W,y,z),.017,iron)
    for i in range(1,10): x=-W+i*2*W/10; rod((x,y,B-.03),(x,y,T),.009,iron)
for x in(-W,W):
    for z in(B-.03,T): rod((x,-D,z),(x,D,z),.017,iron)
    for i in range(1,6): y=-D+i*2*D/6; rod((x,y,B-.03),(x,y,T),.009,iron)
box((0,0,B+.05),(1.18,.66,.11),cloth,.04)
p=ball((-.38,.05,B+.14),.17,cloth,(1,1.2,.35))
for k in range(3): box((.33,0,B+.125+k*.035),(.36,.5,.03),cloth,.014)
# tag
rod((.12,-D-.02,T),(.18,-D-.05,T-.175),.004,string)
ink=mat('ink',(.02,.004,.004),.9); cx,cz=.20,T-.30
def tb(dx,dz,w,h,m,dy=0):
    a=-.17; o=box((cx+dx*math.cos(a)+dz*math.sin(a),-D-.055-dy,cz-dx*math.sin(a)+dz*math.cos(a)),(w,.006,h),m,.002); o.rotation_euler=(0,a,0)
tb(0,0,.17,.24,red); tb(0,.13,.10,.05,red)
for k,w in enumerate((.12,.12,.07)): tb(-(.12-w)/2,.045-k*.05,w,.011,ink,.004)
tb(0,.125,.022,.022,ink,.004)
# man silhouette casting the shadow
L=Vector((-2.3,-4.2,1.0)); wx=lambda f,X,Z:L+(Vector((X,1.5,Z))-L)*f
def sil(X,Z,sx,sz,cube=False):
    Z*=1.34; sx*=1.42; sz*=1.34; X=.45; f=.42; c=wx(f,X,Z)
    if cube: bpy.ops.mesh.primitive_cube_add(size=2,location=c)
    else: bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=c)
    o=bpy.context.object; o.scale=(sx*f,.02,sz*f); o.data.materials.append(black); o.visible_camera=False; o.visible_glossy=False
sil(.62,2.28,.19,.25); sil(.62,2.45,.46,.04); sil(.62,2.55,.225,.10,True); sil(.62,2.63,.21,.05); sil(.62,1.98,.09,.15,True); sil(.62,1.72,.47,.22); sil(.62,.9,.43,.85,True)
def spot(l,to,e,size,blend,r,c):
    d=bpy.data.lights.new('s','SPOT'); d.energy=e; d.spot_size=math.radians(size); d.spot_blend=blend; d.shadow_soft_size=r; d.color=c
    o=bpy.data.objects.new('s',d); o.location=l; o.rotation_euler=(Vector(to)-Vector(l)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
spot(L,(.35,1.5,1.5),900,46,.6,.035,(.92,.95,1)); spot((.1,-.5,3.6),(0,0,.6),190,34,.8,.12,(1,.9,.75))
W0=bpy.data.worlds.new('w'); S.world=W0; W0.use_nodes=True; W0.node_tree.nodes['Background'].inputs[0].default_value=(.02,.025,.035,1); W0.node_tree.nodes['Background'].inputs[1].default_value=.35
c=bpy.data.cameras.new('c'); c.lens=34; c.sensor_fit='VERTICAL'; c.sensor_height=36; co=bpy.data.objects.new('c',c); co.location=(-.35,-3.55,1.05); co.rotation_euler=(Vector((.1,.3,1.28))-co.location).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(co); S.camera=co
c.dof.use_dof=True; c.dof.focus_distance=3.2; c.dof.aperture_fstop=2.2
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=int(os.environ.get('SPP','40')); S.cycles.use_denoising=True; S.cycles.max_bounces=5
H=float(os.environ.get('HD','1')); S.render.resolution_x=int(720*H); S.render.resolution_y=int(1280*H); S.render.resolution_percentage=int(os.environ.get('PCT','100')); S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
S.render.threads_mode='FIXED'; S.render.threads=os.cpu_count()
S.render.filepath=os.path.join(out,'raw','1_hook.png'); bpy.ops.render.render(write_still=True)
