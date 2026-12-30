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
   ell=[((.004,0,.176),(.043,.040,.066)),((-.040,0,.125),(.058,.050,.072)),((-.090,0,.070),(.060,.056,.066)),((.014,0,.222),(.030,.028,.042))],
   F=[(.014,.028,.178),(.006,.037,.118),(.030,.023,.036),(.043,.023,.011)],H=[(-.090,.036,.075),(-.020,.058,.072),(-.098,.058,.022),(-.030,.056,.011),(-.012,.056,.011)],
   thigh=[((-.062,.050,.066),(.052,.024,.050)),((-.030,.055,.050),(.030,.019,.036))],tail=[(-.150,0,.030),(-.178,.030,.018),(-.172,.080,.014),(-.115,.118,.0135),(-.045,.118,.0135),(.020,.092,.013),(.072,.050,.0125),(.088,.000,.012)]),
 'lie':dict(spine=[(-.120,0,.060),(-.080,0,.098),(-.020,0,.104),(.045,0,.092),(.080,0,.080)],head=(.122,.004,.058),hp=.06,
   ell=[((.030,0,.060),(.062,.050,.055)),((-.045,0,.058),(.082,.058,.056)),((-.105,0,.052),(.056,.058,.051)),((.075,0,.066),(.036,.034,.036))],
   F=[(.050,.034,.055),(.030,.052,.018),(.105,.036,.0125),(.150,.026,.0115)],H=[(-.090,.036,.060),(-.020,.062,.050),(-.090,.064,.018),(-.020,.066,.011),(-.004,.066,.011)],
   thigh=[((-.062,.052,.048),(.052,.022,.042))],tail=[(-.165,0,.030),(-.195,-.030,.020),(-.190,-.080,.0155),(-.130,-.118,.015),(-.055,-.122,.0145),(.020,-.110,.0145),(.080,-.082,.014),(.115,-.050,.0135)])}
HS=1.10   # head size against the body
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
        rs=(.030,.034,.034,.033,.027,.024); pts=sp+[J['head']]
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
    d=np.clip(body*Wsp+leg+tl*.92+tip,0,1); pale=ss(-.45,-.92,up)*Wsp*.75; pale=np.maximum(pale,.55*ss(.022,.008,P[:,2])*wl); c=lerp(c,CP,pale); return lerp(c,CD,d*(1-pale*.8)*(.86+.14*n))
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
        Q=s.strand(p,g,d,L*(.62+.62*r.random(len(p))),lf*(1+.35*vn(q[0]*60,q[1]*60,q[2]*60))); Q=clump(Q,.0050,.55); Q[:,:,2]=np.maximum(Q[:,:,2],.0006); s.fQ,s.fW=Q,W; s.fO=hairs('catfur',Q,col*(.72+.56*r.random(len(p)))[:,None],.000115*(.75+.5*r.random(len(p))),s.fur,.12); s.o.append(s.fO)
        # head
        p,g=sample(s.h,nh,5); pu,pv,pn,rr=eyeuv(tuple(p.T)); al=almond(pu,pv); b=app(s.H0,p); ok=~((pn>-.003)&(rr<.0165)&(al<.0011))&(rr>LIDR*.985)&(noseleather(p)<.35)&(f((b[:,0],b[:,1],b[:,2]))>-.004)&(ell((p[:,0],np.abs(p[:,1]),p[:,2]),(-.010,.0225,.0300),(.0090,.0105,.0080))>0)
        m=seg(np.c_[p[:,0],np.abs(p[:,1]),p[:,2]],np.array((.0440,.0010,-.0212)),np.array((.0300,.0165,-.0245)))[1]; ok&=m>.0010
        if cull is not None: c=(np.array(cull)-s.H0[:3,3])@s.H0[:3,:3]/HS**2; ok&=((nrm(c-p)*g).sum(1)>-.35)
        p,g,pu,pv,pn,rr,al=[v[ok] for v in(p,g,pu,pv,pn,rr,al)]; x,y,z=p.T; a=np.abs(y); sg=np.sign(y); d=nrm(p-np.array((.047,0,-.006)))
        d=d+np.stack((-.55+0*x,sg*.25*ss(.006,.02,a),np.where(z>.004,.10,-.30)),1); br=ss(.010,.003,a)*ss(.020,.028,x)*(z>-.004); d=d*(1-br[:,None])+br[:,None]*np.array((-.7,0,.75)); pad=ss(.022,.027,x)*ss(-.009,-.012,z); d=d*(1-pad[:,None])+pad[:,None]*np.stack((-.55+0*x,sg*.8,-.45+0*x),1); chin=ss(-.0215,-.0245,z)*ss(.016,.022,x); d=d*(1-chin[:,None])+chin[:,None]*np.array((-.5,0,-.8))
        ne=np.where((pn>-.006)&(rr<.024),ss(.0080,.0010,al),0); out=CEU*(pu/(EA*1.2))[:,None]+CEV*(pv/EHU)[:,None]; out=out*np.stack((np.ones_like(sg),sg,np.ones_like(sg)),1); d=nrm(d)*(1-.75*ne[:,None])+nrm(out)*ne[:,None]*.9
        ck=ss(.018,.030,a)*ss(.018,.000,x); L=.0040+.0095*ck+.0030*ss(.02,-.02,x)+.0050*ss(-.018,-.028,z)*ss(.03,.012,x)-.0018*np.maximum(br,pad*.35); L=L*(1-ne)+.0024*ne; L=np.where((x>.036)&(z>-.012),np.minimum(L,.0014),L); lf=.26+.22*ck+.10*pad
        q=tuple(p.T); d=nrm(d)+.16*np.stack([fbm(*q,s_,2) for s_ in(95.,99.,103.)],1)*(1-ne)[:,None]+r.normal(size=p.shape)*.09; Q=s.strand(p,g,d,L*(.62+.62*r.random(len(p))),lf); Q=clump(Q,.0026,.34); s.hQ=Q; s.hqp=(pu,pv,pn,rr,sg); s.hO=hairs('cathfur',Q,headcol(p)*(.75+.5*r.random(len(p)))[:,None],(.000048 if face else .000075)*(.75+.5*r.random(len(p))),s.fur,.12); s.hobj.append(s.hO)
    def strand(s,p,g,d,L,lf,k=6):
        r=s.r; d=nrm(d-g*(d*g).sum(1)[:,None]); t=np.linspace(0,1,k)[None,:,None]; sd=np.cross(d,g); cv=(r.normal(size=len(p))*.13)[:,None,None]; lf=np.maximum(lf+r.normal(size=len(p))*.05,.08)[:,None,None]
        return (p[:,None]-g[:,None]*np.minimum(.0006,.07*L)[:,None,None]+L[:,None,None]*(d[:,None]*t*(1-.25*lf)+g[:,None]*lf*(t-.58*t*t)*1.9+sd[:,None]*cv*t*t)).astype('f')
    def eyes(s,pup):
        im,_=irism(pup); cm=corneam(); dk=bpy.data.materials.get('sclera') or mat('sclera',(.055,.038,.030),.35); s.eye=[]
        for sd in(1,-1):
            m=np.array((1,sd,1)); c=CEC*m; n,u=CEN*m,CEU*m; v=np.cross(n,u); F=np.eye(4); F[:3,0]=u; F[:3,1]=v; F[:3,2]=n; F[:3,3]=c; O=[]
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
                n=int(6500*dens); u=r.random(n)*.95; ph=r.random(n)*1.9-.95; grow(u,ph,1.,np.full(n,.0026),lambda u,ph,a,b:a,np.tile(CP*.62,(n,1)),.000036,'earin',.25)
                n=int(620*dens); u=r.random(n)**1.2*.52-.02; ph=-(.97-.30*r.random(n)**1.6); LL=.019+.016*r.random(n); grow(u,ph,1.,LL,lambda u,ph,a,b:a*.62+Wd*m*.85+F*m*.40,np.tile(CP*1.05,(n,1)),.000046,'eartuft',.55,9)
                n=int(260*dens); u=r.random(n)*.30; ph=.97-.25*r.random(n); grow(u,ph,1.,np.full(n,.013),lambda u,ph,a,b:a*.9-Wd*m*.6+F*m*.3,np.tile(CP,(n,1)),.000046,'eartuft2',.5,9)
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
def studio():
    world((.03,.035,.045),.5); box((0,0,-.02),(8,8,.04),mat('fl',(.10,.10,.10),.6),0); area((1.2,1.1,1.5),(0,0,.18),26,.8,(1,.94,.86)); area((-1.2,-.8,1.1),(0,0,.2),22,.5,(.62,.76,1)); area((1.6,-1.4,.6),(0,0,.15),7,1.2,(1,.95,.9))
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
