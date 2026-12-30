# video 13 sets and the reusable grey cat. Units metres, +z up. Import: from v13_sets import *  (nothing is built or rendered on import)
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','slides')]
from worn import *
from mathutils import Euler, Quaternion
import openvdb as vdb
R_=random.Random(7); V=Vector
# ============ shared helpers ============
def vadd(M,a,b):
    n=N_(M,'ShaderNodeVectorMath',operation='ADD'); L=M.node_tree.links
    for i,q in enumerate((a,b)):
        if isinstance(q,tuple): n.inputs[i].default_value=q
        else: L.new(q,n.inputs[i])
    return n.outputs[0]
def co(M,obj=False,per=0):
    "position (or object) coordinates, shifted per mesh island so no two planks match"
    p=N_(M,'ShaderNodeTexCoord').outputs['Object'] if obj else N_(M,'ShaderNodeNewGeometry').outputs['Position']
    if per:
        r=N_(M,'ShaderNodeObjectInfo').outputs['Random'] if per==2 else N_(M,'ShaderNodeNewGeometry').outputs['Random Per Island']; m=N_(M,'ShaderNodeMath',operation='MULTIPLY'); m.inputs[1].default_value=37.; M.node_tree.links.new(r,m.inputs[0]); p=vadd(M,p,m.outputs[0])
    return p
def rnd(M,per=1): return N_(M,'ShaderNodeObjectInfo').outputs['Random'] if per==2 else N_(M,'ShaderNodeNewGeometry').outputs['Random Per Island']
def noi(M,p,sc,det=8,ro=.62,st=None):
    L=M.node_tree.links
    if st: mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; L.new(p,mp.inputs[0]); p=mp.outputs[0]
    n=N_(M,'ShaderNodeTexNoise',Scale=sc,Detail=det,Roughness=ro); L.new(p,n.inputs['Vector']); return n.outputs['Fac']
def rmp(M,f,a,b,ca=(0,0,0),cb=(1,1,1)):
    k=ramp(M,a,b,ca,cb); M.node_tree.links.new(f,k.inputs[0]); return k.outputs[0]
def mth(M,op,a,b):
    n=N_(M,'ShaderNodeMath',operation=op); L=M.node_tree.links
    for i,q in enumerate((a,b)):
        if isinstance(q,(int,float)): n.inputs[i].default_value=q
        else: L.new(q,n.inputs[i])
    return n.outputs[0]
def bmp(M,b,L_):
    nr=None
    for h,s,d in L_:
        u=N_(M,'ShaderNodeBump',Strength=s,Distance=d); M.node_tree.links.new(h,u.inputs['Height'])
        if nr: M.node_tree.links.new(nr,u.inputs['Normal'])
        nr=u.outputs[0]
    M.node_tree.links.new(nr,b.inputs['Normal'])
def zpos(M): s=N_(M,'ShaderNodeSeparateXYZ'); M.node_tree.links.new(N_(M,'ShaderNodeNewGeometry').outputs['Position'],s.inputs[0]); return s.outputs[2]
def once(f):
    "materials are made once per name"
    def g(name,*a,**k): return bpy.data.materials.get(name) or f(name,*a,**k)
    return g
@once
def rockm(name,c=(.27,.235,.185),k=1.,damp=True):
    M,L,b=base(name,c,.8); p=co(M); n1=noi(M,p,.9*k,12,.68); n2=noi(M,p,7*k,10,.7); n3=noi(M,p,42*k,6,.7); d=tuple(x*.36 for x in c)
    col=mix(M,rmp(M,n1,.36,.66),d,c); col=mix(M,rmp(M,n2,.42,.60),mix(M,.55,col,(.05,.042,.034)),col); col=mix(M,rmp(M,n2,.63,.72,(0,0,0),(.75,.75,.75)),col,tuple(min(1,x*1.75) for x in c))
    v=N_(M,'ShaderNodeTexVoronoi',Scale=2.1*k); v.feature='DISTANCE_TO_EDGE'; L.new(mix(M,.16,p,N_(M,'ShaderNodeTexNoise',Scale=3*k,Detail=6).outputs['Color']) if 0 else p,v.inputs['Vector']); cr=rmp(M,v.outputs['Distance'],.003,.014,(1,1,1),(0,0,0)); cr=mix(M,1.,cr,rmp(M,n1,.5,.6),'MULTIPLY'); col=mix(M,cr,col,(.012,.010,.009))
    if damp: w=rmp(M,noi(M,p,1.3*k,8,.6,(1.6,1.6,.35)),.52,.64); col=mix(M,w,col,mix(M,.62,col,(.012,.012,.011))); L.new(mix(M,w,(.86,.86,.86),(.24,.24,.24)),b.inputs['Roughness'])
    L.new(col,b.inputs['Base Color']); bmp(M,b,[(n3,.55,.006/k),(n2,.7,.025/k)]); return M
@once
def brickm(name,a=(.235,.150,.098),c=(.105,.066,.048)):
    M,L,b=base(name,a,.88); p=co(M,True,2); r=rnd(M,2); n=noi(M,p,22,9,.7); n2=noi(M,p,120,5); col=mix(M,r,c,a); col=mix(M,rmp(M,n,.40,.62),mix(M,.5,col,(.03,.024,.02)),col); col=mix(M,rmp(M,n,.62,.72,(0,0,0),(.7,.7,.7)),col,(.30,.275,.24)); col=mix(M,rmp(M,n2,.64,.68),col,(.03,.022,.02)); w=noi(M,co(M),5,10,.72); col=mix(M,rmp(M,w,.50,.66,(0,0,0),(.8,.8,.8)),col,(.30,.28,.245)); w2=noi(M,co(M),2.1,9,.66,(1,1,.4)); col=mix(M,rmp(M,w2,.50,.64,(0,0,0),(.85,.85,.85)),col,(.028,.022,.018)); L.new(col,b.inputs['Base Color']); L.new(rmp(M,w2,.50,.64,(.88,.88,.88),(.38,.38,.38)),b.inputs['Roughness']); bmp(M,b,[(n2,.8,.002),(n,.9,.006)]); return M
@once
def mortarm(name,c=(.30,.285,.25)):
    M,L,b=base(name,c,.9); p=co(M); n=noi(M,p,60,8,.7); n1=noi(M,p,4,8); col=mix(M,rmp(M,n1,.4,.62),tuple(x*.5 for x in c),c); L.new(mix(M,rmp(M,n,.4,.55),mix(M,.5,col,(.05,.045,.04)),col),b.inputs['Base Color']); bmp(M,b,[(n,.9,.004)]); return M
@once
def plankm(name,c=(.17,.115,.070),ax=0,grey=.35,wet=0,per=1):
    "boards; ax = long axis of the grain"
    M,L,b=base(name,c,.8); p=co(M,per==2,per); s=[1.,1.,1.]; s[ax]=.045; g1=noi(M,p,34,8,.65,tuple(s)); g2=noi(M,p,150,5,.6,tuple(s)); n=noi(M,p,2.2,9,.7); r=rnd(M,per)
    col=mix(M,r,tuple(x*.55 for x in c),tuple(x*1.25 for x in c)); col=mix(M,rmp(M,g1,.40,.60),mix(M,.62,col,(.022,.014,.009)),col); col=mix(M,mix(M,1.,rmp(M,n,.42,.66),(grey*2,)*3 if grey<.5 else (1.,1.,1.),'MULTIPLY'),col,tuple((sum(c)/3)*q for q in (.92,.86,.78))); col=mix(M,rmp(M,g2,.60,.68,(0,0,0),(.6,.6,.6)),col,(.015,.010,.008))
    st=noi(M,co(M),1.4,8,.65,(1,1,.4)); col=mix(M,rmp(M,st,.52,.70,(0,0,0),(.75,.75,.75)),col,mix(M,.7,col,(.018,.014,.011))); L.new(col,b.inputs['Base Color'])
    if wet: L.new(rmp(M,st,.42,.62,(.8,.8,.8),(.28,.28,.28)),b.inputs['Roughness'])
    bmp(M,b,[(g2,.35,.0012),(g1,.6,.003)]); return M
@once
def metalm(name,c,rust=.40,ro=.42,met=0,obj=0,k=1.,dust=0):
    "painted steel: chips, rust bloom, run marks. rust 0..1"
    M,L,b=base(name,c,ro); p=co(M,obj>0,obj); n=noi(M,p,3.2*k,12,.72); f=noi(M,p,34*k,8,.7); w=noi(M,p,3*k,7,.6,(3.4,3.4,.30)); t=.72-.30*rust; q=mth(M,'ADD',mth(M,'MULTIPLY',n,.78),mth(M,'MULTIPLY',f,.22)); ch=rmp(M,q,t,t+.018); st=rmp(M,w,t-.02,t+.12,(0,0,0),(.75,.75,.75))
    col=mix(M,rmp(M,f,.35,.65),tuple(x*.62 for x in c),c); col=mix(M,st,col,(.075,.034,.016)); rc=mix(M,rmp(M,f,.38,.62),(.040,.016,.008),(.17,.066,.024)); col=mix(M,ch,col,rc)
    if dust: col=mix(M,rmp(M,noi(M,p,1.7*k,9),.42,.70,(0,0,0),(dust,)*3),col,(.17,.145,.11))
    L.new(col,b.inputs['Base Color']); L.new(mix(M,ch,mix(M,rmp(M,f,.3,.7),(ro*.7,)*3,(min(1,ro*1.5),)*3),(.9,.9,.9)),b.inputs['Roughness'])
    if met: L.new(mix(M,ch,(met,)*3,(0,0,0)),b.inputs['Metallic'])
    bmp(M,b,[(f,.22,.0012/k),(ch,.5,.0008/k)]); return M
@once
def plastm(name,c=(.36,.345,.30),k=1.):
    "old limewash on plaster, damp and flaking"
    M,L,b=base(name,c,.85); p=co(M); n=noi(M,p,1.1*k,12,.7); f=noi(M,p,17*k,8,.7); d=noi(M,p,1.6*k,9,.62,(3.5,3.5,.28)); q=mth(M,'ADD',mth(M,'MULTIPLY',n,.80),mth(M,'MULTIPLY',f,.20)); fl=rmp(M,q,.565,.575); col=mix(M,rmp(M,n,.36,.6),c,tuple(x*.62 for x in c)); col=mix(M,rmp(M,d,.50,.70,(0,0,0),(.85,.85,.85)),col,(.075,.058,.036)); col=mix(M,rmp(M,zpos(M),.05,.95,(.75,.75,.75),(0,0,0)),col,mix(M,.65,col,(.040,.036,.026))); col=mix(M,fl,col,(.115,.098,.076)); L.new(col,b.inputs['Base Color']); bmp(M,b,[(f,.4,.006),(fl,-.8,.004)]); return M
def snap(name,loc,to,lens=34,focus=None,f=2.8,bounces=6,ev=0.):
    "like kit.shoot but sees to the horizon; ev = exposure in stops"
    c=bpy.data.cameras.new('c'); c.lens=lens; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.clip_start=.005; c.clip_end=60000; o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); S.camera=o
    if focus: c.dof.use_dof=True; c.dof.focus_distance=focus; c.dof.aperture_fstop=f
    q=S.render; q.engine='CYCLES'; y=S.cycles; y.device='CPU'; y.samples=int(os.environ.get('SPP','14')); y.use_denoising=True; y.max_bounces=bounces; y.transparent_max_bounces=16; y.sample_clamp_indirect=4; H=float(os.environ.get('HD','1')); q.resolution_x=int(720*H); q.resolution_y=int(1280*H); q.resolution_percentage=int(os.environ.get('PCT','100')); S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=ev
    q.threads_mode='FIXED'; q.threads=os.cpu_count() if os.environ.get('CI') else 4; q.filepath=os.path.join(OUT,'raw',name+'.png'); bpy.ops.render.render(write_still=True)
@once
def corkm(name,c=(.150,.092,.050)):
    M,L,b=base(name,c,.93); p=co(M); v=N_(M,'ShaderNodeTexVoronoi',Scale=210); L.new(p,v.inputs['Vector']); g=noi(M,p,120,6,.75); n=noi(M,p,1.5,10,.68); s=N_(M,'ShaderNodeSeparateColor'); L.new(v.outputs['Color'],s.inputs[0]); col=mix(M,s.outputs[0],tuple(x*.50 for x in c),tuple(x*1.45 for x in c)); col=mix(M,rmp(M,g,.56,.62),col,(.030,.016,.009)); col=mix(M,mth(M,'MULTIPLY',rnd(M),.55),col,mix(M,.55,col,(.05,.034,.022))); col=mix(M,rmp(M,n,.46,.68,(0,0,0),(.85,.85,.85)),col,(.040,.029,.020)); f=noi(M,p,4,9,.7); col=mix(M,rmp(M,f,.56,.68,(0,0,0),(.6,.6,.6)),col,(.20,.165,.12)); L.new(col,b.inputs['Base Color']); L.new(rmp(M,n,.42,.70,(.92,.92,.92),(.46,.46,.46)),b.inputs['Roughness']); bmp(M,b,[(g,.5,.0012),(s.outputs[0],.35,.0008)]); return M
def cam_hide(o): o.visible_camera=False; return o
def sharp(o,a=.6): o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=a); return o
def sheet(f,nu,nv,m,wrap=False,name='sheet'):
    vs=[f(i/(nu if wrap else nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)]; W=nu if wrap else nu-1; fs=[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(nv-1) for i in range(W)]
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs],[],fs); me.shade_smooth(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m); return o
def boxes(items,m,b=.004,name='boxes'):
    "many boxes as one object: (loc,size[,rot])"
    vs=[];fs=[]; Q=((-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)); F=((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
    for it in items:
        l,s=V(it[0]),it[1]; e=Euler(it[2]).to_matrix() if len(it)>2 else Matrix.Identity(3); k=len(vs); vs+=[tuple(l+e@V((q[0]*s[0]/2,q[1]*s[1]/2,q[2]*s[2]/2))) for q in Q]; fs+=[tuple(k+i for i in f) for f in F]
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m)
    if b: d=o.modifiers.new('b','BEVEL'); d.width=b; d.segments=2; d.limit_method='ANGLE'
    return o
def lathe(prof,m,n=48,at=None,name='lathe',ang=.5,wob=0):
    "spin (r,z) around z, then place with matrix or location"
    bm=bmesh.new(); pr=None
    for r,z in prof:
        ring=[bm.verts.new(((r+wob*nz.noise(V((math.cos(a)*2.,math.sin(a)*2.,z*6))))*math.cos(a),(r+wob*nz.noise(V((math.cos(a)*2.,math.sin(a)*2.,z*6+9))))*math.sin(a),z)) for a in [k/n*2*math.pi for k in range(n)]] if r>1e-6 else [bm.verts.new((0,0,z))]
        if pr:
            if len(pr)>1 and len(ring)>1: [bm.faces.new((pr[k],pr[(k+1)%n],ring[(k+1)%n],ring[k])) for k in range(n)]
            elif len(pr)>1: [bm.faces.new((pr[k],pr[(k+1)%n],ring[0])) for k in range(n)]
            elif len(ring)>1: [bm.faces.new((pr[0],ring[(k+1)%n],ring[k])) for k in range(n)]
        pr=ring
    o=M_(bm,m,name); sharp(o,ang)
    if at is not None: o.matrix_world=at if isinstance(at,Matrix) else Matrix.Translation(at)
    return o
def inst(o,l,rot=(0,0,0),sc=1,hide=False):
    q=o.copy(); q.location=l; q.rotation_mode='XYZ'; q.rotation_euler=rot; q.scale=(sc,)*3 if isinstance(sc,(int,float)) else sc; q.hide_render=hide; S.collection.objects.link(q); return q
def proto(o): o.hide_render=True; o.hide_viewport=True; return o
def pinst(o,*a,**k): q=inst(o,*a,**k); q.hide_viewport=False; return q
def facet(p,s,sd=0):
    "one broken plane per cell: gives split, blasted rock"
    q=p/s+V((sd*3.1,sd*1.7,sd*2.3)); d,pt=nz.voronoi(q); c=pt[0]; t=nz.noise_vector(c*5.37+V((.3,.7,.1))); return t.z*.55+(q-c).dot(t)*1.1
def rockd(p,sd=0): return .62*facet(p,.85,sd)+.30*facet(p,.33,sd+1)+.22*nz.noise(p*1.1+V((sd,0,0)))+.07*nz.noise(p*7)+.035*nz.noise(p*19)
def pebbles(m,n,f,sz=(.008,.05),sd=3,flat=.7):
    r=random.Random(sd); pr=[]
    for k in range(6):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1,location=(0,0,-90)); o=bpy.context.object
        for v in o.data.vertices: v.co*=1+.55*facet(v.co*1.0+V((k*7.7,0,0)),.8,k)+.08*nz.noise(v.co*4+V((k,0,0)))
        o.data.materials.append(m); o.data.shade_smooth(); pr.append(proto(o))
    out=[]
    for i in range(n):
        l=f(r)
        if l is None: continue
        s=sz[0]+(sz[1]-sz[0])*r.random()**3; out.append(pinst(r.choice(pr),(l[0],l[1],l[2]+s*flat*.35),(r.uniform(-.3,.3),r.uniform(-.3,.3),r.uniform(0,6.28)),(s*r.uniform(.8,1.4),s*r.uniform(.7,1.2),s*flat)))
    return out
def fog(d,l,z,c=(1,1,1),an=.45):
    fg=bpy.data.materials.new('fog'); fg.use_nodes=True; q=fg.node_tree; q.nodes.clear(); o_=q.nodes.new('ShaderNodeOutputMaterial'); v_=q.nodes.new('ShaderNodeVolumeScatter'); v_.inputs['Density'].default_value=d; v_.inputs['Color'].default_value=(*c,1); v_.inputs['Anisotropy'].default_value=an; q.links.new(v_.outputs[0],o_.inputs['Volume']); o=box(l,z,fg,0); S.cycles.volume_bounces=0; return o
def sky(lo=(.010,.016,.028),hi=(.0025,.004,.009),cloud=(.020,.028,.042),e=1.,stars=1.,cs=2.4,ch=.10):
    w=bpy.data.worlds.new('sky'); S.world=w; w.use_nodes=True; L=w.node_tree.links; b=w.node_tree.nodes['Background']; d=N_(w,'ShaderNodeTexCoord').outputs['Generated']; s=N_(w,'ShaderNodeSeparateXYZ'); L.new(d,s.inputs[0]); col=rmp(w,s.outputs[2],0,.55,lo,hi)
    n=noi(w,d,cs,10,.62,(1,1,3.2)); c=rmp(w,n,.44,.70); 
    if stars: v=N_(w,'ShaderNodeTexVoronoi',Scale=150); L.new(d,v.inputs['Vector']); st=rmp(w,v.outputs['Distance'],.035,.075,(stars,)*3,(0,0,0)); sm=rmp(w,noi(w,d,60,2),.52,.6); st=mix(w,1.,st,sm,'MULTIPLY'); col=mix(w,1.,col,st,'ADD')
    col=mix(w,c,col,cloud); L.new(col,b.inputs[0]); b.inputs[1].default_value=e; return w
def sun(d,e,c=(1,1,1),a=1.5):
    q=bpy.data.lights.new('sun','SUN'); q.energy=e; q.angle=math.radians(a); q.color=c; o=bpy.data.objects.new('sun',q); o.rotation_euler=V(d).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); return o
def beam(a,b,r0,r1,e,c=(.75,.86,1)):
    "searchlight shaft: a soft additive cone, brighter at the lamp"
    M=bpy.data.materials.new('beam'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o_=q.nodes.new('ShaderNodeOutputMaterial'); em=q.nodes.new('ShaderNodeEmission'); tr=q.nodes.new('ShaderNodeBsdfTransparent'); ad=q.nodes.new('ShaderNodeAddShader'); lw=q.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; em.inputs[0].default_value=(*c,1); L=q.links
    f=N_(M,'ShaderNodeMath',operation='SUBTRACT'); f.inputs[0].default_value=1; L.new(lw.outputs['Facing'],f.inputs[1]); f2=mth(M,'POWER',f.outputs[0],2.5); g=N_(M,'ShaderNodeTexCoord').outputs['Generated']; s=N_(M,'ShaderNodeSeparateXYZ'); L.new(g,s.inputs[0]); t=rmp(M,s.outputs[2],0,1,(1,1,1),(.03,.03,.03)); L.new(mth(M,'MULTIPLY',mth(M,'MULTIPLY',f2,t),e),em.inputs[1]); L.new(em.outputs[0],ad.inputs[0]); L.new(tr.outputs[0],ad.inputs[1]); L.new(ad.outputs[0],o_.inputs[0])
    a,b=V(a),V(b); D=b-a; bm=bmesh.new(); n=40; A=[bm.verts.new((r0*math.cos(k/n*6.28319),r0*math.sin(k/n*6.28319),0)) for k in range(n)]; B=[bm.verts.new((r1*math.cos(k/n*6.28319),r1*math.sin(k/n*6.28319),D.length)) for k in range(n)]; [bm.faces.new((A[k],A[(k+1)%n],B[(k+1)%n],B[k])) for k in range(n)]
    o=M_(bm,M,'beam'); o.matrix_world=Matrix.Translation(a)@D.to_track_quat('Z','Y').to_matrix().to_4x4(); o.visible_shadow=False; o.visible_diffuse=False; return o
def sten(s,l,size,m,rot,ex=.0004): t=text(s,l,size,m,rot,'arialbd.ttf'); t.data.extrude=ex; return t
@once
def stencilm(name,c=(.02,.018,.016),wear=.55):
    "paint through a stencil, half worn away"
    M,L,b=base(name,c,.85); n=noi(M,co(M),38,8,.75); tr=N_(M,'ShaderNodeBsdfTransparent'); mx=N_(M,'ShaderNodeMixShader'); o=M.node_tree.nodes['Material Output']; L.new(rmp(M,n,wear,wear+.05),mx.inputs[0]); L.new(b.outputs[0],mx.inputs[1]); L.new(tr.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0]); return M
def cable(P,m,r=.008,n=10,sub=10): return tube(P,(r,)*len(P),m,n,sub,'cable')
def glow(name,c,e): return bpy.data.materials.get(name) or mat(name,c,.5,e=e)
def glassm():
    M=bpy.data.materials.get('glass')
    if M: return M
    M,L,b=base('glass',(.85,.9,.88),.06); b.inputs['Transmission Weight'].default_value=1; b.inputs['IOR'].default_value=1.45; return M
def lantern(l,e=30,on=True,rot=(0,0,0)):
    "hurricane lamp, .33 m tall, hangs or stands with its base at l"
    m=metalm('lampm',(.055,.060,.055),.5,.4,.6,1,3); O=[]; O.append(lathe([(0,0),(.075,0),(.082,.010),(.082,.050),(.070,.062),(.030,.070),(.030,.085),(.045,.095),(.045,.102),(0,.102)],m)); O.append(lathe([(.036,.100),(.050,.125),(.056,.150),(.050,.180),(.036,.205)],glassm(),32)); O.append(lathe([(.048,.205),(.055,.212),(.040,.225),(.040,.245),(.052,.252),(.050,.262),(.030,.272),(0,.274)],m))
    for s in(-1,1): O.append(tube([(s*.070,0,.055),(s*.088,0,.10),(s*.086,0,.18),(s*.060,0,.235),(s*.040,0,.245)],(.007,)*5,m,10,6))
    O.append(tube([(-.075,0,.215),(-.060,0,.30),(0,0,.335),(.060,0,.30),(.075,0,.215)],(.0022,)*5,m,8,8))
    if on: O.append(ball((0,0,.140),1,glow('flame',(1,.62,.26),60),(.009,.009,.020))); point(V(l)+V((0,0,.150)),e,(1,.70,.40),.022) if e else None
    T=Matrix.Translation(l)@Euler(rot).to_matrix().to_4x4()
    for o in O: o.matrix_world=T@o.matrix_world
    if on: O[-1].visible_shadow=False
    O[1].visible_shadow=False
    return O
# ============ distance field and hair kit ============
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r,R=None):
    x,y,z=[p[i]-c[i] for i in range(3)]
    if R is not None: x,y,z=[R[0][i]*x+R[1][i]*y+R[2][i]*z for i in range(3)]
    a=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); b=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-9; return a*(a-1)/b
def cap(p,a,b,ra,rb):
    d=[b[i]-a[i] for i in range(3)]; q=[p[i]-a[i] for i in range(3)]; h=np.clip((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/sum(v*v for v in d),0,1); return np.sqrt(sum((q[i]-h*d[i])**2 for i in range(3)))-(ra+(rb-ra)*h)
def tab(xs,ys,s=.012):
    X=np.linspace(xs[0]-.1,xs[-1]+.1,1200); Y=np.interp(X,xs,ys); k=np.exp(-.5*((np.arange(-150,151)*(X[1]-X[0]))/s)**2); k/=k.sum(); Y=np.convolve(np.pad(Y,150,'edge'),k,'valid'); return lambda x: np.interp(x,X,Y).astype('f')
_T=np.random.default_rng(11).random((64,64,64)).astype('f')*2-1
def vn(x,y,z):
    x,y,z=np.broadcast_arrays(x,y,z); I=[np.floor(v).astype(np.int32) for v in(x,y,z)]; F=[(v-i).astype('f') for v,i in zip((x,y,z),I)]; F=[f*f*(3-2*f) for f in F]; o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): o=o+_T[(I[0]+a)&63,(I[1]+b)&63,(I[2]+c)&63]*(F[0] if a else 1-F[0])*(F[1] if b else 1-F[1])*(F[2] if c else 1-F[2])
    return o
def fbm(x,y,z,s,o=4,g=.5): return sum(vn(x*s*2**i+17*i,y*s*2**i+5*i,z*s*2**i+9*i)*g**i for i in range(o))
def poly(f,lo,hi,h,m,name='sdf',sym=False):
    "f(p)->distance on broadcast axes, returns smooth mesh object"
    ax=[np.arange(lo[i],hi[i]+h,h,dtype='f') for i in range(3)]
    if sym: ax[1]=np.arange(0,hi[1]+h,h,dtype='f')
    p=(ax[0][:,None,None],ax[1][None,:,None],ax[2][None,None,:]); a=np.broadcast_to(f(p),[len(v) for v in ax]).astype('f').copy()
    if sym: a=np.concatenate((a[:,:0:-1],a),1)
    g=vdb.FloatGrid(1.0); g.copyFromArray(a); P,T,Q=g.convertToPolygons(0.0,0.0); P=P*h+np.array((ax[0][0],-ax[1][-1] if sym else ax[1][0],ax[2][0]))
    print(name,a.shape,len(P)); return qmesh(P,Q,m,name,a,h,(ax[0][0],-ax[1][-1] if sym else ax[1][0],ax[2][0]))
def qmesh(P,Q,m,name,a=None,h=1,o0=None):
    me=bpy.data.meshes.new(name); P=np.asarray(P,dtype='f'); Q=np.asarray(Q,dtype=np.int32)
    if a is not None:
        c=P[Q].mean(1); n=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-12; s=0
        for e in(1,-1): i=np.clip(np.round((c+n*h*1.5*e-np.array(o0))/h).astype(int),0,np.array(a.shape)-1); s+=e*np.sign(a[i[:,0],i[:,1],i[:,2]]).sum()
        if s<0: Q=Q[:,::-1]
    me.vertices.add(len(P)); me.vertices.foreach_set('co',P.ravel()); k=Q.shape[1]; me.loops.add(Q.size); me.loops.foreach_set('vertex_index',Q.ravel()); me.polygons.add(len(Q)); me.polygons.foreach_set('loop_start',np.arange(0,Q.size,k,dtype=np.int32)); me.update(calc_edges=True); me.validate(); me.shade_smooth()
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m); return o
def vco(o): a=np.empty(len(o.data.vertices)*3,'f'); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def vno(o): a=np.empty(len(o.data.vertices)*3,'f'); o.data.vertex_normals.foreach_get('vector',a); return a.reshape(-1,3)
def attr(d,name,v,dom='POINT'):
    v=np.asarray(v,'f'); c=v.ndim>1; a=d.attributes.new(name,'FLOAT_COLOR' if c else 'FLOAT',dom); a.data.foreach_set('color' if c else 'value',(np.c_[v,np.ones(len(v),'f')] if c else v).ravel())
def A_(M,n): return N_(M,'ShaderNodeAttribute',attribute_name=n)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def nrm(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def hairs(name,Q,col,rad,m,tip=.25):
    "Q: strands x points x 3"
    n,k=Q.shape[:2]; h=bpy.data.hair_curves.new(name); h.add_curves([k]*n); h.attributes['position'].data.foreach_set('vector',Q.astype('f').ravel()); t=np.linspace(0,1,k); r=(np.asarray(rad).reshape(-1,1)*np.ones((n,1)))*(1-(1-tip)*t**2)[None]
    ra=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',r.astype('f').ravel()); attr(h,'col',col,'CURVE'); h.materials.append(m); o=bpy.data.objects.new(name,h); S.collection.objects.link(o); return o
def sample(o,n,seed=1):
    me=o.data; me.calc_loop_triangles(); t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3); P=vco(o); G=vno(o); a,b,c=P[t[:,0]],P[t[:,1]],P[t[:,2]]; A=np.linalg.norm(np.cross(b-a,c-a),axis=1); r=np.random.default_rng(seed); i=r.choice(len(t),n,p=A/A.sum()); u=np.sqrt(r.random(n)); v=r.random(n); w=np.c_[1-u,u*(1-v),u*v]
    return (P[t[i]]*w[:,:,None]).sum(1),nrm((G[t[i]]*w[:,:,None]).sum(1))
# ============ the cat ============
# head space: x to the nose, y to its left, z up, origin mid skull. Body space: x forward, ground z=0
def nz1(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
CEC=np.array((.0190,.0178,.0045)); CEN=nz1((.91,.38,.13)); CEU=nz1(np.array((-.36,.93,.20))-CEN*np.dot((-.36,.93,.20),CEN)); CEV=np.cross(CEN,CEU); CEV=CEV*np.sign(CEV[2]); EYER=.0108; LIDR=.0121; EA,EHU,EHL=.0098,.0080,.0070
def eyeuv(q):
    "coordinates in the plane of the (mirrored) eye"
    x,y,z=q; e=[x-CEC[0],np.abs(y)-CEC[1],z-CEC[2]]; return [e[0]*A[0]+e[1]*A[1]+e[2]*A[2] for A in(CEU,CEV,CEN)]+[np.sqrt(e[0]**2+e[1]**2+e[2]**2)]
def lidline(u):
    "upper and lower edge of the open eye at u"
    g=np.maximum(0,1-(u/EA)**2)**.62; d=.0026*ss(.001,-EA,u); return EHU*g-d,-EHL*g-d
def almond(u,v): a,b=lidline(u); return np.maximum(np.maximum(v-a,b-v),np.abs(u)-EA)
def chead(q):
    x,y,z=q; y=np.abs(y); q=(x,y,z)
    f=ell(q,(-.010,0,.007),(.040,.0335,.0315)); f=smin(f,ell(q,(.012,0,.003),(.028,.028,.0245)),.012); f=smin(f,ell(q,(.000,.0205,-.011),(.026,.0165,.021)),.014)
    f=smin(f,cap(q,(.018,0,.010),(.0405,0,-.0045),.0115,.0062),.010); f=smin(f,cap(q,(-.006,0,-.021),(.027,0,-.0255),.0145,.0075),.010)
    f=smin(f,ell(q,(.0195,.0165,.0165),(.012,.012,.007)),.010)                      # brow
    f=smin(f,ell(q,(.0335,.0088,-.0155),(.0125,.0108,.0092)),.0045); f=smin(f,ell(q,(.0285,0,-.0268),(.0105,.0092,.0068)),.004)   # whisker pads, chin
    f=smin(f,ell(q,(.0425,0,-.0072),(.0052,.0068,.0044)),.003); f=smax(f,-ell(q,(.0462,.0043,-.0082),(.0030,.0020,.0014)),.0012); f=smax(f,-cap(q,(.0440,.0055,-.0093),(.0400,.0078,-.0098),.0008,.0004),.001)
    f=smax(f,-cap(q,(.0478,0,-.0090),(.0462,0,-.0175),.0009,.0009),.0012); f=smax(f,-cap(q,(.0440,.0010,-.0212),(.0300,.0165,-.0245),.0010,.0008),.0015)
    pu,pv,pn,r=eyeuv(q); f=smax(f,-ell(q,(.0265,.0100,.0005),(.008,.0045,.006)),.006); f=smin(f,r-LIDR,.0055); return smax(f,-np.maximum(almond(pu,pv),-pn),.0010)
# ---- skeletons, one per resting shape. Left side only for legs, the right is mirrored
CATS={
 'stand':dict(spine=[(-.185,0,.205),(-.110,0,.214),(-.030,0,.212),(.045,0,.220),(.095,0,.243)],head=(.143,0,.268),hp=0,
   ell=[((.050,0,.172),(.066,.043,.054)),((-.035,0,.166),(.095,.043,.046)),((-.125,0,.182),(.068,.040,.046)),((.082,0,.200),(.036,.030,.040))],
   F=[(.070,.026,.180),(.042,.036,.124),(.056,.031,.040),(.066,.031,.011)],H=[(-.142,.028,.190),(-.102,.040,.128),(-.166,.036,.072),(-.150,.036,.016),(-.137,.036,.011)],
   thigh=[((-.135,.033,.160),(.044,.021,.048))],tail=[(-.196,0,.206),(-.240,0,.196),(-.285,0,.160),(-.325,0,.125),(-.370,0,.118),(-.415,0,.140),(-.445,0,.175)]),
 'sit':dict(spine=[(-.118,0,.060),(-.098,0,.120),(-.055,0,.185),(-.008,0,.232),(.018,0,.256)],head=(.047,0,.300),hp=0,
   ell=[((.002,0,.168),(.043,.038,.064)),((-.040,0,.125),(.058,.050,.072)),((-.090,0,.070),(.060,.056,.066)),((.010,0,.220),(.028,.025,.040))],
   F=[(.014,.028,.178),(.006,.037,.118),(.030,.023,.036),(.043,.023,.011)],H=[(-.090,.036,.075),(-.020,.058,.072),(-.098,.058,.022),(-.030,.056,.011),(-.012,.056,.011)],
   thigh=[((-.062,.050,.066),(.052,.024,.050)),((-.030,.055,.050),(.030,.019,.036))],tail=[(-.150,0,.030),(-.178,.030,.018),(-.172,.080,.014),(-.115,.118,.0135),(-.045,.118,.0135),(.020,.092,.013),(.072,.050,.0125),(.088,.000,.012)]),
 'lie':dict(spine=[(-.120,0,.060),(-.080,0,.098),(-.020,0,.104),(.045,0,.092),(.080,0,.080)],head=(.122,.004,.058),hp=.06,
   ell=[((.030,0,.060),(.062,.050,.055)),((-.045,0,.058),(.082,.058,.056)),((-.105,0,.052),(.056,.058,.051)),((.075,0,.066),(.036,.034,.036))],
   F=[(.050,.034,.055),(.030,.052,.018),(.105,.036,.0125),(.150,.026,.0115)],H=[(-.090,.036,.060),(-.020,.062,.050),(-.090,.064,.018),(-.020,.066,.011),(-.004,.066,.011)],
   thigh=[((-.062,.052,.048),(.052,.022,.042))],tail=[(-.165,0,.030),(-.195,-.030,.020),(-.190,-.080,.0155),(-.130,-.118,.015),(-.055,-.122,.0145),(.020,-.110,.0145),(.080,-.082,.014),(.115,-.050,.0135)])}
HS=1.16   # head size against the body
FR=(.024,.0165,.0098); HR=(.024,.0145,.0088)
def seg(p,a,b):
    "point clouds only: parameter and distance to a segment"
    d=np.asarray(b,float)-a; q=p-np.asarray(a); h=np.clip(q@d/max(d@d,1e-9),0,1); return h,np.linalg.norm(q-h[:,None]*d,axis=1)
def paw(f,q,c,yaw=0):
    x,y,z=c; f=smin(f,ell(q,(x,y,z-.0005),(.0165,.0118,.0098)),.006)
    for k,(dx,dy) in enumerate(((.0085,-.0082),(.0135,-.0030),(.0135,.0030),(.0085,.0082))): f=smin(f,ell(q,(x+dx,y+dy,z-.0020),(.0078,.0037,.0068)),.0022)
    return f
for _k in CATS.values(): _k['tail']=[tuple(q) for q in spl(_k['tail'],3)]
def catbody(K):
    J=CATS[K]; sp=J['spine']
    def g(p):
        x,y0,z=p; q=(x,np.abs(y0),z); f=1e3
        for c,r in J['ell']: f=smin(f,ell(p,c,r),.030) if not isinstance(f,float) else ell(p,c,r)
        rs=(.030,.034,.034,.034,.031,.029) if K=='stand' else (.030,.034,.034,.028,.024,.022); pts=sp+[J['head']]
        for i in range(len(pts)-1): f=smin(f,cap(p,pts[i],pts[i+1],rs[i],rs[i+1]),.024)
        F,H_=J['F'],J['H']
        for c,r in J['thigh']: f=smin(f,ell(q,c,r),.014)
        f=smin(f,ell(q,F[0],(.026,.015,.034)),.020); f=smin(f,cap(q,F[0],F[1],FR[0]*.8,FR[1]),.014); f=smin(f,cap(q,F[1],F[2],FR[1]*.95,FR[2]),.008); f=paw(smin(f,cap(q,F[2],F[3],FR[2],.0098),.006),q,F[3])
        f=smin(f,cap(q,H_[0],H_[1],HR[0],HR[1]*1.1),.014); f=smin(f,cap(q,H_[1],H_[2],HR[1],.0090),.009); f=smin(f,cap(q,H_[2],H_[3],.0092,HR[2]),.005); f=paw(f,q,H_[4])
        T=J['tail']; n=len(T)-1; pre=(sp[0],T[0]); f=smin(f,cap(p,pre[0],pre[1],.022,.0125),.014)
        for i in range(n): f=smin(f,cap(p,T[i],T[i+1],.0125-.0040*i/n,.0125-.0040*(i+1)/n),.004)
        return f
    return g
def bones(K):
    "name, parent, a, b"
    J=CATS[K]; sp=J['spine']+[J['head']]; B=[('sp%d'%i,'sp%d'%(i-1) if i else None,sp[i],sp[i+1]) for i in range(5)]
    for s,n in((1,'L'),(-1,'R')):
        m=lambda c:(c[0],s*c[1],c[2]); F=[m(c) for c in J['F']]; H_=[m(c) for c in J['H']]
        B+=[('F1'+n,'sp3',F[0],F[1]),('F2'+n,'F1'+n,F[1],F[2]),('F3'+n,'F2'+n,F[2],(F[3][0]+.02,F[3][1],F[3][2])),('H1'+n,'sp0',H_[0],H_[1]),('H2'+n,'H1'+n,H_[1],H_[2]),('H3'+n,'H2'+n,H_[2],H_[3]),('H4'+n,'H3'+n,H_[3],(H_[4][0]+.02,H_[4][1],H_[4][2]))]
    T=J['tail']; B+=[('t%d'%i,'t%d'%(i-1) if i else 'sp0',T[i],T[i+1]) for i in range(len(T)-1)]; return B
SEGR=dict(sp0=.055,sp1=.050,sp2=.050,sp3=.048,sp4=.032,F1=.024,F2=.013,F3=.011,H1=.026,H2=.013,H3=.0095,H4=.011)
def weights(P,B):
    W=np.empty((len(P),len(B)),'f'); T=np.empty_like(W)
    for i,(n,_,a,b) in enumerate(B):
        h,d=seg(P,a,b); r=SEGR.get(n[:-1] if n[0] in 'FH' else n,.011); w=1/(np.maximum(d-r*.55,.0015)/(r**.35))**4
        if n[0] in 'FH': w=w*ss(-.004,.012,P[:,1]*(1 if n[-1]=='L' else -1))
        if n in('F1L','F1R','H1L','H1R'): w=w*.55
        W[:,i]=w; T[:,i]=h
    W/=W.sum(1,keepdims=True); W[W<.02]=0; W/=W.sum(1,keepdims=True); return W,T
# ---- coat pattern: grey mackerel tabby
CG=np.array((.250,.222,.190)); CD=np.array((.030,.025,.021)); CP=np.array((.60,.545,.47)); CW=np.array((.40,.33,.25))
def lerp(a,b,t): return a+(np.asarray(b)-a)*np.asarray(t)[:,None]
def bodycol(P,K,B,W,T,N):
    Ls=[np.linalg.norm(np.subtract(b,a)) for _,_,a,b in B]; n=fbm(P[:,0],P[:,1],P[:,2],38,3); n2=fbm(P[:,0]+5,P[:,1],P[:,2],15,3); c=np.tile(CG,(len(P),1))*(1+.16*n)[:,None]
    ns=5; Wsp=W[:,:ns].sum(1); arc=np.cumsum([0]+Ls[:4]); s=((arc[None]+T[:,:ns]*np.array(Ls[:ns])[None])*W[:,:ns]).sum(1)/np.maximum(Wsp,1e-4); sp=[np.array(q) for q in CATS[K]['spine']]
    up=np.zeros(len(P))                                          # height over the back line, -1 belly +1 spine
    for i in range(ns): a,b=np.array(B[i][2]),np.array(B[i][3]); d=nz1(b-a); u=nz1(np.array((0,0,1.))-d*d[2]) if abs(d[2])<.95 else np.array((-1.,0,0)); up+=(N@u)*W[:,i]
    up/=np.maximum(Wsp,1e-4); st=np.cos(6.2832*(s/.0285+.34*n2+.10*n+.28*np.abs(P[:,1])/.05)); k=ss(.05,.50,st)*ss(-.62,-.05,up)*(.55+.45*ss(-.6,.6,n2+.3)); dors=ss(.011,.005,np.abs(P[:,1]+.002*n))*ss(.55,.85,up); body=np.maximum(k*.90,dors)
    leg=np.zeros(len(P)); wl=np.zeros(len(P)); tl=np.zeros(len(P)); wt=np.zeros(len(P)); tip=np.zeros(len(P)); at=0
    for i,(nm,_,a,b) in enumerate(B):
        if nm[0] in 'FH': bar=ss(.05,.7,np.cos(6.2832*(T[:,i]*Ls[i]/.0205+.22*n2+.12*n+.2)))*(.75 if nm[1] in '12' else .35 if nm[1]=='3' else 0); leg+=bar*W[:,i]; wl+=W[:,i]
        if nm[0]=='t': q=at+T[:,i]*Ls[i]; tl+=ss(-.1,.5,np.cos(6.2832*(q/.036+.06*n)))*W[:,i]; wt+=W[:,i]; tip=np.maximum(tip,ss(.23,.28,q)*W[:,i]); at+=Ls[i]
    d=np.clip(body*Wsp+leg+tl*.92+tip,0,1); pale=ss(-.45,-.92,up)*Wsp*.75; pale=np.maximum(pale,.55*ss(.022,.008,P[:,2])*wl); pale=np.maximum(pale,(.30*W[:,3]+.75*W[:,4])*ss(.15,-.65,up)); c=lerp(c,CP,pale); return lerp(c,CD,d*(1-pale*.8)*(.86+.14*n))
def headcol(q):
    x,y,z=q[:,0],q[:,1],q[:,2]; a=np.abs(y); n=fbm(x,y,z,75,3); n2=fbm(x+3,y,z,30,2); c=np.tile(CG*1.03,(len(q),1))*(1+.14*n)[:,None]; pu,pv,pn,r=eyeuv((x,y,z)); al=almond(pu,pv); near=(pn>-.004)&(r<.03)
    b=ss(.011,.004,a)*ss(.018,.030,x)*ss(-.004,.004,z); c=lerp(c,CW,b*.55)
    pale=ss(-.0100,-.0145,z+.0010*n)*ss(.018,.026,x); pale=np.maximum(pale,ss(-.0190,-.0250,z)*.85); ring=np.where(near,ss(.0068,.0036,al+.0010*n),0)*(.55+.45*ss(-.002,-.006,pv)); ring=np.where(near&(pu<-.004),np.maximum(ring,ss(.0075,.0035,al)*.9),ring); c=lerp(c,CP,np.maximum(pale,ring))
    st=ss(.10,.70,np.cos(6.2832*(a+.0008*n+.004*n2*ss(.02,-.02,x))/.0108))*ss(.0125,.0190,z)*ss(.040,.032,x)*ss(.030,.022,a); st=np.maximum(st,0)
    P3=np.stack((x,a,z),1); g=lambda l,w:np.max([ss(w,w*.45,seg(P3,np.array(l[i],float),np.array(l[i+1],float))[1]+.0008*n) for i in range(len(l)-1)],0)
    ch=np.maximum(g([(.022,.030,.003),(.008,.036,-.004),(-.010,.037,-.011)],.0040),g([(.020,.029,-.012),(.006,.034,-.021),(-.008,.032,-.027)],.0038)); ch=np.maximum(ch,g([(.0275,.012,.012),(.022,.0135,.024)],.0030)); back=ss(-.012,-.03,x)*ss(.1,.8,np.cos(6.2832*(a/.012+.3*n2)))*ss(-.01,.01,z)*.8
    sp=np.zeros(len(q))
    for r_ in range(4): sp=np.maximum(sp,ss(.0014,.0006,np.abs(z-(-.0110-.0030*r_+.0010*(x-.034)/.01)))*ss(.012,.016,a)*ss(.020,.026,x)*.45)
    return lerp(c,CD,np.clip(np.maximum(np.maximum(st,ch),np.maximum(back,sp)),0,1)*.92)
def noseleather(q): x,y,z=q[:,0],np.abs(q[:,1]),q[:,2]; return ss(.0011,.0002,ell((x,y,z),(.0440,0,-.0074),(.0050,.0070,.0042)))*ss(.0408,.0418,x+.18*np.abs(z+.0065))
def furm(name='fur',r=.34):
    "melanin-like strands: grey root, pale band, dark tip"
    M=bpy.data.materials.get(name)
    if M: return M
    M=bpy.data.materials.new(name); M.use_nodes=True; T=M.node_tree; T.nodes.clear(); L=T.links; o=T.nodes.new('ShaderNodeOutputMaterial'); h=T.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization='COLOR'; c=A_(M,'col').outputs['Color']; i=N_(M,'ShaderNodeHairInfo'); t=i.outputs['Intercept']; k=ramp(M,0,1,(.34,.35,.37),(.62,.60,.58)); [setattr(k.color_ramp.elements.new(p),'color',(v,v,v,1)) for p,v in((.30,.62),(.52,1.12),(.80,1.0))]; L.new(t,k.inputs[0]); L.new(mix(M,1.,c,k.outputs[0],'MULTIPLY'),h.inputs['Color'])
    for n,v in(('Roughness',r),('Radial Roughness',.52),('Coat',.0),('Random Roughness',.25),('Random Color',.0)):
        if n in h.inputs: h.inputs[n].default_value=v
    L.new(h.outputs[0],o.inputs[0]); return M
def catskin():
    M=bpy.data.materials.get('catskin')
    if M: return M
    M,L,b=base('catskin',(.2,.2,.2),.7,Subsurface_Weight=.12,Subsurface_Scale=.003); L.new(A_(M,'col').outputs['Color'],b.inputs['Base Color']); w=A_(M,'wet').outputs['Fac']; p=N_(M,'ShaderNodeTexCoord').outputs['Object']; v=N_(M,'ShaderNodeTexVoronoi',Scale=1500); L.new(p,v.inputs['Vector']); n=noi(M,p,420,5); L.new(mix(M,w,(.85,)*3,mix(M,n,(.22,)*3,(.46,)*3)),b.inputs['Roughness']); u=N_(M,'ShaderNodeBump',Distance=.0003,invert=True); L.new(w,u.inputs['Strength']); L.new(v.outputs['Distance'],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); L.new(mth(M,'MULTIPLY',w,.35),b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value=.18; return M
def irism(pup):
    "disc in the eye plane, radius 1 in object xy. pup 0 slit .. 1 round"
    M,L,b=base('iris',(.3,.3,.1),.5,Specular_IOR_Level=.2); p=N_(M,'ShaderNodeTexCoord').outputs['Object']; s=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,s.inputs[0]); x,y=s.outputs[0],s.outputs[1]; an=mth(M,'ARCTAN2',y,x); r=mth(M,'SQRT',mth(M,'ADD',mth(M,'MULTIPLY',x,x),mth(M,'MULTIPLY',y,y)),0)
    cv=N_(M,'ShaderNodeCombineXYZ'); L.new(mth(M,'COSINE',an,0),cv.inputs[0]); L.new(mth(M,'SINE',an,0),cv.inputs[1]); L.new(mth(M,'MULTIPLY',r,.10),cv.inputs[2]); f=noi(M,cv.outputs[0],9,9,.72); g=noi(M,p,3.2,6)
    col=mix(M,rmp(M,r,.30,.95),(.34,.40,.060),(.300,.235,.030)); col=mix(M,rmp(M,f,.36,.62),mix(M,.62,col,(.05,.05,.01)),col); col=mix(M,rmp(M,f,.60,.70,(0,0,0),(.6,.6,.6)),col,(.62,.58,.20)); col=mix(M,rmp(M,g,.5,.7,(0,0,0),(.4,.4,.4)),col,(.20,.10,.02)); col=mix(M,rmp(M,r,.86,1.0),col,(.012,.010,.005))
    px,py=(.085+.58*pup),(.80-.14*pup); e=mth(M,'ADD',mth(M,'POWER',mth(M,'ABSOLUTE',mth(M,'DIVIDE',x,px),0),1.7+.3*pup),mth(M,'POWER',mth(M,'ABSOLUTE',mth(M,'DIVIDE',y,py),0),1.7+.3*pup)); k=rmp(M,e,.90,1.06,(1,1,1),(0,0,0)); L.new(mix(M,k,col,(.0006,.0006,.0008)),b.inputs['Base Color']); L.new(mix(M,k,(.5,)*3,(1.,)*3),b.inputs['Roughness']); return M,None
def corneam():
    M=bpy.data.materials.get('cornea')
    if M: return M
    M=bpy.data.materials.new('cornea'); M.use_nodes=True; T=M.node_tree; T.nodes.clear(); L=T.links; o=T.nodes.new('ShaderNodeOutputMaterial'); g=N_(M,'ShaderNodeBsdfGlossy',Roughness=.015); t=N_(M,'ShaderNodeBsdfTransparent'); fr=N_(M,'ShaderNodeFresnel',IOR=1.42); mx=N_(M,'ShaderNodeMixShader'); p=N_(M,'ShaderNodeTexCoord').outputs['Object']; u=N_(M,'ShaderNodeBump',Strength=.08,Distance=.05); L.new(noi(M,p,5,3),u.inputs['Height']); L.new(u.outputs[0],g.inputs['Normal']); L.new(fr.outputs[0],mx.inputs[0]); L.new(t.outputs[0],mx.inputs[1]); L.new(g.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0]); return M
def clump(Q,cell,k,seed=0):
    "pull strand tips together into small locks"
    p=Q[:,0]; j=np.stack([vn(p[:,0]*140+s,p[:,1]*140,p[:,2]*140) for s in(0,9,21)],1)*.45; c=np.floor(p/cell+j).astype(np.int64); key=(c[:,0]*73856093)^(c[:,1]*19349663)^(c[:,2]*83492791); _,iv=np.unique(key,return_inverse=True); iv=iv.ravel(); n=np.bincount(iv).astype('f'); m=np.stack([np.stack([np.bincount(iv,Q[:,a,b])/n for b in range(3)],1) for a in range(Q.shape[1])],1)[iv]; t=np.linspace(0,1,Q.shape[1])[None,:,None]; kk=k*(.4+1.0*((iv*2654435761%1000)/1000.))[:,None,None]; return (Q+(m-Q)*kk*t**1.4).astype('f')
def rx(a): c,s=math.cos(a),math.sin(a); return np.array(((1,0,0),(0,c,-s),(0,s,c)))
def ry(a): c,s=math.cos(a),math.sin(a); return np.array(((c,0,s),(0,1,0),(-s,0,c)))
def rz_(a): c,s=math.cos(a),math.sin(a); return np.array(((c,-s,0),(s,c,0),(0,0,1)))
def about(R,p,to=None): M=np.eye(4); M[:3,:3]=R; M[:3,3]=np.asarray(p if to is None else to,float)-R@np.asarray(p,float); return M
def r2r(a,b):
    a,b=nz1(a),nz1(b); return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
def app(M,P): return P@M[:3,:3].T+M[:3,3]
class Cat:
    """Grey tabby with real strands. Cat('sit'|'stand'|'lie', n=body strands, nh=head strands).
    .pose(...) moves it (call per frame), .walk(cycles) is a walk with locked paws, .place(loc,turn) puts it in the set. Red ear light: bug=strength.
    face=True doubles face strands and thins them for close-ups. cull=(x,y,z) in body space drops strands facing away (stills only)."""
    def __init__(s,kind='sit',n=330000,nh=130000,bug=1.,pupil=.75,blink=0,face=False,cull=None,res=.0020,hres=.00075,fur=True,seed=1):
        s.k=kind; s.B=bones(kind); s.J=CATS[kind]; s.ix={b[0]:i for i,b in enumerate(s.B)}; s.fur=furm(); s.sk=catskin(); s.o=[]; s.root=bpy.data.objects.new('cat',None); S.collection.objects.link(s.root); s.H0=np.eye(4); s.H0[:3,:3]=ry(s.J['hp'])*HS; s.H0[:3,3]=s.J['head']; s.hobj=[]; s.r=np.random.default_rng(seed); s.blink=0
        if face: nh=int(nh*2.2)
        J=s.J; al=np.array(sum([[b[2],b[3]] for b in s.B],[])); lo,hi=al.min(0)-.075,al.max(0)+.075; lo[2]=-.004; f=catbody(kind)
        s.b=poly(f,lo,hi,res,s.sk,'catbody'); s.bP=vco(s.b); s.bN=vno(s.b); s.bW,s.bT=weights(s.bP,s.B); c=bodycol(s.bP,kind,s.B,s.bW,s.bT,s.bN); attr(s.b.data,'col',c*.42); attr(s.b.data,'wet',np.zeros(len(c))); s.breathw=s.bW[:,[0,1,2,3]]@np.array((.35,.9,1.,.55))
        s.h=poly(chead,(-.056,-.046,-.046),(.054,.046,.046),hres,s.sk,'cathead'); s.hP=vco(s.h); hN=vno(s.h); q=s.hP; x,y,z=q.T; pu,pv,pn,r=eyeuv((x,y,z)); al_=almond(pu,pv); rim=np.where((pn>0)&(r<.0165),ss(.0017,.0008,al_),0); nl=noseleather(q); c=headcol(q)*.45; mouth=ss(.0016,.0004,np.minimum(seg(np.c_[x,np.abs(y),z],np.array((.0440,.0010,-.0212)),np.array((.0300,.0165,-.0245)))[1],seg(np.c_[x,np.abs(y),z],np.array((.0478,0,-.009)),np.array((.0462,0,-.0185)))[1])); c=lerp(c,(.012,.009,.008),np.maximum(rim,mouth*.8)); npk=lerp(np.tile((.230,.098,.082),(len(q),1)),(.035,.018,.016),np.maximum(ss(.0014,.0002,np.abs(ell((x,np.abs(y),z),(.0440,0,-.0074),(.0050,.0070,.0042)))),.0)*.55+.25*(vn(x*500,y*500,z*500)>.45)); c=c*(1-nl[:,None])+npk*nl[:,None]; attr(s.h.data,'col',c); attr(s.h.data,'wet',np.maximum(nl,rim*.9)); s.hobj.append(s.h); s.hpar=(pu,pv,pn,r)
        s.eyes(pupil); s.ears(bug,fur,3 if face else 1.6)
        if fur: s.coat(n,nh,face,cull); s.whisk()
        for o in list(s.hobj)+s.o+[s.b]: o.parent=s.root
        s.pose(blink=blink)
    def coat(s,n,nh,face,cull):
        r=s.r; f=catbody(s.k)
        # body
        p,g=sample(s.b,n,3); hp=(p-s.H0[:3,3])@s.H0[:3,:3]/HS**2; ok=(chead((hp[:,0],hp[:,1],hp[:,2]))>-.002)&(p[:,2]>.0016); 
        if cull is not None: ok&=((nrm(np.array(cull)-p)*g).sum(1)>-.35)
        p,g=p[ok],g[ok]; W,T=weights(p,s.B); d=np.zeros_like(p); L=np.zeros(len(p)); lf=np.zeros(len(p))
        for i,(nm,_,a,b) in enumerate(s.B):
            v=nz1(np.subtract(b,a)); v=-v if nm[0]=='s' else v; w=W[:,i]; d+=w[:,None]*v; e={'s':(.0190,.42),'F':(.0085,.24),'H':(.0095,.25),'t':(.0190,.72)}[nm[0]]
            if nm[0] in 'FH' and nm[1]=='1': e=(.0140,.36)
            if nm in('F3L','F3R','H4L','H4R','H3L','H3R'): e=(.0052,.26)
            if nm=='sp4': e=(.0200,.46)
            L+=w*e[0]; lf+=w*e[1]
        low=ss(-.2,-.9,g[:,2]); L*=1+.45*low*(W[:,:5].sum(1)); d+=np.array((0,0,-.45))*W[:,:5].sum(1)[:,None]; L=np.where(p[:,2]<.012,np.minimum(L,.0045),L)
        q=tuple(p.T); d=nrm(d)+.20*np.stack([fbm(*q,s_,2) for s_ in(48.,51.,53.)],1)+r.normal(size=p.shape)*.10; col=bodycol(p,s.k,s.B,W,T,g)
        Q=s.strand(p,g,d,L*(.62+.62*r.random(len(p))),lf*(1+.35*vn(q[0]*60,q[1]*60,q[2]*60))); Q=clump(Q,.0036,.34); Q[:,:,2]=np.maximum(Q[:,:,2],.0006); s.fQ,s.fW=Q,W; s.fO=hairs('catfur',Q,col*(.72+.56*r.random(len(p)))[:,None],.000115*(.75+.5*r.random(len(p))),s.fur,.12); s.o.append(s.fO)
        # head
        p,g=sample(s.h,nh,5); pu,pv,pn,rr=eyeuv(tuple(p.T)); al=almond(pu,pv); b=app(s.H0,p); ok=~((pn>-.003)&(rr<.0165)&(al<.0011))&(rr>LIDR*.985)&(noseleather(p)<.35)&(f((b[:,0],b[:,1],b[:,2]))>-.004)&(ell((p[:,0],np.abs(p[:,1]),p[:,2]),(-.010,.0225,.0300),(.0090,.0105,.0080))>0)
        m=seg(np.c_[p[:,0],np.abs(p[:,1]),p[:,2]],np.array((.0440,.0010,-.0212)),np.array((.0300,.0165,-.0245)))[1]; ok&=m>.0010
        if cull is not None: c=(np.array(cull)-s.H0[:3,3])@s.H0[:3,:3]/HS**2; ok&=((nrm(c-p)*g).sum(1)>-.35)
        p,g,pu,pv,pn,rr,al=[v[ok] for v in(p,g,pu,pv,pn,rr,al)]; x,y,z=p.T; a=np.abs(y); sg=np.sign(y); d=nrm(p-np.array((.047,0,-.006)))
        d=d+np.stack((-.55+0*x,sg*.25*ss(.006,.02,a),np.where(z>.004,.10,-.30)),1); br=ss(.010,.003,a)*ss(.020,.028,x)*(z>-.004); d=d*(1-br[:,None])+br[:,None]*np.array((-.7,0,.75)); pad=ss(.022,.027,x)*ss(-.009,-.012,z); d=d*(1-pad[:,None])+pad[:,None]*np.stack((-.55+0*x,sg*.8,-.45+0*x),1); chin=ss(-.0215,-.0245,z)*ss(.016,.022,x); d=d*(1-chin[:,None])+chin[:,None]*np.array((-.5,0,-.8))
        ne=np.where((pn>-.006)&(rr<.024),ss(.0080,.0010,al),0); out=CEU*(pu/(EA*1.2))[:,None]+CEV*(pv/EHU)[:,None]; out=out*np.stack((np.ones_like(sg),sg,np.ones_like(sg)),1); d=nrm(d)*(1-.75*ne[:,None])+nrm(out)*ne[:,None]*.9
        ck=ss(.018,.030,a)*ss(.018,.000,x); L=.0040+.0120*ck+.0090*ss(-.004,-.030,x)+.0050*ss(-.018,-.028,z)*ss(.03,.012,x)-.0018*np.maximum(br,pad*.35); L=L*(1-ne)+.0024*ne; L=np.where((x>.036)&(z>-.012),np.minimum(L,.0014),L); lf=.26+.22*ck+.10*pad
        q=tuple(p.T); d=nrm(d)+.16*np.stack([fbm(*q,s_,2) for s_ in(95.,99.,103.)],1)*(1-ne)[:,None]+r.normal(size=p.shape)*.09; Q=s.strand(p,g,d,L*(.62+.62*r.random(len(p))),lf); Q=clump(Q,.0026,.34); s.hQ=Q; s.hqp=(pu,pv,pn,rr,sg); s.hO=hairs('cathfur',Q,headcol(p)*(.75+.5*r.random(len(p)))[:,None],(.000048 if face else .000075)*(.75+.5*r.random(len(p))),s.fur,.12); s.hobj.append(s.hO)
    def strand(s,p,g,d,L,lf,k=6):
        r=s.r; d=nrm(d-g*(d*g).sum(1)[:,None]); t=np.linspace(0,1,k)[None,:,None]; sd=np.cross(d,g); cv=(r.normal(size=len(p))*.13)[:,None,None]; lf=np.maximum(lf+r.normal(size=len(p))*.05,.08)[:,None,None]
        return (p[:,None]-g[:,None]*np.minimum(.0006,.07*L)[:,None,None]+L[:,None,None]*(d[:,None]*t*(1-.25*lf)+g[:,None]*lf*(t-.58*t*t)*1.9+sd[:,None]*cv*t*t)).astype('f')
    def eyes(s,pup):
        im,_=irism(pup); cm=corneam(); dk=bpy.data.materials.get('sclera') or mat('sclera',(.055,.038,.030),.35); s.eye=[]
        for sd in(1,-1):
            m=np.array((1,sd,1)); c=CEC*m; n=nz1((.94,.315,.115))*m; u=CEU*m; u=nz1(u-n*(u@n)); v=np.cross(n,u); F=np.eye(4); F[:3,0]=u; F[:3,1]=v; F[:3,2]=n; F[:3,3]=c; O=[]
            q=ball((0,0,0),1,dk); q.data.transform(Matrix.Diagonal((EYER*.985,EYER*.985,EYER*.985,1))); 
            for vv in q.data.vertices: vv.co.z=min(vv.co.z,.0030)
            O.append((q,F))
            bm=bmesh.new(); R=[[bm.verts.new((rr*math.cos(a),rr*math.sin(a),-.16*(1-rr*rr)+.10)) for a in np.arange(64)/64*6.28319] for rr in(.02,.3,.6,.8,1.)]; [bm.faces.new((R[i][k],R[i][(k+1)%64],R[i+1][(k+1)%64],R[i+1][k])) for i in range(4) for k in range(64)]; bm.faces.new(R[0]); o=M_(bm,im,'iris'); G=F.copy(); G[:3,:3]=F[:3,:3]*.0098; G[:3,3]=c+n*.0046; O.append((o,G))
            o=ball((0,0,0),1,cm); o.data.name='corneab'; o.visible_shadow=False; G=F.copy(); G[:3,:3]=F[:3,:3]@np.diag((.0101,.0101,.0108)); G[:3,3]=c; O.append((o,G))
            for o,G in O: s.eye.append((o,G)); s.hobj.append(o)
    def ears(s,bug,fur,dens):
        s.ear={}; em=bpy.data.materials.get('earskin')
        if not em:
            em,L,b=base('earskin',(.2,.1,.08),.6); p=N_(em,'ShaderNodeTexCoord').outputs['UV']; o=N_(em,'ShaderNodeTexCoord').outputs['Object']; w=N_(em,'ShaderNodeTexVoronoi',Scale=95); w.feature='DISTANCE_TO_EDGE'; nn=N_(em,'ShaderNodeTexNoise',Scale=60,Detail=5); L.new(o,nn.inputs['Vector']); L.new(mix(em,.018,o,nn.outputs['Color']),w.inputs['Vector']); vein=rmp(em,w.outputs['Distance'],.010,.075,(1,1,1),(0,0,0)); g=noi(em,o,130,6); col=mix(em,g,(.21,.092,.075),(.36,.18,.145)); col=mix(em,mth(em,'MULTIPLY',vein,.55),col,(.13,.022,.022)); col=mix(em,A_(em,'edge').outputs['Fac'],col,(.045,.032,.028)); L.new(col,b.inputs['Base Color']); t=N_(em,'ShaderNodeBsdfTranslucent'); L.new(mix(em,1.,col,(1.7,.95,.80),'MULTIPLY'),t.inputs[0]); mx=N_(em,'ShaderNodeMixShader'); mx.inputs[0].default_value=.42; L.new(b.outputs[0],mx.inputs[1]); L.new(t.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],em.node_tree.nodes['Material Output'].inputs[0]); bmp(em,b,[(g,.35,.0008),(vein,.25,.0006)])
        for sd,nm in((1,'L'),(-1,'R')):
            m=np.array((1,sd,1.)); D=nz1((-.10,.36,1.)); F=nz1(np.array((.86,.52,.0))-D*np.dot((.86,.52,0),D)); Wd=np.cross(D,F); Wd*=np.sign(Wd[1]); bs=np.array((-.0080,.0205,.0190)); Lh=.0540
            def srf(u,ph,Lh=Lh):
                "u height 0..1, ph -1..1 across the cup (0 = back). ph=+1 is the outer edge"
                u=np.asarray(u,float); ph=np.asarray(ph,float); R=.0225*np.maximum(1-u,0)**.66*(.70+.30*ss(-.10,.36,u))+.0006; am=2.05-.85*u; a=ph*am; nick=np.exp(-((u-.56)/.022)**2)*ss(.80,1.,ph)*.0042 if sd>0 else 0
                q=bs+D*(u*Lh)[...,None]+F*(-.72*R*np.cos(a)+.0060*(1-u)+.010*u*u-.0015)[...,None]+Wd*(R*np.sin(a)-nick)[...,None]; q=q+F*(.0009*np.sin(u*13+ph*3))[...,None]; return q*m
            nu,nv=56,45; Uu,Vv=np.meshgrid(np.linspace(-.12,1,nu),np.linspace(-1,1,nv),indexing='ij'); P=srf(Uu,Vv).reshape(-1,3); I=np.arange(nu*nv).reshape(nu,nv); Q=np.stack((I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]),-1).reshape(-1,4); o=qmesh(P,Q,em,'ear'+nm); attr(o.data,'edge',ss(.90,1.,np.abs(Vv.ravel()))*.8+ss(.35,-.05,Uu.ravel())*.9*0); sm=o.modifiers.new('s','SOLIDIFY'); sm.thickness=.0011; sm.offset=0; O=[o]
            if fur:
                r=np.random.default_rng(8+(sd>0)); dv=lambda u,ph:(nrm(srf(np.minimum(u+.02,1),ph)-srf(u,ph)),nrm(srf(u,np.clip(ph+.02,-1,1))-srf(u,np.clip(ph-.02,-1,1))))
                def grow(u,ph,face_,Lf,dirf,cl,rad,nm_,lf=.3,k=7):
                    p=srf(u,ph); a,b=dv(u,ph); g=np.cross(a,b); c=(bs+D*(u*Lh)[:,None]+F*.004)*m; g*=np.sign(((c-p)*g).sum(1))[:,None]*face_; d=dirf(u,ph,a,b)+r.normal(size=p.shape)*.10; d=nrm(d-g*(d*g).sum(1)[:,None]*.8); t=np.linspace(0,1,k)[None,:,None]; l=(Lf*(.55+.7*r.random(len(u))))[:,None,None]; cv=(r.normal(size=p.shape)*.16)[:,None]; Q=p[:,None]+g[:,None]*.0006+l*(d[:,None]*t+g[:,None]*lf*(t-.6*t*t)*1.8+cv*t*t); O.append(hairs(nm_+nm,Q,cl*(.7+.6*r.random(len(u)))[:,None],rad*(.7+.6*r.random(len(u))),s.fur,.12))
                n=int(17000*dens); u=r.random(n)**1.25*1.06-.07; ph=r.random(n)*2-1; c=lerp(np.tile(CG*.80,(n,1)),CD,ss(.62,.98,u)*.85+ss(.30,.0,u)*.25); grow(u,ph,-1.,np.full(n,.0050)+.004*ss(.3,0,u),lambda u,ph,a,b:a+b*(ph*.25)[:,None],c,.000062,'earback',.22)
                n=int(5200*dens); u=r.random(n)**.9*1.0-.02; ph=np.sign(r.random(n)-.5)*(1-.05*r.random(n)); grow(u,ph,1.,np.full(n,.0042),lambda u,ph,a,b:a*.8+(Wd*m)[None]*(np.sign(ph)*.40)[:,None],np.tile(CP*.75,(n,1)),.000050,'earrim',.10)
                n=int(4200*dens); u=.34+r.random(n)*.62; ph=r.random(n)*1.9-.95; grow(u,ph,1.,np.full(n,.0026),lambda u,ph,a,b:a,np.tile(CP*.62,(n,1)),.000036,'earin',.25)
                n=int(210*dens); u=r.random(n)**1.1*.50; ph=-(.97-.22*r.random(n)**1.6); LL=.012+.012*r.random(n); grow(u,ph,1.,LL,lambda u,ph,a,b:a*.95+Wd*m*.42+F*m*.30,np.tile(CP*1.05,(n,1)),.000046,'eartuft',.55,9)
                n=int(90*dens); u=r.random(n)*.30; ph=.97-.25*r.random(n); grow(u,ph,1.,np.full(n,.013),lambda u,ph,a,b:a*.9-Wd*m*.6+F*m*.3,np.tile(CP,(n,1)),.000046,'eartuft2',.5,9)
            canal=(bs+D*Lh*.10-F*.0030)*m; O.append(ball(tuple(canal),1,bpy.data.materials.get('canal') or mat('canal',(.010,.004,.004),.8))); O[-1].data.transform(Matrix.Diagonal((.0085,.0085,.0060,1)))
            if bug and sd>0:
                rl=bpy.data.materials.get('earled') or mat('earled',(1,.012,.006),.3,e=45*bug); l=(bs+D*Lh*.30-F*.0075)*m; q=ball(tuple(l),1,rl); q.data.transform(Matrix.Diagonal((.0012,)*3+(1,))); O.append(q); dm=mat('eardev',(.05,.05,.055),.35,.7); q=ball(tuple(l-F*m*.0016),1,dm); q.data.transform(Matrix.Diagonal((.0029,.0029,.0020,1))); q.visible_shadow=False; O.append(q); point(tuple(l+F*m*.0035),.0032*bug,(1,.02,.01),.0015); O.append(S.collection.objects[-1]); s.led=rl
            s.ear[nm]=(O,[np.array(q.matrix_basis) for q in O],bs*m,D*m,F*m); s.hobj+=O
    def whisk(s):
        r=np.random.default_rng(21); Q=[];R=[]
        def add(p,d,l,sag,rad,sd): t=np.linspace(0,1,14)[:,None]; d=nz1(d); Q.append((p+l*(d*t+np.array((-.10,0,-1.))*sag*t*t)+np.array((0,0,1.))*0)*np.array((1,sd,1))); R.append(rad)
        for sd in(1,-1):
            for row in range(4):
                for c in range(5 if row in(1,2) else 4):
                    x=.0395-.0036*c-.0008*row; z=-.0108-.0031*row; d=nz1((.42-.20*c,1.,.20-.17*row)); y=.0230; q=np.array((x,y,z)); 
                    for _ in range(40): q=q-d*0+np.array((0,-1,0))*max(-1,min(1,float(chead(tuple(np.array([v]) for v in q))[0])))*.8
                    add(q-d*.001,d+r.normal(size=3)*.05,(.020+.0098*c)*r.uniform(.85,1.12),r.uniform(.10,.24),.000105,sd)
            for i in range(4): add(np.array((.0275-.001*i,.0125+.0026*i,.0165)),np.array((.55,.35+.12*i,1.))+r.normal(size=3)*.08,.026*r.uniform(.7,1.1),-.05-.0*i,.000070,sd)
            for i in range(2): add(np.array((.006,.0345,-.012-.004*i)),np.array((.1,1.,-.1)),.018,.1,.00006,sd)
        o=hairs('whisk',np.array(Q),np.tile((.80,.77,.72),(len(Q),1)),R,furm('whiskm',.18),.12); s.hobj.append(o)
    def lids(s,P,par,amt):
        "slide the skin round each eye along the eyeball: 0 open, 1 shut"
        pu,pv,pn,r=par[:4]; hu,hl=lidline(pu); mid=hl+.30*(hu-hl); ins=(np.abs(pu)<EA*1.25)&(pn>-.002)&(r<.024); w=np.where(ins,ss(EA*1.25,EA*.9,np.abs(pu)),0); up=ss(hu+.0095,hu,pv)*(pv>mid); dn=ss(hl-.007,hl,pv)*(pv<=mid); dv=np.where(pv>mid,(mid-hu+.0003)*up,(mid-hl-.0001)*dn)*w*amt; nv=pv+dv; k=np.sqrt(np.maximum(r*r-pu*pu-nv*nv,1e-9)); dn_=np.where(ins,k-np.sqrt(np.maximum(r*r-pu*pu-pv*pv,1e-9)),0)*np.minimum(1,w*np.maximum(up,dn)*3); sg=np.where(P[...,1]<0,-1.,1.); D=CEV*dv[:,None]+CEN*np.clip(dn_,-.004,.006)[:,None]; D[:,1]*=sg if D.ndim==2 else 1; return D
    def pose(s,head=(0,0,0),nod=(0,0,0),ears=((0,0),(0,0)),blink=0,breath=0,body=(0,0,0),spine=0,tail=None,legs=None,flick=0):
        """head=(turn left, look down, tilt) in radians; nod=(dx,dy,dz) moves the head; ears=((swivel out, fold back) left, right); blink 0..1; breath -1..1;
        body=(dx,dz,pitch) moves the trunk while the paws stay; tail=[(side,up),...] bend per joint; legs={'FL':(dx,dz,paw pitch),...} moves a paw from rest."""
        M={}; J=s.J; bt=about(ry(body[2]),J['spine'][1],np.array(J['spine'][1],float)+np.array((body[0],0,body[1])))
        for i in range(5): M['sp%d'%i]=bt@about(rz_(spine*i*.25),J['spine'][2]) if spine else bt
        hd=np.array(J['head'],float); a4=np.array(J['spine'][4]); M['sp4']=M['sp3']@about(r2r(hd-a4,hd+np.array(nod)-a4)@rz_(head[0]*.30),a4); Rh=rz_(head[0])@ry(head[1])@rx(head[2]); Mh=M['sp3']@about(Rh,hd,hd+np.array(nod))
        T=J['tail']; tail=tail or []; pm=M['sp0']
        for i in range(len(T)-1): e=tail[i] if i<len(tail) else (0,0); pm=pm@about(rz_(e[0])@ry(e[1]),T[i]); M['t%d'%i]=pm
        legs=legs or {}
        for n in 'LR':
            sg=1 if n=='L' else -1; mm=lambda c:np.array((c[0],sg*c[1],c[2]),float)
            for k,F,par,sl in(('F',[mm(c) for c in J['F']],'sp3',.34),('H',[mm(c) for c in J['H']],'sp0',.10)):
                e=legs.get(k+n,(0,0,0)); off=np.array((e[0],e[3] if len(e)>3 else 0,e[1]),float); toe=F[3]; Rp=ry(e[2]); 
                if k=='F': Mp=about(Rp,toe,toe+off); tgt=app(Mp,F[2][None])[0]; ch=(F[0],F[1],F[2])
                else: Mp=about(Rp,F[4]+np.array((.006,0,-.010)),F[4]+np.array((.006,0,-.010))+off); mr=e[4] if len(e)>4 else 0; b3=app(Mp,F[3][None])[0]; M['H3'+n]=about(Rp@ry(mr),F[3],b3); tgt=app(M['H3'+n],F[2][None])[0]; ch=(F[0],F[1],F[2])
                A0=app(M[par],ch[0][None])[0]+np.array((off[0]*sl,0,max(0,off[2])*.15)); l1,l2=np.linalg.norm(ch[1]-ch[0]),np.linalg.norm(ch[2]-ch[1]); v=tgt-A0; D=min(np.linalg.norm(v),(l1+l2)*.9985); v=nz1(v); x=(l1*l1-l2*l2+D*D)/(2*D); h=math.sqrt(max(0,l1*l1-x*x)); hint=ch[1]-(ch[0]+ch[2])/2; hint=nz1(hint-v*(hint@v)); E=A0+v*x+hint*h; W_=A0+v*D
                M[k+'1'+n]=about(r2r(ch[1]-ch[0],E-A0),ch[0],A0); M[k+'2'+n]=about(r2r(ch[2]-ch[1],W_-E),ch[1],E); M[('F3' if k=='F' else 'H4')+n]=Mp
        Ms=np.stack([M[b[0]] for b in s.B]).astype('f'); s.M=M
        def skin(W,P):
            m=np.tensordot(W,Ms,(1,0)); return (np.einsum('nij,nj->ni',m[:,:3,:3],P)+m[:,:3,3]) if P.ndim==2 else (np.einsum('nij,nkj->nki',m[:,:3,:3],P)+m[:,None,:3,3])
        s.b.data.vertices.foreach_set('co',skin(s.bW,s.bP+s.bN*(breath*.0022*s.breathw)[:,None]).astype('f').ravel()); s.b.data.update()
        if hasattr(s,'fO'): s.fO.data.attributes['position'].data.foreach_set('vector',skin(s.fW,s.fQ).astype('f').ravel()); s.fO.data.update_tag()
        if blink!=s.blink:
            s.h.data.vertices.foreach_set('co',(s.hP+s.lids(s.hP,s.hpar,blink)).astype('f').ravel()); s.h.data.update()
            if hasattr(s,'hO'): s.hO.data.attributes['position'].data.foreach_set('vector',(s.hQ+s.lids(s.hQ[:,0],s.hqp,blink)[:,None]).astype('f').ravel()); s.hO.data.update_tag()
            s.blink=blink
        MH=Mh@s.H0; done=set()
        for (nm,(O,B0,bs,D,F)),(sw,fo) in zip(s.ear.items(),ears):
            sg=1 if nm=='L' else -1; Re=np.array(Quaternion(Vector(D),sg*sw).to_matrix())@np.array(Quaternion(Vector(np.cross(D,F)),-fo).to_matrix())
            for o,b in zip(O,B0): o.matrix_basis=Matrix(MH@about(Re,bs)@b); done.add(o.name)
        for o,G in s.eye: o.matrix_basis=Matrix(MH@G); done.add(o.name)
        for o in s.hobj:
            if o.name not in done: o.matrix_basis=Matrix(MH)
        s.MH=MH; return s
    LSTEP=.250   # metres per full walk cycle
    def walk(s,u,**k):
        "u = cycles walked. Paws are locked while they carry weight; the root itself moves forward by u*LSTEP along the cat's x"
        A=.64; G={'HL':0.,'FL':.22,'HR':.5,'FR':.72}; legs={}; tr=s.LSTEP*A
        for n,p in G.items():
            t=(u-p)%1.
            if t<A: q=t/A; dx=tr*(.5-q); dz=0; pr=max(0,(q-.80)/.20)**2*(.55 if n[0]=='F' else .75)
            else: q=(t-A)/(1-A); e=q*q*(3-2*q); dx=tr*(-.5+e)+.012*math.sin(math.pi*q)*0; dz=.026*math.sin(math.pi*min(1,q*1.06))**1.0*(1-.25*q); pr=(.55 if n[0]=='F' else .75)*(1-q)**2+(1.15 if n[0]=='F' else .55)*math.sin(math.pi*min(1,q*1.25))**2*(q<.8)-.18*math.sin(math.pi*max(0,(q-.75)/.25))
            legs[n]=(dx-.004,dz+(.0105*pr if t<A else 0),pr,0,0)
        w=2*math.pi*u; b=dict(body=(0,-.0055+.0030*math.cos(2*w+.6),.018*math.sin(2*w)),spine=.09*math.sin(w),nod=(.004*math.cos(2*w),0,-.012-.0025*math.cos(2*w+.9)),head=(-.05*math.sin(w),.06,0),tail=[(.02*math.sin(w-.2*i),.008*math.cos(w-.17*i)-.004) for i in range(18)],legs=legs); b.update(k); s.pose(**b); s.u=u; s._put(); return s
    def _put(s): l,t=getattr(s,'pl',((0,0,0),0)); d=getattr(s,'u',0)*s.LSTEP; s.root.matrix_world=Matrix.Translation(V(l)+V((math.cos(t)*d,math.sin(t)*d,0)))@Matrix.Rotation(t,4,'Z')
    def place(s,loc,turn=0): s.pl=(loc,turn); s._put(); return s
    def world(s,p,head=False):
        "a point in body space (or head space) to world, for cameras and focus"
        q=np.asarray(p,float); q=app(s.MH,q[None])[0] if head else q; bpy.context.view_layer.update(); return tuple(s.root.matrix_world@V(q))
#@@SETS
def grp(before,name,at=None,rz=0):
    "parent everything made since `before` (a set of objects) to one empty"
    e=bpy.data.objects.new(name,None); S.collection.objects.link(e); [setattr(o,'parent',e) for o in set(S.collection.objects)-before if o is not e and o.parent is None]
    if at is not None: e.location=at; e.rotation_euler=(0,0,rz)
    return e
def now(): return set(S.collection.objects)
def steelm(name='steel',c=(.42,.43,.43),ro=.28,ax=0):
    "brushed table steel: fine scratches, smears, water marks"
    M=bpy.data.materials.get(name)
    if M: return M
    M,L,b=base(name,c,ro,Metallic=1.); p=co(M); st=[1.,1.,1.]; st[ax]=.02; g=noi(M,p,420,4,.6,tuple(st)); n=noi(M,p,5,10,.7); s=rmp(M,noi(M,p,70,3,.5,(1.,.03,1.)),.70,.72); s2=rmp(M,noi(M,p,60,3,.5,(.05,1.,1.)),.71,.73); d=noi(M,p,22,8,.7)
    L.new(mix(M,rmp(M,n,.40,.64),tuple(x*.55 for x in c),c),b.inputs['Base Color']); r=mix(M,rmp(M,n,.36,.66),(ro*1.9,)*3,(ro*.8,)*3); r=mix(M,rmp(M,d,.58,.66,(0,0,0),(.6,.6,.6)),r,(.6,.6,.6)); L.new(r,b.inputs['Roughness']); bmp(M,b,[(g,.10,.0005),(s,-.35,.0006),(s2,-.35,.0006)]); return M
def tilem(name='wtile',c=(.36,.375,.35),s=.15,grout=(.05,.048,.042),ro=.18,ax=(0,2)):
    "glazed square tiles, cracked glaze, dirt in the joints. ax = the two world axes of the wall"
    M=bpy.data.materials.get(name)
    if M: return M
    M,L,b=base(name,c,ro); q=N_(M,'ShaderNodeSeparateXYZ'); L.new(co(M),q.inputs[0]); cb=N_(M,'ShaderNodeCombineXYZ'); L.new(q.outputs[ax[0]],cb.inputs[0]); L.new(q.outputs[ax[1]],cb.inputs[1]); t=N_(M,'ShaderNodeTexBrick',Scale=1.,offset=0.,**{'Mortar Size':.0028,'Mortar Smooth':.25,'Brick Width':s,'Row Height':s,'Bias':0.}); L.new(cb.outputs[0],t.inputs['Vector']); t.inputs['Color1'].default_value=(*[x*.80 for x in c],1); t.inputs['Color2'].default_value=(*[x*1.12 for x in c],1); t.inputs['Mortar'].default_value=(*grout,1)
    n=noi(M,co(M),3.2,11,.7); n2=noi(M,co(M),2.0,9,.65,(2.5,2.5,.3)); col=mix(M,rmp(M,n2,.48,.70,(0,0,0),(.75,.75,.75)),t.outputs['Color'],(.075,.062,.040)); v=N_(M,'ShaderNodeTexVoronoi',Scale=5.); v.feature='DISTANCE_TO_EDGE'; L.new(co(M),v.inputs['Vector']); cr=mix(M,1.,rmp(M,v.outputs['Distance'],.002,.008,(1,1,1),(0,0,0)),rmp(M,n,.56,.60),'MULTIPLY'); col=mix(M,cr,col,(.02,.017,.014)); L.new(col,b.inputs['Base Color']); L.new(mix(M,t.outputs['Fac'],rmp(M,n,.4,.66,(ro,)*3,(.55,.55,.55)),(.9,.9,.9)),b.inputs['Roughness']); bmp(M,b,[(t.outputs['Fac'],-.8,.0025),(n,.12,.004)]); return M
def clothm(name,c=(.30,.29,.26),stripe=None):
    M=bpy.data.materials.get(name)
    if M: return M
    M,L,b=base(name,c,.95,Sheen_Weight=.25); p=co(M,True); w=N_(M,'ShaderNodeTexWave',Scale=230,Distortion=.6); L.new(p,w.inputs['Vector']); w2=N_(M,'ShaderNodeTexWave',Scale=230,Distortion=.6); w2.bands_direction='Y'; L.new(p,w2.inputs['Vector']); n=noi(M,p,9,8); col=mix(M,rmp(M,n,.38,.64),tuple(x*.62 for x in c),c)
    if stripe: q=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,q.inputs[0]); a=mth(M,'ABSOLUTE',mth(M,'SUBTRACT',mth(M,'ABSOLUTE',q.outputs[0],0),stripe[0]),0); col=mix(M,rmp(M,a,stripe[1],stripe[1]*1.15,(1,1,1),(0,0,0)),col,stripe[2])
    L.new(col,b.inputs['Base Color']); bmp(M,b,[(w.outputs['Fac'],.3,.0006),(w2.outputs['Fac'],.3,.0006),(n,.3,.004)]); return M
def slab(l,s,m,r=.02,seed=0,wob=.006,rz=0):
    "soft folded block (towel, pillow, blanket) as a distance field"
    a,b,c=[v/2 for v in s]
    def f(p):
        x,y,z=p; q=[np.maximum(np.abs(v)-(h-r),0) for v,h in((x,a),(y,b),(z,c))]; return np.sqrt(q[0]**2+q[1]**2+q[2]**2)-r+wob*fbm(x+seed,y,z*.5,9,3)
    o=poly(f,(-a-.03,-b-.03,-c-.03),(a+.03,b+.03,c+.03),max(.004,min(s)/14),m,'slab'); o.location=l; o.rotation_euler=(0,0,rz); return o
def clockface(l,r=.15,rot=(math.pi/2,0,0),hm=(3.4,48)):
    b=now(); rim=metalm('clockrim',(.05,.05,.048),.3,.35,.5); lathe([(0,-.03),(r,-.03),(r+.012,-.02),(r+.014,.012),(r+.004,.022),(r-.004,.012),(r-.006,.0)],rim,64); q=bpy.data.materials.get('clockf') or leather('clockf',(.52,.49,.40),(.40,.36,.27),.5,.6); lathe([(0,0),(r-.004,0)],q,64); k=mat('clockink',(.012,.011,.010),.6)
    for i in range(60): a=i*math.pi/30; big=i%5==0; box((math.sin(a)*r*.88,math.cos(a)*r*.88,.0015),(.005 if big else .0018,r*(.12 if big else .05),.0012),k,0,(0,0,-a))
    for a,L,w in((hm[0]/12*6.2832,.52,.008),(hm[1]/60*6.2832,.78,.005)): box((math.sin(a)*r*L*.42,math.cos(a)*r*L*.42,.006),(w,r*L,.0015),k,0,(0,0,-a))
    ball((0,0,.007),.006,k); g=grp(b,'clock',l); g.rotation_euler=rot; return g
def cagelamp(l,e=420,c=(1,.86,.66),sp=100,cord=1.6,r=.17,soft=.03):
    "enamel shade with a wire cage, bulb showing. l = bulb"
    x,y,z=l; en=metalm('lampen',(.030,.045,.038),.30,.35); wi=metalm('lampwire',(.10,.10,.095),.45,.4,.7); inn=mat('lampin',(.75,.73,.66),.4); at=(x,y,z)
    lathe([(.028,.14),(.034,.10),(.060,.075),(r*.72,.035),(r,-.012),(r+.004,-.016)],en,56,at); lathe([(.026,.13),(.055,.070),(r*.70,.030),(r-.004,-.012)],inn,56,at); lathe([(0,.20),(.018,.20),(.024,.18),(.024,.13),(0,.13)],en,24,at)
    bu=lathe([(0,-.045),(.018,-.040),(.029,-.020),(.030,0),(.022,.025),(.013,.045),(.013,.07)],bpy.data.materials.get('bulbg') or mat('bulbg',(1,.80,.55),.4,e=22),32,at); bu.visible_shadow=False
    for i in range(6): a=i/6*6.2832; tube([(x+math.cos(a)*r*.62,y+math.sin(a)*r*.62,z+.0),(x+math.cos(a)*.066,y+math.sin(a)*.066,z-.035),(x+math.cos(a)*.040,y+math.sin(a)*.040,z-.072),(x,y,z-.082)],(.0016,)*4,wi,6,5)
    for rr,zz in((.066,-.035),(.040,-.072)): tube([(x+math.cos(a)*rr,y+math.sin(a)*rr,z+zz) for a in np.linspace(0,6.2832,17)],(.0016,)*17,wi,6,3)
    cable([(x,y,z+.19),(x+.004,y,z+.19+cord*.5),(x,y,z+.19+cord)],mat('cord',(.01,.01,.01),.6),.004); spot(l,(x,y,0),e,sp,c,.55,soft)
def bowl(l,r=.075,water=True):
    en=metalm('bowlen',(.42,.41,.37),.22,.22); at=tuple(l); lathe([(0,.004),(r*.70,.004),(r*.74,0),(r*.80,.006),(r*.97,.042),(r*1.06,.046),(r*1.07,.043),(r*.99,.039),(r*.80,.010),(0,.008)],en,64,at)
    if water: w=mat('water',(.02,.03,.03),.02) if 'water' not in bpy.data.materials else bpy.data.materials['water']; w.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.9; w.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.33; lathe([(0,.030),(r*.915,.030)],w,64,at)
# ============ A. the room with the steel table ============
TABZ=.90
def lab(light=True):
    """Cat's table. Cat stands or sits at (0,0,.90) facing -y (place((0,.0,TABZ),-pi/2)). People: technicians fit at (-1.1,.25) and (1.1,.25), and behind the table at (0,.75). Clear floor in front, y -1 to -3."""
    world((.010,.013,.018),.35); box((0,0,-.03),(7,9,.06),tilem('ftile',(.085,.088,.085),.20,(.018,.017,.015),.20,(0,1)),0); box((0,1.75,1.6),(7,.06,3.3),plastm('labwall',(.20,.225,.205)),0); box((0,1.70,.72),(7,.05,1.45),tilem('ltile',(.30,.325,.295),.15),0); box((0,1.69,1.465),(7,.07,.035),metalm('dado',(.04,.045,.042),.25),.006)
    st=steelm(); top=box((0,0,TABZ-.013),(1.30,.66,.026),st,.006); [box((s*.645,0,TABZ+.004),(.012,.66,.020),st,.004) for s in(-1,1)]; [box((0,s*.325,TABZ+.004),(1.30,.012,.020),st,.004) for s in(-1,1)]; lg=metalm('tleg',(.16,.165,.16),.42,.35,.6)
    for sx in(-1,1):
        for sy in(-1,1): tube([(sx*.58,sy*.27,TABZ-.02),(sx*.58,sy*.27,.07)],(.017,.017),lg,18,2); ball((sx*.58,sy*.27,.045),.042,mat('cast',(.02,.02,.02),.5),(.5,1,1))
    box((0,0,.27),(1.18,.56,.018),steelm('steel2',(.25,.25,.25),.4),.004); tube([(-.58,-.27,.45),(.58,-.27,.45)],(.010,.010),lg,12,2)
    tw=clothm('towel',(.40,.385,.34),(.125,.010,(.16,.055,.045))); 
    for k in range(3): slab((-.43+.004*k,.12,TABZ+.021+.031*k),(.31-.006*k,.20-.006*k,.032),tw,.013,k*7,.005,.10+.03*k)
    bowl((.42,.05,TABZ)); clockface((.62,1.665,2.02))
    # cabinet, tray and jar on the shelf, hose reel: things that say work happens here
    cb=metalm('cab',(.17,.20,.185),.32,.4); boxes([((-1.75,1.42,.95),(.80,.46,1.9)),((-1.95,1.18,.95),(.37,.02,1.8)),((-1.55,1.18,.95),(.37,.02,1.8))],cb,.006); [tube([(x,1.165,.95),(x,1.135,.97),(x,1.135,1.09),(x,1.165,1.11)],(.006,)*4,st,10,5) for x in(-1.80,-1.70)]
    tr=box((.25,0,.292),(.40,.28,.012),st,.004); [lathe([(0,0),(.036,0),(.038,.004),(.038,.095),(.030,.108),(.030,.12),(.033,.122),(0,.125)],glassm(),32,(x,.02+y,.30)) for x,y in((.17,.03),(.28,-.03),(.37,.05))]; box((-.30,0,.31),(.32,.24,.06),metalm('tin2',(.11,.12,.11),.4),.01)
    tube([(1.35,1.66,0),(1.35,1.66,1.2),(1.35,1.66,3.2)],(.022,)*3,lg,14,3); tube([(1.47,1.66,0),(1.47,1.66,3.2)],(.013,)*2,lg,12,3); [box((1.40,1.67,z),(.22,.03,.03),lg,.004) for z in(.5,1.9)]
    cagelamp((0,-.05,2.05),e=62 if light else 0)
    if light: spot((-1.7,1.35,2.35),(0,.0,1.12),95,34,(.62,.78,1),.8,.10); spot((1.5,1.3,1.9),(0,0,1.05),26,34,(.62,.78,1),.8,.10); spot((-.9,-1.7,1.9),(0,0,1.05),38,30,(1,.88,.72),.9,.12); fogbox_(.020,(0,-.3,1.5),(5,3.9,3.0))
    return TABZ
def fogbox_(d,l,z): return fog(d,l,z)
# ============ B. park bench at dusk ============
def fedora_(l,rz=0,c=(.050,.045,.040),tilt=0,sc=1.):
    "felt hat resting on its brim, pinched crown"
    m=bpy.data.materials.get('felt%.3f'%c[0]) or wool('felt%.3f'%c[0],c,False); bd=bpy.data.materials.get('hatband') or clothm('hatband',(.012,.012,.014)); V_=[];F_=[]; n=96
    prof=[(.0,.118),(.03,.119),(.055,.117),(.070,.110),(.078,.095),(.083,.070),(.087,.045),(.090,.020),(.092,.006),(.100,.001),(.120,.001),(.140,.005),(.152,.010),(.153,.0125),(.150,.0125),(.120,.0045),(.096,.004)]
    for r,z in prof:
        for k in range(n):
            a=k/n*6.2832; x,y=math.cos(a)*r*1.16,math.sin(a)*r*.98
            if z>.03 and r<.09: x*=1-.10*ss(.03,.118,z)*(math.cos(a)>0)*abs(math.cos(a)); d=.030*math.exp(-(y/.022)**2)*ss(.085,.118,z)*(1-.25*x/.08); z_=z-d; f=.018*math.exp(-((x-.070)/.030)**2)*ss(.045,.10,z); y=y*(1-f/.03*.55)
            else: z_=z
            if r>.10: z_+=.012*(r-.10)/.05*(abs(math.sin(a))**2)-.006*(r-.10)/.05*max(0,math.cos(a))
            V_.append((x,y,z_+.001*nz.noise(V((x*30,y*30,z*30)))))
    F_=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for i in range(len(prof)-1) for k in range(n)]; me=bpy.data.meshes.new('hat'); me.from_pydata(V_,[],F_); me.shade_smooth(); o=bpy.data.objects.new('hat',me); S.collection.objects.link(o); me.materials.append(m); bb=[]
    q=sheet(lambda u,v:V((math.cos(u*6.2832)*(.0925-.0045*v)*1.16,math.sin(u*6.2832)*(.0925-.0045*v)*.98,.008+.030*v)),n,4,bd,True,'band'); w=box((0,.0915,.024),(.034,.008,.024),bd,.003); q.parent=o; w.parent=o; o.location=l; o.rotation_euler=(tilt,0,rz); o.scale=(sc,)*3; return o
def leafm(name='leaf',dry=True):
    M=bpy.data.materials.get(name)
    if M: return M
    M,L,b=base(name,(.1,.05,.02),.45); r=rnd(M,2); k=rmp(M,r,0,1,(.095,.036,.012),(.17,.095,.030)) if dry else rmp(M,r,0,1,(.010,.026,.010),(.028,.055,.018)); p=co(M,True); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,s.inputs[0]); a=mth(M,'ABSOLUTE',s.outputs[1],0); w=mth(M,'SINE',mth(M,'MULTIPLY',mth(M,'SUBTRACT',s.outputs[0],mth(M,'MULTIPLY',a,.8)),42),0); v=mth(M,'MAXIMUM',rmp(M,a,.008,.022,(1,1,1),(0,0,0)),rmp(M,w,.90,.98)); n=noi(M,p,6,8); col=mix(M,rmp(M,n,.52,.66),k,(.030,.014,.007) if dry else (.030,.040,.012)); col=mix(M,mth(M,'MULTIPLY',v,.5),col,(.19,.12,.05) if dry else (.07,.11,.04)); L.new(col,b.inputs['Base Color']); b.inputs['Coat Weight'].default_value=.4 if dry else .9; b.inputs['Coat Roughness'].default_value=.18; bmp(M,b,[(v,.4,.01),(n,.3,.01)])
    t=N_(M,'ShaderNodeBsdfTranslucent'); L.new(col,t.inputs[0]); mx=N_(M,'ShaderNodeMixShader'); mx.inputs[0].default_value=.22; o=M.node_tree.nodes['Material Output']; L.new(b.outputs[0],mx.inputs[1]); L.new(t.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0]); return M
def leaves(m,n=5,lobes=True):
    "leaf prototypes, 1 unit long"
    out=[]
    for i in range(n):
        r=random.Random(i+(9 if lobes else 40)); N=26; vs=[];fs=[]; cu=r.uniform(.12,.55); tw=r.uniform(-.5,.5)
        for a in range(N+1):
            u=a/N; w=.36*math.sin(math.pi*min(1,u**.72))**.8*(1+(.42*math.cos(u*19+i))*(lobes)*math.sin(math.pi*u)) if 0<u<1 else 0
            for v in(-1,-.5,0,.5,1): x,y=u-.12*abs(v)*w*2,v*w; vs.append((x,y*math.cos(cu*abs(v)*1.2),.32*cu*abs(v)**1.6*w*2+.25*cu*u*u+.10*tw*y+.02*math.sin(u*14+v*3)))
        fs=[(a*5+k,(a+1)*5+k,(a+1)*5+k+1,a*5+k+1) for a in range(N) for k in range(4)]; k=len(vs); 
        me=bpy.data.meshes.new('leaf'); me.from_pydata(vs,[],fs); me.shade_smooth(); o=bpy.data.objects.new('leaf',me); S.collection.objects.link(o); me.materials.append(m); o.location=(0,0,-60); out.append(proto(o))
    return out
def streetlamp(l,e=260,h=3.6,c=(1,.72,.42)):
    ir=metalm('lpost',(.018,.022,.020),.28,.45); x,y,z=l; lathe([(0,0),(.16,0),(.16,.10),(.12,.14),(.10,.34),(.075,.40),(.052,.60),(.045,h-.45),(.060,h-.42),(.060,h-.38),(.040,h-.34),(.040,h-.12),(.095,h-.08),(.105,h-.03),(0,h-.03)],ir,32,l)
    g=lathe([(.09,h-.03),(.150,h+.08),(.172,h+.20),(.150,h+.33),(.07,h+.42)],bpy.data.materials.get('globe') or mat('globe',(1,.70,.40),.4,e=9),40,l); g.visible_shadow=False; lathe([(.075,h+.41),(.09,h+.43),(.05,h+.48),(.018,h+.52),(.022,h+.56),(0,h+.60)],ir,32,l); point((x,y,z+h+.2),e,c,.13)
def tree(l,h=7,seed=0,m=None):
    r=random.Random(seed); m=m or rockm('bark',(.055,.042,.030),6.,False); 
    def br(p,d,L,R,k):
        q=[p]; dd=V(d)
        for i in range(4): dd=(dd+V((r.uniform(-.22,.22),r.uniform(-.22,.22),r.uniform(-.02,.16)))).normalized(); q.append(q[-1]+dd*L/4)
        tube(q,[R*(1-.45*i/4) for i in range(5)],m,10 if k<2 else 6,4 if k<2 else 2,'branch',False)
        if k<4:
            for i in range(3 if k else 5): t=q[r.choice((2,3,4))] if i else q[4]; a=r.uniform(0,6.28); br(t,(dd+V((math.cos(a),math.sin(a),r.uniform(.0,.7)))*.75).normalized(),L*r.uniform(.5,.72),R*.5*r.uniform(.7,1.),k+1)
    br(V(l)-V((0,0,.1)),(0,0,1),h*.45,h*.030,0); lathe([(h*.052,-.05),(h*.040,.12),(h*.031,.35)],m,16,l,wob=.05)
def newspaper(l,rz=0,w=.30,d=.20,fold=3):
    M=bpy.data.materials.get('newsp')
    if not M:
        M,L,b=base('newsp',(.52,.49,.42),.92); p=co(M,True); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,s.inputs[0]); ln=mth(M,'SINE',mth(M,'MULTIPLY',s.outputs[1],1500),0); wd=noi(M,p,260,2,.5,(1.,.18,1.)); cl=mth(M,'ABSOLUTE',mth(M,'SINE',mth(M,'MULTIPLY',s.outputs[0],52),0),0); t=mix(M,1.,mix(M,1.,rmp(M,ln,-.1,.2),rmp(M,wd,.42,.50),'MULTIPLY'),rmp(M,cl,.08,.14),'MULTIPLY'); n=noi(M,p,7,8); L.new(mix(M,mix(M,1.,t,(.8,.8,.8),'MULTIPLY'),mix(M,rmp(M,n,.4,.65),(.36,.32,.25),(.53,.50,.43)),(.035,.033,.032)),b.inputs['Base Color'])
    b=now()
    for k in range(fold): sheet(lambda u,v,k=k:V(((u-.5)*w,(v-.5)*d,.002+.0045*k+.0035*math.sin(u*5+k*2)*math.sin(v*4+k)+.018*max(0,u-.86)*(k+1))),26,20,M).modifiers.new('s','SOLIDIFY').thickness=.0022
    box((-.03,d*.33,fold*.0048+.0022),(w*.72,d*.10,.0004),ink,0); tube([((-.5)*w,-d*.5,.006),(-.5*w-.004,0,.007),(-.5*w,d*.5,.006)],(.0055,)*3,M,8,4); return grp(b,'news',l,rz)
def bench(light=True,hats=True):
    """Dusk park. Bench centre (0,2.4), faces -y (to camera). Two men sit at x=-.42 and x=.42, hips y 2.32, seat z .45, feet y 1.85. A stranger can pass along y=1.0..1.4, the cat trots along y=1.35 from x -1.5 to 1.5. Returns the two hats (hide them when the men wear theirs)."""
    sky((.040,.034,.040),(.006,.010,.020),(.055,.040,.042),.55,0,1.6); r=random.Random(5)
    g=rockm('gravel',(.10,.086,.066),3.2); box((0,8,-.05),(26,26,.1),rockm('earth',(.050,.040,.028),1.6),0); sheet(lambda u,v:V(((u-.5)*18,-1.2+v*3.0+.25*math.sin(u*9),.006+.012*nz.noise(V((u*40,v*8,0))))),140,40,g); pebbles(g,520,lambda q:(q.uniform(-1.3,1.3),q.uniform(-.6,2.6),0),(.004,.016),4)
    wd=plankm('bench',(.085,.050,.030),0,.30,1); ir=metalm('biron',(.022,.026,.024),.34,.42); W=1.75; I=[]
    for k in range(6): I.append(((r.uniform(-.004,.004),2.17+k*.075,.452-.006*math.sin(k/5*3.14)),(W,.060,.026),(r.uniform(-.02,.02),0,0)))
    for k in range(5): a=.20; I.append(((r.uniform(-.004,.004),2.635+.040*k*.55+.02,.555+k*.088),(W,.024,.070),(-a,0,0)))
    boxes(I,wd,.006,'slats'); [ball((sx*.78,2.17+k*.075,.4655),.0075,ir,(1,1,.5)) for sx in(-1,1) for k in range(6)]
    for sx in(-.80,0,.80):
        tube([(sx,2.10,0),(sx,2.13,.10),(sx,2.20,.30),(sx,2.13,.43)],(.020,.017,.016,.018),ir,12,6); tube([(sx,2.82,0),(sx,2.74,.12),(sx,2.62,.32),(sx,2.60,.44),(sx,2.68,.70),(sx,2.755,1.0)],(.020,.018,.017,.018,.016,.013),ir,12,6); tube([(sx,2.12,.425),(sx,2.40,.415),(sx,2.62,.43)],(.016,)*3,ir,10,5); tube([(sx,2.16,.22),(sx,2.40,.17),(sx,2.70,.20)],(.011,)*3,ir,10,5)
        if sx: tube([(sx,2.13,.44),(sx,2.055,.56),(sx,2.06,.665),(sx,2.13,.695),(sx,2.40,.690),(sx,2.66,.665)],(.016,.014,.018,.021,.019,.013),ir,14,7); tube([(sx,2.14,.655),(sx,2.10,.63),(sx,2.10,.58),(sx,2.15,.565),(sx,2.18,.60)],(.009,)*5,ir,10,5); tube([(sx,2.30,.43),(sx,2.38,.55),(sx,2.32,.62),(sx,2.40,.68)],(.009,)*4,ir,10,6)
    H=[]
    if hats: H=[fedora_((-.46,2.33,.468),2.6,(.050,.045,.040)),fedora_((.40,2.38,.468),.5,(.030,.034,.042))]
    newspaper((.02,2.30,.468),.25)
    lf=leaves(leafm()); 
    for i in range(1500):
        x=r.gauss(0,1.5) if i%3 else r.uniform(-6,6); y=r.uniform(-.8,6.5) if i%2 else 2.75+r.gauss(0,.35); s=r.uniform(.045,.095); pinst(r.choice(lf),(x,y,.012+r.random()*.012),(r.uniform(-.35,.35),r.uniform(-.35,.35),r.uniform(0,6.28)),s)
    for x,y in((-.62,2.42),(.18,2.48),(.68,2.25)): pinst(r.choice(lf),(x,y,.470),(r.uniform(-.2,.2),.1,r.uniform(0,6)),.065)
    # low railing and shrubs behind, trees, lamp
    rl=metalm('rail',(.012,.014,.014),.25,.5); up=proto(boxes([((0,0,.50),(.018,.018,1.0))],rl,0,'upr')); tip=proto(lathe([(0,1.09),(.016,1.03),(.010,1.0),(.016,.985),(0,.98)],rl,10,(0,0,-60)))
    for i in range(64): x=-4.8+i*.15; pinst(up,(x,4.6,0)); pinst(tip,(x,4.6,0))
    boxes([((0,4.6,z),(9.8,.030,.022)) for z in(.16,.88)],rl,.002); [boxes([((x,4.6,.6),(.06,.06,1.2))],rl,.004) for x in(-4.8,-2.4,0,2.4,4.8)]
    for x,y,h,s in((-2.3,6.6,8,1),(2.9,8.4,9,4),(-4.6,11,9,7),(.9,14,10,9),(5.6,13,9,12)): tree((x,y,0),h,s)
    streetlamp((1.75,6.0,0),330 if light else 0); streetlamp((-1.9,13.5,0),300 if light else 0)
    # wet hedge close to the lens
    gl=leaves(leafm('hedge',False),4,False); tw=rockm('twig',(.050,.036,.024),9.,False)
    def hedge(cx,cy,n,seed):
        q=random.Random(seed)
        for i in range(n):
            a=V((cx+q.gauss(0,.10),cy+q.gauss(0,.06),q.uniform(.15,.55))); d=V((q.uniform(-.5,.8) if cx<0 else q.uniform(-.8,.5),q.uniform(-.3,.3),1)).normalized(); P=[a+d*t*.42+V((.03*math.sin(t*5+i),.02*math.cos(t*4+i),0)) for t in(0,.33,.66,1)]; tube(P,(.0032,.0026,.0020,.0010),tw,6,3)
            for t in range(15): k=t/14; b=P[0].lerp(P[3],k); an=t*2.4+i; e=(math.pi/2-.9-.3*q.random()); pinst(q.choice(gl),b,(q.uniform(-.5,.5),-q.uniform(.0,.7),an),q.uniform(.032,.055))
    hedge(-.44,.10,16,3); hedge(.52,-.02,8,8)
    if light: spot((1.7,-.6,3.4),(-.1,2.4,.5),900,42,(1,.80,.58),.8,.18); spot((-2.8,5.2,3.0),(0,2.4,.6),330,34,(.50,.66,1),.8,.25); fog(.030,(0,6.5,2.4),(16,16,5))
    return H
# ============ C. inside the listening van ============
def dialm(name='dialf',lit=1.,c=(1,.66,.30)):
    M=bpy.data.materials.get(name)
    if M: return M
    M,L,b=base(name,(.62,.55,.40),.6); p=co(M,True); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,s.inputs[0]); r=mth(M,'SQRT',mth(M,'ADD',mth(M,'MULTIPLY',s.outputs[0],s.outputs[0]),mth(M,'MULTIPLY',mth(M,'ADD',s.outputs[1],.022),mth(M,'ADD',s.outputs[1],.022))),0); a=mth(M,'ARCTAN2',s.outputs[0],mth(M,'ADD',s.outputs[1],.022)); tk=rmp(M,mth(M,'SINE',mth(M,'MULTIPLY',a,50),0),.72,.86); band=mix(M,1.,rmp(M,r,.0400,.0404),rmp(M,r,.0470,.0474,(1,1,1),(0,0,0)),'MULTIPLY'); arc=mix(M,1.,rmp(M,r,.0385,.0389),rmp(M,r,.0400,.0404,(1,1,1),(0,0,0)),'MULTIPLY'); lim=rmp(M,mth(M,'ABSOLUTE',a,0),.86,.88,(1,1,1),(0,0,0)); k=mix(M,1.,mix(M,1.,mix(M,1.,tk,band,'MULTIPLY'),arc,'ADD'),lim,'MULTIPLY'); n=noi(M,p,30,8); col=mix(M,k,mix(M,rmp(M,n,.4,.7),(.62,.54,.38),(.44,.36,.23)),(.012,.010,.009)); L.new(col,b.inputs['Base Color']); L.new(mix(M,1.,col,c,'MULTIPLY'),b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=lit; return M
def gauge(R,l,Rt,m,v=0.,lit=1.):
    "meter .10 wide on a panel; Rt = 3x3 matrix (x right, y up, z out). Returns its needle: rotate about local z, 0 = upright, .8 = zero stop"
    T=Matrix.Translation(l)@Rt.to_4x4()@Matrix.Scale(R/.05,4); f=lathe([(0,.0005),(.046,.0005)],dialm(),40,T); z=lathe([(.045,0),(.045,.010),(.048,.013),(.054,.012),(.056,.006),(.056,-.003)],m,48,T); g=lathe([(0,.0125),(.030,.0120),(.046,.0100)],corneam(),40,T); g.visible_shadow=False; nd=box((0,.027,0),(.0011,.050,.0008),mat('ndl',(.01,.008,.008),.5) if 'ndl' not in bpy.data.materials else bpy.data.materials['ndl'],0); nd.data.transform(Matrix.Translation(nd.location)); nd.matrix_world=T@Matrix.Translation((0,-.022,.0045))@Matrix.Rotation(v,4,'Z'); h=ball((0,0,0),.006,m); h.matrix_world=T@Matrix.Translation((0,-.022,.004)); return nd
def knob(l,Rt,r,m,a=0.):
    n=36; q=lathe([(0,.024),(r*.72,.024),(r*.80,.021),(r*.86,.006),(r*1.25,.004),(r*1.28,0)],m,n,Matrix.Translation(l)@Rt.to_4x4()@Matrix.Rotation(a,4,'Z')); p=box((0,0,0),(.0016,r*.7,.0008),mat('kline',(.7,.68,.6),.6) if 'kline' not in bpy.data.materials else bpy.data.materials['kline'],0); p.matrix_world=Matrix.Translation(l)@Rt.to_4x4()@Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,r*.40,.0245)); return q
def reel(l,Rt,r=.13,full=.8,a=0.):
    "tape reel with three windows; returns its empty, spin it on local z"
    b=now(); al=steelm('alu',(.52,.52,.50),.32); tp=bpy.data.materials.get('tape') or leather('tape',(.050,.022,.014),(.09,.045,.03),.30,.3)
    for z in(0,.010):
        bm=bmesh.new(); n=96; Rs=[.018,.030,.040,r*.50,r*.72,r*.84,r*.90,r]; vs=[[bm.verts.new((R*math.cos(k/n*6.2832),R*math.sin(k/n*6.2832),z)) for k in range(n)] for R in Rs]
        for i in range(len(Rs)-1):
            for k in range(n):
                if 2<=i<=4 and (k%32)<(23 if i<4 else 21): continue
                bm.faces.new((vs[i][k],vs[i][(k+1)%n],vs[i+1][(k+1)%n],vs[i+1][k]))
        M_(bm,al,'reel',.0012,False)
    lathe([(.030,.0012),(.030+(r*.9-.030)*full,.0012),(.030+(r*.9-.030)*full,.0088),(.030,.0088)],tp,96); lathe([(0,.020),(.010,.020),(.013,.017),(.013,.011),(.022,.011),(.022,-.002)],al,24); e=grp(b,'reel'); e.matrix_world=Matrix.Translation(l)@Rt.to_4x4()@Matrix.Rotation(a,4,'Z'); return e
def headset(l,rot=(0,0,0)):
    b=now(); k=leather('hsk',(.020,.018,.017),(.07,.05,.035),.45,2); st=steelm()
    for s in(-1,1): q=lathe([(0,.030),(.020,.030),(.034,.024),(.038,.014),(.038,.006)],k,40,Matrix.Translation((s*.074,0,0))@Matrix.Rotation(s*math.pi/2,4,'Y')); q=lathe([(.016,-.004),(.026,.000),(.036,.006),(.041,.002),(.039,-.010),(.028,-.014),(.018,-.010)],k,40,Matrix.Translation((s*.074,0,0))@Matrix.Rotation(s*math.pi/2,4,'Y')); tube([(s*.108,0,0),(s*.104,0,.045),(s*.092,0,.085)],(.0022,)*3,st,8,5)
    tube([(-.094,0,.080),(-.080,0,.125),(-.045,0,.158),(0,0,.170),(.045,0,.158),(.080,0,.125),(.094,0,.080)],(.0045,.0060,.0085,.0095,.0085,.0060,.0045),k,12,6); g=grp(b,'headset',l); g.rotation_euler=rot; return g
def papercup(l,c=(.40,.38,.33)):
    m=bpy.data.materials.get('pcup') or leather('pcup',c,(.30,.26,.20),.7,.4); lathe([(0,.003),(.027,.003),(.028,0),(.029,.002),(.0385,.090),(.040,.092),(.0395,.094),(.0375,.092),(.0275,.006)],m,48,l); lathe([(0,.070),(.0350,.070)],mat('coffee',(.012,.006,.003),.08) if 'coffee' not in bpy.data.materials else bpy.data.materials['coffee'],40,l)
FX=Matrix(((0,0,1),(1,0,0),(0,1,0)))      # panel facing +x: right=+y, up=+z, out=+x
def rack(y0=.15,y1=2.75,x=-.52,lit=1.,seed=3):
    "wall of listening gear facing +x. Returns dict: needles, reels, red (the red lamp material), dial (dial face material)"
    r=random.Random(seed); pn=metalm('panel',(.085,.095,.088),.24,.42); pk=metalm('panelk',(.028,.030,.030),.22,.40); bz=mat('bezel',(.012,.012,.012),.35); kn=leather('bake',(.014,.012,.011),(.05,.04,.03),.28,2); st=steelm(); N=[];RL=[]; rd=mat('redlamp',(1,.015,.008),.3,e=26*lit); am=mat('amberl',(1,.45,.10),.3,e=7*lit)
    wd=plankm('desk',(.13,.080,.045),1,.18); box((x+.20,(y0+y1)/2,.735),(.62,y1-y0+.06,.032),wd,.006); box((x+.505,(y0+y1)/2,.722),(.016,y1-y0+.06,.06),st,.003)
    boxes([((x+.02,(y0+y1)/2,.36),(.24,y1-y0,.70))],pk,.004); w=(y1-y0)/4; Z=[(.77,1.16),(1.17,1.60)]
    for c in range(4):
        for k,(a,b) in enumerate(Z):
            yc=y0+w*(c+.5); q=x-.015*((c+k)%2); box((q-.13,yc,(a+b)/2),(.26,w-.012,b-a-.008),pn if (c+k)%3 else pk,.007); f=q+.001; [ball((f,yc+sy*(w/2-.022),z),.0055,st,(.5,1,1)) for sy in(-1,1) for z in(a+.025,b-.025)]
            tubes=[(f,yc+s_*w*.36,z) for s_ in(-1,1) for z in(a+.12,)]; ty=(c*2+k)%5
            if ty in(0,3):                                     # tape deck
                zc=b-.17; box((q+.001,yc,zc+.0),(.004,w-.09,.30),pk,.002); RL+=[reel((f+.008,yc+s_*w*.225,zc+.02),FX,.112,.85 if s_<0 else .45,r.random()*6) for s_ in(-1,1)]; box((f+.012,yc,zc-.128),(.024,.12,.045),st,.004); [tube([(f+.012,yc+s_*w*.225+s_*.06,zc-.06),(f+.012,yc+s_*.055,zc-.118)],(.0012,.0012),kn,6,2) for s_ in(-1,1)]; [knob((f,yc+j*.055,a+.040),FX,.013,kn,r.uniform(-2,2)) for j in(-2,-1,1,2)]; N.append(gauge(.022,V((f,yc,a+.045)),FX,bz,r.uniform(-.5,.6)))
            elif ty in(1,4):                                   # meter bank
                for i in range(3 if ty==1 else 2):
                    for j in range(2): N.append(gauge(.047 if ty==1 else .058,V((f,yc+(i-(1 if ty==1 else .5))*(.145 if ty==1 else .21),b-.085-j*.135)),FX,bz,r.uniform(-.6,.7)))
                [knob((f,yc+(j-2)*.095,a+.055),FX,.017,kn,r.uniform(-2,2)) for j in range(5)]
            else:                                              # scope and switches
                T=Matrix.Translation((f,yc-.10,b-.125))@FX.to_4x4(); sc=bpy.data.materials.get('scope') or mat('scope',(.02,.09,.05),.2,e=.5); lathe([(0,.008),(.05,.007),(.075,.002)],sc,48,T); lathe([(.073,0),(.075,.016),(.088,.014),(.090,-.002)],bz,48,T); tube([(f+.009,yc-.10+(i/40-.5)*.13,b-.125+.022*math.sin(i*.55)*math.exp(-((i-20)/12)**2)+.002*math.sin(i*2.1)) for i in range(41)],(.0011,)*41,mat('trace',(.35,1,.55),.5,e=14*lit),6,1)
                for i in range(5):
                    for j in range(3): yy,zz=yc+.045+i*.045,b-.06-j*.055; lathe([(0,.004),(.007,.004),(.008,0)],st,12,Matrix.Translation((f,yy,zz))@FX.to_4x4()); u=r.choice((-1,1)); rod((f+.003,yy,zz),(f+.020,yy,zz+u*.007),.0022,st,.0032)
                [ball((f+.002,yc+.05+i*.06,a+.05),.007,rd if (c==1 and i==1) else am,(.8,1,1)) for i in range(4)]; [knob((f,yc-.17+j*.07,a+.055),FX,.019,kn,r.uniform(-2,2)) for j in range(3)]
    return dict(needles=N,reels=RL,red=rd,dial=dialm())
def van_in(light=True,door=False):
    """Listening van from inside, y runs front to back (0 to 3). Rack on the left wall facing +x. Three men sit on the stools at (.12, .62), (.12,1.35), (.12,2.08), seat z .47, facing -x; desk edge at x -.01, z .75. A fourth can stoop at (.55,2.6). Roof z 1.78."""
    world((.006,.009,.014),.25); rb=metalm('vanin',(.12,.128,.118),.34,.5); fl=plankm('vanfl',(.075,.055,.038),1,.35,1); box((0,1.5,-.02),(1.84,3.2,.04),fl,0); [box((-.80+.16*i,1.5,.0015),(.006,3.2,.002),ink,0) for i in range(11)]
    for s in(-1,1):
        if s>0 and door: box((.93,.35,.9),(.03,.95,1.9),rb,0); box((.93,2.45,.9),(.03,1.3,1.9),rb,0)
        else: box((s*.93,1.5,.9),(.03,3.2,1.9),rb,0)
    sheet(lambda u,v:V(((u-.5)*1.86,-.1+v*3.2,1.70+.09*math.sin(u*math.pi))),24,3,rb); [tube([(-.915,y,.02),(-.905,y,1.2),(-.86,y,1.62),(-.5,y,1.745),(0,y,1.765),(.5,y,1.745),(.86,y,1.62),(.905,y,1.2),(.915,y,.02)],(.022,)*9,rb,10,5) for y in(.05,.80,1.55,2.30,3.02) if not(door and .8<=y<=1.6)]
    box((0,3.09,.9),(1.86,.03,1.9),rb,0) ; gw=mat('winn',(.10,.17,.30),.3,e=.9)
    for s in(-1,1): box((s*.46,3.07,1.30),(.52,.02,.36),mat('winf',(.015,.015,.015),.6) if 'winf' not in bpy.data.materials else bpy.data.materials['winf'],.02); box((s*.46,3.058,1.30),(.45,.012,.29),gw,.02); box((s*.46,3.06,.75),(.80,.02,.02),rb,.004)
    box((0,3.062,.9),(.02,.03,1.8),mat('seal',(.01,.01,.01),.8),.004); tube([(.05,3.05,.80),(.05,3.01,.82),(.05,3.01,.98),(.05,3.05,1.0)],(.008,)*4,steelm(),10,5)
    R=rack(lit=1. if light else 0.); st=steelm(); ls=leather('stool',(.050,.026,.018),(.12,.08,.05),.4,1.5)
    for y in(.62,1.35,2.08): lathe([(0,.425),(.150,.425),(.166,.436),(.170,.455),(.155,.472),(.08,.478),(0,.476)],ls,48,(.12,y,0)); lathe([(.022,.43),(.022,.05),(.11,.02),(.12,0),(0,0)],metalm('stl',(.05,.05,.05),.35,.4,.6),32,(.12,y,0)); tube([(.12+math.cos(a)*.115,y+math.sin(a)*.115,.20) for a in np.linspace(0,6.2832,17)],(.006,)*17,st,8,2)
    papercup((-.13,.98,.751)); papercup((-.17,1.66,.751)); at_=(-.20,1.12,.751); lathe([(0,.004),(.040,.004),(.052,.020),(.056,.020),(.050,0),(0,0)],glassm(),40,at_); [rod(V(at_)+V((.02*math.cos(a),.02*math.sin(a),.010)),V(at_)+V((.055*math.cos(a),.055*math.sin(a),.024)),.0036,paper) for a in(.4,1.9,3.6,4.4)]
    headset((-.20,.56,.775),(1.45,.0,1.2)); headset((-.16,2.22,.775),(1.45,0,.4)); k=mat('cord',(.01,.01,.01),.6) if 'cord' not in bpy.data.materials else bpy.data.materials['cord']
    tube([(-.12+.012*math.cos(i*.9)+.03*math.sin(i*.05),.62+i*.0032,.757+.012*(1+math.sin(i*.9))*.5) for i in range(90)],(.0022,)*90,k,6,1); [cable([(-.50,y0,z0),(-.30,y0+.08,.80),(-.10,y0+.02,.756),(.02,y0+.10,.752),(.03,y0+.11,.55),(-.02,y0+.2,.02)],k,.0045) for y0,z0 in((.40,.95),(1.9,.92))]
    ag=leather('agedp2',(.48,.42,.31),(.58,.52,.42),.92,.5); [box((-.09+.01*i,1.36+.012*i,.7525+.0009*i),(.21,.28,.0007),ag,0,(0,0,1.62+.09*i)) for i in range(4)]; [box((-.02-.018*i,1.36,.7566),(.0014,.19*random.uniform(.6,1),.0003),ink,0) for i in range(9)]; rod((-.03,1.30,.760),(.0,1.44,.760),.0038,mat('pencil',(.35,.20,.04),.5))
    coat_=wool('hung',(.030,.030,.034),False); sheet(lambda u,v:V((.875-.06*math.sin(v*math.pi*.5)*(1+.5*math.sin(u*22)*v),2.62+(u-.5)*(.20+.30*v),1.52-.95*v-.03*math.cos(u*3.14*2))),60,30,coat_).modifiers.new('s','SOLIDIFY').thickness=.006; ball((.89,2.62,1.545),.012,st)
    if light:
        # one clip lamp over the desk is the key, dials fill, cold light through the rear windows
        lp=metalm('clip',(.020,.030,.026),.3,.4); T=Matrix.Translation((-.26,1.35,1.655))@Matrix.Rotation(math.pi,4,'X')@Matrix.Rotation(.35,4,'Y'); q=lathe([(.020,-.05),(.024,0),(.060,.035),(.066,.070)],lp,40,T); b=ball((-.27,1.35,1.625),.020,mat('clipb',(1,.80,.52),.4,e=18)); b.visible_shadow=False; spot((-.27,1.35,1.60),(.05,1.35,.5),34,125,(1,.78,.50),.7,.03); [area((.0,y,1.18),(1,y,1.15),1.5,.5,(1,.62,.28)) for y in(.6,2.1)]; area((0,2.98,1.32),(0,1.4,1.0),5,.7,(.42,.60,1)); area((.80,-.05,1.60),(-.4,1.6,1.),2.2,.5,(.55,.70,1)); fog(.05,(0,1.5,.88),(1.80,3.1,1.72))
    return R
# ============ D. wet street, taxi, parked van ============
def loft(X,T,B,W,n,x): 
    t,b,w=tab(X,T,.04)(x),tab(X,B,.04)(x),tab(X,W,.05)(x); return t,b,w
def carpaint(name,c,win=.0,glassc=(.004,.006,.008),band=None,wet=1):
    "one mesh, several finishes: attributes win (glass), seam (door gaps), chr (chrome)"
    M=bpy.data.materials.get(name)
    if M: return M
    M,L,b=base(name,c,.30,Coat_Weight=.8,Coat_Roughness=.06); p=co(M,True); n=noi(M,p,4,10,.7); g=noi(M,p,60,6,.7); col=mix(M,rmp(M,n,.38,.66),tuple(x*.72 for x in c),c)
    s=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,s.inputs[0]); dz=rmp(M,mth(M,'ADD',s.outputs[2],mth(M,'MULTIPLY',mth(M,'SUBTRACT',n,.5),.5)),.30,.62,(.85,.85,.85),(0,0,0)); 
    if band:
        cx=mth(M,'SIGN',mth(M,'SINE',mth(M,'MULTIPLY',s.outputs[0],3.14159/.055),0),0); cz=mth(M,'SIGN',mth(M,'SINE',mth(M,'MULTIPLY',mth(M,'SUBTRACT',s.outputs[2],band[0]),3.14159/.055),0),0); ck=rmp(M,mth(M,'MULTIPLY',cx,cz),-.1,.1); inb=mix(M,1.,rmp(M,s.outputs[2],band[0],band[0]+.001),rmp(M,s.outputs[2],band[0]+.110,band[0]+.111,(1,1,1),(0,0,0)),'MULTIPLY'); col=mix(M,inb,col,mix(M,ck,(.012,.012,.012),(.55,.52,.44)))
    col=mix(M,dz,col,(.030,.025,.020)); se=rmp(M,A_(M,'seam').outputs['Fac'],.0030,.0052,(1,1,1),(0,0,0)); col=mix(M,se,col,(.004,.004,.004)); wi=rmp(M,A_(M,'win').outputs['Fac'],-.0015,.0015,(1,1,1),(0,0,0)); fr=rmp(M,mth(M,'ABSOLUTE',mth(M,'SUBTRACT',A_(M,'win').outputs['Fac'],.012),0),.0095,.0120,(1,1,1),(0,0,0)); L.new(mix(M,wi,mix(M,fr,col,(.55,.55,.53)),glassc),b.inputs['Base Color']); L.new(mix(M,wi,mix(M,fr,(0,0,0),(1,1,1)),(0,0,0)),b.inputs['Metallic'])
    dr=N_(M,'ShaderNodeTexVoronoi',Scale=95); L.new(p,dr.inputs['Vector']); drop=mix(M,1.,rmp(M,dr.outputs['Distance'],.10,.34,(1,1,1),(0,0,0)),rmp(M,g,.46,.56),'MULTIPLY'); L.new(mix(M,wi,mix(M,dz,mix(M,rmp(M,g,.4,.7),(.22,.22,.22),(.42,.42,.42)),(.75,.75,.75)),(.05,.05,.05)),b.inputs['Roughness']); bmp(M,b,[(drop,.30*wet,.0025),(se,-.6,.004)]); return M
def poly2(P,p2):
    "signed distance to a convex polygon given in order (points in x,z)"
    d=None; n=len(P); c=np.mean(P,0)
    for i in range(n):
        a,b=np.array(P[i],float),np.array(P[(i+1)%n],float); e=b-a; m=np.array((e[1],-e[0]))/np.linalg.norm(e); m=m if (c-a)@m<0 else -m; q=(p2[0]-a[0])*m[0]+(p2[1]-a[1])*m[1]; d=q if d is None else smax(d,q,.05)
    return d
_carcache={}
def wheel_(R=.335,w=.17,white=True):
    ty=leather('tyre',(.014,.014,.014),(.05,.048,.045),.7,.6); ww=leather('whitew',(.42,.40,.35),(.2,.18,.15),.6,.8); ch=steelm('chrome',(.62,.62,.62),.10); b=now()
    lathe([(R*.62,-w/2+.02),(R*.80,-w/2),(R*.95,-w/2+.015),(R,-w/2+.05),(R,w/2-.05),(R*.95,w/2-.015),(R*.86,w/2-.002)],ty,64); lathe([(R*.86,w/2-.002),(R*.82,w/2+.002),(R*.70,w/2+.001),(R*.68,w/2-.004)],ww if white else ty,64); lathe([(R*.68,w/2-.004),(R*.62,w/2-.018)],ty,64); lathe([(R*.64,w/2-.03),(R*.60,w/2-.008),(R*.50,w/2-.012),(R*.36,w/2-.030),(R*.30,w/2-.012),(R*.14,w/2+.006),(0,w/2+.010)],ch,64); return grp(b,'wheel')
def taxi(l=(0,0,0),rz=0,paint=None,sign=True,lights=1.,name='taxi'):
    "generic early-1960s saloon, 4.95 m, nose to +x. Tail lights glow red. Wheels are returned so they can roll"
    X=(-2.48,-2.40,-2.0,-1.3,-.9,.75,1.1,2.0,2.38,2.46); Tz=(.80,.93,1.00,1.02,1.02,1.01,.99,.93,.86,.74); Bz=(.46,.36,.30,.27,.26,.26,.26,.28,.34,.46); Wz=(.78,.84,.89,.925,.93,.93,.925,.90,.85,.78)
    ft,fb,fw=tab(X,Tz,.05),tab(X,Bz,.05),tab(X,Wz,.06)
    def body(p):
        x,y,z=p; y=np.abs(y); t,b,w=ft(x),fb(x),fw(x); w=w-.055*ss(.62,1.05,z)-.035*ss(.42,.26,z); q=(x,y,z); qx=np.maximum(np.abs(y)-(w-.09),0); qz=np.maximum(np.abs(z-(t+b)/2)-((t-b)/2-.09),0); f=np.sqrt(qx**2+qz**2)-.09+np.minimum(np.maximum(np.abs(y)-(w-.09),np.abs(z-(t+b)/2)-((t-b)/2-.09)),0); f=smax(smax(f,x-2.46,.10),-2.48-x,.10)
        f=smin(f,cap(q,(-2.42,.80,.955),(-1.0,.835,.985),.030,.020),.05); f=smin(f,cap(q,(1.0,.80,.945),(2.36,.76,.860),.060,.050),.08); f=smin(f,cap(q,(1.05,0,.985),(2.36,0,.88),.10,.06),.10); f=smax(f,-(np.abs(z-.80)-.006+(np.abs(y)<.7)*1.),.02)
        g=poly2([(-1.42,.98),(-1.02,1.465),(-.55,1.52),(.18,1.50),(.42,1.44),(.98,.98)],(x,z)); side=(y-(.800-.30*(z-.98)))*.96; g=smax(g,side,.10); g=smax(g,.90-z,.02); f=smin(f,g,.05)
        for xc in(-1.50,1.52): f=smax(f,-np.maximum(np.sqrt((x-xc)**2+(z-.335)**2)-.385,.66-y),.03); f=smax(f,-(np.sqrt((x-xc)**2+(z-.335)**2)-.36-(np.abs(y)<.5)*0),.02) if 0 else f
        return f
    m=carpaint(name+'paint',paint or (.36,.215,.030),band=(.80,) if sign else None); b0=now()
    if name in _carcache: o=_carcache[name].copy(); S.collection.objects.link(o)
    else:
        o=poly(body,(-2.56,-1.02,.20),(2.54,1.02,1.60),.016,m,'carbody',True); P=vco(o); N=vno(o); x,y,z=P[:,0],np.abs(P[:,1]),P[:,2]; sd=np.abs(N[:,1])>.72; big=.2
        wi=np.full(len(P),big); pt=(x,z); s1=poly2([(-.96,1.045),(-.80,1.40),(-.52,1.43),(-.42,1.43),(-.42,1.045)],pt); s2=poly2([(-.34,1.045),(-.34,1.43),(.14,1.42),(.34,1.37),(.72,1.045)],pt); wi=np.where(sd,np.minimum(s1,s2),big)
        rear=(N[:,0]<-.25)&(x<-.95)&(z>1.0); wi=np.where(rear,np.maximum(np.maximum(1.055-z,z-1.42),y-(.66-.32*(z-1.0))),wi); fr=(N[:,0]>.25)&(x>.36)&(z>1.0); wi=np.where(fr,np.maximum(np.maximum(1.05-z,z-1.415),y-(.70-.32*(z-1.0))),wi)
        se=np.full(len(P),.2); side=(np.abs(N[:,1])>.5)
        for xs in(-1.00,-.38,.62): se=np.where(side&(z>.36),np.minimum(se,np.abs(x-xs-(0 if xs>-.9 else .0))),se)
        se=np.where(side&(np.abs(x+.19)<.81),np.minimum(se,np.abs(z-.36)),se); top=(N[:,2]>.6)&(z<1.08); se=np.where(top&(x<-1.35),np.minimum(se,np.minimum(np.abs(y-.66),np.abs(x+1.42))),se); se=np.where(top&(x>1.0),np.minimum(se,np.minimum(np.abs(y-.66),np.abs(x-1.04))),se); se=np.where((N[:,0]<-.5)&(z<1.0)&(x<-2.2),np.minimum(se,np.maximum(np.abs(z-.62),y-.66)),se)
        attr(o.data,'win',wi); attr(o.data,'seam',se); _carcache[name]=o
    ch=steelm('chrome',(.62,.62,.62),.10); dk=mat('under',(.006,.006,.006),.9); box((0,0,.40),(4.6,1.30,.34),dk,.05)
    for s in(-1,1):
        bx=-2.555 if s<0 else 2.545; tube([(s*2.20,-.955,.50),(s*2.46,-.90,.50),(bx,-.60,.50),(bx+s*.02,0,.50),(bx,.60,.50),(s*2.46,.90,.50),(s*2.20,.955,.50)],(.050,.062,.066,.066,.066,.062,.050),ch,16,8); [box((bx+s*.045,y,.50),(.06,.05,.20),ch,.02) for y in(-.45,.45)]
        tube([(-2.40,s*.868,.735),(-1.2,s*.946,.745),(.6,s*.950,.745),(2.30,s*.872,.735)],(.008,)*4,ch,8,8); [tube([(xh,s*.930,.895),(xh+.02,s*.957,.900),(xh+.12,s*.957,.900),(xh+.14,s*.930,.895)],(.008,.009,.009,.008),ch,10,5) for xh in(-.90,-.26)]
    tl=mat(name+'tail',(1,.012,.006),.25,e=30*lights) if name+'tail' not in bpy.data.materials else bpy.data.materials[name+'tail']; hl=mat(name+'head',(1,.88,.66),.2,e=30*lights) if name+'head' not in bpy.data.materials else bpy.data.materials[name+'head']
    for s in(-1,1):
        T=Matrix.Translation((-2.425,s*.735,.775))@Matrix.Rotation(-math.pi/2,4,'Y'); lathe([(.052,.0),(.064,.035),(.074,.050),(.078,.040),(.082,-.02)],ch,40,T); lathe([(0,.066),(.022,.064),(.045,.056),(.060,.040),(.060,0)],tl,40,T); lathe([(.026,.0655),(.028,.070),(.031,.063)],ch,32,T); T=T@Matrix.Translation((-.155,0,-.01)); lathe([(0,.040),(.024,.036),(.034,.026),(.034,0)],mat('lens2',(.40,.02,.015),.2) if 'lens2' not in bpy.data.materials else bpy.data.materials['lens2'],32,T); lathe([(.034,.0),(.038,.030),(.044,.020),(.046,-.03)],ch,32,T)
        for dy in(0,.185): T=Matrix.Translation((2.40,s*(.44+dy),.755))@Matrix.Rotation(math.pi/2,4,'Y'); lathe([(.074,.0),(.080,.055),(.090,.060),(.095,.0)],ch,40,T); lathe([(0,.050),(.04,.046),(.074,.030)],hl,40,T)
    box((2.44,0,.70),(.05,.74,.13),mat('grl',(.01,.01,.01),.5) if 'grl' not in bpy.data.materials else bpy.data.materials['grl'],.01); [box((2.468,0,.65+.02*k),(.012,.72,.006),ch,.002) for k in range(6)]; box((-2.505,0,.70),(.012,.32,.15),mat('plate',(.34,.33,.28),.5) if 'plate' not in bpy.data.materials else bpy.data.materials['plate'],.004); [box((-2.513,(k-2.5)*.045,.70),(.003,.024+.006*(k%2),.075),ink,.002) for k in range(6)]
    if sign: sg=mat('taxis',(1,.74,.36),.4,e=3.2*lights); slab((-.05,0,1.60),(.13,.52,.15),sg,.03,0,0); box((-.05,0,1.527),(.16,.56,.02),ch,.006); [text('TAXI',(-.05+s*.069,0,1.60),.135,ink,(math.pi/2,0,s*math.pi/2),'arialbd.ttf') for s in(-1,1)]
    tube([(.55,-.80,1.05),(.52,-.82,1.35),(.50,-.83,1.75)],(.003,.0025,.0012),ch,6,3)
    W=[]
    for xc in(-1.50,1.52):
        for s in(-1,1): e=wheel_(); e.location=(xc,s*.80,.335); e.rotation_euler=(math.pi/2*(-s),0,0); W.append(e)
    if lights:
        for s in(-1,1): point((-2.64,s*.735,.775),7*lights,(1,.02,.01),.05); spot((2.55,s*.52,.755),(12,s*.6,.1),500*lights,60,(1,.88,.68),.9,.06)
    g=grp(b0,name,l,rz); return dict(root=g,wheels=W,tail=tl)
def van_out(l=(0,0,0),rz=0,door=1.,lit=1.,paint=(.050,.062,.066)):
    "parked panel van, 4.7 m, nose to +x, sliding side door on its right side (-y). door 0 shut .. 1 open. Dials glow inside. Cat steps down at local (-.35,-1.05)"
    b0=now(); X0,X1=-2.35,2.35
    def rb(p,c,h,r): q=[np.maximum(np.abs(p[i]-c[i])-(h[i]-r),0) for i in range(3)]; m=np.maximum(np.maximum(np.abs(p[0]-c[0])-(h[0]-r),np.abs(p[1]-c[1])-(h[1]-r)),np.abs(p[2]-c[2])-(h[2]-r)); return np.sqrt(q[0]**2+q[1]**2+q[2]**2)-r+np.minimum(m,0)
    def f(p):
        x,y,z=p; w=.93-.05*ss(1.2,2.0,z); o=rb((x,y*(.93/w),z),(-.25,0,1.18),(2.10,.93,.86),.13); hood=rb(p,(1.80,0,.80),(.55,.86,.42),.14); o=smin(o,hood,.10); o=smax(o,(x-1.62)*.86+(z-1.35)*.52,.10) if 0 else o; i=rb(p,(-.45,0,1.16),(1.82,.86,.76),.05); o=np.maximum(o,-i); d=np.maximum(np.maximum(np.abs(x+.35)-.48,np.abs(z-1.10)-.72),y+.30); o=np.maximum(o,-d)
        for xc in(-1.45,1.55): o=smax(o,-np.maximum(np.sqrt((x-xc)**2+(z-.35)**2)-.42,.62-np.abs(y)),.03)
        return o
    m=carpaint('vanpaint',paint); o=poly(f,(X0-.06,-1.0,.28),(X1+.08,1.0,2.10),.020,m,'vanbody'); P=vco(o); N=vno(o); x,y,z=P.T; wi=np.full(len(P),.2); wi=np.where((np.abs(N[:,1])>.8)&(x>.9),poly2([(1.02,1.30),(1.02,1.82),(1.52,1.82),(1.62,1.62),(1.62,1.30)],(x,z)),wi); wi=np.where((N[:,0]>.4)&(z>1.2),np.maximum(np.abs(z-1.55)-.27,np.abs(y)-.74),wi); wi=np.where((N[:,0]<-.7),np.maximum(np.abs(z-1.55)-.17,np.abs(np.abs(y)-.40)-.24),wi); se=np.full(len(P),.2); se=np.where((np.abs(N[:,1])>.8),np.minimum(np.abs(x-.95),np.abs(x-1.70)),se); se=np.where(N[:,0]<-.7,np.abs(y),se); attr(o.data,'win',wi); attr(o.data,'seam',se)
    dm=carpaint('vandoor',tuple(v*1.25 for v in paint)); d=boxes([((0,0,0),(.98,.035,1.46))],dm,.02,'vdoor'); attr(d.data,'win',np.full(8,.2)); attr(d.data,'seam',np.full(8,.2)); d.location=(-.35-1.0*door,-.955,1.10); ch=steelm('chrome',(.62,.62,.62),.10); h=tube([(.36,-.02,.02),(.36,-.05,.03),(.36,-.05,.15),(.36,-.02,.16)],(.009,)*4,ch,10,5); h.parent=d; tube([(-2.2,-.945,1.86),(.2,-.945,1.86)],(.012,.012),ch,10,2); box((-.35,-.93,.385),(.96,.10,.03),steelm(),.006)
    [tube([(sx,-.90,.48),(sx+(.06 if sx>0 else -.06),-.55,.48),(sx+(.09 if sx>0 else -.09),0,.48),(sx+(.06 if sx>0 else -.06),.55,.48),(sx,.90,.48)],(.045,.055,.055,.055,.045),ch,14,7) for sx in(-2.33,2.36)]
    for s in(-1,1): T=Matrix.Translation((2.30,s*.62,.86))@Matrix.Rotation(math.pi/2,4,'Y'); lathe([(.085,0),(.092,.05),(.104,.055),(.108,0)],ch,40,T); lathe([(0,.055),(.05,.048),(.088,.030)],glassm(),40,T); lathe([(0,.0),(.085,.02)],ch,32,T); rod((1.42,s*.95,1.45),(1.50,s*1.10,1.50),.008,ch); slab((1.50,s*1.13,1.50),(.03,.13,.19),ch,.012,0,0); box((-2.36,s*.80,.95),(.03,.09,.16),mat('vtail',(.18,.008,.006),.25) if 'vtail' not in bpy.data.materials else bpy.data.materials['vtail'],.01)
    for xc in(-1.45,1.55):
        for s in(-1,1): e=wheel_(.35,.17,False); e.location=(xc,s*.81,.35); e.rotation_euler=(math.pi/2*(-s),0,0)
    # what shows through the door: a short bank of gear on the far wall
    b1=now(); R=rack(-.95,.55,0,lit*1.6,5); e=grp(b1,'vrack'); e.location=(-.15,.02,.30); e.rotation_euler=(0,0,-math.pi/2); e.scale=(1.,1.,.92)
    if lit: point((-.30,-.10,1.80),26*lit,(1,.74,.46),.05); area((-.35,.10,1.30),(-.35,-2,.2),26*lit,.6,(1,.62,.28))
    g=grp(b0,'van',l,rz); return dict(root=g,door=d,rack=R)
def wetroad(name='wetroad',c=(.030,.031,.034)):
    M=bpy.data.materials.get(name)
    if M: return M
    M,L,b=base(name,c,.4); p=co(M); n=noi(M,p,.55,8,.6); g=noi(M,p,95,4,.7); v=N_(M,'ShaderNodeTexVoronoi',Scale=120); L.new(p,v.inputs['Vector']); pud=rmp(M,n,.50,.57); m2=noi(M,p,3.,10,.7); ck=N_(M,'ShaderNodeTexVoronoi',Scale=.75); ck.feature='DISTANCE_TO_EDGE'; L.new(mix(M,.10,p,N_(M,'ShaderNodeTexNoise',Scale=2.5,Detail=6).outputs['Color']),ck.inputs['Vector']); cr=mix(M,1.,rmp(M,ck.outputs['Distance'],.003,.010,(1,1,1),(0,0,0)),rmp(M,m2,.46,.54),'MULTIPLY'); col=mix(M,rmp(M,m2,.4,.62),tuple(x*.6 for x in c),tuple(x*1.35 for x in c)); col=mix(M,cr,col,(.004,.004,.004)); L.new(mix(M,pud,col,tuple(x*.35 for x in c)),b.inputs['Base Color']); L.new(mix(M,pud,rmp(M,m2,.35,.65,(.20,.20,.20),(.42,.42,.42)),(.03,.03,.03)),b.inputs['Roughness'])
    inv=rmp(M,n,.50,.56,(1,1,1),(0,0,0)); h=mix(M,1.,v.outputs['Distance'],inv,'MULTIPLY'); rp=mix(M,1.,noi(M,p,16,2,.4),pud,'MULTIPLY'); bmp(M,b,[(h,.55,.006),(rp,.10,.006),(cr,-.5,.006)]); return M
def facade(x,y0,y1,seed,face,shop=True,h=9.):
    "row of brick fronts along y. face=+1 looks to +x"
    r=random.Random(seed); y=y0; F=face; tr=metalm('trimw',(.10,.095,.082),.25,.6); st=rockm('stone',(.13,.12,.10),2.,True); wg=mat('winlit',(1,.62,.28),.5,e=1.5) if 'winlit' not in bpy.data.materials else bpy.data.materials['winlit']; dg=mat('windk',(.006,.009,.013),.06) if 'windk' not in bpy.data.materials else bpy.data.materials['windk']
    if 'bwall' not in bpy.data.materials:
        M,L,b=base('bwall',(.1,.05,.035),.8); q=N_(M,'ShaderNodeSeparateXYZ'); L.new(co(M),q.inputs[0]); c=N_(M,'ShaderNodeCombineXYZ'); L.new(q.outputs[1],c.inputs[0]); L.new(q.outputs[2],c.inputs[1]); t=N_(M,'ShaderNodeTexBrick',Scale=1.,**{'Mortar Size':.006,'Mortar Smooth':.2,'Brick Width':.225,'Row Height':.075}); L.new(c.outputs[0],t.inputs['Vector']); t.inputs['Color1'].default_value=(.085,.040,.028,1); t.inputs['Color2'].default_value=(.145,.070,.046,1); t.inputs['Mortar'].default_value=(.075,.068,.058,1); n=noi(M,co(M),1.4,10,.66,(1,1,.4)); g=noi(M,co(M),40,6); L.new(mix(M,rmp(M,n,.44,.68,(0,0,0),(.85,.85,.85)),t.outputs['Color'],(.018,.015,.013)),b.inputs['Base Color']); L.new(rmp(M,n,.4,.66,(.85,.85,.85),(.38,.38,.38)),b.inputs['Roughness']); bmp(M,b,[(t.outputs['Fac'],-.8,.008),(g,.4,.004)])
    bw=bpy.data.materials['bwall']
    while y<y1:
        w=r.uniform(4.2,6.0); hh=h+r.uniform(-1.6,2.2); yc=y+w/2; I=[]; J=[]; box((x-F*3,yc,hh/2),(6,w-.03,hh),bw,0); I+=[((x+F*.10,yc,hh-.12),(.42,w+.08,.24)),((x+F*.05,yc,hh-.42),(.24,w,.10)),((x+F*.06,yc,3.15),(.30,w,.16))]
        n=3 if w>4.9 else 2
        for f in range(int((hh-3.6)//2.7)):
            for k in range(n):
                yw=y+w*(k+.5)/n; zc=4.75+f*2.7; lt=r.random()<.17; q=box((x-F*.03,yw,zc),(.10,.98,1.62),wg if lt else dg,0); J+=[((x+F*.03,yw,zc-.86),(.20,1.22,.10)),((x+F*.02,yw,zc+.88),(.12,1.18,.14)),((x+F*.03,yw,zc),(.05,1.0,.055)),((x+F*.03,yw,zc),(.05,.035,1.62)),((x+F*.025,yw-.50,zc),(.07,.055,1.66)),((x+F*.025,yw+.50,zc),(.07,.055,1.66))]
        lt=r.random()<.45 if shop else 0; g=box((x+F*.02,yc-.35,1.55),(.10,w*.62,1.9),mat('shop%d'%int(y*9+seed*999),(1,.66,.34),.5,e=r.uniform(.5,1.1)) if lt else dg,0); I+=[((x+F*.10,yc-.35,.42),(.22,w*.64,.55)),((x+F*.10,yc-.35,2.62),(.26,w*.66,.34))]; J+=[((x+F*.09,yc-.35+w*.62*(k/3-.5),1.55),(.06,.05,1.95)) for k in range(4)]; box((x+F*.02,yc+w*.36,1.12),(.12,.95,2.24),plankm('door_',(.05,.045,.030),2,.1),.004)
        for k in range(3): yy=yc-.35+(k-1)*w*.19; slab((x+F*.35,yy,.95),(.12,.35,.5),mat('sil%d'%k,(.02,.018,.016),.8) if 'sil%d'%k not in bpy.data.materials else bpy.data.materials['sil%d'%k],.05,k) if 0 else None
        if r.random()<.6:                                      # awning
            aw=clothm('awn%d'%r.randint(0,2),r.choice(((.045,.055,.045),(.07,.060,.045),(.035,.042,.055)))); sheet(lambda u,v,yc=yc,w=w:V((x+F*(.12+1.0*v),yc-.35+(u-.5)*w*.66,2.78-.62*v-.03*math.sin(u*math.pi*6)**2*v)),40,8,aw)
        boxes(I,st,.012); boxes(J,tr,.004); y+=w
    # fire escape
    ye=(y0+y1)*.42; fe=metalm('fesc',(.018,.018,.018),.4,.6); I=[]
    for f in range(3):
        z=3.9+f*2.7; I+=[((x+F*.55,ye,z),(1.0,2.8,.04)),((x+F*1.03,ye,z+.95),(.03,2.8,.03)),((x+F*1.03,ye,z+.5),(.02,2.8,.02))]+[((x+F*1.03,ye-1.4+k*.2,z+.48),(.014,.014,.95)) for k in range(15)]
        if f<2: I+=[((x+F*.75,ye-1.0+k*.17,z+.15+k*.225),(.40,.16,.02)) for k in range(12)]+[((x+F*(.54+.42*s),ye-.05,z+1.35),(.03,3.05,.03),(.93,0,0)) for s in(0,1)]
    boxes(I,fe,0)
def steam(l,h=2.2,w=.8,d=.5,seed=1,c=(1,1,1)):
    "drifting steam column"
    M=bpy.data.materials.new('steam'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o_=N_(M,'ShaderNodeOutputMaterial'); v=N_(M,'ShaderNodeVolumeScatter'); v.inputs['Color'].default_value=(*c,1); v.inputs['Anisotropy'].default_value=.35; p=N_(M,'ShaderNodeTexCoord').outputs['Object']; n=noi(M,p,1.7,7,.62,(1,1,.5)); s=N_(M,'ShaderNodeSeparateXYZ'); L=q.links; L.new(p,s.inputs[0]); z=mth(M,'DIVIDE',s.outputs[2],h); wx=mth(M,'ADD',mth(M,'MULTIPLY',z,z),0); sx=mth(M,'SUBTRACT',s.outputs[0],mth(M,'MULTIPLY',wx,w*.35)); r=mth(M,'SQRT',mth(M,'ADD',mth(M,'MULTIPLY',sx,sx),mth(M,'MULTIPLY',s.outputs[1],s.outputs[1])),0); R=mth(M,'ADD',mth(M,'MULTIPLY',z,w*.42),w*.10); k=mth(M,'SUBTRACT',1.,mth(M,'DIVIDE',r,R)); e=mth(M,'ADD',mth(M,'MULTIPLY',k,.9),mth(M,'MULTIPLY',mth(M,'SUBTRACT',n,.55),2.6)); f=mix(M,1.,rmp(M,e,.10,.75),rmp(M,z,.45,1.,(1,1,1),(0,0,0)),'MULTIPLY'); L.new(mth(M,'MULTIPLY',f,d),v.inputs['Density']); L.new(v.outputs[0],o_.inputs['Volume']); o=box((0,0,h/2),(w*1.7,w*1.3,h),M,0); o.data.transform(Matrix.Translation((0,0,h/2))); o.location=l; return o
def street(light=True,taxi_=True,van=False,parked=True):
    """Wet 1960s city street running along y, road x -3.4..3.4, kerbs then pavements 2.4 m deep. The taxi stands at (.35,6.2) with its back to the camera, tail lights to -y. Free road for anything else: x -3..-1. People can stand on the pavement at (-4.3,4) or (4.3,5). With van=True the listening van is parked at the left kerb, door facing the road, and the cat steps down at (-1.55,4.9)."""
    world((.010,.014,.024),.45); r=random.Random(2); box((0,22,-.05),(6.8,60,.1),wetroad(),0); kb=rockm('kerb',(.15,.145,.135),3.,True); pv=rockm('pave',(.115,.112,.105),2.2,True)
    for s in(-1,1): boxes([((s*3.50,-6+k*1.02,.06),(.20,1.0,.17)) for k in range(56)],kb,.018); boxes([((s*(4.15+j*.92),-6+k*.92,.055),(.905,.905,.15)) for j in range(3) for k in range(62)],pv,.008)
    facade(-6.55,-4,40,3,1); facade(6.55,-4,40,8,-1); box((0,46,6),(30,1,13),mat('far',(.010,.012,.017),.9),0)
    for y,s in((3.4,1),(12.5,-1),(20,1),(29,-1)): streetlamp((s*3.95,y,.13),(330 if y<10 else 420) if light else 0,4.0)
    # manhole, grate, painted line, litter
    mh=metalm('manh',(.035,.035,.036),.3,.4,.8); lathe([(0,.004),(.30,.004),(.31,.008),(.34,.008),(.345,0)],mh,64,(-1.45,3.3,0)); [box((-1.45+x*.07,3.3+y*.07,.006),(.035,.035,.008),mh,.004) for x in range(-3,4) for y in range(-3,4) if x*x+y*y<13]; boxes([((3.2,2.1+k*.055,.004),(.34,.022,.014)) for k in range(9)],mh,.003); boxes([((0,-3+k*4.6,.002),(.11,2.4,.003)) for k in range(9)],leather('line',(.24,.235,.20),(.05,.05,.05),.6,.05),0)
    lf=leaves(leafm()); [pinst(r.choice(lf),(r.choice((-1,1))*r.uniform(2.6,3.35),r.uniform(0,12),.008),(r.uniform(-.2,.2),.1,r.uniform(0,6)),r.uniform(.05,.08)) for _ in range(90)]; newspaper((2.35,1.65,.004),.7,.34,.26,2)
    hy=metalm('hyd',(.10,.085,.040),.42,.45); lathe([(0,0),(.13,0),(.13,.03),(.085,.05),(.080,.42),(.10,.44),(.10,.47),(.085,.50),(.06,.58),(.025,.62),(.025,.66),(0,.66)],hy,40,(3.95,4.9,.13)); [rod((3.95+s*.07,4.9,.47),(3.95+s*.15,4.9,.47),.042,hy) for s in(-1,1)]
    out={}
    if taxi_: out['taxi']=taxi((.35,6.2,0),math.pi/2)
    if parked: taxi((2.35,14.5,0),math.pi/2,(.020,.026,.034),False,0,'car2'); taxi((-2.35,19.5,0),-math.pi/2,(.055,.050,.044),False,0,'car3')
    if van: out['van']=van_out((-2.42,5.25,0),math.pi/2)
    steam((-1.45,3.3,0),2.6,.9,.55); steam((1.9,10.5,0),3.4,1.3,.35,2)
    if light: spot((-4.5,17,7),(.3,6,.6),2600,28,(.58,.72,1),.8,.4); fog(.010,(0,20,5),(13,46,10))
    return out
# ============ E. the memo page ============
def pagem(name='pagep',c=(.56,.52,.43)):
    M=bpy.data.materials.get(name)
    if M: return M
    M,L,b=base(name,c,.9); p=co(M,True); n=noi(M,p,9,10,.7); f=noi(M,p,520,4,.7); s=noi(M,p,60,3,.6); col=mix(M,rmp(M,n,.36,.66),tuple(x*.72 for x in c),c); col=mix(M,rmp(M,s,.72,.74),col,(.12,.085,.05)); g=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,g.inputs[0]); e=mth(M,'MAXIMUM',mth(M,'DIVIDE',mth(M,'ABSOLUTE',g.outputs[0],0),.108),mth(M,'DIVIDE',mth(M,'ABSOLUTE',g.outputs[1],0),.140)); col=mix(M,rmp(M,mth(M,'ADD',e,mth(M,'MULTIPLY',n,.25)),1.0,1.16,(0,0,0),(.75,.75,.75)),col,(.20,.13,.07)); st=N_(M,'ShaderNodeVectorMath',operation='DISTANCE'); L.new(p,st.inputs[0]); st.inputs[1].default_value=(.052,-.088,0); rg=rmp(M,mth(M,'ABSOLUTE',mth(M,'SUBTRACT',st.outputs['Value'],.036),0),.0012,.0026,(.55,.55,.55),(0,0,0)); col=mix(M,mth(M,'MULTIPLY',rg,rmp(M,n,.40,.52)),col,(.13,.07,.035)); L.new(col,b.inputs['Base Color']); bmp(M,b,[(f,.35,.0004),(n,.25,.003)]); t=N_(M,'ShaderNodeBsdfTranslucent'); L.new(col,t.inputs[0]); mx=N_(M,'ShaderNodeMixShader'); mx.inputs[0].default_value=.12; L.new(b.outputs[0],mx.inputs[1]); L.new(t.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],M.node_tree.nodes['Material Output'].inputs[0]); return M
def pz(x,y): return .010*max(0,(x-.045)/.06)**2*max(0,(-y+.03)/.16)+.0010*math.sin(x*31+y*12)+.0008*math.sin(y*55-x*9)
def page(lines=None,holes=(),mark='REDRAWN',seed=4,name='page'):
    """Typed sheet .216 x .279 lying at the origin, face up, top to +y. lines = [(text or None, underline)], 24 rows from the top; None gives greeked typing. holes = [(x0,y0,x1,y1)] cut right through. Returns (root, red underline material)."""
    b0=now(); r=random.Random(seed); m=pagem(); nx,ny=130,168; W,H_=.216,.279; vs=[((i/nx-.5)*W,(j/ny-.5)*H_,pz((i/nx-.5)*W,(j/ny-.5)*H_)) for j in range(ny+1) for i in range(nx+1)]; fs=[]
    for j in range(ny):
        for i in range(nx):
            x,y=((i+.5)/nx-.5)*W,((j+.5)/ny-.5)*H_
            if any(a+.0009*nz.noise(V((y*300,1,0)))<x<c+.0009*nz.noise(V((y*300,5,0))) and b+.0009*nz.noise(V((x*300,2,0)))<y<d+.0009*nz.noise(V((x*300,8,0))) for a,b,c,d in holes): continue
            k=j*(nx+1)+i; fs.append((k,k+1,k+nx+2,k+nx+1))
    me=bpy.data.meshes.new('page'); me.from_pydata(vs,[],fs); me.shade_smooth(); o=bpy.data.objects.new('page',me); S.collection.objects.link(o); me.materials.append(m); o.modifiers.new('s','SOLIDIFY').thickness=.00018
    ti=bpy.data.materials.get('typeink')
    if not ti: ti,L,b=base('typeink',(.018,.016,.018),.85); n=noi(ti,co(ti,True),900,5,.7); tr=N_(ti,'ShaderNodeBsdfTransparent'); mx=N_(ti,'ShaderNodeMixShader'); L.new(rmp(ti,n,.60,.68,(0,0,0),(.8,.8,.8)),mx.inputs[0]); L.new(b.outputs[0],mx.inputs[1]); L.new(tr.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],ti.node_tree.nodes['Material Output'].inputs[0])
    rl=mat('redline',(.55,.006,.006),.6,e=.25); bars=[]; hid=lambda x,y,w=0:any(a-.001<x+w and x<c+.001 and b-.002<y<d+.002 for a,b,c,d in holes)
    def put_(s,x,y,sz=.0046,mt=ti,al='LEFT'):
        t=text(s,(x,y,pz(x,y)+.0004),sz,mt,(0,0,r.uniform(-.002,.002))); t.data.align_x=al; t.data.extrude=0; return t
    lines=lines if lines is not None else [('MEMORANDUM',0),(None,0),(None,0),(None,0)]+[(None,0)]*18; y=.114
    for s,u in lines[:26]:
        if s=='': y-=.0092; continue
        if s is None:
            x=-.082; end=.082 if r.random()<.8 else r.uniform(-.02,.05)
            while x<end:
                w=r.choice((2,3,4,5,6,7,8,9))*.00265
                if not hid(x,y,w): put_(''.join(r.choice('aeinorstlcdhmu') for _ in range(round(w/.00265))),x,y+r.uniform(-.0002,.0002))
                x+=w+.0030
        else: put_(s,0 if u!=1 else 0,y,.0062 if u!=1 else .0056,ti,'CENTER')
        if u==1: q=sheet(lambda a,b_,y=y:V((-.080+.16*a,y-.0062+.0007*b_+.0006*math.sin(a*9),pz(-.080+.16*a,y-.0062)+.0005)),40,3,rl)
        y-=.0092
    if mark: put_(mark,.062,-.122,.0075)
    # rusty clip on the top edge
    ru=metalm('clip2',(.28,.27,.25),.75,.4,.8,0,20.); cx=-.062; tube([(cx,.112,.0022),(cx,.140,.0020),(cx+.004,.1435,.0018),(cx+.008,.140,.0016),(cx+.008,.108,.0016),(cx+.005,.1045,.0016),(cx+.0015,.108,-.0006),(cx+.0015,.134,-.0006)],(.00055,)*8,ru,8,8); return grp(b0,name),rl
def memo(light=True,holes=False,cat=False):
    "page on a dark desk under a torch, corner of the red file beneath. With holes=True lines are cut out; cat=True puts a watching eye under the biggest hole"
    world((.008,.010,.014),.3); dk=leather('mdesk',(.045,.028,.018),(.11,.075,.045),.36,.25)
    H=[(-.084,.0055,.030,.0245),(-.084,-.0700,.084,-.0235),(-.020,-.0990,.084,-.0880)] if holes else []
    L=[('MEMORANDUM',0),('',0),(None,0),(None,0),('',0),('Views on Trained Cats',1),('',0)]+[(None,0)]*17; pg,rl=page(L,H)
    Z=.8 
    if cat: pg.location=(0,0,.062); box((0,0,-.25),(1.6,1.2,.02),mat('void',(.003,.003,.003),.9),0)
    else: box((0,0,-.012),(1.6,1.2,.02),dk,0)
    rf=bpy.data.materials.get('filered') or leather('filered',(.40,.004,.008),(.45,.26,.20),.6,1.); zz=.0 if not cat else .058
    if not cat:
        pg.location=(0,0,.0075); box((.018,.012,.0015),(.236,.31,.0025),rf,.0008,(0,0,-.11)); a2=pagem(); [box((.004+.003*i,-.002*i,.0036+.0010*i),(.214,.277,.0004),a2,0,(0,0,.02-.022*i)) for i in range(4)]
        rod((.155,-.10,.004),(.165,.06,.004),.0037,mat('pencil',(.35,.20,.04),.5)); rod((.165,.06,.004),(.1658,.074,.004),.0036,paper,.0008)
    if light: spot((-.22,-.10,.46),(-.01,.015,.0),8.5,46,(1,.90,.74),.35,.012); area((.4,.5,.3),(0,0,0),.6,.3,(.55,.70,1))
    return pg,rl
# ============ F. the warm window sill ============
def sill(light=True):
    "the only warm picture. Sill top z .95, x -.75...75, y 0 to .34. Cat lies at (.02,.16,.95). Red file edge waits on the chair at right front"
    world((.30,.36,.45),.12); w=leather('sillp',(.50,.475,.41),(.16,.10,.055),.5,.35); box((0,.14,.935),(1.55,.44,.035),w,.008); box((0,-.045,.90),(1.45,.03,.07),w,.006); pl=plastm('swall',(.40,.35,.26)); box((0,.42,.45),(3.4,.10,.90),pl,0); [box((s*1.24,.42,1.7),(.92,.10,3.4),pl,0) for s in(-1,1)]; box((0,.42,2.75),(3.4,.10,1.0),pl,0)
    I=[((s*.77,.36,1.62),(.07,.16,1.36)) for s in(-1,1)]+[((0,.36,2.28),(1.6,.16,.08)),((0,.40,1.62),(.045,.05,1.32)),((0,.40,1.62),(1.5,.045,.035)),((0,.40,.99),(1.5,.06,.07))]; boxes(I,w,.006)
    g=box((0,.415,1.62),(1.5,.004,1.32),corneam(),0); g.visible_shadow=False
    # lace: a net curtain with a scalloped, patterned edge
    M,L,b=base('lace',(.72,.68,.58),.9); p=N_(M,'ShaderNodeTexCoord').outputs['UV']; s=N_(M,'ShaderNodeSeparateXYZ'); L.new(A_(M,'uvw').outputs['Vector'],s.inputs[0]); u_,v_=s.outputs[0],s.outputs[1]; cel=lambda k:mth(M,'MULTIPLY',mth(M,'SINE',mth(M,'MULTIPLY',u_,k),0),mth(M,'SINE',mth(M,'MULTIPLY',v_,k),0)); net=rmp(M,mth(M,'ABSOLUTE',cel(620),0),.30,.42,(1,1,1),(0,0,0)); fl=rmp(M,cel(58),.25,.32); fl2=rmp(M,mth(M,'ABSOLUTE',cel(29),0),.80,.86); al=mth(M,'MAXIMUM',mth(M,'MAXIMUM',mth(M,'MULTIPLY',net,.75),mth(M,'MULTIPLY',fl,.95)),fl2); t=N_(M,'ShaderNodeBsdfTranslucent'); t.inputs[0].default_value=(.75,.70,.58,1); m1=N_(M,'ShaderNodeMixShader'); m1.inputs[0].default_value=.55; L.new(b.outputs[0],m1.inputs[1]); L.new(t.outputs[0],m1.inputs[2]); tr=N_(M,'ShaderNodeBsdfTransparent'); m2=N_(M,'ShaderNodeMixShader'); L.new(al,m2.inputs[0]); L.new(tr.outputs[0],m2.inputs[1]); L.new(m1.outputs[0],m2.inputs[2]); L.new(m2.outputs[0],M.node_tree.nodes['Material Output'].inputs[0])
    for s_ in(-1,1):
        nu,nv=150,60; o=sheet(lambda u,v:V((s_*(.78-(.44-.20*math.sin(math.pi*min(1,v*1.05))**2*.6)*u),.275+.022*math.sin(u*34+s_)*(.5+.5*v)+.010*math.sin(u*71),2.26-1.22*v-.012*abs(math.sin(u*40)))),nu,nv,M); a=o.data.attributes.new('uvw','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.array([(i/(nu-1)*.80,j/(nv-1)*1.22,0) for j in range(nv) for i in range(nu)],'f').ravel())
    rod((-.85,.275,2.27),(.85,.275,2.27),.010,metalm('rodb',(.30,.20,.08),.3,.35,.9)); bowl((-.50,.13,.953),.062)
    pt=leather('terra',(.24,.095,.050),(.34,.22,.15),.8,.5); lathe([(0,.0),(.048,0),(.062,.085),(.070,.086),(.070,.108),(.062,.108),(.058,.090),(0,.088)],pt,48,(.58,.17,.953)); q=random.Random(4); gl=leaves(leafm('geran',False),4,False)
    for i in range(9): a=i*2.4; e=V((.58+.09*math.cos(a)*q.uniform(.4,1),.17+.06*math.sin(a),.953+.16+q.random()*.12)); tube([(.58,.17,1.03),V((.58,.17,1.08)).lerp(e,.5),e],(.0026,.0022,.0018),leafm('geran',False),6,4); pinst(q.choice(gl),e,(q.uniform(-.3,.3),-.2,a),q.uniform(.055,.085)); pinst(q.choice(gl),e.lerp(V((.58,.17,1.05)),.4),(q.uniform(-.3,.3),.1,a+1.5),q.uniform(.045,.065))
    ch=plankm('chair',(.12,.062,.030),0,.1); box((.62,-.62,.55),(.46,.44,.035),ch,.012); [tube([(.62+sx*.20,-.62+sy*.19,.54),(.62+sx*.215,-.62+sy*.205,0)],(.017,.013),ch,14,3) for sx in(-1,1) for sy in(-1,1)]; [tube([(.62+k*.09,-.42,.56),(.62+k*.095,-.39,.95)],(.010,.008),ch,12,3) for k in(-2,-1,0,1,2)]; box((.62,-.385,.97),(.46,.028,.09),ch,.012); rf=bpy.data.materials.get('filered') or leather('filered',(.40,.004,.008),(.45,.26,.20),.6,1.); box((.55,-.66,.580),(.25,.33,.022),rf,.003,(0,0,.22))
    if light:
        sun((-.42,-.80,-.62),3.4,(1,.72,.40),.8); area((0,.9,1.8),(0,0,1.2),14,1.2,(1,.88,.70)); area((-1.3,-1.6,1.9),(0,.1,1.0),5,1.2,(1,.86,.70)); box((0,14,2),(40,.1,24),mat('outside',(.62,.50,.30),.9,e=.30),0).visible_shadow=False; fog(.018,(0,-.8,1.5),(3.2,2.3,2.9))
# ============ views ============
def studio():
    world((.03,.035,.045),.5); box((0,0,-.02),(8,8,.04),mat('fl',(.10,.10,.10),.6),0); area((1.2,1.1,1.5),(0,0,.18),26,.8,(1,.94,.86)); area((-1.2,-.8,1.1),(0,0,.2),22,.5,(.62,.76,1)); area((1.6,-1.4,.6),(0,0,.15),7,1.2,(1,.95,.9))
def under(C,at):
    "head looking straight up at world point `at` (between the eyes), body hidden below: for the hole in the page"
    T=np.eye(4); T[:3,:3]=np.array(((0,1.,0),(0,0,1.),(1.,0,0))); T[:3,3]=np.array(at)-T[:3,:3]@(np.array((.034,0,.0045))*HS); Mh=C.MH.copy(); Mh[:3,:3]/=HS; C.root.matrix_world=Matrix(T@np.linalg.inv(Mh)); return C
def vtable(): lab(); C=Cat('sit'); C.pose(head=(.05,.02,.03)); C.place((0,0,TABZ),-math.pi/2+.30); snap('13_table',(.16,-1.95,1.20),(0,0,1.075),74,1.93,2.8,8,.25)
def vear():
    lab(); C=Cat('sit',face=True,pupil=.8); C.place((0,0,TABZ),-math.pi/2+.10); e=V(C.world((.006,.034,.034),True)); snap('13_ear',(e.x+.05,e.y-.36,e.z+.035),e,88,.365,5.6,10)
def vbench(): bench(); C=Cat('stand',n=220000,nh=60000,bug=.6); C.walk(.12); C.place((-.42,1.42,.004),0.); C.pose; spot((1.6,-.4,1.6),(-.4,1.42,.15),60,22,(1,.84,.66),.9,.1); snap('13_bench',(.03,-.95,.60),(.0,2.4,.74),31,2.6,4,6,.35)
def vwalk():
    lab(); C=Cat('stand',cull=None); C.walk(.12); C.place((.0,-1.30,0),-math.pi/2+.25); spot((-1.0,-2.7,1.5),(0,-1.35,.18),46,26,(1,.88,.72),.9,.10); spot((.9,-.3,1.3),(0,-1.3,.2),40,30,(.6,.76,1),.8,.1); snap('13_walk',(.12,-2.75,.20),(0,-1.0,.27),46,1.40,3.2,8,.3)
def vvan(): van_in(); snap('13_van',(.60,.02,1.44),(-.34,1.75,.98),21,1.5,5.6,6,.35)
def vdials(): van_in(); snap('13_dials',(.10,.55,1.30),(-.52,1.45,1.22),40,1.05,2.8,6)
def vstreet(): street(); snap('13_street',(-.95,-.9,1.05),(.50,6.2,1.60),30,6.2,4,6,.2)
def vvanout(): street(True,False,True); C=Cat('stand',n=200000,nh=60000,bug=.8); C.walk(.12); C.place((-1.18,4.80,.004),-.75); spot((.6,2.6,2.6),(-1.15,4.8,.15),150,20,(.70,.82,1),.9,.1); snap('13_vanout',(1.05,1.9,.62),(-1.50,5.02,.86),46,3.65,4,6,.3)
def vpage(): memo(); snap('13_page',(.015,-.20,.40),(.0,.004,0),40,.445,5.6,6)
def vpageeye():
    memo(True,True,True); C=Cat('sit',n=60000,face=True,bug=0,pupil=.72); under(C,(.004,-.047,.050)); spot((-.10,-.20,.42),(0,-.047,.04),2.2,20,(1,.90,.74),.6,.006); snap('13_page_eye',(.0,-.12,.33),(.0,-.035,.05),58,.285,5.6,8)
def vsill(): sill(); C=Cat('lie',bug=0); C.pose(blink=1.,head=(-.10,.02,.06)); C.place((-.02,.13,.953),math.pi-.0); C.root.matrix_world=Matrix.Translation((.05,.15,.953))@Matrix.Rotation(-math.pi/2-.62,4,'Z'); snap('13_sill',(.04,-1.42,1.30),(.05,.16,1.17),34,1.50,4,8)
VIEWS={k[1:]:f for k,f in list(globals().items()) if k[0]=='v' and k[1:] in('table','ear','bench','walk','van','dials','street','vanout','page','pageeye','sill')}
if __name__=='__main__' and VIEW in VIEWS: VIEWS[VIEW]()
if __name__=='__main__':
    N=VIEW; t=N.split('_')
    if t[0]=='t':
        studio(); K={'sit':'sit','walk':'stand','stand':'stand','lie':'lie','face':'sit','ear':'sit','blink':'sit'}[t[1]]; clay='clay' in t; C=Cat(K,fur=not clay,face=t[1] in('face','ear','blink'),bug=0 if clay else 1)
        if clay: g=mat('clay',(.35,.33,.31),.6); [setattr(S.view_layers[0],'material_override',g)]
        if t[1]=='walk': C.walk(.12); C.place((-.03,0,0))
        if t[1]=='blink': C.pose(blink=1. if 'shut' in t else .5)
        if t[1]=='lie': C.pose(blink=1.)
        hc=C.world((.02,0,0),True)
        if t[1] in('face','blink'): cm=((hc[0]+.62,hc[1]+.10,hc[2]+.03),hc,85,.60,8)
        elif t[1]=='ear': e=C.world((0,.03,.05),True); cm=((e[0]+.36,e[1]+.16,e[2]+.03),e,95,.37,8)
        else: q=(-.04,0,.17) if K=='sit' else (-.08,0,.13); a={'side':(0,-1.25,.22),'front':(1.25,.12,.25),'q':(.90,.85,.40)}[t[-1]]; cm=((q[0]+a[0],a[1],a[2]),q,52 if K=='sit' else 40,None,8)
        shoot('13_'+N,*cm,8)
