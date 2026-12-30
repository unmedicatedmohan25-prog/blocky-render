# empty sets, video 06. Each set is a function; run directly with env SC=<view> to render one still. Units metres, +z up.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','slides'))
from worn import *
from mathutils import Euler
R_=random.Random(7); V=Vector
# ============ shared helpers (v15_sets imports these) ============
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
def brickm(name,a=(.235,.165,.118),c=(.110,.074,.057)):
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
def corkm(name,c=(.125,.082,.050)):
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
def nvec(p):
    "three plain noises. mathutils' own noise_vector gives different numbers on every run, which would make the rock flicker between machines"
    return V((nz.noise(p+V((11.3,0,0))),nz.noise(p+V((0,27.7,0))),nz.noise(p+V((0,0,41.9)))))*1.5
FC={}
def facet(p,s,sd=0):
    "one broken plane per cell: gives split, blasted rock"
    q=p/s+V((sd*3.1,sd*1.7,sd*2.3)); d,pt=nz.voronoi(q); c=pt[0]; h=(round(c.x,4),round(c.y,4),round(c.z,4)); t=FC.get(h) or FC.setdefault(h,nvec(c*5.37+V((.3,.7,.1)))); return t.z*.55+(q-c).dot(t)*1.1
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
def crate(l,s,m,rz=0,txt=None,b=.02):
    "nailed ration box: slats on a frame. l = centre of the base"
    w,d,h=s; I=[]; n=max(2,round(h/.10)); r=random.Random(int(abs(l[0]*91+l[1]*37)*10))
    for k in range(n): z=h*(k+.5)/n; q=h/n-.005; I+=[((0,-d/2,z),(w,b,q)),((0,d/2,z),(w,b,q)),((-w/2,0,z),(b,d-b,q)),((w/2,0,z),(b,d-b,q))]
    k=max(3,round(d/.11)); I+=[((0,-d/2+d*(i+.5)/k,h),(w+b,d/k-.004,b*.8),(0,r.uniform(-.004,.004),0)) for i in range(k)]
    I+=[((sx*(w/2-.03),sy*(d/2+b*.9),h/2),(.055,b*.8,h)) for sx in(-1,1) for sy in(-1,1)]
    o=boxes(I,m,.002,'crate'); T=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z'); o.matrix_world=T; O=[o]
    if txt:
        for i,t in enumerate(txt): q=sten(t,(0,-d/2-b*.52,h*(.66-.26*i)),h*.17,stencilm('sten'),(math.pi/2,0,0)); q.matrix_world=T@Matrix.Translation(q.location)@Matrix.Rotation(math.pi/2,4,'X'); O.append(q)
    return O
# ============ 1. tunnel and the closing wall ============
TW,TH=1.22,2.42   # half width and crown height of the tunnel
def tprof(a):
    "a 0..1 round the arch, floor to floor -> (x,z),(nx,nz)"
    s=1.38; r=TW; arc=math.pi*r*.93; T=2*s+arc; q=a*T
    if q<s: return (-TW,q),(-1,0)
    if q>T-s: return (TW,T-q),(1,0)
    t=math.pi*(1-(q-s)/arc); return (TW*math.cos(t),s+(TH-s)*math.sin(t)),(math.cos(t),math.sin(t))
def brick_proto():
    P=[]
    for k in range(5):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-80)); o=bpy.context.object; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=13,use_grid_fill=True); D=V((.215,.1025,.065))
        for v in bm.verts:
            c=V((v.co.x*D.x,v.co.y*D.y,v.co.z*D.z)); e=sorted(D[i]/2-abs(c[i]) for i in range(3)); q=c*30+V((k*9,0,0)); rd=max(0,.0065*(1+1.3*nz.noise(q*.8))-e[1]); c-=V([math.copysign(1,x) for x in c])*rd*.5; c+=V((0,0,0))+nvec(q*1.3)*.0016+nvec(q*4)*.0007
            ch=nz.noise(q*.45+V((3,3,3))); c*=1-max(0,ch-.32)*max(0,.012-e[1])*9; v.co=c
        bm.to_mesh(o.data); bm.free(); o.data.materials.append(brickm('brick')); o.data.shade_smooth(); P.append(proto(o))
    Q=[]
    for k in range(5):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-80)); o=bpy.context.object; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=19,use_grid_fill=True); D=V((.2275,.086,.0775))
        for v in bm.verts:
            c=V((v.co.x*D.x,v.co.y*D.y,v.co.z*D.z)); q=c*28+V((k*7,2,0)); c.y+=.003*nz.noise(q*2)*(1 if c.y>0 else 1)
            if v.co.y>.49:
                ed=min(1,max(0,(max((abs(c.x)-.100)/.012,(abs(c.z)-.026)/.009)))); c.y+=-.004+ed*max(0,.016+.022*nz.noise(q*.9)); c.z-=ed*.010*max(0,nz.noise(q*.7+V((5,0,0))))
            v.co=c
        bm.to_mesh(o.data); bm.free(); o.data.materials.append(mortarm('mortar')); o.data.shade_smooth(); Q.append(proto(o))
    return P,Q
GAP=[(20,-.1125),(20,.1125),(20,.3375),(21,0.),(21,.225),(22,.1125),(22,.3375)]
def brickwall(gap=7,seed=4,upto=None):
    """wall across the tunnel at y=0 (+y = the sealed side, where the mortar squeezed out rough).
    returns (laid,last): last = the final bricks in laying order, each with its mortar, hidden while the gap is open"""
    P,Q=brick_proto(); r=random.Random(seed); laid=[]; last=[]; n=int(TH/.075)+1
    def put(x,z,hide=False):
        a=pinst(r.choice(P),(x+r.uniform(-.002,.002),r.uniform(-.004,.004),z+r.uniform(-.0015,.0015)),(r.uniform(-.012,.012),r.uniform(-.008,.008),r.uniform(-.012,.012)+r.choice((0,math.pi)))); b=pinst(r.choice(Q),(x,0,z)); a.hide_render=b.hide_render=hide; return a,b
    cells=[]
    for k in range(n):
        z=.0375+k*.075; off=.1125*((k+1)%2)
        for i in range(-8,9):
            x=i*.225+off; h=1.38 if abs(x)>TW else 1.38+(TH-1.38)*math.sqrt(max(0,1-(max(0,abs(x)-.1)/TW)**2))
            if abs(x)>TW+.42 or z>h+.32: continue
            cells.append((k,x,z))
    C=[]
    for k,x0 in GAP: C.append(min((c for c in cells if c[0]==k and c not in C),key=lambda c:abs(c[1]-x0)))
    for c in cells:
        if c in C: last.append((C.index(c),put(c[1],c[2],C.index(c)>=len(C)-gap)))
        else: laid.append(put(c[1],c[2],upto is not None and c[2]>upto-.30+.42*abs(c[1]-.12)+.05*nz.noise(V((c[1]*5,1,1)))))
    last=[q for _,q in sorted(last,key=lambda t:t[0])]; return laid,last,C
def tunnel(gap=7,y0=-6.2,y1=4.6,light=True,redbrick=False,side='in',upto=None,plate=False):
    """limestone tunnel along y, 2.4 wide, 2.4 high. Wall at y=0. Workmen's side y<0, sealed side y>0.
    Standing: inside x -.8...8, y .9..2.6 ; mason x -.5...7, y -1.0..-.5 (props keep to the edges)"""
    rk=rockm('lime'); L=y1-y0; W={}
    def f(u,v):
        (x,z),(nx,nz_)=tprof(u); y=y0+v*L; p=V((x,y,z)); d=rockd(p,2); d=max(-.42,min(.42,d)); k=.30 if abs(y)>.25 else .30*(.45+.55*abs(y)/.25); return V((x+nx*(.06+d*k),y+.05*nz.noise(p*3),z+nz_*(.05+d*k)))
    W['rock']=sheet(f,380,560,rk,name='tunnel')
    fl=rockm('dirtfloor',(.135,.115,.088),1.6)
    def g(u,v): x=-1.55+3.1*u; y=y0+v*L; p=V((x,y,0)); return V((x,y,.035*nz.noise(p*1.4)+.022*nz.noise(p*5)+.010*nz.noise(p*17)+.10*max(0,abs(x)-.95)**1.2))
    W['floor']=sheet(g,170,420,fl); pebbles(rk,620,lambda r:(lambda x:(x,r.uniform(y0,y1),.0+.08*max(0,abs(x)-.95)))((1.25*(1-r.random()**1.7))*r.choice((-1,1))),(.007,.085),5)
    W['laid'],W['last'],C=brickwall(gap,4,upto); gx=sum(c[1] for c in C[:2])/2
    lb=pinst(bpy.data.objects[W['laid'][0][0].name],(gx-.045,-.012,C[0][2]-.0375+.0335),(0,0,.42)); lb.data=lb.data.copy(); W['lastbrick']=lb; lb.hide_render=upto is not None or plate
    if redbrick: lb.data.materials[0]=brickm('brickred',(.50,.012,.012),(.40,.008,.010))
    blk=mat('cab',(.012,.012,.012),.55); 
    for z,x in((1.86,1.02),(1.79,1.05)): cable([(x+.02*math.sin(y*2.3),y0+y*(L/9),z-.05*abs(math.sin(y*1.57))) for y in range(10)],blk,.011)
    # sealed side: stores waiting in the dark
    w=plankm('boxwood',(.20,.145,.090),0,.3); 
    crate((-.90,1.05,.02),(.46,.36,.30),w,1.45,('BISCUITS','SERVICE')); crate((-.88,1.08,.335),(.44,.34,.26),w,1.70); crate((.93,3.05,.02),(.44,.34,.30),w,-1.4)
    # workmen's side
    r=random.Random(5); P=[o for o in bpy.data.objects if o.name.startswith('Cube') and o.hide_render][:5]
    for k in range(6):
        for i in range(4-(k>4)*2): pinst(r.choice(P),(-.93+r.uniform(-.012,.012)+(.11*(k%2)),-1.55+i*.112+r.uniform(-.006,.006),.045+k*.067),(0,r.uniform(-.02,.02),r.uniform(-.09,.09)))
    for i in range(5): pinst(r.choice(P),(-.62+r.uniform(-.1,.22),-1.75+r.uniform(-.2,.4),.045),(r.choice((0,1.57)),0,r.uniform(0,3)))
    pl=plankm('scaf',(.16,.12,.08),0,.4); boxes([((.62,-.95,.36),(.62,.62,.022),(0,0,.12)),((.62,-.72,.18),(.50,.05,.34)),((.62,-1.18,.18),(.50,.05,.34))],pl,.003); mo=mortarm('wetmortar',(.20,.19,.165)); mo.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.4
    def h(u,v): x=-.24+.48*u; y=-.22+.44*v; q=x*x/.042+y*y/.030; return V((.60+x,-.95+y,.374+.13*math.exp(-q*1.3)*(1+.7*nz.noise(V((x*14,y*14,0))))+.010*nz.noise(V((x*60,y*60,0)))-.010))
    sheet(h,70,70,mo); st=metalm('steel',(.20,.20,.19),.45,.34,.85,1,3); hw=leather('handle',(.13,.075,.040),(.22,.15,.09),.5,2)
    tr=bmesh.new(); q=[tr.verts.new(p) for p in((-.055,0,0),(-.05,.03,.001),(0,.175,.002),(.05,.03,.001),(.055,0,0))]; tr.faces.new(q); T=Matrix.Translation((.50,-1.00,.47))@Euler((-.45,.15,-.5)).to_matrix().to_4x4(); t=M_(tr,st,'trowel',.0022,False); a=tube([(0,.01,.004),(0,-.03,.045),(0,-.055,.05)],(.006,)*3,st,10,6); b=tube([(0,-.05,.05),(0,-.10,.052),(0,-.165,.052)],(.013,.017,.013),hw,14,6)
    for o in(t,a,b): o.matrix_world=T
    lathe([(0,.012),(.105,.012),(.110,.0),(.114,0),(.150,.27),(.156,.275),(.156,.282),(.146,.282),(.108,.02),(0,.02)],metalm('pail',(.16,.165,.16),.5,.4,.8,1,3),40,(.98,-1.60,.02)); rod((.95,-2.15,.03),(1.15,-2.35,1.15),.017,hw); lathe([(0,0),(.11,.01),(.13,.05),(.10,.16),(.02,.19)],st,24,Matrix.Translation((.94,-2.13,.0))@Matrix.Scale(.25,4,(0,1,0)))
    rod((-1.15,-.80,1.80),(-.80,-.80,1.84),.007,st); lantern((-.80,-.80,1.50),26 if light and not plate else 0,not plate)
    if light:
        if side=='in': spot((.62,-1.25,2.20),(.10,0,1.63),4200 if upto is None else 800,34 if upto is None else 80,(1,.84,.62),.4,.03); spot((-.3,-3.4,1.7),(0,0,1.3),420 if upto is None else 90,60,(1,.78,.52),.9,.15); area((1.05,1.9,2.1),(-.4,0,1.1),60,.35,(.50,.66,1)); fog(.10 if upto is None else .022,(0,(y0+y1)/2,1.3),(3.0,L-.1,3.0))
        elif plate:
            m=metalm('platem',(.17,.19,.18),.86,.50,.3,0,.42,.3); q=sheet(lambda u,v:V(((u-.5)*1.86+.02,-.30+.10*v+.014*math.sin(u*78)+.05*nz.noise(V((u*3,v*3,2)))+(.10*max(0,u-.8)*5*max(0,v-.6)*2.5),-.02+2.02*v+.03*nz.noise(V((u*4,0,7))))),260,90,m,name='plate'); q.modifiers.new('s','SOLIDIFY').thickness=.002; W['plate']=q
            sheet(lambda u,v:V((-.72+.045*(u-.5)+.05*math.sin(v*5)*v,-.33-.16*math.sin(v*2.6),1.98-.42*v+.12*v*v)),4,40,mat('tapew',(.40,.34,.10),.6)).modifiers.new('s','SOLIDIFY').thickness=.0008
            spot((.62,-3.0,1.75),(-.10,-.2,1.25),900,42,(.93,.97,1),.9,.01); spot((.62,-3.0,1.75),(0,-.2,1.2),130,110,(.93,.97,1),1,.01); fog(.014,(0,(y0+y1)/2,1.3),(3.0,L-.1,3.0))
        else: spot((-.80,-.72,1.70),(.55,.10,1.0),120,140,(1,.78,.50),1,.03); spot((1.0,-3.4,2.2),(.2,0,1.0),26,60,(.50,.66,1),1,.3); fog(.030,(0,(y0+y1)/2,1.3),(3.0,L-.1,3.0)); spot((.3,1.6,.8),(.15,0,1.6),6,60,(.5,.66,1),1,.1)
    return W
# ============ 2. sealed chamber ============
CH=dict(x=2.75,y0=-.2,y1=17.8,h=2.45)  # heritage record: about 18 x 5.5 m
def blanket(l,s,m,seed=0,drop=.22):
    "wool blanket thrown over a mattress; l = centre of its top"
    w,d=s
    def f(u,v):
        x=(u-.5)*(w+2*drop); y=(v-.5)*d; ex=max(0,abs(x)-w/2); X=math.copysign(min(abs(x),w/2+.012+.012*min(1,ex*9)),x); z=-ex*.96; p=V((x*4+seed*3,y*4,seed)); q=.022*nz.noise(p)+.012*nz.noise(p*2.4); return V((l[0]+X+(math.copysign(.018*math.sin(y*17+seed*2),x)*min(1,ex*9)),l[1]+y+.01*nz.noise(p*2),l[2]+z+max(-.004,q)*(1 if not ex else .2)))
    o=sheet(f,90,110,m,name='blanket'); o.modifiers.new('s','SOLIDIFY').thickness=.006; return o
def bunk(x,y,seed=0,tiers=2,L=1.92,W=.74):
    "two-tier timber bunk along y"
    r=random.Random(seed); wd=plankm('bunkwood',(.15,.105,.066),2,.35); w2=plankm('bunkwood2',(.15,.105,.066),1,.35); bl=wool('blk',(.060,.060,.056),False) if 'blk' not in bpy.data.materials else bpy.data.materials['blk']; tk=bpy.data.materials.get('tick') or leather('tick',(.27,.25,.20),(.35,.32,.27),.95,.35)
    boxes([((x+sx*W/2,y+sy*L/2,.95),(.07,.07,1.9)) for sx in(-1,1) for sy in(-1,1)],wd,.004); I=[]
    for t in range(tiers):
        z=.42+t*.92; I+=[((x+sx*W/2,y,z),(.035,L,.12)) for sx in(-1,1)]+[((x,y+sy*L/2,z),(W,.035,.12)) for sy in(-1,1)]
        mt=box((x,y,z+.095),(W-.04,L-.04,.10),tk,.035); mt.modifiers['b'].segments=5; pl=ball((x,y-L/2+.20,z+.185),1,tk,(.26,.155,.055)); d=pl.modifiers.new('d','DISPLACE'); tx=bpy.data.textures.new('pt','CLOUDS'); tx.noise_scale=.12; d.texture=tx; d.strength=.025
        blanket((x,y+.22,z+.152),(W-.02,L-.52),bl,seed+t,.17+.05*r.random())
    boxes(I,w2,.004); boxes([((x+W/2+.02,y+L/2-.14-.26*k,.9),(.02,.045,1.65)) for k in range(2)],wd,.003); boxes([((x+W/2+.035,y+L/2-.27,.25+.28*k),(.03,.30,.04)) for k in range(6)],w2,.003)
def tin(m,h=.115,r=.0375): return proto(lathe([(0,.002),(r-.003,.002),(r-.001,0),(r+.001,.002),(r,.005),(r,h*.3),(r+.0007,h*.33),(r,h*.36),(r,h*.64),(r+.0007,h*.67),(r,h*.70),(r,h-.005),(r+.001,h-.002),(r-.001,h),(r-.003,h-.003),(0,h-.003)],m,28,(0,0,-85)))
def shelves(x,y0,y1,z1,face,seed=1):
    "tin store against a wall. face = +1 looks to +x"
    r=random.Random(seed); wd=plankm('bunkwood2',(.15,.105,.066),1,.35); D=.36; I=[]; ny=max(1,round((y1-y0)/1.0)); zs=[.12+k*.42 for k in range(int((z1-.1)/.42)+1)]
    I+=[((x,(y0+y1)/2,z),(D,y1-y0,.024)) for z in zs]; boxes(I,wd,.002); boxes([((x+s*(D/2-.02),y0+(y1-y0)*k/ny,z1/2),(.045,.045,z1)) for s in(-1,1) for k in range(ny+1)],plankm('bunkwood',(.15,.105,.066),2,.35),.002)
    T=[tin(metalm('tin%d'%i,c,.55,.38,.55,2,5)) for i,c in enumerate(((.30,.29,.26),(.20,.17,.10),(.10,.115,.075),(.33,.30,.22)))]; big=tin(metalm('tinb',(.26,.235,.17),.55,.4,.4,2,4),.23,.085); lb=mat('label',(.40,.35,.25),.9,noise=30)
    for z in zs[:-1]:
        y=y0+.06
        while y<y1-.08:
            if r.random()<.22: 
                pinst(big,(x+face*.05,y+.05,z+.012),(0,0,r.uniform(0,6))); y+=.185; continue
            t=r.choice(T); n=r.randint(2,5)
            for a in range(n):
                if y>y1-.07: break
                for lv in range(r.choice((1,2,2,3))): pinst(t,(x+face*(.115+r.uniform(-.012,.012)),y+r.uniform(-.003,.003),z+.012+lv*.116),(0,0,r.uniform(0,6)))
                pinst(t,(x+face*.02,y,z+.012),(0,0,r.uniform(0,6))); y+=.080
            y+=r.choice((0,0,.05,.12))
def wheel(c,r,m,ty,w=.018,sp=32):
    "spoked wheel in the yz plane"
    c=V(c); O=[]; bpy.ops.mesh.primitive_torus_add(location=c,rotation=(0,math.pi/2,0),major_radius=r,minor_radius=w,major_segments=72,minor_segments=14); O.append(fin(bpy.context.object,ty,True)); bpy.ops.mesh.primitive_torus_add(location=c,rotation=(0,math.pi/2,0),major_radius=r-w*1.1,minor_radius=w*.55,major_segments=72,minor_segments=10); O.append(fin(bpy.context.object,m,True)); O.append(rod(c-V((.045,0,0)),c+V((.045,0,0)),.018,m))
    for k in range(sp): a=k/sp*6.28319; s=.035*(1 if k%2 else -1); O.append(rod(c+V((s,.016*math.cos(a+.9),.016*math.sin(a+.9))),c+V((0,(r-w*1.4)*math.cos(a),(r-w*1.4)*math.sin(a))),.0011,m))
    return O
def bicycle(l,rz=0):
    "bicycle on a stand driving a dynamo by leather belt. l = floor point under the pedals; rider faces +y before rotation. returns dict of moving parts"
    pt=metalm('bikep',(.022,.030,.026),.50,.32,0,0,3); ch=metalm('chrome',(.42,.41,.38),.45,.24,.95,0,5); ty=mat('tyre',(.014,.014,.014),.75,noise=60); lt=leather('saddle',(.085,.045,.024),(.20,.12,.07),.45,2); bk=bpy.data.materials['black']; before=set(bpy.data.objects); B=(0,0,.36); RW=(0,-.46,.42); HT=(0,.46,.90); HB=(0,.50,.70); ST=(0,-.18,.88); A={}
    A['rear']=wheel(RW,.325,ch,ty); 
    for a,b,r in((B,ST,.0155),(B,HB,.0175),(ST,HT,.0140),(HB,HT,.0185),(HT,(0,.44,1.0),.013),(ST,(0,-.205,.99),.013)): rod(a,b,r,pt if r>.0135 else ch)
    for s in(-1,1): rod((s*.012,ST[1],ST[2]-.02),(s*.05,RW[1],RW[2]),.0075,pt); rod((s*.02,B[1],B[2]),(s*.055,RW[1],RW[2]),.009,pt); tube([(s*.035,.48,.70),(s*.045,.54,.50),(s*.05,.64,.33)],(.012,.010,.008),pt,12,8); rod((s*.055,RW[1],RW[2]),(s*.20,RW[1]-.10,.015),.012,pt); rod((s*.055,RW[1],RW[2]),(s*.20,RW[1]+.12,.015),.012,pt); rod((s*.05,.64,.33),(s*.17,.64,.015),.012,pt)
    rod((-.20,.64,.02),(.20,.64,.02),.013,pt); [rod((s*.20,RW[1]-.12,.015),(s*.20,RW[1]+.14,.015),.012,pt) for s in(-1,1)]
    tube([(-.26,.36,1.02),(-.22,.50,1.03),(-.05,.45,1.01),(.05,.45,1.01),(.22,.50,1.03),(.26,.36,1.02)],(.0115,)*6,ch,14,8); [tube([(s*.225,.49,1.03),(s*.255,.41,1.025),(s*.26,.345,1.02)],(.015,.0165,.0155),bk,14,6) for s in(-1,1)]
    sd=blob([((0,-.27,1.02),(.105,.095,.030)),((0,-.16,1.015),(.045,.11,.024)),((0,-.08,1.005),(.026,.06,.022))],lt,.012); [tube([(s*.05,-.32,1.0),(s*.055,-.33,.965),(s*.03,-.24,.965),(s*.012,-.12,.985)],(.004,)*4,ch,8,6) for s in(-1,1)]
    cr=[lathe([(.018,-.003),(.088,-.003),(.092,0),(.088,.003),(.018,.003)],ch,44,Matrix.Translation((.035,0,.36))@Matrix.Rotation(math.pi/2,4,'Y'))]; [cr.append(box((s*.058,s*.055*1.5,.36+s*.060),(.012,.20,.020),ch,.004,(s*0+.75*1,0,0))) for s in(-1,1)]
    for s in(-1,1): e=V((s*.105,s*.125,.36+s*.115)); cr.append(box(e,(.085,.075,.022),bk,.005)); cr.append(rod(e-V((s*.045,0,0)),e+V((s*.04,0,0)),.006,ch))
    A['crank']=cr; boxes([((.035,RW[1]/2,(.36+RW[2])/2+s*.063),(.013,math.hypot(RW[1],.06)+.0,.004),(math.atan2(.06-s*.054,RW[1])+math.pi,0,0)) for s in(-1,1)],lt,0); boxes([((.035,.092*math.cos(q),.36+.092*math.sin(q)),(.005,.009,.007),(q,0,0)) for q in [k/28*6.28319 for k in range(28)]],ch,0)
    # belt to the dynamo
    G=(.0,-1.02,.26); dm=metalm('dyn',(.045,.060,.052),.4,.45,0,0,3); lathe([(0,-.17),(.10,-.17),(.115,-.16),(.118,-.08),(.112,-.075),(.112,.075),(.118,.08),(.115,.16),(.10,.17),(0,.17)],dm,40,Matrix.Translation((.17,G[1],G[2]))@Matrix.Rotation(math.pi/2,4,'Y')); A['pulley']=lathe([(0,-.020),(.050,-.020),(.045,-.012),(.045,.012),(.050,.020),(0,.020)],ch,32,Matrix.Translation(G)@Matrix.Rotation(math.pi/2,4,'Y')); boxes([((.17,G[1],.13),(.30,.20,.04)),((.17,G[1]-.05,.06),(.34,.05,.12)),((.17,G[1]+.05,.06),(.34,.05,.12))],plankm('bunkwood',(.15,.105,.066),2,.35),.004)
    a=V((0,RW[1],RW[2])); b=V(G); D=(b-a); th=math.asin((.325+.02-.048)/D.length); an=math.atan2(D.z,D.y); PTS=[]
    for k in range(27): t=an+math.pi/2+th*1.0+(2*math.pi-math.pi-2*th+4*th)*k/26 if 0 else an+(math.pi/2-th)+(math.pi+2*th)*k/26; PTS.append(a+V((0,math.cos(t),math.sin(t)))*.346)
    for k in range(13): t=an-(math.pi/2-th)+(math.pi-2*th)*k/12; PTS.append(b+V((0,math.cos(t),math.sin(t)))*.0485)
    PTS.append(PTS[0]); bm=bmesh.new(); pr=None
    for q in PTS:
        z=[bm.verts.new(q+V((s*.016,0,0))) for s in(-1,1)]
        if pr: bm.faces.new((pr[0],pr[1],z[1],z[0]))
        pr=z
    M_(bm,lt,'belt',.004)
    T=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z')
    for o in set(bpy.data.objects)-before: o.matrix_world=T@o.matrix_world
    return A
def radio(l,rz=0,lamp=True):
    "field transmitter-receiver .52 wide, .30 high, front towards -y before rotation; l = centre of its base"
    before=set(bpy.data.objects); g=metalm('radiop',(.050,.056,.050),.36,.45,0,0,4); k=mat('bak',(.012,.011,.010),.28); br=metalm('brass',(.34,.24,.10),.3,.3,.9,0,5); iv=mat('ivory',(.42,.38,.28),.5); box((0,0,.15),(.52,.26,.30),g,.010); f=-.134; box((0,f+.001,.15),(.49,.008,.27),metalm('radiof',(.030,.032,.032),.32,.4,0,0,6),.004)
    X=Matrix.Rotation(math.pi/2,4,'X')
    def dial(x,z,r,face=True):
        lathe([(0,0),(r,0),(r,.006),(r*.9,.010),(r*.88,.006),(0,.006)],br if face else k,40,Matrix.Translation((x,f-.003,z))@X)
        if face: lathe([(0,.0065),(r*.87,.0065)],iv,40,Matrix.Translation((x,f-.003,z))@X); [box((x+math.sin(a)*r*.68,f-.0100,z+math.cos(a)*r*.68),(.0012,.0004,r*.16),ink,0,(0,a,0)) for a in np.linspace(-2.2,2.2,21)]; box((x+.004,f-.0104,z+r*.18),(.0016,.0004,r*.9),bpy.data.materials['black'],0,(0,.5,0)); lathe([(0,.012),(r*.87,.0115)],glassm(),40,Matrix.Translation((x,f-.003,z))@X)
    def knob(x,z,r): lathe([(0,0),(r*1.25,0),(r*1.25,.004),(r,.006),(r*.92,.026),(r*.80,.028),(0,.028)],k,26,Matrix.Translation((x,f-.003,z))@X,wob=.0008); box((x,f-.0315,z+r*.5),(.002,.0008,r*.7),iv,0)
    dial(-.13,.205,.052); dial(.13,.205,.052); [knob(x,.085,.020) for x in(-.19,-.115,-.04)]; knob(.13,.090,.032); knob(.215,.075,.015); [rod((x,f,.045),(x,f-.018,.045),.0045,br) for x in(-.20,-.17,.02,.05)]; [ball((sx*.232,f-.004,sz),.005,br) for sx in(-1,1) for sz in(.03,.27)]
    lathe([(0,0),(.012,0),(.012,.008),(0,.009)],br,24,Matrix.Translation((0,f-.003,.215))@X); ball((0,f-.014,.215),.0095,glow('redlamp',(1,.02,.01),14 if lamp else .2))
    [box((0,f-.006,z),(.10,.001,.012),iv,.0004) for z in(.262,.145)]; tube([(-.27,0,.24),(-.31,0,.26),(-.31,0,.17),(-.27,0,.17)],(.006,)*4,k,8,6)
    # key and headset on the table
    box((.02,-.27,.008),(.10,.15,.016),k,.003); box((.02,-.275,.036),(.012,.13,.007),br,.002); lathe([(0,0),(.018,0),(.019,.005),(.010,.009),(.012,.018),(0,.020)],k,24,(.02,-.333,.040)); [rod((.02+s*.018,-.25,.014),(.02+s*.018,-.25,.045),.004,br) for s in(-1,1)]; cable([(.02,-.20,.02),(.05,-.17,.008),(.14,-.18,.008),(.20,-.135,.03)],k,.003,8)
    for s in(-1,1): lathe([(0,0),(.034,0),(.036,.010),(.030,.020),(0,.024)],k,30,Matrix.Translation((-.21+s*.045,-.26+s*.03,.034))@Matrix.Rotation(1.1*s,4,'Y'))
    tube([(-.165,-.225,.045),(-.16,-.20,.10),(-.215,-.185,.155),(-.27,-.24,.10),(-.262,-.285,.045)],(.0035,)*5,br,8,8); cable([(-.21,-.29,.02),(-.12,-.32,.006),(-.07,-.22,.006),(-.10,-.14,.03)],k,.003,8)
    T=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z')
    for o in set(bpy.data.objects)-before: o.matrix_world=T@o.matrix_world
    if lamp: point(T@V((0,f-.035,.215)),.12,(1,.03,.02),.01)
def tank(l,w,d,h):
    "riveted plate water tank with gauge glass and tap; l = centre of base, front towards -y"
    m=metalm('tank',(.115,.120,.112),.46,.42,.35,0,1.0); x0,y0,z0=l; nx=max(3,round(w/.75)); nz_=max(2,round(h/.8)); I=[((x0,y0,z0+h/2),(w,d,h))]; ps=[]
    I+=[((x0-w/2+w*i/nx,y0-d/2-.008,z0+h/2),(.075,.012,h)) for i in range(nx+1)]+[((x0,y0-d/2-.012,z0+h*k/nz_),(w+.02,.012,.075)) for k in range(nz_+1)]; boxes(I,m,.003,'tank'); rv=proto(ball((0,0,-88),.0085,m,(1,.55,1)))
    for i in range(nx+1):
        for k in range(int(h/.065)): [pinst(rv,(x0-w/2+w*i/nx+s*.022,y0-d/2-.015,z0+.035+k*.065)) for s in(-1,1)]
    for k in range(nz_+1):
        for i in range(int(w/.065)): [pinst(rv,(x0-w/2+.03+i*.065,y0-d/2-.019,z0+h*k/nz_+s*.022)) for s in(-1,1)]
    br=metalm('brass',(.34,.24,.10),.3,.3,.9,0,5); gx=x0+w*.13; rod((gx,y0-d/2-.06,z0+.25),(gx,y0-d/2-.06,z0+h-.25),.010,glassm()); rod((gx,y0-d/2-.06,z0+.25),(gx,y0-d/2-.06,z0+h*.70),.0065,mat('wat',(.05,.10,.12),.1)); [tube([(gx,y0-d/2,z),(gx,y0-d/2-.06,z),(gx,y0-d/2-.06,z+.02)],(.010,)*3,br,10,5) for z in(z0+.23,z0+h-.25)]
    tx=x0-w*.10; tube([(tx,y0-d/2,z0+.34),(tx,y0-d/2-.12,z0+.34),(tx,y0-d/2-.14,z0+.29)],(.018,.018,.016),br,16,6); rod((tx,y0-d/2-.09,z0+.35),(tx,y0-d/2-.09,z0+.40),.007,br); box((tx,y0-d/2-.09,z0+.405),(.09,.014,.010),br,.003)
def table(l,s,rz=0):
    w,d,h=s; a=plankm('tabtop',(.15,.098,.058),1,.25); b=plankm('bunkwood',(.15,.105,.066),2,.35); T=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z'); O=[boxes([((-w/2+w*(i+.5)/5,0,h-.014),(w/5-.003,d,.028)) for i in range(5)],a,.003),boxes([((sx*(w/2-.05),sy*(d/2-.06),h/2-.014),(.06,.06,h-.028)) for sx in(-1,1) for sy in(-1,1)]+[((sx*(w/2-.05),0,h-.08),(.022,d-.12,.09)) for sx in(-1,1)],b,.003)]
    for o in O: o.matrix_world=T
def mug(l,rz=0,hot=0):
    m=bpy.data.materials.get('enam') or leather('enam',(.42,.40,.34),(.030,.020,.016),.25,3); O=[lathe([(0,.004),(.036,.004),(.039,0),(.041,.004),(.041,.078),(.043,.080),(.041,.082),(.039,.080),(.039,.008),(0,.008)],m,32),tube([(.0405,0,.066),(.062,0,.066),(.068,0,.042),(.056,0,.020),(.040,0,.018)],(.0042,)*5,m,10,6),lathe([(0,.060),(.039,.060)],mat('tea',(.030,.012,.005),.08),32)]
    for o in O: o.matrix_world=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z')@o.matrix_world
def cement(l,rz=0):
    "slumped paper sack of cement .62 x .40 x .20 with spilled powder"
    m=leather('sack',(.27,.215,.145),(.42,.37,.29),.92,.45); pw=mortarm('cempow',(.30,.295,.28)); O=[]
    def f(u,v):
        a=u*6.28319; t=(v-.5)*2; e=max(0,1-abs(t)**5)**.32; c,s=math.cos(a),math.sin(a); k=(abs(c)**3.2+abs(s)**3.2)**(-1/3.2); p=V((t*.31,c*k*.20*(.55+.45*e),max(-.095,s*k*.098*e*(1.0-.25*t*t))+.10)); q=V((p.x*9,p.y*9,p.z*9)); p+=V((0,c,s))*(.014*nz.noise(q)+.007*nz.noise(q*2.6)+.004*abs(nz.noise(q*6))); p.z=max(.002,p.z); return p
    O.append(sheet(f,110,90,m,True,'sack')); O.append(sheet(lambda u,v:V(((u-.5)*.8+.25,(v-.5)*.62-.12,.030*max(0,1-((u-.5)**2+(v-.5)**2)*7.5+.45*nz.noise(V((u*5,v*5,0))))**1.0*(1+.2*nz.noise(V((u*30,v*30,1))))-.0015)),70,60,pw)); st=stencilm('stenc',(.05,.045,.05),.5); T=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z')
    for i,t in enumerate(('CEMENT','1 CWT')): O.append(sten(t,(.0,.055-.085*i,.2005),.075-.03*i,st,(0,0,0)))
    for o in O: o.matrix_world=T@o.matrix_world
def docbag(l,rz=0):
    "worn leather doctor's bag .42 x .22 x .30 with a small red cross, front to -y"
    m=leather('bagl',(.060,.030,.017),(.22,.13,.075),.42,1.0); br=metalm('brass',(.34,.24,.10),.3,.3,.9,0,5); O=[]
    def f(u,v):
        a=u*6.28319; c,s=math.cos(a),math.sin(a); k=(abs(c)**5+abs(s)**5)**(-1/5); z=v*.285; w=.21*(1-.10*v**3); d=.105*(1-.86*max(0,(v-.45)/.55)**1.5); p=V((c*k*w,s*k*d,z)); q=p*11; b=.010*math.sin(v*3.1); return p+V((c,s,0))*(b+.007*nz.noise(q)+.003*nz.noise(q*3))
    O.append(sheet(f,120,60,m,True,'bag')); O.append(box((0,0,.006),(.40,.20,.012),m,.004)); O+= [box((0,s*.014,.292),(.385,.016,.022),m,.005) for s in(-1,1)]; O.append(tube([(-.085,0,.30),(-.075,0,.345),(0,0,.362),(.075,0,.345),(.085,0,.30)],(.007,.009,.010,.009,.007),m,14,8)); O.append(box((0,-.024,.285),(.050,.012,.035),br,.003)); O+=[box((s*.12,-.066,.20),(.022,.004,.17),m,.001,(-.33,0,0)) for s in(-1,1)]; rd=leather('redcross',(.52,.004,.010),(.30,.06,.05),.6,2)
    O+=[box((0,-.1165,.125),z,rd,.0008) for z in((.075,.004,.024),(.024,.004,.075))]; O.append(lathe([(0,0),(.056,0),(.057,.0015),(0,.002)],mat('disc',(.44,.41,.34),.8,noise=18),40,Matrix.Translation((0,-.1135,.125))@Matrix.Rotation(math.pi/2,4,'X')))
    for o in O: o.matrix_world=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z')@o.matrix_world
MUGS=[]
def mugshelf(l,n=6):
    "wall shelf along y (wall on the -x side) with six named tin mugs; mug centres are appended to MUGS"
    x,y,z=l; w=plankm('bunkwood2',(.15,.105,.066),1,.35); boxes([((x,y,z),(.20,1.02,.022))]+[((x-.03,y+s*.38,z-.07),(.12,.022,.12)) for s in(-1,1)],w,.003); tp=mat('tape',(.40,.35,.25),.9,noise=40); r=random.Random(4)
    for k in range(n):
        c=(x+.01+r.uniform(-.012,.012),y-.40+k*.16,z+.0115); MUGS.append(c); mug(c,r.uniform(1.2,2.2)*r.choice((-1,1))); boxes([((c[0]+.0425,c[1],c[2]+.045),(.0012,.038,.018))],tp,0); text('No.%d'%(k+1),(c[0]+.0433,c[1],c[2]+.045),.0145,ink,(math.pi/2,0,math.pi/2))
def calendar(l,rz=0):
    "home-made year sheet, days crossed off; faces -y before rotation"
    pg=leather('agedp',(.46,.39,.27),(.55,.47,.36),.92,.5); O=[box((0,0,0),(.42,.002,.56),pg,.0004)]; k=mat('pencilm',(.035,.033,.035),.7); I=[]; r=random.Random(2)
    for m in range(12):
        x0=-.135+.135*(m%3); z0=.185-.125*(m//3)
        for d in range(30):
            x=x0-.045+.015*(d%7); z=z0+.028-.0165*(d//7); I.append(((x,-.0014,z),(.0065,.0003,.0011)))
            if m*30+d<142: I+=[((x+r.uniform(-.001,.001),-.0017,z),(.0135,.0003,.0014),(0,s*.8+r.uniform(-.12,.12),0)) for s in(-1,1)]
        I.append(((x0,-.0014,z0+.047),(.05,.0003,.004)))
    O.append(boxes(I,k,0)); O.append(ball((0,-.003,.265),.004,bpy.data.materials['black']))
    for o in O: o.matrix_world=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z')@o.matrix_world
def bulb(l,z,e,on=True,sh=.20):
    "enamel shade on a flex; l = bulb position, z = ceiling"
    x,y,b=l; en=metalm('shade',(.030,.050,.040),.35,.3,0,1,3); lathe([(0,.165),(.028,.16),(.030,.13),(.05,.11),(sh*.65,.055),(sh,0),(sh+.004,-.002),(sh-.004,.002),(sh*.62,.050),(.03,.10),(.024,.13)],en,48,(x,y,b)); cable([(x,y,z),(x+.004,y,(z+b)/2),(x,y,b+.15)],mat('cab2',(.02,.018,.015),.7),.0045,8); g=lathe([(0,-.035),(.018,-.030),(.030,-.008),(.027,.015),(.014,.040),(.013,.06)],glow('bulbg',(1,.74,.42),24 if on else .1),24,(x,y,b+.01)); g.visible_shadow=False
    if on: point((x,y,b-.005),e,(1,.76,.48),.03)
def chamber(light=True,ruin=False,room=True):
    """sealed room along y: x -2.75..2.75, y -.2..17.8, 2.45 high, cork floor.
    Standing: aisle x -1.3..1.0, y 1.2..14. Radio operator sits at (1.30,3.35) facing +x. Bicycle rider at (1.62,6.6) facing +y."""
    W,Y0,Y1,H=CH['x'],CH['y0'],CH['y1'],CH['h']; pm=plastm('lime2')
    def f(u,v):
        s=1.75; T=2*s+2*W+.5; q=u*T; y=Y0+(Y1-Y0)*v
        if q<s: x,z,n=-W,q,(-1,0)
        elif q>T-s: x,z,n=W,T-q,(1,0)
        else: t=math.pi*(1-(q-s)/(T-2*s)); c=math.cos(t); e=math.copysign(abs(c)**.75,c); x,z,n=W*e,s+(H-s)*math.sin(t)**.62,(c,math.sin(t))
        p=V((x,y,z)); d=.30*facet(p,1.1,3)+.10*facet(p,.4,5)+.25*nz.noise(p*.9)+.05*nz.noise(p*6); d*=.16*(.35+.65*min(1,max(0,z-.9)/1.2)); return V((x+n[0]*d,y,z+n[1]*d))
    shell=sheet(f,330,520,pm,name='chamber')
    for y,s in((Y1,1),(Y0,-1)): sheet(lambda u,v:V((-W-.2+(2*W+.4)*u,y+.05*nz.noise(V((u*7,v*4,s)))+.04*facet(V((u*5,v*2.4,s)),.6,2),(H+.2)*v)),160,90,pm)
    ck=corkm('cork'); I=[]; r=random.Random(9)
    for i in range(18):
        for j in range(58):
            if r.random()<.012: continue
            I.append(((-W+.02+.305*(i+.5),Y0+.31*(j+.5),-.004+r.uniform(-.0015,.0015)),(.302,.307,.012),(r.uniform(-.002,.002),r.uniform(-.002,.002),0)))
    boxes(I,ck,.0015,'cork'); box((0,(Y0+Y1)/2,-.03),(2*W+.3,Y1-Y0+.3,.04),rockm('dirtfloor',(.135,.115,.088),1.6),0)
    if ruin:
        q=set(bpy.data.objects); bicycle((0,0,0)); T=Matrix.Translation((.20,4.75,.10))@Matrix.Rotation(.75,4,'Z')@Matrix.Rotation(math.pi/2*.955,4,'Y'); bpy.context.view_layer.update()
        ru=metalm('bikerust',(.050,.040,.034),.55,.75,.1,0,3); lo=leather('oldlea',(.045,.036,.028),(.14,.12,.09),.85,2)
        for o in set(bpy.data.objects)-q:
            o.matrix_world=T@o.matrix_world
            if o.type in('MESH','META') and o.data.materials: o.data.materials[0]=lo if o.data.materials[0].name in('saddle','tyre') else ru
        rb=rockm('lime'); pebbles(rb,420,lambda r:(r.gauss(0,1.2),.1+abs(r.gauss(0,1.3)),.0),(.008,.07),6); pebbles(rb,260,lambda r:(r.uniform(-2.5,2.5),r.uniform(1,13),.0),(.005,.03),7); w=plankm('bunkwood2',(.15,.105,.066),1,.35); boxes([((-1.9,6.2,.05),(.10,1.9,.04),(0,.03,.2)),((-1.6,6.6,.085),(.10,1.7,.04),(.03,0,-.5)),((1.9,8.0,.06),(.3,1.5,.03),(0,.05,.3))],w,.003); tank((0,17.2,.12),4.3,.9,2.0)
        if light: world((.012,.016,.024),.1); spot((.55,.15,1.75),(.25,4.9,.1),2600,34,(.95,.97,1),.6,.012); spot((.55,.15,1.75),(0,8,.9),700,95,(.95,.97,1),1,.012); fog(.008,(0,(Y0+Y1)/2,1.2),(2*W+.1,Y1-Y0-.1,2.5))
        return shell
    for k,y in enumerate((4.05,6.25,8.45)): bunk(-2.30,y,k)
    # radio desk on the right wall
    table((2.24,3.35,0),(.72,1.35,.76)); radio((2.34,3.45,.76),-math.pi/2,False); mug((2.04,2.92,.76),2.2); bk=leather('bookc',(.05,.022,.016),(.2,.14,.09),.6,2); pg=mat('page',(.44,.39,.29),.9,noise=9); boxes([((2.10,3.98,.772),(.17,.23,.018),(0,0,.12))],bk,.003); boxes([((2.04,3.13,.768),(.15,.21,.006),(0,0,-.2))],pg,.001); boxes([((2.04,3.13,.7715),(.11,.0022,.0006),(0,0,-.2))]+[((2.04+.0024*k,3.05+k*.016,.7715),(.11,.0018,.0004),(0,0,-.2)) for k in range(10)],ink,0); rod((1.98,3.20,.776),(2.06,3.33,.776),.0035,mat('pencil',(.30,.20,.05),.5))
    boxes([((1.30,3.35,.44),(.36,.36,.028)),((1.12,3.35,.80),(.022,.34,.12)),((1.12,3.35,.62),(.018,.34,.05))]+[((1.30+a*.16,3.35+b*.16,.215),(.035,.035,.43)) for a in(-1,1) for b in(-1,1)]+[((1.12,3.35+b*.16,.65),(.032,.035,.45)) for b in(-1,1)],plankm('chair',(.12,.070,.040),2,.2),.004)
    bicycle((1.62,6.6,0)); ac=mat('accu',(.020,.020,.022),.35,noise=20); led=metalm('lead',(.18,.18,.18),.3,.4,.8,0,4)
    for i in range(3): box((2.42,5.32+i*.27,.13),(.20,.24,.25),ac,.008); [lathe([(0,0),(.018,0),(.018,.02),(.010,.022),(.010,.04),(0,.04)],led,20,(2.42+s*.055,5.32+i*.27,.255)) for s in(-1,1)]
    cable([(1.80,5.62,.30),(1.98,5.72,.05),(2.20,5.60,.03),(2.30,5.42,.12),(2.365,5.32,.30)],mat('cab',(.012,.012,.012),.55),.008); cable([(2.475,5.33,.30),(2.60,5.0,.45),(2.66,4.4,.60),(2.58,3.7,.80)],bpy.data.materials['cab'],.008)
    if room: shelves(2.48,8.0,15.8,2.0,-1,2)
    shelves(-2.50,9.75,15.8,2.0,1,5); tank((0,17.2,.12),4.3,.9,2.0); boxes([((x,17.2,.06),(.14,1.0,.12)) for x in(-1.9,-.95,0,.95,1.9)],plankm('bunkwood2',(.15,.105,.066),1,.35),.004)
    w=plankm('boxwood',(.20,.145,.090),0,.3); crate((.75,14.6,.0),(.55,.42,.36),w,.2,('RATIONS',)); crate((.82,14.63,.375),(.5,.40,.32),w,-.1); crate((-2.20,2.35,0),(.62,.46,.40),w,.12,('MEDICAL','STORES')); crate((-2.25,2.36,.415),(.52,.42,.30),w,-.06,('OATMEAL',)); cement((-2.18,1.28,0),.25); docbag((-1.66,1.10,0),.50); mugshelf((-2.62,1.55,1.32)); calendar((2.70,2.35,1.50),-math.pi/2)
    ct=wool('hangcoat',(.050,.052,.055),False)
    for y in(5.18,7.38): rod((-2.70,y,1.80),(-2.56,y,1.82),.007,led); sheet(lambda u,v,y=y:V((-2.57+.035*math.sin(u*math.pi)*(1+.4*math.sin(u*25))+.05*math.sin(u*3.14)*v,y+(u-.5)*(.06+.26*min(1,v*2.4)),1.82-1.0*v)),60,60,ct)
    if not room: bulb((.10,4.55,2.0),2.5,300); bulb((.0,12.0,2.0),2.5,260); return shell
    if light:
        bulb((.10,4.55,2.0),2.5,230); bulb((.0,12.0,2.0),2.5,150); lantern((-1.22,.92,1.50),26); rod((-1.22,.92,1.83),(-1.22,.92,2.5),.003,bpy.data.materials['black']); world((.012,.016,.024),.1); fog(.011,(0,(Y0+Y1)/2,1.2),(2*W+.1,Y1-Y0-.1,2.5)); spot((-.5,Y0+.4,2.1),(.4,4.2,.8),40,70,(.50,.66,1),1,.25)
    return shell
# ============ 3. harbour and the slit ============
def ship(l,L,rz,kind='cruiser',m=None):
    "warship or merchant ship, L metres long, bow +x"
    m=m or metalm('ship',(.055,.062,.070),.25,.5,.0,0,.05); B=L*.052; H=L*.030; before=set(bpy.data.objects); st=[(-.5,.55,1.0),(-.47,.80,1.0),(-.3,.98,.98),(0,1,.97),(.25,.88,1.05),(.40,.52,1.22),(.48,.14,1.42),(.5,.02,1.48)]; bm=bmesh.new(); pr=None
    for x,b,h in st:
        q=[bm.verts.new((x*L+(.012*L*(z-1) if x>.3 else 0),s*b*B*w,z*H*h)) for s,w,z in((-1,1,1),(-1,.96,.5),(-1,.90,-.1),(1,.90,-.1),(1,.96,.5),(1,1,1))]
        if pr: [bm.faces.new((pr[i],pr[i+1],q[i+1],q[i])) for i in range(5)]; bm.faces.new((pr[5],pr[0],q[0],q[5]))
        else: bm.faces.new(q)
        pr=q
    bm.faces.new(pr); M_(bm,m,'hull',smooth=False); u=L/100.; I=[]; C=[]
    def b_(x,y,z,sx,sy,sz): I.append(((x*u,y*u,H+z*u),(sx*u,sy*u,sz*u)))
    if kind=='cargo':
        b_(-4,0,1.6,16,7.6,3.2); b_(-3,0,4.4,11,6.6,2.4); b_(-1,0,6.4,6,7.8,1.6); C.append((-6,0,3,-6.3,0,13,1.5)); [C.append((x,0,0,x,0,17,.32)) for x in(22,-28)]; [C.append((x,0,4,x+d,s*2,13,.16)) for x in(22,-28) for d in(-9,9) for s in(-1,1)]; [b_(x,0,.6,8,4.6,1.2) for x in(14,30,-20,-36)]
    else:
        b_(4,0,1.3,34,7.4,2.6); b_(13,0,4.4,9,5.8,3.8); b_(12.5,0,7.6,6,4.6,2.8); b_(12,0,9.6,3.6,5.4,1.2); b_(-14,0,3.4,8,5,2.4); C+=[(4,0,2,3.2,0,12.5,1.35),(-6,0,2,-6.8,0,12,1.35),(9,0,6,8.6,0,24,.24),(-12,0,3,-12.4,0,19,.22)]; C+=[(7.6,-2.6,18,9.4,2.6,18,.10),(8.6,0,18,5,-3,6,.09),(8.6,0,18,5,3,6,.09)]
        for x,z,d in((27,1.2,1),(21,3.0,1),(-24,3.0,-1),(-31,1.2,-1)): b_(x,0,z,5.4,4.6,2.0); C+=[(x+d*2,s*1.0,z+.2,x+d*9.5,s*1.0,z+1.1,.22) for s in(-1,0,1)]
        [b_(x,s*3.4,2.6,2.2,1.4,1.4) for x in(6,0,-9) for s in(-1,1)]
    boxes(I,m,0); [rod((a*u,b*u,H+c*u),(d*u,e*u,H+f*u),g*u,m) for a,b,c,d,e,f,g in C]
    T=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z')
    for o in set(bpy.data.objects)-before: o.matrix_world=T@o.matrix_world
@once
def seam(name,k=1.,ro=.16):
    M,L,b=base(name,(.004,.007,.011),ro); p=co(M); b.inputs['IOR'].default_value=1.33; bmp(M,b,[(noi(M,p,.030*k,5,.6,(1,2.2,1)),.35,9/k),(noi(M,p,.16*k,6,.62,(1,1.8,1)),.40,1.6/k)]); return M
def harbour(alt=230.,y0=1280.,light=True):
    "night anchorage seen from high in the rock. Local z 0 = eye of the watcher, sea at -alt, ships from y0 outwards (+y)."
    se=seam('sea',.55); box((0,9000,-alt-1),(26000,19000,2),se,0); r=random.Random(3); cn=rockm('mole',(.13,.12,.105),.05,False); hl=rockm('hills',(.05,.052,.055),.004,False)
    ship((-95,y0+330,-alt),185,.32); ship((170,y0+760,-alt),160,2.9,'cargo'); ship((-190,y0+1150,-alt),190,-.12); ship((60,y0+1550,-alt),140,.2,'cargo'); ship((330,y0+1700,-alt),175,.1); ship((-420,y0+1800,-alt),150,3.0,'cargo'); ship((40,y0+90,-alt),58,1.2,'cargo'); ship((-330,y0+520,-alt),110,.55)
    boxes([((-60,y0+980,-alt+3),(620,16,9),(0,0,.05)),((420,y0+560,-alt+3),(16,640,9),(0,0,.12))],cn,.5)
    def hill(D,A,sd): return sheet(lambda u,v:V(((u-.5)*D*1.9,D+v*2600,-alt-10+(A*(.42+.75*abs(nz.noise(V((u*7,sd,0))))+.40*nz.noise(V((u*19,sd,1)))+.10*nz.noise(V((u*70,sd+v*6,2)))))*math.sin(min(1,v*1.4)*math.pi/2))),420,24,hl)
    hill(8200,360,1.3); hill(11800,900,4.1); W=glow('town',(1,.66,.34),30); [ball((r.gauss(0,1)*900+R_.choice((-1500,300,1300)),8230+r.uniform(-20,120),-alt+r.uniform(6,60)),r.uniform(2.5,6),W) for _ in range(90)]; [rod((x,8180,-alt+3),(x,8180,-alt+4),4,W) for x in range(-1700,1800,170)]
    if light: sky((.030,.045,.070),(.004,.007,.016),(.055,.075,.105),1.,.5); sun((-.10,-1,-.105),.20,(.72,.84,1),3.0); sun((.6,.35,-.45),.10,(.6,.75,1),6)
SLIT=dict(w=.36,h=.020,z=1.52,y=.72)  # opening about 2 cm high
def flag():
    "small plain red flag on the nearest warship"
    m=mat('flagr',(.75,.004,.010),.6,e=1.5); sheet(lambda u,v:V((-95+u*6,1610+.8*math.sin(u*7),-230+22+v*3.8)),20,8,m)
def slit(light=True,scale=1.):
    """observation post: rough rock face (y=0) splaying to a slit .36 wide and 2 cm high at y .72, eye height 1.52. Harbour outside.
    Standing: x -.6...6, y -1.1..-.35, facing +y"""
    rk=rockm('lime3',(.27,.25,.215),1.7); w,h,z0=SLIT['w']/2*scale,SLIT['h']/2*scale,SLIT['z']
    def sq(a,e): c,s=math.cos(a),math.sin(a); k=(abs(c)**e+abs(s)**e)**(-1/e); return c*k,s*k
    def f(u,v):
        a=u*6.28319
        if v<.22: t=1-v/.22; sx=w+.42*t; sz=h+.26*t; e=9; y=.72+.40*t; k=.02+.1*t
        elif v<.55: t=(v-.22)/.33; sx=w+(.44-w)*t; sz=h+(.36-h)*t; e=9-4*t; y=.70-.67*t; k=.004+.17*t
        else: t=(v-.55)/.45; q=t**1.6*3.2; sx,sz=.44+q,.36+q; e=5-1.*t; y=.03-.03*min(1,t*12)-.10*t; k=.18+.32*min(1,t*2.5)
        c,s=sq(a,e); p=V((c*sx,y,z0+s*sz)); 
        if v<.55: p.z-=.0
        d=(rockd(p*2.3,6)*.30+.35*nz.noise(p*9)+.2*nz.noise(p*24))*.155*k/.3; n=V((c,0,s)) if v<.5 else V((c*.3,-1,s*.3)); return p+n*(abs(d) if v<.22 else d)+V((0,0,s*.004*nz.noise(p*22)))
    sheet(f,620,330,rk,True,'slitwall'); bt=.30
    sh=plankm('scaf2',(.13,.092,.058),0,.3); boxes([((.0,.12,z0-.345),(1.02,.30,.030),(.0,0,.004)),((.0,-.06,z0-.345),(1.02,.05,.030),(0,0,.004))],sh,.003); boxes([((x,.10,z0-.45),(.05,.24,.20)) for x in(-.40,.40)],sh,.003); T=z0-.330
    # binoculars resting on the sill
    bk=metalm('binm',(.016,.016,.016),.22,.38,0,1,9); br=metalm('brass',(.34,.24,.10),.3,.3,.9,0,5); G=[]
    for s in(-1,1): G.append(lathe([(0,0),(.013,0),(.014,.008),(.012,.012),(.0125,.035),(.019,.045),(.020,.075),(.025,.082),(.0265,.135),(.029,.140),(.029,.150),(.026,.150),(.0255,.146)],bk,36,Matrix.Translation((s*.034,0,0)))); G.append(lathe([(0,.144),(.0255,.144)],mat('lens',(.02,.03,.05),.04),36,Matrix.Translation((s*.034,0,0)))); G.append(box((s*.030,0,.060),(.030,.036,.034),bk,.006)); G.append(lathe([(.0136,.001),(.0148,.002),(.0148,.007),(.0136,.008)],br,30,Matrix.Translation((s*.034,0,0))))
    G+=[rod((0,.0,.02),(0,0,.118),.0065,br),box((0,0,.10),(.050,.012,.014),bk,.003),box((0,0,.030),(.050,.012,.012),bk,.003),lathe([(0,0),(.011,0),(.011,.012),(0,.013)],bk,26,Matrix.Translation((0,0,.008)))]
    TT=Matrix.Translation((.155,.085,T+.030))@Matrix.Rotation(-.55,4,'Z')@Matrix.Rotation(-math.pi/2,4,'X')
    for o in G: o.matrix_world=TT@o.matrix_world
    # log book, pencil, watch, mug
    pg=mat('page',(.46,.41,.31),.9,noise=9); cv=leather('bookc',(.05,.022,.016),(.2,.14,.09),.6,2); Q=Matrix.Translation((-.14,.025,T+.001))@Matrix.Rotation(.16,4,'Z'); B=[box((0,0,.003),(.33,.215,.005),cv,.002)]
    for s in(-1,1): B.append(sheet(lambda u,v,s=s:V((s*u*.157,(v-.5)*.205,.007+.016*math.sin(min(1,u*2.4)*math.pi/2)*(1-u*.55)+.0008*nz.noise(V((u*9,v*7,s))))),40,20,pg)); B+=[box((s*.083,.080-k*.0135,.0205-.0),(.118*R_.uniform(.6,1),.0011,.0006),ink,0,(0,s*.06,0)) for k in range(12 if s<0 else 5)]
    B.append(rod((.055,-.035,.030),(.135,.035,.026),.0035,mat('pencil',(.30,.20,.05),.5))); 
    for o in B: o.matrix_world=Q@o.matrix_world
    before=set(bpy.data.objects); harbour(light=light); flag()
    for o in set(bpy.data.objects)-before:
        if o.type!='LIGHT' : o.location=o.location+V((0,0,z0)) if o.type!='X' else o.location
    if light: spot((-.95,-.70,1.95),(.0,.15,1.22),70,52,(1,.80,.56),.9,.03); spot((1.0,-.7,2.3),(.0,.2,1.5),9,60,(.5,.66,1),1,.2)
# ============ 4. the Rock from outside ============
def sandh(x,y): return -.10+.55*math.exp(-((y-3)/6.5)**2)+.10*nz.noise(V((x*.4,y*.41,0)))+.03*nz.noise(V((x*1.83,y*2.06,0)))+.008*nz.noise(V((x*8.3,y*8.8,0)))-max(0,y-12)*.07
def cutaway(SC=3.):
    "the Rock cut open like a dolls' house: the sealed room, drawn SC times too big so it reads (3 = 54 m wide), high in the north face. returns (camera point near, room centre)"
    rockout(); bpy.context.view_layer.update(); o=bpy.data.objects['therock']; e=V((.1,-.6,1.02)); MI=o.matrix_world.inverted(); d=(V((118,1850,262))-e).normalized(); ok,p,n,i=o.ray_cast(MI@e,(MI.to_3x3()@d).normalized()); P=o.matrix_world@p; f=V((e.x-P.x,e.y-P.y,0)).normalized(); f=(f+V((-.25,0,0))).normalized(); lat=V((-f.y,f.x,0)); sm=lambda x:max(0,min(1,x))**2*(3-2*max(0,min(1,x))); bm=bmesh.new(); bm.from_mesh(o.data); KL=[]; o.data.materials.append(rockm('bigrock2',(.30,.29,.265),.07,False))
    for v in bm.verts:
        w=o.matrix_world@v.co; e_=w-P
        if e_.length>170: continue
        l,z=e_.dot(lat)/(9.6*SC),e_.z/(4.2*SC); t=1-sm((math.hypot(l,z)-1.0)/1.1)
        if t>0: v.co=MI@(w-f*(e_.dot(f)*t))
    bm.normal_update()
    for k in bm.faces:
        e_=o.matrix_world@k.calc_center_median()-P
        if e_.length<190: k.material_index=2
        if abs(e_.dot(lat))<9.7*SC and abs(e_.z)<2.2*SC and abs(e_.dot(f))<8: KL.append(k)
    bmesh.ops.delete(bm,geom=KL,context='FACES'); bm.to_mesh(o.data); bm.free(); before=set(bpy.data.objects); sh=chamber(False,False,False); bm=bmesh.new(); bm.from_mesh(sh.data); bmesh.ops.delete(bm,geom=[k for k in bm.faces if k.calc_center_median().x>2.05],context='FACES'); bm.to_mesh(sh.data); bm.free(); st=rockm('cutrock',(.31,.285,.24),.35/SC*2,False)
    def g(u,v):
        a=u*6.28319; e_=9-5.*min(1,v*1.5); c,s_=math.cos(a),math.sin(a); k=(abs(c)**e_+abs(s_)**e_)**(-1/e_); y,z=8.8+c*k*(9.0+v**1.4*3.4),1.22+s_*k*(1.26+v**1.4*3.6); q=V((0,y,z)); b=z+.16*y+.5*nz.noise(q*.4); return V((2.55+min(1,v*8)*(.22*nz.cell(V((0,0,b*1.7)))+.12*nz.noise(q*1.5)+.07*nz.noise(q*5))-1.6*max(0,v-.55)**1.5,y,z))
    sheet(g,420,120,st,True,'cutface'); boxes([((0,8.8,-.20),(5.6,18.2,.3))],st,.02); bpy.context.view_layer.update(); z_=math.atan2(f.y,f.x); T=Matrix.Translation(P-f*2.3*SC)@Matrix.Rotation(z_,4,'Z')@Matrix.Scale(SC,4)@Matrix.Translation((0,-8.8,-1.2))
    for q in set(bpy.data.objects)-before:
        q.matrix_world=T@q.matrix_world
        if q.type=='LIGHT': q.data.energy*=SC*SC*5; q.data.shadow_soft_size*=SC
    c=P+V((0,0,0)); return c+f*36*SC+V((0,0,-2*SC)),c
def v_cut(far):
    a,c=cutaway(); spot(a+V((-60,0,90)),c,90000,60,(.62,.78,1),1,2.) if not far else None
    snap(*(('06_cutaway',a,c,40,None,8,6,.6) if not far else ('06_cutaway_far',(.1,-.6,1.02),(1.6,40,8.0),52,None,11,5)))
def rockout(light=True):
    """the Rock seen from low ground to the north-north-west; camera near (0,0,2), rock from y 1500 to 4300, 426 m high.
    Beach and wire in the foreground. Standing: x -2..2, y 3.5..8 on the sand"""
    rk=rockm('bigrock',(.30,.29,.265),.011,False); nb=rockm('scrub',(.045,.050,.034),.03,False); cr=[(0,.93),(260,.965),(700,.88),(1250,.905),(1800,1.0),(2150,.93),(2500,.66),(3000,.40),(3600,.24)]
    def crest(s):
        for (a,x),(b,y) in zip(cr,cr[1:]):
            if s<=b: t=max(0,(s-a)/(b-a)); t=t*t*(3-2*t); return x+(y-x)*t
        return cr[-1][1]
    def lerp(T,v):
        for (a,x),(b,y) in zip(T,T[1:]):
            if v<=b: return x+(y-x)*(v-a)/(b-a)
        return T[-1][1]
    N=[(0,-330),(.12,-150),(.22,-95),(.30,-62),(.75,-18),(.95,30),(1,75)]; E=[(0,560),(.18,400),(.34,250),(.60,165),(.88,70),(1,10)]; Wt=[(0,-900),(.14,-620),(.30,-455),(.48,-330),(.62,-215),(.86,-90),(1,-12)]; So=[(0,3700),(.3,3500),(.6,3150),(1,2700)]
    def f(u,v):
        a=(u-.5)*2; a=math.copysign(abs(a)**1.35,a)*math.pi; c,s=math.sin(a),math.cos(a); e=3.2; k=(abs(c)**e+abs(s)**e)**(-1/e); c*=k; s*=k; n,ea,we,so=lerp(N,v),lerp(E,v),lerp(Wt,v),lerp(So,v); m=(so*.30+n*.70); x=c*(ea if c>0 else -we); y=n+(m-n)*(1-s) if s>0 else m+(so-m)*(-s); z=v*426*crest(max(0,y)); p=V((x,y,z)); q=p/170; d=.48*facet(q,1.,2)+.26*facet(V((q.x*1.6,q.y*1.6,q.z*.8)),.42,4)+.10*facet(q,.16,6)+.42*nz.noise(q*1.3)+.30*(.5-abs(nz.noise(V((q.x*3.1,q.y*3.1,q.z*.55)))))*1.2+.12*nz.noise(V((q.x*9,q.y*9,q.z*2.5)))+.06*nz.noise(q*16); w=58*min(1,.25+v*2.5)*(1-.55*v); out=V((c,-s,0)); return V((x,y,z))+out*d*w+V((0,0,d*20*min(1,v*3)*(1-.3*v)))
    o=sheet(f,820,330,rk,name='therock'); o.data.materials.append(nb)
    for p in o.data.polygons:
        if p.normal.z*(1 if p.normal.z>0 else -1)>.62+.25*nz.noise(p.center/60): p.material_index=1
    T=Matrix.Translation((90,1850,0))@Matrix.Rotation(-.42,4,'Z'); o.matrix_world=T; box((0,3500,-1.0),(16000,7600,1),seam('sea2',2.4,.13),0)
    # low town and harbour wall in blackout
    r=random.Random(8); bd=rockm('town2',(.12,.115,.105),.08,False); I=[]
    for i in range(330): x=r.uniform(-950,330); y=1420+abs(r.gauss(0,1))*150+max(0,-x)*.10; z=max(0,(y-1500)*.18); h=r.uniform(7,17); I.append(((x,y,z+h/2-3),(r.uniform(9,26),r.uniform(9,20),h+6),(0,0,r.uniform(-.3,.3))))
    boxes(I,bd,0); [ball((x,y,z),r.uniform(1.0,1.8),glow('win',(1,.6,.28),16)) for x,y,z in[(r.uniform(-800,260),1400,r.uniform(4,22)) for _ in range(16)]]; ship((-260,1050,0),120,.25); ship((150,1230,0),95,3.0,'cargo')
    # shore: sand, wire, posts
    sd=rockm('sand',(.115,.100,.078),1.2); sheet(lambda u,v:V(((u-.5)*60,-3+v*34,sandh((u-.5)*60,-3+v*34))),340,330,sd); pebbles(rockm('lime'),260,lambda r:(lambda x,y:(x,y,sandh(x,y)-.02))(r.uniform(-4,4),r.uniform(1.5,14)),(.02,.16),4)
    st=metalm('wire',(.10,.095,.09),.75,.5,.7,0,5); pw=plankm('postw',(.11,.080,.055),2,.5); P=[(-2.9,4.9),(-.95,3.7),(1.25,3.35),(3.3,4.4)]
    for k,(x,y) in enumerate(P): boxes([((x,y,.78),(.085,.085,1.75),(.05*(-1)**k,.06*(k-1.5),.3*k))],pw,.006)
    for z in(.62,.98,1.36):
        for (a,b),(c,d) in zip(P,P[1:]):
            n=9; Q=[V((a+(c-a)*i/n,b+(d-b)*i/n-.06,z-.10*math.sin(i/n*math.pi)+.02*math.sin(i*2.1+z*9))) for i in range(n+1)]; tube(Q,(.0036,)*(n+1),st,6,4)
            for i in range(n*3): q=Q[int(i/3)].lerp(Q[int(i/3)+1],(i%3)/3); e=nvec(q*9).normalized()*.026; rod(q-e,q+e,.0022,st,.0006)
    coil=[V((-3.6+7.2*t,4.35-.6*math.sin(t*3.14)+.36*math.cos(t*390),.86+.36*math.sin(t*390))) for t in np.linspace(0,1,1500)]; tube(coil,(.0036,)*1500,st,5,1)
    if light:
        sky((.022,.034,.056),(.004,.007,.015),(.045,.060,.085),1.,1.); sun((-.75,.50,-.42),2.1,(.70,.83,1),1.); sun((.9,.1,-.35),.10,(.6,.75,1),5)
        for a,b,e in(((-330,1560,12),(-1500,2700,2500),.17),((-40,1600,30),(560,3000,2900),.15),((420,1900,60),(-250,3100,2800),.12)): beam(a,b,5,150,e)
        spot((3.4,7.5,3.4),(-.2,4.0,.9),420,70,(.62,.78,1),1,.2)
# ============ 5. small sets: desk, corridor, kitchen ============
def flat(P,z,m,name='flat'):
    bm=bmesh.new(); bm.faces.new([bm.verts.new((x,y,z)) for x,y in P]); return M_(bm,m,name,0,False)
def desk(form=False):
    "naval desk, top z .76, 1.7 x 1.0 m, centre (0,0). Map with the pin at (0,0,.76); form for signing when form=True. Officer stands at y < -.55 facing +y"
    boxes([((0,-.40+.2*k,.74),(1.7,.197,.04)) for k in range(5)],plankm('desktop',(.085,.040,.022),0,.12),.003); Z=.761; a=leather('mapp',(.52,.45,.32),(.6,.52,.40),.92,.5); ld=leather('mapland',(.33,.26,.155),(.42,.35,.24),.95,.5); st=metalm('steel',(.20,.20,.19),.45,.34,.85,1,3); br=metalm('brass',(.34,.24,.10),.3,.3,.9,0,5); f=lambda P:[((x+5.35)*.81*.052,(y-36.14)*.052) for x,y in P]
    if not form:
        sheet(lambda u,v:V(((u-.5)*.80,(v-.5)*.62,Z+.0010+.0016*max(0,1-abs(((u*4)%1)-.5)*2)**3*0)),60,40,a); SP=[(-9.4,38.8),(-9,37),(-8,37),(-7.4,37.2),(-6.4,36.8),(-6,36.2),(-5.6,36),(-5.35,36.15),(-4.4,36.7),(-3,36.75),(-2.2,36.75),(-1.6,37.4),(-.7,37.6),(.2,38.7),(-.3,39.5),(.6,40.6),(1.8,41.2),(1.8,41.8),(-8.8,41.8)]; AF=[(-9.8,31.5),(-8.5,33.3),(-6.8,34),(-5.9,35.75),(-5.3,35.9),(-5.2,35.4),(-3,35.25),(-2,35.1),(0,35.9),(3,36.8),(3.6,36.8),(3.6,30.6),(-9.8,30.6)]
        for P in(SP,AF): flat(f(P),Z+.0022,ld); q=[V((x,y,Z+.0026)) for x,y in f(P)+f(P)[:1]]; tube(q,(.0008,)*len(q),ink,5,1)
        for t,x,y,z in(('SPAIN',-4.2,39.4,.030),('MOROCCO',-5.2,33.2,.024),('ATLANTIC',-8.6,35.3,.013),('MEDITERRANEAN',-1.2,36.25,.0125),('GIBRALTAR',-4.0,36.50 if 0 else 35.80,.0105)): X,Y=f([(x,y)])[0]; text(t,(X,Y,Z+.0032),z,ink)
        boxes([((k*.2-.2,0,Z+.0018),(.0009,.62,.0006)) for k in range(3)]+[((0,k*.2-.1,Z+.0018),(.80,.0009,.0006)) for k in range(2)],mat('fold',(.22,.17,.11),.95),0)
        rod((0,0,Z),(0.002,-.002,Z+.028),.0009,st); lathe([(0,0),(.005,0),(.0042,.004),(.0035,.012),(.0062,.016),(.0062,.019),(0,.020)],mat('pinred',(.60,.004,.010),.25),30,(.002,-.002,Z+.024))
        for k,(x,y) in enumerate(((-.26,-.02),(-.20,.09))): rod((-.31,.13,Z+.012),(x,y,Z+.004),.0035,br,.0006)
        ball((-.31,.13,Z+.012),.008,br); mug((.36,.20,Z),.6); boxes([((.33,-.20,Z+.009),(.085,.115,.018),(0,0,.25))],metalm('cigtin',(.12,.13,.09),.5,.35,.5,0,3),.004); boxes([((.02,.335,Z+.006),(.62,.05,.010),(0,0,-.03))],plankm('ruler',(.26,.17,.08),0,.1),.002)
        spot((-.62,.42,1.62),(0,0,Z),42,50,(1,.80,.55),.8,.03); area((.8,-.5,1.9),(0,0,Z),2.2,.5,(.55,.68,1))
    else:
        box((0,0,Z+.002),(.50,.38,.004),mat('blot',(.05,.085,.065),.95,noise=30),.001); T=Matrix.Rotation(.10,4,'Z'); O=[box((0,.02,Z+.0052),(.215,.30,.0012),a,.0004),box((0,.055,Z+.0062),(.165,.150,.0004),mat('blackout',(.004,.004,.004),.7),0),box((.02,-.080,Z+.0062),(.12,.0010,.0004),ink,0),text('SIGNED',(-.068,-.079,Z+.0062),.009,ink),text('REDRAWN',(.070,-.120,Z+.0062),.0075,ink),text('ADMIRALTY',(0,.150,Z+.0062),.013,ink)]
        for o in O: o.matrix_world=T@o.matrix_world
        rod((.015,-.065,Z+.009),(.085,-.135,Z+.060),.0045,mat('penb',(.012,.012,.014),.2)); rod((.015,-.065,Z+.009),(.0085,-.0585,Z+.0062),.0032,br,.0004); lathe([(0,0),(.028,0),(.030,.006),(.030,.034),(.016,.042),(.016,.052),(0,.052)],mat('inkb',(.010,.012,.022),.06),40,(-.19,.11,Z)); spot((-.45,.40,1.35),(0,-.02,Z),17,46,(1,.80,.55),.8,.025); area((.6,-.4,1.6),(0,0,Z),1.0,.4,(.55,.68,1))
    world((.012,.016,.024),.12)
def corridor():
    "admiralty corridor 2.3 wide, 14 long, 2.9 high along y. One chair at (-.80,5.2) facing +x, lit by one bulb. Standing: x -.5...8, y 1..12"
    pm=plastm('corw',(.26,.265,.235)); lo=plastm('corl',(.075,.105,.095)); W=1.15; [boxes([((s*(W+.05),7,1.45),(.1,14.4,2.9))],pm,0) for s in(-1,1)]; [boxes([((s*(W-.003),7,.62),(.012,14.4,1.24)),((s*(W-.012),7,1.26),(.03,14.4,.05))],lo,.004) for s in(-1,1)]; box((0,7,2.95),(2.5,14.4,.1),pm,0); box((0,14.1,1.45),(2.5,.1,2.9),pm,0); boxes([((-1.1+.157*k,7,-.02),(.153,14.4,.04)) for k in range(15)],plankm('corf',(.105,.062,.036),1,.25,1),.002)
    dw=plankm('doorw',(.085,.045,.026),2,.15); br=metalm('brass',(.34,.24,.10),.3,.3,.9,0,5); D=[(s*(W-.02),y) for s,y in((-1,3.0),(1,4.3),(-1,8.2),(1,8.8),(1,11.6))]
    for x,y in D: boxes([((x,y,1.02),(.05,.88,2.04)),((x,y-.49,1.05),(.09,.09,2.14)),((x,y+.49,1.05),(.09,.09,2.14)),((x,y,2.10),(.09,1.07,.09))]+[((x*.975,y,z),(.03,.62,.62)) for z in(.52,1.38)],dw,.006); ball((x-math.copysign(.075,x),y-.36,1.0),.028,br)
    boxes([((0,14.02,1.02),(.92,.05,2.04)),((-.5,14.02,1.05),(.09,.09,2.14)),((.5,14.02,1.05),(.09,.09,2.14)),((0,14.02,2.10),(1.09,.09,.09))],dw,.006); c=(1.10,5.6,2.12); lathe([(0,0),(.17,0),(.18,.015),(.17,.04),(.155,.03),(0,.03)],dw,60,Matrix.Translation(c)@Matrix.Rotation(-math.pi/2,4,'Y')); lathe([(0,.032),(.153,.032)],mat('dial',(.46,.43,.35),.6),60,Matrix.Translation(c)@Matrix.Rotation(-math.pi/2,4,'Y')); boxes([((c[0]-.036,c[1]+.030,c[2]+.03),(.003,.007,.09),(.75,0,0)),((c[0]-.037,c[1]-.02,c[2]+.055),(.003,.005,.13),(-.35,0,0))]+[((c[0]-.034,c[1]+.13*math.sin(t),c[2]+.13*math.cos(t)),(.002,.006,.018),(-t,0,0)) for t in np.linspace(0,5.76,12)],ink,0)
    boxes([((-.86,5.2,.45),(.40,.42,.03)),((-1.045,5.2,.84),(.022,.38,.14)),((-1.045,5.2,.64),(.018,.38,.05))]+[((-.86+a*.17,5.2+b*.18,.22),(.036,.036,.44)) for a in(-1,1) for b in(-1,1)]+[((-1.045,5.2+b*.18,.66),(.032,.035,.48)) for b in(-1,1)],plankm('chair',(.12,.070,.040),2,.2),.004); boxes([((W-.075,4.3,1.60),(.004,.20,.07))],mat('page',(.44,.39,.29),.9,noise=9),0)
    bulb((-.25,5.0,2.22),2.9,150); bulb((-.25,11.0,2.22),2.9,26); world((.012,.016,.024),.1); fog(.016,(0,7,1.45),(2.2,14,2.8)); spot((.6,.1,2.4),(-.6,5,.8),26,60,(.5,.66,1),1,.25)
def kitchen():
    "post-war kitchen. Table centre (0,0) 1.2 x .8, top z .76. Window at y 1.55 with a brick wall behind it. Wife stands at (.75,.55), he sits at (-.55,-.65) facing the window"
    pm=plastm('kitw',(.30,.30,.24)); boxes([((-1.6,1.6,1.4),(1.8,.12,2.8)),((1.75,1.6,1.4),(1.9,.12,2.8)),((.05,1.6,.5),(1.52,.12,1.0)),((.05,1.6,2.52),(1.52,.12,.62))],pm,.004); box((-2.45,0,1.4),(.1,3.4,2.8),pm,0); box((0,0,-.02),(5.4,5,.04),corkm('kitf',(.10,.085,.065)),0); fr=plankm('winf',(.36,.35,.30),2,.3); boxes([((x,1.57,1.60),(.05,.07,1.20)) for x in(-.68,.05,.78)]+[((.05,1.57,z),(1.5,.07,.05)) for z in(1.02,1.60,2.18)]+[((.05,1.50,1.0),(1.62,.20,.035))],fr,.004)
    P,Q=brick_proto(); q=random.Random(2); [(pinst(q.choice(P),(-1.0+.225*i+.1125*(k%2),2.35,.8+k*.075),(0,0,q.choice((0,math.pi)))),pinst(q.choice(Q),(-1.0+.225*i+.1125*(k%2),2.35,.8+k*.075),(0,0,math.pi))) for k in range(22) for i in range(10)]; [rod((x:=q.uniform(-.65,.75),1.63,z:=q.uniform(1.1,2.15)),(x+.004,1.63,z-q.uniform(.02,.12)),.0022,glassm()) for _ in range(70)]
    table((0,0,0),(1.2,.8,.76)); cl=wool('cosy',(.11,.095,.065),False); en=leather('enam',(.42,.40,.34),(.030,.020,.016),.25,3); mug((-.28,-.12,.76),1.2); mug((.32,.02,.76),-.5); lathe([(0,0),(.055,0),(.085,.04),(.090,.08),(.070,.125),(.030,.140),(.012,.146),(.015,.160),(0,.166)],en,60,(.12,.16,.76)); tube([(.20,.16,.80),(.245,.16,.835),(.27,.16,.885)],(.018,.012,.009),en,18,8); tube([(.04,.16,.87),(-.02,.16,.88),(-.03,.16,.82),(.035,.16,.80)],(.007,)*4,en,12,8); o=lathe([(.094,.012),(.099,.05),(.098,.09),(.076,.132),(.034,.150)],cl,120,(.12,.16,.76),wob=.004)
    rod((-1.2,1.50,1.95),(-1.2,1.40,1.97),.008,metalm('steel',(.20,.20,.19),.45,.34,.85,1,3)); ct=wool('drcoat',(.33,.32,.29),False); sheet(lambda u,v:V((-1.2+(u-.5)*(.10+.42*min(1,v*2.2)),1.44-.05*math.sin(u*math.pi)*(1+.5*math.sin(u*28))-.05*math.sin(u*3.14)*v,1.96-1.05*v)),90,60,ct); boxes([((1.25,1.52,1.75),(.24,.02,.30))],plankm('chair',(.12,.070,.040),2,.2),.004); boxes([((1.25,1.505,1.75),(.19,.006,.25))],mat('page',(.44,.39,.29),.9,noise=9),0); boxes([((1.22,1.501,1.72),(.05,.002,.15)),((1.28,1.501,1.71),(.06,.002,.13))],mat('phk',(.05,.047,.043),.6),.012)
    boxes([((-.55,-.62,.45),(.40,.42,.03)),((-.55,-.82,.84),(.38,.022,.14))]+[((-.55+a*.17,-.62+b*.19,.22),(.036,.036,.44)) for a in(-1,1) for b in(-1,1)]+[((-.55+a*.17,-.82,.66),(.032,.03,.50)) for a in(-1,1)],plankm('chair',(.12,.070,.040),2,.2),.004); bulb((.05,.05,1.98),2.8,52); world((.012,.016,.024),.15); spot((-.9,2.1,3.0),(.2,2.35,1.5),60,80,(.55,.70,1),1,.1); area((.05,1.75,1.65),(0,-.3,.8),9,.9,(.50,.66,1))
def spoon():
    "tin spoon dropped on the cork at (.05,2.0), with plates and cards round it"
    chamber(); st=metalm('spst',(.40,.40,.38),.22,.26,.95,1,8); T=Matrix.Translation((.05,1.45,.006))@Matrix.Rotation(.7,4,'Z'); a=sheet(lambda u,v:V((v*.021*math.cos(u*6.28319),.034*v*math.sin(u*6.28319)+.03,.004+.010*v*v)),48,12,st,True); a.modifiers.new('s','SOLIDIFY').thickness=.0014; b=tube([(0,-.002,.013),(0,-.03,.018),(0,-.09,.012),(0,-.135,.007)],(.0035,.0032,.0042,.0050),st,14,8); a.matrix_world=T; b.matrix_world=T
    for x,y in((-.42,1.95),(.52,2.25)): lathe([(0,.006),(.075,.006),(.105,.020),(.110,.022),(.108,.026),(.074,.010),(0,.010)],leather('enam',(.42,.40,.34),(.030,.020,.016),.25,3),60,(x,y,.002))
    q=random.Random(5); [box((.05+.09*k+q.uniform(-.02,.02),1.85+q.uniform(-.09,.09),.004+.0006*k),(.062,.088,.0005),leather('cardp',(.46,.42,.33),(.5,.46,.38),.7,1),0,(0,0,q.uniform(-.7,.7))) for k in range(5)]; spot((-.8,1.0,1.4),(.05,1.5,0),26,50,(1,.78,.50),.8,.02)
def knock():
    "side wall of the tunnel for the knocking shots: chalk X at (1.12,-3.4,1.42). He stands at (.45,-3.4) facing +x"
    tunnel(light=False,side='out'); k=stencilm('chalk',(.55,.54,.50),.55); bpy.context.view_layer.update(); o=bpy.data.objects['tunnel']; hit=lambda y,z:(lambda t:t[1] if t[0] else V((1.2,y,z)))(o.ray_cast(V((0,y,z)),V((1,0,0))))
    for s_ in(-1,1): P=[hit(-3.4+.13*t*s_,1.42+.15*t)-V((.006,0,0)) for t in np.linspace(-1,1,22)]; tube(P,(.0065,)*22,k,6,2)
    b=pinst(bpy.data.objects['Cube'],hit(-3.02,1.08)-V((.02,0,0)),(0,.1,1.5)); spot((-.55,-4.7,1.75),(1.15,-3.4,1.35),190,48,(1,.90,.74),.8,.015); spot((.2,-1.6,2.1),(1.1,-3.3,1.4),50,60,(.50,.66,1),1,.1); world((.012,.016,.024),.1); fog(.02,(0,-3,1.3),(3,5,3))
VIEWS={
 'desk':(lambda:desk(),('06_desk',(.02,-.20,1.52),(.0,.0,.76),42,None,5,5,.3)),
 'form':(lambda:desk(True),('06_form',(.05,-.36,1.10),(.005,-.02,.765),44,.46,4,5,.3)),
 'corridor':(corridor,('06_corridor',(.25,.35,1.40),(-.18,7,1.12),30,4.8,5,6,.4)),
 'kitchen':(kitchen,('06_kitchen',(-.15,-2.35,1.50),(.05,.6,1.18),30,2.4,4,6,.4)),
 'spoon':(spoon,('06_spoon',(.02,1.13,.13),(.06,1.70,.05),30,.33,5,6,.5)),
 'belt':(lambda:chamber(),('06_belt',(1.02,5.55,.62),(1.62,5.95,.47),50,.68,3.5,6,.8)),
 'calendar':(lambda:chamber(),('06_calendar',(1.92,2.18,1.55),(2.70,2.35,1.50),40,.8,4,6,.8)),
 'knock':(knock,('06_knock',(-.62,-3.95,1.45),(1.15,-3.35,1.36),30,1.8,4,6,.3)),
 'tunnel':(lambda:tunnel(),('06_tunnel',(.30,3.75,1.22),(-.02,0,1.36),30,3.7,3.5,6,.3)),
 'tunnel_half':(lambda:tunnel(upto=1.12),('06_tunnel_half',(.30,3.75,1.22),(-.02,0,1.36),30,3.7,3.5,6)),
 'tunnel_out':(lambda:tunnel(side='out'),('06_tunnel_out',(.16,-4.55,1.30),(.0,0,1.20),30,4.4,4,6,.5)),
 'tunnel_plate':(lambda:tunnel(side='out',plate=True),('06_tunnel_plate',(.10,-3.35,1.42),(-.04,0,1.12),32,3.1,4,6)),
 'chamber':(lambda:chamber(),('06_chamber',(-.15,.35,1.42),(.10,7,1.00),23,5.0,5,6,.35)),
 'chamber_ruin':(lambda:chamber(ruin=True),('06_chamber_ruin',(-.25,1.75,1.30),(.20,5.3,.55),28,3.2,5,6)),
 'chamber_bike':(lambda:chamber(),('06_chamber_bike',(-.35,4.45,1.15),(1.66,6.35,.62),30,2.75,3.5,6,.5)),
 'chamber_radio':(lambda:chamber(),('06_chamber_radio',(1.04,2.72,1.28),(2.32,3.45,.86),36,1.45,3,6)),
 'chamber_mugs':(lambda:chamber(),('06_chamber_mugs',(-1.78,.78,1.50),(-2.60,1.58,1.37),38,1.10,3,6)),
 'chamber_bag':(lambda:chamber(),('06_chamber_bag',(-.95,-.02,.70),(-1.90,1.22,.22),34,1.45,3.5,6,.7)),
 'chamber_food':(lambda:chamber(),('06_chamber_food',(1.35,7.3,1.42),(2.02,15.8,1.02),27,2.6,5,6)),
 'slit':(lambda:slit(),('06_slit',(.02,-.62,1.63),(0,.40,1.455),33,1.0,9,6,.9)),
 'harbour':(lambda:slit(),('06_harbour',(.0,.655,1.522),(0,2,1.44),40,900,22,6)),
 'rock':(lambda:rockout(),('06_rock',(.1,-.6,1.02),(1.6,40,8.0),52,60,11,5)),
}
if __name__=='__main__' and VIEW in VIEWS:
    f,a=VIEWS[VIEW]; W_=f(); snap(*a)
if __name__=='__main__' and VIEW in('cutaway','cutaway_far'): v_cut(VIEW=='cutaway_far')
