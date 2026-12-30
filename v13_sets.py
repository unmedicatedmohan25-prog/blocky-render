# video 13 sets and the reusable grey cat. Units metres, +z up. Import: from v13_sets import *  (nothing is built or rendered on import)
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','slides')]
from worn import *
from mathutils import Euler, Quaternion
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
    pu,pv,pn,r=eyeuv(q); f=smax(f,-ell(q,(.0265,.0100,.0005),(.008,.0045,.006)),.006); f=smin(f,r-LIDR,.0055); al=almond(pu,pv); f=smax(f,-np.maximum(-np.maximum(al,-pn)*-1,-1)*0+np.maximum(-np.maximum(al,-pn),-1.),.0010); f=np.maximum(f,-np.where(pn>0,r-EYER-.0002,1.)*-1*0-1.); return f
