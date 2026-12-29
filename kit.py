import bpy, math, os, random
from mathutils import Vector
random.seed(4)
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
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
red=mat('red',(.62,.003,.006),.65,e=.1); black=mat('black',(.004,.004,.005),.9); coat=mat('coat',(.02,.022,.027),.85); ink=mat('ink',(.02,.004,.004),.9)
paper=mat('paper',(.72,.68,.58),.9,noise=6); wall=mat('wall',(.30,.31,.30),.8,noise=2.5); floor=mat('floor',(.16,.16,.16),.22,noise=4); iron=mat('iron',(.62,.60,.55),.35,.3,noise=30)
def fin(o,m,smooth=False):
    o.data.materials.append(m)
    if smooth: bpy.ops.object.shade_smooth()
    return o
def box(l,s,m,b=.005,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=l,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b: d=o.modifiers.new('b','BEVEL'); d.width=b; d.segments=2
    return fin(o,m)
def rod(a,b,r,m,r2=None):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)/2,vertices=32); o=bpy.context.object
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); return fin(o,m,True)
def ball(l,r,m,s=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=l,segments=32,ring_count=18,rotation=rot); o=bpy.context.object; o.scale=s; return fin(o,m,True)
def blob(parts,m,res=.03):
    "smooth body from ellipsoids: (loc,(rx,ry,rz),rotation)"
    mb=bpy.data.metaballs.new('b'); mb.resolution=res; mb.render_resolution=res; mb.threshold=.3; o=bpy.data.objects.new('b',mb); S.collection.objects.link(o)
    from mathutils import Euler
    for p in parts:
        e=mb.elements.new(type='ELLIPSOID'); e.co=p[0]; e.radius=1.55; e.size_x,e.size_y,e.size_z=[v/1.0 for v in p[1]]
        if len(p)>2: e.rotation=Euler(p[2]).to_quaternion()
    mb.materials.append(m); return o
def spot(l,to,e,size,c=(1,1,1),blend=.7,r=.05):
    d=bpy.data.lights.new('s','SPOT'); d.energy=e; d.spot_size=math.radians(size); d.spot_blend=blend; d.shadow_soft_size=r; d.color=c
    o=bpy.data.objects.new('s',d); o.location=l; o.rotation_euler=(Vector(to)-Vector(l)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
def point(l,e,c=(1,1,1),r=.1):
    d=bpy.data.lights.new('p','POINT'); d.energy=e; d.shadow_soft_size=r; d.color=c; o=bpy.data.objects.new('p',d); o.location=l; S.collection.objects.link(o)
def area(l,to,e,sz,c=(1,1,1)):
    d=bpy.data.lights.new('a','AREA'); d.energy=e; d.size=sz; d.color=c; o=bpy.data.objects.new('a',d); o.location=l; o.rotation_euler=(Vector(to)-Vector(l)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False
def fontpath(f):
    w='C:/Windows/Fonts/'+f
    return w if os.path.exists(w) else '/usr/share/fonts/truetype/liberation/'+('LiberationMono-Bold.ttf' if 'cour' in f else 'LiberationSans-Bold.ttf')
def text(s,l,size,m,rot=(0,0,0),font='courbd.ttf'):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.align_x='CENTER'; c.align_y='CENTER'; c.extrude=min(.0015,size*.012); c.font=bpy.data.fonts.load(fontpath(font)); c.materials.append(m)
    o=bpy.data.objects.new('t',c); o.location=l; o.rotation_euler=rot; S.collection.objects.link(o); return o
def tiles(y,x0,x1,z1,step=.2):
    tl=mat('tile',(.42,.43,.41),.25,noise=5); box(((x0+x1)/2,y+.03,z1/2),(x1-x0,.02,z1),mat('grout',(.06,.06,.06),.9),0)
    me=box((0,0,-50),(step*.93,.03,step*.93),tl,.01)
    for i in range(int((x1-x0)/step)):
        for j in range(int(z1/step)):
            o=me.copy(); o.location=(x0+step*(i+.5),y+.01,step*(j+.5)); S.collection.objects.link(o)
def world(c,s):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*c,1); b.inputs[1].default_value=s
def shoot(name,loc,to,lens=34,focus=None,f=2.2,bounces=4):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.sensor_fit='VERTICAL'; c.sensor_height=36; o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); S.camera=o
    if focus: c.dof.use_dof=True; c.dof.focus_distance=focus; c.dof.aperture_fstop=f
    r=S.render; r.engine='CYCLES'; y=S.cycles; y.device='CPU'; y.samples=int(os.environ.get('SPP','14')); y.use_denoising=True; y.max_bounces=bounces; y.sample_clamp_indirect=4
    H=float(os.environ.get('HD','1')); r.resolution_x=int(720*H); r.resolution_y=int(1280*H); r.resolution_percentage=int(os.environ.get('PCT','100')); S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
    r.threads_mode='FIXED'; r.threads=os.cpu_count() if os.environ.get('CI') else 4; r.filepath=os.path.join(OUT,'raw',name+'.png'); bpy.ops.render.render(write_still=True)
