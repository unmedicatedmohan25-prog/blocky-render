import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','slides')]
from worn import *
from mathutils import Euler
# Empty sets for video 9, plus the shared prop kit that v20_sets.py also uses. Metres, z up, cameras look toward +y unless a set says otherwise.
# Every set is a function that builds geometry and lights and never renders. V9 maps set -> (builder, camera views). SC=set renders all its views, SC=set.view one view.
# STANDING SPACE is written in each docstring. Typed pages carry neutral filler words; pass your own lines with words= when animating (they stay out of the public repo).
RND=random.Random(7); U=RND.uniform; V3=Vector; R_=math.radians; HP=math.pi/2
WARM=(1,.80,.56); COOL=(.50,.66,1.); RED=(1,.012,.010)
# ---------- shared materials and geometry (same helpers as the other set files, kept local so this file stands alone) ----------
def aged(name,c,dirt=None,r=(.35,.8),metal=0,sc=1,isl=0,streak=0,chip=None,bump=.3,grain=None,**k):
    "general worn surface: blotches, fine grime, optional wood grain, vertical streaks, chips, per-piece tint"
    if name in bpy.data.materials: return bpy.data.materials[name]
    dirt=dirt or tuple(x*.35 for x in c); M,L,b=base(name,c,.6,Metallic=metal,**k); O=N_(M,'ShaderNodeTexCoord').outputs['Object']; inf=N_(M,'ShaderNodeObjectInfo').outputs['Random']; g=N_(M,'ShaderNodeNewGeometry')
    ad=N_(M,'ShaderNodeVectorMath',operation='ADD'); cb=N_(M,'ShaderNodeCombineXYZ'); mu=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(inf,mu.inputs[0]); mu.inputs[1].default_value=17; m2=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(g.outputs['Random Per Island'],m2.inputs[0]); m2.inputs[1].default_value=9 if isl else 0; L.new(m2.outputs[0],mu.inputs[2]); [L.new(mu.outputs[0],cb.inputs[i]) for i in range(3)]; L.new(O,ad.inputs[0]); L.new(cb.outputs[0],ad.inputs[1]); P=ad.outputs[0]
    n=N_(M,'ShaderNodeTexNoise',Scale=3.2*sc,Detail=10,Roughness=.68); f=N_(M,'ShaderNodeTexNoise',Scale=48*sc,Detail=6); L.new(P,n.inputs['Vector']); L.new(P,f.inputs['Vector']); h=f
    a=ramp(M,.40,.68,(0,0,0),(.85,.85,.85)); L.new(n.outputs['Fac'],a.inputs[0]); col=mix(M,a.outputs[0],c,dirt)
    if grain:
        mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=grain; L.new(P,mp.inputs[0]); w=N_(M,'ShaderNodeTexNoise',Scale=2.4,Detail=10,Roughness=.72,Distortion=.5); L.new(mp.outputs[0],w.inputs['Vector']); q=ramp(M,.36,.62,(.22,.22,.22),(1.3,1.3,1.3)); L.new(w.outputs['Fac'],q.inputs[0]); col=mix(M,1.,col,q.outputs[0],'MULTIPLY'); h=w
    if streak:
        mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5,5,.28); L.new(P,mp.inputs[0]); s=N_(M,'ShaderNodeTexNoise',Scale=1.6,Detail=8); L.new(mp.outputs[0],s.inputs['Vector']); q=ramp(M,.50,.70,(0,0,0),(streak,)*3); L.new(s.outputs['Fac'],q.inputs[0]); col=mix(M,q.outputs[0],col,tuple(x*.8 for x in dirt))
    if isl: q=ramp(M,0,1,(1-isl,)*3,(1+isl,)*3); L.new(g.outputs['Random Per Island'],q.inputs[0]); col=mix(M,1.,col,q.outputs[0],'MULTIPLY')
    q=ramp(M,.52,.60,(0,0,0),(.6,.6,.6)); L.new(g.outputs['Pointiness'],q.inputs[0]); col=mix(M,q.outputs[0],col,tuple(min(1,x*2+.03) for x in c))
    u=N_(M,'ShaderNodeBump',Strength=bump,Distance=.003); L.new(h.outputs['Fac'],u.inputs['Height'])
    if chip:
        t=N_(M,'ShaderNodeTexNoise',Scale=2.6*sc,Detail=13,Roughness=.74); L.new(P,t.inputs['Vector']); q=ramp(M,.615,.627,(0,0,0),(1,1,1)); L.new(t.outputs['Fac'],q.inputs[0]); col=mix(M,q.outputs[0],col,chip); u2=N_(M,'ShaderNodeBump',Strength=.7,Distance=.004,invert=True); L.new(q.outputs[0],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); u=u2
    L.new(col,b.inputs['Base Color']); L.new(u.outputs[0],b.inputs['Normal']); q=ramp(M,.36,.66,(r[0],)*3,(r[1],)*3); L.new(n.outputs['Fac'],q.inputs[0]); L.new(q.outputs[0],b.inputs['Roughness']); return M
def glass(name='glass',c=(.96,.98,.97),r=.0,ior=1.45,shadow=.85,em=0):
    if name in bpy.data.materials: return bpy.data.materials[name]
    M=bpy.data.materials.new(name); M.use_nodes=True; t=M.node_tree; t.nodes.clear(); L=t.links; o=N_(M,'ShaderNodeOutputMaterial'); g=N_(M,'ShaderNodeBsdfGlass',Roughness=r,IOR=ior); g.inputs['Color'].default_value=(*c,1); tr=N_(M,'ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(*[x*shadow for x in c],1); m=N_(M,'ShaderNodeMixShader'); L.new(N_(M,'ShaderNodeLightPath').outputs['Is Shadow Ray'],m.inputs[0]); L.new(g.outputs[0],m.inputs[1]); L.new(tr.outputs[0],m.inputs[2]); q=m.outputs[0]
    if em: e=N_(M,'ShaderNodeEmission',Strength=em); e.inputs[0].default_value=(*c,1); a=N_(M,'ShaderNodeAddShader'); L.new(q,a.inputs[0]); L.new(e.outputs[0],a.inputs[1]); q=a.outputs[0]
    L.new(q,o.inputs[0]); return M
def glow(name,c,e):
    if name in bpy.data.materials: return bpy.data.materials[name]
    return mat(name,c,.6,e=e)
def shade_m(name,c,e=0):
    if name in bpy.data.materials: return bpy.data.materials[name]
    M,L,b=base(name,c,.9); o=[n for n in M.node_tree.nodes if n.type=='OUTPUT_MATERIAL'][0]; t=N_(M,'ShaderNodeBsdfTranslucent'); t.inputs[0].default_value=(*c,1); m=N_(M,'ShaderNodeMixShader'); m.inputs[0].default_value=.55; L.new(b.outputs[0],m.inputs[1]); L.new(t.outputs[0],m.inputs[2]); L.new(m.outputs[0],o.inputs[0]); n=N_(M,'ShaderNodeTexNoise',Scale=14,Detail=8); L.new(N_(M,'ShaderNodeTexCoord').outputs['Object'],n.inputs['Vector']); q=mix(M,n.outputs['Fac'],tuple(x*.55 for x in c),c); L.new(q,b.inputs['Base Color']); L.new(q,t.inputs[0])
    if e: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
    return M
def image(name,A):
    h,w=A.shape[:2]; I=bpy.data.images.new(name,w,h,float_buffer=False); B=np.ones((h,w,4),np.float32); B[...,:3]=A if A.ndim==3 else A[...,None]; I.colorspace_settings.name='Non-Color'; I.pixels.foreach_set(B.ravel()); I.pack(); return I
def mesh(vs,fs,m,name='mesh',sharp=40,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs],[],fs); me.update(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m)
    if sharp: me.shade_smooth(); me.set_sharp_from_angle(angle=R_(sharp))
    if uv:
        l=me.uv_layers.new(name='UVMap')
        for i,lp in enumerate(me.loops): l.data[i].uv=uv[lp.vertex_index]
    return o
def boxes(L,m,bev=.003,name='boxes'):
    "many boxes in one mesh: (x,y,z,sx,sy,sz[,(rx,ry,rz)])"
    vs=[];fs=[]
    for b in L:
        x,y,z,a,c,h=b[:6]; q=Euler(b[6]).to_matrix() if len(b)>6 else None; k=len(vs)
        for i in(-.5,.5):
            for j in(-.5,.5):
                for w in(-.5,.5): p=V3((i*a,j*c,w*h)); vs.append((q@p if q else p)+V3((x,y,z)))
        fs+=[(k,k+1,k+3,k+2),(k+4,k+6,k+7,k+5),(k,k+4,k+5,k+1),(k+2,k+3,k+7,k+6),(k,k+2,k+6,k+4),(k+1,k+5,k+7,k+3)]
    o=mesh(vs,fs,m,name,0)
    if bev: d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=1; d.limit_method='ANGLE'
    return o
def lathe(P,m,loc=(0,0,0),n=40,sub=1,squash=1,name='lathe'):
    if sub>1: P=[(max(0,q[0]),q[2]) for q in spl([(r,0,z) for r,z in P],sub)]
    vs=[];fs=[]
    for r,z in P: vs+=[(r*math.cos(a),r*squash*math.sin(a),z) for a in[j/n*2*math.pi for j in range(n)]]
    for i in range(len(P)-1): fs+=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for j in range(n)]
    bm=bmesh.new(); me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m); me.shade_smooth(); me.set_sharp_from_angle(angle=R_(50)); o.location=loc; return o
def grp(O,loc=(0,0,0),rot=(0,0,0),name='grp',sc=1):
    e=bpy.data.objects.new(name,None); S.collection.objects.link(e); e.location=loc; e.rotation_euler=rot; e.scale=(sc,)*3; e.empty_display_size=.05
    for o in O:
        if o and not o.parent: o.parent=e
    return e
def made(f,*a,**k):
    "run a builder and return every new object it made"
    B=set(bpy.data.objects); f(*a,**k); return [o for o in bpy.data.objects if o not in B]
def copyset(O,loc,rot=(0,0,0)):
    N=[]
    for o in O: q=o.copy(); q.parent=None; S.collection.objects.link(q); N.append(q)
    return grp(N,loc,rot)
def grid(nu,nv,f,m,name,uv=None,key=None,kf=None,solid=0,sharp=0):
    vs=[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]; fs=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
    o=mesh(vs,fs,m,name,sharp,[uv(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)] if uv else None); o.data.shade_smooth()
    if key:
        o.shape_key_add(name='Basis'); k=o.shape_key_add(name=key); k.value=0
        for j in range(nv+1):
            for i in range(nu+1): k.data[j*(nu+1)+i].co=kf(i/nu,j/nv)
    if solid: d=o.modifiers.new('s','SOLIDIFY'); d.thickness=solid
    return o
def drape(w,h,m,folds=7,amp=.045,tie=0,name='drape',seed=0,fl=.5):
    "hanging cloth in local x,z, +y is into the room. shape key 'float' lifts it"
    def f(a,b,q=0):
        z=b*h; t=1-b; x=(a-.5)*w; pin=1-tie*math.exp(-((z-h*.42)/.30)**2)-tie*.55*max(0,.42-b); x=x*pin-(w*.5*(1-pin)); ph=a*folds*6.283; y=amp*(.55+.45*t)*(math.sin(ph)+.32*math.sin(ph*2.3+seed+z*.8)+.5*nz.noise(V3((a*6+seed,z*1.3,2))))
        x+=.012*math.cos(ph)*t; z+=.015*math.sin(ph)*t*t
        if q: y+=fl*t**1.35*(.75+.35*math.sin(a*5+z*2.2))+.05*math.sin(z*7+a*4)*t; z+=.22*t*t*fl*2*.5; x+=.05*math.sin(z*4)*t
        return (x,y,z)
    return grid(folds*16,60,f,m,name,key='float',kf=lambda a,b:f(a,b,1))
def cush(l,s,m,bev=.42,rot=(0,0,0),lump=.012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=l,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); d=o.modifiers.new('b','BEVEL'); d.width=min(s)*bev; d.segments=5; d=o.modifiers.new('s','SUBSURF'); d.levels=d.render_levels=2; d.subdivision_type='SIMPLE'; t=bpy.data.textures.new('c','CLOUDS'); t.noise_scale=.16; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=lump; d.texture_coords='GLOBAL'; return fin(o,m,True)
def frame(cx,cz,w,h,P,m,y=0,bead=0,name='frame'):
    "mitred frame in the xz plane facing -y. P = [(outward,forward)]"
    vs=[];n=len(P)
    for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1)): vs+=[(cx+sx*(w/2+a),y-d,cz+sz*(h/2+a)) for a,d in P]
    fs=[(k*n+i,k*n+i+1,((k+1)%4)*n+i+1,((k+1)%4)*n+i) for k in range(4) for i in range(n-1)]; o=mesh(vs,fs,m,name,30); d=o.modifiers.new('w','BEVEL'); d.width=.0015; d.segments=2; L=[o]
    if bead:
        a,d=bead; b0=ball((0,0,-80),.0062,m); W,H_=w/2+a,h/2+a; q=.0165
        for i in range(int(2*W/q)): [L.append(_cp(b0,(cx-W+i*q,y-d,cz+s*H_))) for s in(-1,1)]
        for i in range(int(2*H_/q)): [L.append(_cp(b0,(cx+s*W,y-d,cz-H_+i*q))) for s in(-1,1)]
    return L
def _cp(o,l,r=None,s=None):
    q=o.copy(); q.location=l; S.collection.objects.link(q)
    if r is not None: q.rotation_euler=r
    if s is not None: q.scale=(s,)*3 if isinstance(s,(int,float)) else s
    return q
def planks(x0,x1,y0,y1,z,m,w=.105,along='y'):
    L=[]; A=(x0,x1) if along=='y' else (y0,y1); B=(y0,y1) if along=='y' else (x0,x1); a=A[0]
    while a<A[1]:
        b=B[0]-U(0,1.6)
        while b<B[1]:
            l=U(1.3,2.6); c0,c1=max(b,B[0]),min(b+l,B[1]); b+=l
            if c1-c0<.02: continue
            c=(a+w/2,(c0+c1)/2) if along=='y' else ((c0+c1)/2,a+w/2); L.append((*c,z-.01+U(-.0012,.0012),*((w-.003,c1-c0-.003) if along=='y' else (c1-c0-.003,w-.003)),.02,(U(-.004,.004),U(-.004,.004),0)))
        a+=w
    return boxes(L,m,.002,'planks')
def dust(n,lo,hi,e=.5):
    m=glow('dustm',(.8,.72,.6),e); b=ball((0,0,-70),1,m)
    for i in range(n): _cp(b,[U(lo[k],hi[k]) for k in range(3)],s=U(.0006,.0015))
def brass(): return aged('brass',(.42,.27,.09),(.060,.040,.018),(.22,.55),1,2)
def chrome(): return aged('chromeA',(.55,.55,.55),(.14,.12,.10),(.08,.35),1,3)
def dkwood(): return aged('dkwood',(.062,.030,.016),(.018,.010,.006),(.22,.55),0,1.2,grain=(3,3,38))
def hwood(): return aged('hwood',(.070,.035,.018),(.018,.010,.006),(.20,.50),0,1.2,grain=(3,38,38))
def boards(): return aged('boards',(.105,.060,.032),(.030,.018,.010),(.24,.62),0,1,isl=.38,grain=(34,2.2,34),bump=.35)
def trim(): return aged('trim',(.24,.215,.17),(.075,.055,.036),(.35,.7),0,1.4,streak=.5,chip=(.10,.075,.05))
def paperm(): return aged('oldpaper',(.52,.45,.32),(.30,.22,.12),(.8,.95),0,4)
def tin(): return aged('tin',(.20,.21,.20),(.055,.045,.035),(.28,.6),.85,3)
def ashtray():
    O=[lathe([(0,.006),(.040,.006),(.050,.012),(.057,.026),(.062,.026),(.064,.022),(.058,0),(0,0)],glass('amber',(.52,.34,.14)),n=40)]; w=mat('cig',(.62,.58,.50),.9); t=mat('cork',(.34,.18,.07),.9); a_=aged('ash',(.16,.155,.15),r=(.9,1),sc=8)
    for i in range(4): a=i*1.9; p=V3((math.cos(a)*.022,math.sin(a)*.022,.013+.003*i)); d=V3((math.cos(a+2),math.sin(a+2),.12)); O+=[rod(p-d*.012,p+d*.010,.0038,w),rod(p+d*.010,p+d*.022,.0039,t),ball(p-d*.013,.0042,a_)]
    O.append(cush((0,0,.010),(.055,.05,.010),a_,.4,lump=.006)); return grp(O,name='ashtray')
def hat(c=(.055,.048,.042)):
    "felt fedora, pinched crown"
    m=wool('felt%d'%int(c[0]*999),c,mud=False); o=lathe([(.160,.004),(.162,.010),(.150,.004),(.125,-.004),(.100,.001),(.097,.012),(.094,.06),(.085,.102),(.060,.118),(.02,.108),(0,.102)],m,n=64,sub=5,squash=1.22,name='hat')
    for v in o.data.vertices:
        x,y,z=v.co
        if z>.05: k=(z-.05)/.07; v.co.x*=1-.20*k*max(0,-y/.12 if y<0 else 0); v.co.z-=.018*k*math.exp(-(x/.022)**2)
        else: v.co.z+=.010*(abs(x)/.16)**3-.014*max(0,-y/.19)**2
    b=lathe([(.0985,.004),(.0990,.006),(.0975,.030),(.0965,.031)],mat('band',(.012,.011,.012),.55),n=64,squash=1.22); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.003; return grp([o,b],name='hat')
def pencil():
    return grp([lathe([(0,0),(.0036,0),(.0036,.145),(.001,.162),(0,.163)],aged('yel',(.30,.19,.035),sc=9),n=6)],rot=(0,math.pi/2,0),name='pencil')
def recorder(on=True):
    "1950s reel tape machine"
    C=leather('tolex',(.040,.043,.042),(.15,.13,.10),.6,.6); T=tin(); K=mat('bake',(.012,.011,.011),.25); O=[box((0,0,.115),(.44,.34,.23),C,.012),box((0,-.004,.2315),(.415,.315,.005),T,.002),box((0,-.172,.12),(.40,.006,.15),T,.002)]
    for s in(-1,1):
        c=(s*.103,.045,.236); O+=[lathe([(0,0),(.012,0),(.012,.014),(0,.015)],K,c),lathe([(.030,.002),(.071,.002),(.071,.009),(.030,.009)],aged('tape',(.045,.022,.012),r=(.2,.35),sc=9),c),box((c[0],c[1],.248),(.022,.004,.003),T,0)]
        for z in(.0,.0095): O+=[lathe([(.080,z),(.089,z),(.089,z+.0015),(.080,z+.0015),(.080,z)],T,c),lathe([(.010,z),(.031,z),(.031,z+.0015),(.010,z+.0015)],T,c)]+[box((c[0]+math.cos(a)*.056,c[1]+math.sin(a)*.056,c[2]+z+.0008),(.058,.017,.0015),T,.0004,(0,0,a)) for a in(.3+s,.3+s+2.094,.3+s+4.189)]
    O+=[box((0,-.085,.246),(.10,.045,.028),K,.005)]+[lathe([(0,0),(.018,0),(.016,.016),(0,.017)],K,(x,-.175,.12)) for x in()]
    for x in(-.14,-.07,.07,.14): q=lathe([(0,0),(.018,0),(.015,.018),(0,.019)],K,(x,-.175,.085),n=20); q.rotation_euler=(math.pi/2,0,0); O.append(q)
    O+=[box((0,-.176,.15),(.09,.004,.045),glow('vu',(.75,.60,.34),.5),.001),box((.012,-.179,.150),(.0015,.002,.034),K,0,(0,.5,0))]
    if on: O.append(ball((.155,-.178,.155),.0075,glow('pilot',(1,.01,.008),14)))
    return grp(O,name='recorder')
def door(w=.84,h=2.05,m=None,num=None,name='door'):
    "local: hinge at x=0, leaf to +x, front face -y"
    m=m or dkwood(); B=brass(); L=[(w/2,0,h/2,w,.036,h)]; O=[boxes(L,m,.003)]; F=[]
    for z,hh in((.50,.62),(1.42,.92)):
        for x in(w*.29,w*.71):
            fw=w*.30; F+=[(x,-.021,z+s*hh/2,fw+.03,.012,.026) for s in(-1,1)]+[(x+s*fw/2,-.021,z,.026,.012,hh) for s in(-1,1)]+[(x,-.021,z,fw-.075,.010,hh-.075)]
    O+=[boxes(F,m,.005)]; k=lathe([(0,.058),(.018,.056),(.026,.044),(.024,.030),(.010,.022),(.009,.006),(.024,.004),(.025,0)],B,(w-.065,-.018,.98),n=32,sub=3); k.rotation_euler=(math.pi/2,0,0); O+=[k,box((w-.065,-.0195,.90),(.036,.004,.13),B,.002),ball((w-.065,-.0215,.875),.0045,black,(1,.3,1.8))]
    if num:
        t=text(num,(w/2,-.030,1.66),.105,B,(math.pi/2,0,0),'timesbd.ttf'); t.data.extrude=.003; q=lathe([(0,.006),(.007,.006),(.011,.004),(.012,0)],B,(w/2,-.018,1.53),n=24); q.rotation_euler=(math.pi/2,0,0); O+=[t,q,ball((w/2,-.0225,1.53),.005,glass(),(1,.5,1))]
    return grp(O,name=name)
def _sash(w,h,lit=None,cur=None,T=None):
    "window unit in local xz, faces -y, centred on x, sill at z=0"
    boxes([(s*(w/2+.045),-.05,h/2,.09,.12,h+.10) for s in(-1,1)]+[(0,-.06,h+.07,w+.26,.15,.12),(0,-.075,-.04,w+.24,.20,.07),(0,-.02,h/2,w,.05,.045)]+[(s*(w/2-.02),-.02,h/2,.04,.05,h) for s in(-1,1)]+[(0,-.02,.025,w,.05,.05),(0,-.02,h-.025,w,.05,.05)],T,.006,'sash')
    box((0,-.006,h/2),(w,.004,h),glass('wpane',(.75,.8,.8),.03),0)
    if lit: box((0,.45,h/2),(w*1.5,.01,h*1.2),lit,0)
    else: box((0,.012,h/2),(w,.004,h),mat('void',(.006,.007,.009),.5) if 'void' not in bpy.data.materials else bpy.data.materials['void'],0)
    if cur:
        for s in(-1,1): d=drape(w*.34,h,cur,5,.022,.12,'wdrape',s+2); d.location=(s*w*.34,.07,0); d.scale=(-s,1,1)
def _carbody():
    M,L,b=base('carpaint',(.020,.030,.032),.16,Coat_Weight=1,Coat_Roughness=.04,Metallic=.25); P=N_(M,'ShaderNodeTexCoord').outputs['Object']; n=N_(M,'ShaderNodeTexNoise',Scale=3,Detail=9); L.new(P,n.inputs['Vector']); k=ramp(M,.4,.7,(.08,)*3,(.38,)*3); L.new(n.outputs['Fac'],k.inputs[0]); L.new(k.outputs[0],b.inputs['Roughness']); L.new(mix(M,n.outputs['Fac'],(.026,.040,.042),(.012,.016,.017)),b.inputs['Base Color']); v=N_(M,'ShaderNodeTexVoronoi',Scale=70); L.new(P,v.inputs['Vector']); k=ramp(M,.18,.30,(1,1,1),(0,0,0)); L.new(v.outputs['Distance'],k.inputs[0]); u=N_(M,'ShaderNodeBump',Strength=.35,Distance=.0025); L.new(k.outputs[0],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Coat Normal']); return M
def car(loc,rz=0,pitch=0):
    "late 1940s sedan, tail towards -y, about 4.9 m"
    C=_carbody(); K=chrome(); k0=black; Q=[cush((0,0,.66),(1.62,4.5,.62),k0,.48,lump=0),cush((0,1.35,.86),(1.18,1.9,.42),k0,.48,lump=0),cush((0,-1.55,.84),(1.30,1.5,.44),k0,.48,lump=0),cush((0,-.05,1.20),(1.26,1.55,.62),k0,.48,lump=0),ball((0,-.18,1.02),1,k0,(.74,1.52,.55))]
    for s in(-1,1): Q+=[ball((s*.70,1.45,.68),1,k0,(.24,.92,.34)),ball((s*.70,-1.14,.66),1,k0,(.24,1.00,.36)),cush((s*.72,0,.62),(.30,3.4,.44),k0,.48,lump=0)]
    o=fuse(Q,C,.028,10,'carbody')
    for y in(1.42,-1.36):
        for s in(-1,1): c=rod((s*.60,y,.33),(s*1.10,y,.33),.385,k0); d=o.modifiers.new('w','BOOLEAN'); d.object=c; d.solver='EXACT'; c.hide_render=True; c.hide_viewport=True; c.parent=o
    O=[o]; tm=aged('tyre',(.016,.016,.016),(.03,.028,.025),(.55,.85),0,3); ww=aged('white',(.34,.32,.28),(.14,.11,.08),(.5,.8),0,3)
    for y in(1.42,-1.36):
        for s in(-1,1): t=lathe([(.19,-.08),(.30,-.092),(.335,-.07),(.342,0),(.335,.07),(.30,.092),(.19,.08)],tm,(s*.735,y,.342),n=56); t.rotation_euler=(0,math.pi/2,0); w=lathe([(.215,.0),(.285,.0),(.285,.004),(.215,.004)],ww,(s*(.735+.0915),y,.342),n=56); w.rotation_euler=(0,s*math.pi/2,0); hb=lathe([(0,.05),(.05,.045),(.09,.022),(.16,.018),(.20,0)],K,(s*(.735+.075),y,.342),n=40,sub=3); hb.rotation_euler=(0,s*math.pi/2,0); O+=[t,w,hb]
    def on(x0,y0,z0,d):
        dg=bpy.context.evaluated_depsgraph_get(); h,p,n_,_=o.evaluated_get(dg).ray_cast(V3((x0,y0,z0)),V3(d)); return (p,n_) if h else (None,None)
    bpy.context.view_layer.update(); GM=mat('carglass',(.006,.008,.010),.05); GM.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=1
    def patch(P2,dirn,m=GM,off=.004,nu=26,nv=14,rim=True):
        "lay a pane on the body by projecting a 2d quad"
        def f(u,v):
            a=V3(P2[0]).lerp(V3(P2[1]),u); b=V3(P2[3]).lerp(V3(P2[2]),u); r=.10; q=a.lerp(b,v); p,n_=on(*q,dirn); return tuple(p+n_*off) if p else tuple(q)
        g=grid(nu,nv,f,m,'pane'); O.append(g)
        if rim: vs=[V3(f(u,0)) for u in np.linspace(0,1,13)]+[V3(f(1,v)) for v in np.linspace(0,1,8)[1:]]+[V3(f(u,1)) for u in np.linspace(1,0,13)[1:]]+[V3(f(0,v)) for v in np.linspace(1,0,8)[1:]]; O.append(tube(vs,(.009,)*len(vs),K,8,2))
    patch([(-.36,-3,1.20),(.36,-3,1.20),(.29,-3,1.42),(-.29,-3,1.42)],(0,1,0))
    for s in(-1,1): patch([(s*2,-.95,1.14),(s*2,-.05,1.14),(s*2,-.05,1.42),(s*2,-.70,1.42)],(-s,0,0)); patch([(s*2,.02,1.14),(s*2,.85,1.14),(s*2,.62,1.42),(s*2,.02,1.42)],(-s,0,0))
    for s in(-1,1):
        L=[]; 
        for y in np.linspace(-1.9,1.9,18): p,n_=on(s*2,y,.80,(-s,0,0)); p and L.append(p+n_*.004)
        O.append(tube(L,(.010,)*len(L),K,8,3)); p,n_=on(s*.70,-4,.74,(0,1,0)); q=lathe([(0,.030),(.03,.026),(.048,.010),(.052,0)],glass('tail',(.16,.05,.02),.05),tuple(p),n=28,sub=3); q.rotation_euler=(math.pi/2,0,0); r=lathe([(.050,.012),(.060,.006),(.062,-.01)],K,tuple(p),n=28); r.rotation_euler=(math.pi/2,0,0); O+=[q,r]
        p,n_=on(s*2,-.10,.93,(-s,0,0)); O.append(tube([p+V3((0,-.06,0)),p+V3((s*.030,-.03,0)),p+V3((s*.030,.05,0)),p+V3((0,.07,0))],(.007,)*4,K,8,5))
    O+=[tube([(-.86,-2.12,.46),(-.80,-2.36,.46),(0,-2.44,.46),(.80,-2.36,.46),(.86,-2.12,.46)],(.050,.060,.060,.060,.050),K,20,8),tube([(-.12,-2.34,.78),(0,-2.36,.80),(.12,-2.34,.78)],(.012,)*3,K,10)]+[box((s*.34,-2.46,.48),(.06,.06,.17),K,.02) for s in(-1,1)]
    pp,_=on(0,-4,.64,(0,1,0)); O.append(box((0,(pp.y if pp else -2.2)-.02,.64),(.30,.012,.14),aged('plate',(.02,.022,.022),sc=5,r=(.4,.7)),.003))
    return grp(O,loc,(pitch,0,rz),'car')
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def hsh(i,j,k,s): n=(i*374761393+j*668265263+k*1274126177+s*69069)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
def vn(x,y,z=0,s=0):
    "value noise 0..1"
    x,y,z=np.broadcast_arrays(np.asarray(x,float),np.asarray(y,float),np.asarray(z,float)); i,j,k=[np.floor(q).astype(np.int64) for q in(x,y,z)]; f=[(q-p) for q,p in((x,i),(y,j),(z,k))]; u,v,w=[t*t*(3-2*t) for t in f]; r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+hsh(i+a,j+b,k+c,s)*(u if a else 1-u)*(v if b else 1-v)*(w if c else 1-w)
    return r
def fbm(x,y,z=0,o=4,s=0): return sum(vn(np.asarray(x)*2**i,np.asarray(y)*2**i,np.asarray(z)*2**i,s+i*17)*.5**(i+1) for i in range(o))/(1-.5**o)
def npm(name,V,F,m,at=None,sm=True):
    "mesh from arrays; at = {name: per vertex float}"
    V=np.asarray(V,np.float32); F=np.asarray(F,np.int32); k=F.shape[1]; me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype=np.int32)); me.update(calc_edges=True)
    if sm: me.shade_smooth()
    for a,v in(at or {}).items(): me.attributes.new(a,'FLOAT','POINT').data.foreach_set('value',np.asarray(v,np.float32).ravel())
    if m: me.materials.append(m)
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); return o
def many(name,V,F,P,R,sc,m,at=None,sm=True):
    "merge n copies of base V,F at P with rotations R (n,3,3) and scale sc (n,) or (n,3); tone = random per copy"
    n=len(P); P=np.asarray(P,float); sc=np.asarray(sc,float).reshape(n,1,-1); W=np.einsum('nij,nkj->nki',R,V[None]*sc)+P[:,None]; G=(F[None]+(np.arange(n)*len(V))[:,None,None]).reshape(-1,F.shape[1]); T=np.repeat(rng.random(n),len(V)); d={'tone':T}; d.update({k:np.tile(v,n) for k,v in(at or {}).items()}); return npm(name,W.reshape(-1,3),G,m,d,sm)
def rotz(a): a=np.asarray(a); c,s,o,l=np.cos(a),np.sin(a),0*a,0*a+1; return np.stack([np.stack([c,-s,o],-1),np.stack([s,c,o],-1),np.stack([o,o,l],-1)],-2)
def rotx(a): a=np.asarray(a); c,s,o,l=np.cos(a),np.sin(a),0*a,0*a+1; return np.stack([np.stack([l,o,o],-1),np.stack([o,c,-s],-1),np.stack([o,s,c],-1)],-2)
def rotr(n): return rotz(rng.random(n)*6.283)@rotx(rng.random(n)*6.283)@rotz(rng.random(n)*6.283)
def ell(nu=10,nv=6):
    "unit sphere quads"
    u=np.arange(nu)/nu*6.28319; v=np.arange(nv+1)/nv*3.14159; V=np.stack([np.outer(np.sin(v),np.cos(u)),np.outer(np.sin(v),np.sin(u)),np.outer(np.cos(v),1+0*u)],-1).reshape(-1,3); i=np.arange(nu*(nv+1)).reshape(nv+1,nu); j=np.roll(i,-1,1); return V,np.stack([i[:-1],i[1:],j[1:],j[:-1]],-1).reshape(-1,4)
CUBE=(np.array([(x,y,z) for x in(-.5,.5) for y in(-.5,.5) for z in(-.5,.5)]),np.array([(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]))
def co(M,kind='pos'): return N_(M,'ShaderNodeNewGeometry').outputs['Position'] if kind=='pos' else N_(M,'ShaderNodeTexCoord').outputs['Object']
def noi(M,P,sc,de=8,ro=.6,st=None,di=0):
    L=M.node_tree.links
    if st: mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; L.new(P,mp.inputs[0]); P=mp.outputs[0]
    n=N_(M,'ShaderNodeTexNoise',Scale=sc,Detail=de,Roughness=ro,Distortion=di); L.new(P,n.inputs['Vector']); return n.outputs['Fac']
def thr(M,f,a,b,hi=1,lo=0): k=ramp(M,a,b,(lo,)*3,(hi,)*3); M.node_tree.links.new(f,k.inputs[0]); return k.outputs[0]
def bump(M,b,hs):
    "hs: [(height,strength,distance)]"
    p=None
    for h,s,d in hs:
        u=N_(M,'ShaderNodeBump',Strength=s,Distance=d); M.node_tree.links.new(h,u.inputs['Height'])
        if p: M.node_tree.links.new(p,u.inputs['Normal'])
        p=u.outputs[0]
    M.node_tree.links.new(p,b.inputs['Normal'])
def edges(M,r):
    "worn edge mask, works on any mesh"
    L=M.node_tree.links; v=N_(M,'ShaderNodeBevel',Radius=r); v.samples=4; g=N_(M,'ShaderNodeNewGeometry'); d=N_(M,'ShaderNodeVectorMath',operation='DOT_PRODUCT'); L.new(v.outputs[0],d.inputs[0]); L.new(g.outputs['Normal'],d.inputs[1]); return thr(M,d.outputs['Value'],.86,.985,0,1)
def haze(M,c,d,mx=.97):
    "distance mist on one material, no noise"
    n=M.node_tree; L=n.links; o=n.nodes['Material Output']; s=o.inputs['Surface'].links[0].from_socket; k=N_(M,'ShaderNodeCameraData'); a=N_(M,'ShaderNodeMath',operation='DIVIDE'); L.new(k.outputs['View Distance'],a.inputs[0]); a.inputs[1].default_value=-d; e=N_(M,'ShaderNodeMath',operation='EXPONENT'); L.new(a.outputs[0],e.inputs[0]); q=N_(M,'ShaderNodeMath',operation='SUBTRACT'); q.inputs[0].default_value=1; L.new(e.outputs[0],q.inputs[1]); z=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(q.outputs[0],z.inputs[0]); z.inputs[1].default_value=mx; em=N_(M,'ShaderNodeEmission'); em.inputs[0].default_value=(*c,1); x=N_(M,'ShaderNodeMixShader'); L.new(z.outputs[0],x.inputs[0]); L.new(s,x.inputs[1]); L.new(em.outputs[0],x.inputs[2]); L.new(x.outputs[0],o.inputs['Surface']); return M
def worn_(name,c,dirt=(.03,.022,.015),chip=(.13,.07,.04),r=.45,sc=6,kind='pos',met=0,edge=.006,chips=.64,streak=.5,b=.35,bd=.003):
    "general painted / bare old surface: blotches, dirt runs, chips to rust, worn edges, uneven gloss"
    M,L,q=base(name,c,r,Metallic=met); P=co(M,kind); a=noi(M,P,sc,10,.68); f=noi(M,P,sc*8,6); col=mix(M,a,tuple(x*.45 for x in c),tuple(min(1,x*1.35) for x in c))
    if streak: col=mix(M,thr(M,noi(M,P,sc*.8,8,.6,(5,5,.35)),.48,.72,streak),col,dirt)
    w=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(f,w.inputs[0]); w.inputs[1].default_value=.35; h=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(a,h.inputs[0]); h.inputs[1].default_value=.72; L.new(h.outputs[0],w.inputs[2]); k=thr(M,w.outputs[0],chips,chips+.02); col=mix(M,k,col,chip)
    if edge: e=edges(M,edge); m=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(e,m.inputs[0]); L.new(thr(M,f,.38,.56),m.inputs[1]); col=mix(M,m.outputs[0],col,tuple(min(1,x*1.5+.02) for x in chip))
    L.new(col,q.inputs['Base Color']); L.new(thr(M,a,.35,.66,min(1,r*1.7),r*.55),q.inputs['Roughness']); bump(M,q,[(f,b,bd),(k,-.0 if not chips else .4,bd*.4)]); return M
def wood_(name,c=(.20,.13,.075),kind='obj',ax=0,sc=1,r=.75):
    M,L,q=base(name,c,r); P=co(M,kind); st=[14*sc]*3; st[ax]=.9*sc; g=noi(M,P,3,9,.62,tuple(st),.6); f=noi(M,P,3,5,.7,tuple(x*5 for x in st)); a=noi(M,P,2.2*sc,8); col=mix(M,thr(M,g,.35,.65),tuple(x*.42 for x in c),tuple(x*1.3 for x in c)); col=mix(M,thr(M,f,.58,.66,.8),col,tuple(x*.22 for x in c)); col=mix(M,thr(M,a,.50,.72,.75),col,tuple(x*.30 for x in c)); L.new(col,q.inputs['Base Color']); bump(M,q,[(g,.5,.003/sc),(f,.4,.0012/sc)]); return M
def soil(name,c1,c2,sc=3,kind='pos'):
    M,L,q=base(name,c1,.95,Specular_IOR_Level=.2); P=co(M,kind); a=noi(M,P,sc,10,.7); f=noi(M,P,sc*14,7,.7); L.new(mix(M,f,mix(M,thr(M,a,.38,.62),c1,c2),tuple(x*.25 for x in c1)),q.inputs['Base Color']); bump(M,q,[(f,.8,.012),(a,.5,.03)]); return M
def grassm(name,a=(.030,.042,.014),b=(.115,.100,.040),tip=(.17,.14,.07)):
    M,L,q=base(name,a,.62,Specular_IOR_Level=.35); t=N_(M,'ShaderNodeAttribute',attribute_name='tone').outputs['Fac']; h=N_(M,'ShaderNodeAttribute',attribute_name='up').outputs['Fac']; big=noi(M,co(M),.55,5); c=mix(M,thr(M,big,.38,.64),a,b); c=mix(M,thr(M,t,.45,.95),c,b); c=mix(M,h,mix(M,.65,c,(.012,.012,.006)),mix(M,.35,c,tip)); L.new(c,q.inputs['Base Color']); tr=N_(M,'ShaderNodeBsdfTranslucent'); L.new(c,tr.inputs[0]); x=N_(M,'ShaderNodeMixShader'); x.inputs[0].default_value=.38; L.new(q.outputs[0],x.inputs[1]); L.new(tr.outputs[0],x.inputs[2]); L.new(x.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); return M
def volm(name,d,noise=None,c=(1,1,1),an=.45):
    "even air, or drifting wisps when noise=(scale,(sx,sy,sz),lo,hi)"
    M=bpy.data.materials.new(name); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); v=q.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Color'].default_value=(*c,1); v.inputs['Density'].default_value=d; v.inputs['Anisotropy'].default_value=an; q.links.new(v.outputs[0],o.inputs['Volume'])
    if noise: sc,st,lo,hi=noise; k=thr(M,noi(M,co(M),sc,4,.6,st,.8),lo,hi,1); m=N_(M,'ShaderNodeMath',operation='MULTIPLY'); q.links.new(k,m.inputs[0]); m.inputs[1].default_value=d; q.links.new(m.outputs[0],v.inputs['Density'])
    return M
def sky(hor,zen,sun=None,glow=(1,.8,.6),gs=0,gp=30,s=1,cloud=.5,cs=2.2):
    "world: mist horizon, heavy cloud, one break of light"
    w=bpy.data.worlds.new('sky'); S.world=w; w.use_nodes=True; L=w.node_tree.links; bg=w.node_tree.nodes['Background']; D=N_(w,'ShaderNodeTexCoord').outputs['Generated']; x=N_(w,'ShaderNodeSeparateXYZ'); L.new(D,x.inputs[0]); c=mix(w,thr(w,x.outputs[2],.0,.42),hor,zen); n=noi(w,D,cs,9,.62,(1,1,3.6),.7); up=thr(w,x.outputs[2],.02,.22); f=N_(w,'ShaderNodeMath',operation='MULTIPLY'); L.new(thr(w,n,.36,.66,cloud),f.inputs[0]); L.new(up,f.inputs[1]); c=mix(w,f.outputs[0],c,tuple(v*.22 for v in zen))
    if sun:
        d=N_(w,'ShaderNodeVectorMath',operation='DOT_PRODUCT'); L.new(D,d.inputs[0]); d.inputs[1].default_value=Vector(sun).normalized(); m=N_(w,'ShaderNodeMath',operation='MAXIMUM'); L.new(d.outputs['Value'],m.inputs[0]); m.inputs[1].default_value=0; p=N_(w,'ShaderNodeMath',operation='POWER'); L.new(m.outputs[0],p.inputs[0]); p.inputs[1].default_value=gp; g=N_(w,'ShaderNodeMath',operation='MULTIPLY'); L.new(p.outputs[0],g.inputs[0]); L.new(thr(w,n,.30,.68,gs*.25,gs),g.inputs[1]); c=mix(w,g.outputs[0],c,glow,'ADD') if 0 else mix(w,g.outputs[0],c,glow)
    L.new(c,bg.inputs[0]); bg.inputs[1].default_value=s
def sun(frm,e,c=(1,1,1),ang=4):
    d=bpy.data.lights.new('sun','SUN'); d.energy=e; d.color=c; d.angle=math.radians(ang); o=bpy.data.objects.new('sun',d); o.rotation_euler=(-Vector(frm)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); return o
def rock(l,s,m,seed=0,n=46):
    V,F=ell(n,n//2); e=seed*7.3; V=V*(1+.75*(fbm(V[:,0]*1.1+e,V[:,1]*1.1,V[:,2]*1.1,5)-.5)+.12*(np.round(fbm(V[:,0]*2+e,V[:,1]*2,V[:,2]*2,2)*5)/5-.5))[:,None]; o=npm('rock',V*np.array(s),F,m); o.location=l; o.rotation_euler=(0,0,seed*1.7); return o
def blades(P,h,w,m,name='grass',lean=.35,wind=0,segs=4):
    "real grass: P (n,3) roots, h and w arrays; one mesh"
    n=len(P); t=np.linspace(0,1,segs+1); a=rng.random(n)*6.283; le=np.abs(rng.normal(lean,lean*.5,n)); dx,dy=np.cos(a)*le+wind,np.sin(a)*le; k=h[:,None]; x=P[:,:1]+k*dx[:,None]*t**1.9; y=P[:,1:2]+k*dy[:,None]*t**1.9; z=P[:,2:3]-.01+k*(t-.32*np.minimum(1.6,np.hypot(dx,dy))[:,None]*t**2.4); ww=(w[:,None]*(1-t**1.7*.94))*.5; b=a+1.57+rng.normal(0,.6,n); sx,sy=np.cos(b)[:,None]*ww,np.sin(b)[:,None]*ww
    V=np.stack([np.stack([x-sx,y-sy,z],-1),np.stack([x+sx,y+sy,z],-1)],2).reshape(-1,3); q=np.arange(segs)*2; f=np.stack([q,q+1,q+3,q+2],-1); F=(f[None]+(np.arange(n)*(segs+1)*2)[:,None,None]).reshape(-1,4); return npm(name,V,F,m,{'tone':np.repeat(rng.random(n),(segs+1)*2),'up':np.tile(np.repeat(t,2),n)})
def lawn(n,cam,rmax,ang,hf,keep,hgt,wid,m,to=0,rmin=.25,clump=1.,lean=.35,wind=0):
    "blades spread for one camera: dense near, wider far. ang = half angle of the wedge (rad), to = heading from +y"
    r=rmin*(rmax/rmin)**rng.random(n); a=to+rng.uniform(-ang,ang,n); x,y=cam[0]+r*np.sin(a),cam[1]+r*np.cos(a); c=fbm(x*1.7,y*1.7,0,3,3); s=keep(x,y)&(rng.random(n)<np.clip(.25+clump*(c-.25)*2.2,.08,1)); x,y,r,c=x[s],y[s],r[s],c[s]; k=np.maximum(1,r/2.2); return blades(np.stack([x,y,hf(x,y)],-1),hgt*rng.uniform(.45,1.25,len(x))*(.55+c),wid*k**.8*rng.uniform(.7,1.2,len(x)),m,lean=lean,wind=wind)
def wire(a,b,m,sag=.03,r=.0016,barb=0):
    a,b=Vector(a),Vector(b); P=[a.lerp(b,i/8)-Vector((0,0,sag*4*(i/8)*(1-i/8))) for i in range(9)]; o=[tube(P,[r]*9,m,6,3,'wire')]
    if barb:
        for i in range(int((b-a).length/barb)):
            t=(i+.5)*barb/(b-a).length; q=a.lerp(b,t)-Vector((0,0,sag*4*t*(1-t)))
            for g in(0,1.6): d=Vector((math.cos(g+i),.35,math.sin(g+i)))*.013; rod(q-d,q+d,r*.75,m)
    return o
def hood(l,m,e,c=(1,.86,.66),r=.24,up=3.,sp=112,soft=.05):
    "enamel factory lamp with cable; light falls straight down"
    x,y,z=l; o=lathe([(.028,.20),(.040,.15),(.055,.13),(.10,.105),(.17,.06),(r-.01,.0),(r,-.022),(r+.004,-.03)],m,l); rod((x,y,z+.18),(x,y,z+.27),.024,m); rod((x,y,z+.26),(x,y,z+up),.0045,black); ball((x,y,z+.015),.042,mat('bulb',c,.3,e=26),(1,1,1.25)); spot((x,y,z-.05),(x,y,0),e,sp,c,.55,soft); return o
# ---------- kit: paper and type ----------
FN={'mono':('courbd.ttf','LiberationMono-Bold.ttf'),'thin':('cour.ttf','LiberationMono-Regular.ttf'),'serif':('timesbd.ttf','LiberationSerif-Bold.ttf'),'sans':('arialbd.ttf','LiberationSans-Bold.ttf'),'hand':('timesi.ttf','LiberationSerif-Italic.ttf')}
def T(s,l,size,m,rot=(0,0,0),f='mono',al='LEFT',ex=.00008):
    w,c=FN[f]; p='C:/Windows/Fonts/'+w; p=p if os.path.exists(p) else '/usr/share/fonts/truetype/liberation/'+c
    q=bpy.data.curves.new('t','FONT'); q.body=s; q.size=size; q.align_x=al; q.align_y='CENTER'; q.extrude=ex; q.font=bpy.data.fonts.load(p,check_existing=True); q.materials.append(m); o=bpy.data.objects.new('t',q); o.location=l; o.rotation_euler=rot; S.collection.objects.link(o); return o
def once(name): return bpy.data.materials.get(name)
def inkm(name='typed',c=(.020,.018,.020),fade=.5):
    "ribbon ink, uneven like a real typewriter"
    if once(name): return once(name)
    M,L,b=base(name,c,.85); n=noi(M,co(M),900,4,.7); g=noi(M,co(M),130,4); L.new(mix(M,thr(M,n,.52,.70,fade),mix(M,thr(M,g,.4,.7,.4),c,tuple(x*3+.03 for x in c)),(.30,.27,.22)),b.inputs['Base Color']); return M
def redink(name='redink',c=(.50,.006,.010)): return once(name) or inkm(name,c,.35)
def papm(name='pap',c=(.60,.54,.42),st=.55):
    "old paper: fibres, foxing, brown edges, handled dirt"
    if once(name): return once(name)
    M,L,b=base(name,c,.9,Sheen_Weight=.08); P=co(M,'obj'); n=noi(M,P,9,9,.68); f=noi(M,P,420,4,.7,(1,3,1)); s=noi(M,P,60,6,.7); col=mix(M,thr(M,n,.42,.70,st),c,tuple(x*y for x,y in zip(c,(.72,.62,.46)))); col=mix(M,thr(M,f,.52,.75,.45),col,tuple(x*.62 for x in c)); col=mix(M,thr(M,s,.66,.72,.5),col,(.20,.13,.07)); L.new(col,b.inputs['Base Color']); bump(M,b,[(f,.30,.0004),(n,.25,.004)]); return M
def sheet(w,h,m,curl=.012,seed=0):
    "one leaf, corners lift, slight ripple. returns object and height function"
    def z(x,y): a,b_=x/w,y/h; return curl*max(0,(a+b_-.55)/.45)**2+curl*.7*max(0,(-a-b_-.62)/.38)**2+curl*.10*(1+nz.noise(V3((x*13+seed,y*11,seed))))
    o=grid(28,36,lambda u,v:((u-.5)*w,(v-.5)*h,z((u-.5)*w,(v-.5)*h)),m,'sheet'); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.00022; d.offset=-1; return o,z
def ribbon(P,w,m,z=None,name='ribbon'):
    "flat pen or pencil stroke through 2d points, width wobbles"
    c=spl([V3((*p[:2],p[2] if len(p)>2 else 0)) for p in P],8); vs=[]
    for i,q in enumerate(c):
        t=(c[min(i+1,len(c)-1)]-c[max(i-1,0)]); n=V3((-t.y,t.x,0)).normalized()*w*.5*(1+.28*nz.noise(q*90)); 
        for s in(-1,1): k=q+n*s; vs.append((k.x,k.y,k.z+(z(k.x,k.y) if z else 0)+.00035))
    return mesh(vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(c)-1)],m,name,0)
def doc(w,h,L,loc=(0,0,0),rz=0,m=None,curl=.010,seed=0,rot=None):
    "typed page. L items: (text,x,y,size[,material[,align[,font]]]) from the page centre, or ('~',[(x,y)..],width,material) for a stroke"
    o,z=sheet(w,h,m or papm(),curl,seed); O=[o]; I=inkm()
    for q in L:
        if q[0]=='~': O.append(ribbon(q[1],q[2],q[3],z)); continue
        s,x,y,sz=q[:4]; O.append(T(s,(x,y,z(x+.3*len(s)*sz*(1 if len(q)<6 else 0),y)+.00035),sz,q[4] if len(q)>4 and q[4] else I,(0,0,U(-.002,.002)),q[6] if len(q)>6 else 'mono',q[5] if len(q)>5 else 'LEFT'))
    return grp(O,loc,rot or (0,0,rz),'doc')
FILL=['Copies of this record are to stay in the section file.','No part of it may leave the building without written','approval. The clerk on duty will sign for each sheet','and enter the hour in the book. Loose pages are to be','returned to the drawer before the room is locked.','Requests from outside are passed to the head office','and are not answered by telephone. All numbers are','to be checked twice against the first list.','','Any change must carry the initials of the reviewer.','Old sheets are kept for the period stated below.']
def body(x,y,n,sz=.0046,lead=1.9,k=0,cut=99): return [(FILL[(i+k)%len(FILL)][:cut],x,y-i*sz*lead,sz) for i in range(n) if FILL[(i+k)%len(FILL)]]
def stamp(s,x,y,sz,m=None,rz=.12):
    "boxed rubber stamp lying flat"
    m=m or redink(); w=len(s)*sz*.62+sz*.8; h=sz*1.7; O=[T(s,(0,-sz*.02,.0004),sz,m,f='mono',al='CENTER')]+[box((0,k*h/2,.0004),(w,sz*.09,.0001),m,0) for k in(-1,1)]+[box((k*w/2,0,.0004),(sz*.09,h,.0001),m,0) for k in(-1,1)]; return grp(O,(x,y,.0004),(0,0,rz),'stamp')
def folder(w=.235,h=.31,c=(.42,.30,.16),th=.006,n=3,label=None,name='manila'):
    "card folder with leaves showing"
    m=papm(name,c,.8); O=[box((0,0,.0006),(w,h,.0011),m,.0004),box((0,.0,th),(w,h,.0011),m,.0004,(.004,.006,0)),box((w*.28,h/2+.006,.0008),(w*.30,.016,.0011),m,.0004)]+[box((U(-.003,.003),U(-.004,.004)-.004,.0015+i*(th-.002)/n),(w-.018,h-.014,.0004),papm(),0,(0,0,U(-.015,.015))) for i in range(n)]
    if label: O.append(T(label,(0,h*.20,th+.0012),.018,inkm(),f='mono',al='CENTER'))
    return grp(O,name='folder')
# ---------- kit: walls and floors ----------
def wall(a,b,h,m,holes=(),th=.12,z0=0):
    "straight wall from a to b (2d). holes=[(s0,s1,z0,z1)] measured along it"
    a,b=V3((*a,0)),V3((*b,0)); d=b-a; l=d.length; an=math.atan2(d.y,d.x); L=[]; s=0
    def p(s0,s1,q0,q1):
        if s1-s0>.001 and q1-q0>.001: c=a+d*((s0+s1)/2/l); L.append((c.x,c.y,(q0+q1)/2,s1-s0,th,q1-q0,(0,0,an)))
    for h0,h1,y0,y1 in sorted(holes): p(s,h0,z0,h); p(h0,h1,z0,y0); p(h0,h1,y1,h); s=h1
    p(s,l,z0,h); return boxes(L,m,0,'wall')
def plas(name,top,low=None,zs=1.2,chip=(.20,.18,.15),k=1.,line=(.05,.045,.04)):
    "oil-painted plaster, darker dado below zs, runs, scuffs, flaking"
    if once(name): return once(name)
    M,L,q=base(name,top,.6); P=co(M); a=noi(M,P,1.5*k,11,.68); f=noi(M,P,22*k,8,.68); r=noi(M,P,1.7*k,8,.62,(5,5,.3)); c=top
    if low: z=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,z.inputs[0]); c=mix(M,thr2(M,z.outputs[2],zs-.002,zs+.002),low,top); ln=N_(M,'ShaderNodeMath',operation='COMPARE'); L.new(z.outputs[2],ln.inputs[0]); ln.inputs[1].default_value=zs; ln.inputs[2].default_value=.011; c=mix(M,ln.outputs[0],c,line)
    c=mix(M,1.,c,mix(M,thr(M,a,.36,.68),(1.12,1.12,1.12),(.52,.49,.43)),'MULTIPLY'); c=mix(M,thr(M,r,.50,.72,.65),c,(.045,.036,.026)); w=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(f,w.inputs[0]); w.inputs[1].default_value=.28; g=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(a,g.inputs[0]); g.inputs[1].default_value=.80; L.new(g.outputs[0],w.inputs[2]); fl=thr(M,w.outputs[0],.635,.642); c=mix(M,fl,c,chip); L.new(c,q.inputs['Base Color']); L.new(thr(M,a,.35,.66,.75,.40),q.inputs['Roughness']); bump(M,q,[(f,.22,.004),(fl,.8,-.003)]); return M
def thr2(M,f,a,b):
    "0..1 ramp for values above 1 (heights)"
    m=N_(M,'ShaderNodeMapRange'); m.inputs[1].default_value=a; m.inputs[2].default_value=b; M.node_tree.links.new(f,m.inputs[0]); return m.outputs[0]
def tilem(name,c1,c2=None,sz=.30,g=.004,r=(.10,.42),wl=False,grout=(.035,.032,.028)):
    "checker or plain tiles / lino with grout, scuffs, uneven wax"
    if once(name): return once(name)
    M,L,q=base(name,c1,.3); P=co(M); m=N_(M,'ShaderNodeMapping'); L.new(P,m.inputs[0])
    if wl: m.inputs['Rotation'].default_value=(HP,0,0)
    m.inputs['Location'].default_value=(0,0,.5); v=m.outputs[0]; t=N_(M,'ShaderNodeTexBrick',offset=0.,**{'Scale':1.,'Brick Width':sz,'Row Height':sz,'Mortar Size':g,'Mortar Smooth':.2}); L.new(v,t.inputs['Vector']); t.inputs['Color1'].default_value=(*[x*.82 for x in c1],1); t.inputs['Color2'].default_value=(*[min(1,x*1.15) for x in c1],1); col=t.outputs['Color']
    if c2:
        k=N_(M,'ShaderNodeTexChecker'); mm=N_(M,'ShaderNodeMapping'); L.new(v,mm.inputs[0]); mm.inputs['Scale'].default_value=(1/sz,1/sz,.2); L.new(mm.outputs[0],k.inputs['Vector']); k.inputs['Scale'].default_value=1; col=mix(M,k.outputs['Fac'],col,c2)
    a=noi(M,P,1.4,10,.7); f=noi(M,P,26,7,.7); s=noi(M,P,5,6,.6,(9,1,1),1.2); col=mix(M,thr(M,a,.42,.68,.75),col,(.05,.042,.032)); col=mix(M,thr(M,s,.60,.70,.35),col,(.02,.018,.016)); col=mix(M,t.outputs['Fac'],col,grout); L.new(col,q.inputs['Base Color']); L.new(mix(M,t.outputs['Fac'],mix(M,thr(M,a,.36,.62),(r[0],)*3,(r[1],)*3),(.8,)*3),q.inputs['Roughness']); bump(M,q,[(f,.10,.002),(t.outputs['Fac'],.6,-.002)]); return M
def clothm(name,c,wv=900,st=.5):
    "woven cotton / linen with grey wear"
    if once(name): return once(name)
    M,L,b=base(name,c,.93,Sheen_Weight=.15); P=co(M,'obj'); n=noi(M,P,6,9,.65); a=N_(M,'ShaderNodeTexWave',Scale=wv); L.new(P,a.inputs[0]); e=N_(M,'ShaderNodeTexWave',Scale=wv,bands_direction='Y'); L.new(P,e.inputs[0]); L.new(mix(M,thr(M,n,.44,.70,st),c,tuple(x*y for x,y in zip(c,(.62,.56,.46)))),b.inputs['Base Color']); bump(M,b,[(a.outputs['Fac'],.22,.0006),(e.outputs['Fac'],.22,.0006),(n,.4,.004)]); return M
def sheer(name,c,mixf=.5):
    "thin curtain that light and shadows come through"
    if once(name): return once(name)
    M,L,b=base(name,c,.95); P=co(M,'obj'); n=noi(M,P,5,8); q=mix(M,thr(M,n,.42,.7,.5),c,tuple(x*.7 for x in c)); L.new(q,b.inputs['Base Color']); t=N_(M,'ShaderNodeBsdfTranslucent'); L.new(q,t.inputs[0]); m=N_(M,'ShaderNodeMixShader'); m.inputs[0].default_value=mixf; L.new(b.outputs[0],m.inputs[1]); L.new(t.outputs[0],m.inputs[2]); L.new(m.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); return M
def lace(name='lace',c=(.55,.52,.46)):
    "net curtain: real holes drawn from maths"
    if once(name): return once(name)
    n=512; v,u=np.mgrid[0:n,0:n]/n; net=(np.abs(np.sin(u*np.pi*40))<.34)|(np.abs(np.sin(v*np.pi*40))<.34); r=np.hypot(u-.5,v-.5); a=np.arctan2(v-.5,u-.5); fl=(r<.10+.17*np.abs(np.cos(a*2.5)))&(r>.05); ed=np.abs(r-(.13+.17*np.abs(np.cos(a*2.5))))<.012; A=np.where(fl|ed,.95,np.where(net,.75,.06)).astype(np.float32)
    M,L,b=base(name,c,.95); uv=N_(M,'ShaderNodeUVMap').outputs[0]; t=N_(M,'ShaderNodeTexImage'); t.image=image('laceI',A); L.new(uv,t.inputs[0]); tr=N_(M,'ShaderNodeBsdfTransparent'); tl=N_(M,'ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(*c,1); k=N_(M,'ShaderNodeMixShader'); k.inputs[0].default_value=.5; L.new(b.outputs[0],k.inputs[1]); L.new(tl.outputs[0],k.inputs[2]); m=N_(M,'ShaderNodeMixShader'); L.new(t.outputs[0],m.inputs[0]); L.new(tr.outputs[0],m.inputs[1]); L.new(k.outputs[0],m.inputs[2]); L.new(m.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); return M
def net(w,h,loc,rz=0,folds=9,rep=.22):
    o=grid(folds*14,30,lambda a,b:((a-.5)*w,.022*math.sin(a*folds*6.283)+.008*math.sin(a*folds*14+b*3),b*h),lace(),'net',uv=lambda a,b:(a*w*1.5/rep,b*h/rep)); o.location=loc; o.rotation_euler=(0,0,rz); return o
def enam(name='enamelw',c=(.46,.45,.41)): return aged(name,c,(.13,.10,.07),(.12,.42),0,2.2,chip=(.02,.017,.015),bump=.12)
def irn(name='irn',c=(.035,.036,.038)): return aged(name,c,(.07,.038,.02),(.35,.7),.6,3)
def steel(): return aged('steelb',(.42,.43,.44),(.16,.15,.14),(.14,.42),1,5,bump=.10)
def oak(): return aged('oak',(.150,.085,.042),(.045,.025,.014),(.24,.58),0,1.2,isl=.18,grain=(3,38,38))
def oakv(): return aged('oakv',(.150,.085,.042),(.045,.025,.014),(.24,.58),0,1.2,isl=.18,grain=(38,38,3))
def top(x0,x1,y0,y1,z,m=None,w=.16,edge=True):
    "desk or table top made of real boards, surface at z"
    n=max(1,round((y1-y0)/w)); q=(y1-y0)/n; L=[((x0+x1)/2,y0+q*(i+.5),z-.0125+U(-.0006,.0006),x1-x0,q-.0014,.025) for i in range(n)]
    if edge: L+=[((x0+x1)/2,y,z-.045,x1-x0-.04,.022,.055) for y in(y0+.04,y1-.04)]
    return boxes(L,m or oak(),.0025,'top')
def legs(x0,x1,y0,y1,z,m=None,r=.03): m=m or oakv(); return [box((x,y,z/2-.01),(r*2,r*2,z-.02),m,.006) for x in(x0+.07,x1-.07) for y in(y0+.07,y1-.07)]
# ---------- kit: small props ----------
def rrp(w,d,r,n=7):
    P=[]; r=max(.0004,min(r,w/2-.0002,d/2-.0002))
    for k,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))): P+=[(sx*(w/2-r)+r*math.cos(HP*(k+i/n)),sy*(d/2-r)+r*math.sin(HP*(k+i/n))) for i in range(n+1)]
    return P
def loft(w,d,r,P,m,cap=(1,1),name='loft',sharp=35):
    "rounded-rectangle rings: P=[(outset,z)]"
    vs=[];n=len(rrp(w,d,r)); fs=[]
    for o,z in P: vs+=[(x,y,z) for x,y in rrp(w+2*o,d+2*o,r+o)]
    for i in range(len(P)-1): fs+=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for j in range(n)]
    if cap[0]: fs.append(tuple(range(n))[::-1])
    if cap[1]: fs.append(tuple((len(P)-1)*n+j for j in range(n)))
    return mesh(vs,fs,m,name,sharp)
def torus(l,R,r,m,rot=(0,0,0)): bpy.ops.mesh.primitive_torus_add(location=l,major_radius=R,minor_radius=r,rotation=rot,major_segments=40,minor_segments=10); return fin(bpy.context.object,m,True)
def chain(a,b,m,R=.028,r=.007):
    a,b=V3(a),V3(b); d=(b-a); n=max(2,int(d.length/(R*1.55))); t=torus((0,0,-90),R,r,m); t.scale=(1,.62,1); t.hide_render=False; q=d.to_track_quat('X','Z')
    for i in range(n): o=t.copy(); o.location=a+d*((i+.5)/n); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q@Euler((HP*(i%2),0,0)).to_quaternion(); S.collection.objects.link(o)
def dlamp(l,rz=0,e=9,c=WARM,col=(.030,.050,.038),h=.40,reach=.20,sp=130,on=True):
    "gooseneck desk lamp, base at l, shade reaches toward local -y. light is real"
    m=aged('lampen%d'%int(col[1]*999),col,(.012,.012,.010),(.16,.45),0,4,chip=(.16,.12,.08)); B=brass(); O=[lathe([(0,0),(.078,0),(.080,.008),(.070,.020),(.022,.030),(.012,.045),(0,.046)],m,n=48,sub=2),tube([(0,0,.03),(0,0,h*.55),(0,-reach*.18,h*.96),(0,-reach*.62,h*1.10),(0,-reach*.96,h*.98)],(.0075,)*5,B,16,8),ball((0,-.045,.024),.008,B,(1,1,.7))]
    s=lathe([(.016,.062),(.024,.060),(.030,.040),(.055,.022),(.088,-.018),(.100,-.052),(.101,-.056)],m,n=56,sub=2); d=s.modifiers.new('s','SOLIDIFY'); d.thickness=.0014; s.location=(0,-reach,h*.90); s.rotation_euler=(-.10,0,0); O.append(s)
    if on:
        b=ball((0,-reach,h*.90-.012),.024,glow('bulbW',(1,.74,.44),22),(1,1,1.2)); b.visible_shadow=False; O.append(b); d=bpy.data.lights.new('dl','SPOT'); d.energy=e; d.color=c; d.spot_size=R_(sp); d.spot_blend=.75; d.shadow_soft_size=.028; q=bpy.data.objects.new('dl',d); S.collection.objects.link(q); q.location=(0,-reach,h*.90-.03); O.append(q)
    return grp(O,l,(0,0,rz),'dlamp')
def clock(l,r=.16,rz=0,t=(10,8)):
    "round wall clock facing -y"
    f=aged('dial',(.55,.51,.42),(.28,.21,.12),(.5,.8),0,5); O=[lathe([(r,0),(r+.012,.012),(r+.010,.035),(r-.010,.040),(r-.014,.026)],irn(),n=64,sub=2),lathe([(0,.022),(r-.012,.022)],f,n=48),lathe([(0,.036),(r-.012,.035)],glass('clockg',(.95,.97,.97),0,1.2,.9),n=48)]
    for i in range(60): a=i*math.pi/30; k=i%5==0; O.append(box((math.sin(a)*(r-.024),math.cos(a)*(r-.024),.0225),(.0045 if k else .0018,.017 if k else .009,.0008),black,0,(0,0,-a)))
    for L,w,a in((r*.50,.008,(t[0]+t[1]/60)*math.pi/6),(r*.74,.005,t[1]*math.pi/30)): O.append(box((math.sin(a)*L*.42,math.cos(a)*L*.42,.026),(w,L,.0012),black,0,(0,0,-a)))
    e=grp(O,l,(HP,0,rz),'clock'); return e
def jug(l,h=.24,m=None):
    m=m or enam(); o=lathe([(0,0),(.058,0),(.064,.01),(.074,.08),(.066,.15),(.050,.19),(.054,.225),(.058,.235)],m,n=48,sub=3); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.002
    for v in o.data.vertices:
        a=math.atan2(v.co.y,v.co.x)
        if abs(a)<.5 and v.co.z>.18: v.co.x+=.028*(1-abs(a)/.5)*(v.co.z-.18)/.055
    return grp([o,tube([(-.052,0,.205),(-.100,0,.205),(-.110,0,.140),(-.070,0,.065)],(.007,)*4,m,12,8)],l,sc=h/.235,name='jug')
def cup(l,rz=0,m=None,full=True,ch=True):
    m=m or aged('china',(.50,.48,.43),(.22,.17,.11),(.10,.35),0,6,bump=.08); o=lathe([(0,.004),(.022,.002),(.026,0),(.030,.012),(.039,.045),(.042,.072),(.040,.072),(.036,.045),(.026,.014),(0,.012)],m,n=48,sub=2); O=[o,tube([(.040,0,.060),(.064,0,.056),(.062,0,.028),(.033,0,.018)],(.0045,)*4,m,12,8)]
    if full: O.append(lathe([(0,.058),(.0385,.0585)],aged('coffee',(.018,.008,.004),r=(.03,.08),sc=9),n=40))
    if ch: O.append(lathe([(0,0),(.040,.001),(.066,.011),(.068,.012),(.040,.004),(0,.003)],m,n=56,sub=2))
    return grp(O,l,(0,0,rz),'cup')
def chair(l=(0,0,0),rz=0,kind='slat',c=(.105,.056,.028),sc=1,w=.42,d=.41,h=.45,bh=.92,arms=False):
    "wooden chair, faces local -y, origin on the floor under the seat"
    r=random.Random(int(abs(l[0]*97+l[1]*61)*10)+len(kind)); m=aged('chw%d'%int(c[0]*999+c[1]*99),c,tuple(x*.32 for x in c),(.22,.60),0,1.6,grain=(30,30,3),chip=tuple(min(1,x*2.1+.03) for x in c) if c[0]<.3 else (.12,.075,.045)); L=[]; O=[]
    s=cush((0,0,h-.012),(w,d,.030),m,.30,lump=.0); O.append(s); y=d/2-.02
    for x in(-1,1): O+=[rod((x*(w/2-.03),-d/2+.03,h-.02),(x*(w/2-.015),-d/2+.005,0),.019,m,.014),rod((x*(w/2-.025),y,h-.02),(x*(w/2-.005),y+.05,0),.019,m,.014),tube([(x*(w/2-.025),y,h-.03),(x*(w/2-.022),y+.015,(h+bh)/2),(x*(w/2-.030),y+.060,bh)],(.018,.016,.014),m,14,6)]
    O+=[rod((x*(w/2-.02),-d/2+.02,h*.42),(x*(w/2-.015),y+.025,h*.42),.010,m) for x in(-1,1)]+[rod((-w/2+.02,-.01,h*.42),(w/2-.02,-.01,h*.42),.010,m)]
    B=lambda z:y+.060*((z-h)/(bh-h))**1.4; rail=lambda z,t,bow=.018:grid(10,2,lambda a,b:((a-.5)*(w-.055),B(z)+bow*(1-(2*a-1)**2),z+(b-.5)*t+(.012*(1-(2*a-1)**2) if t>.05 else 0)),m,'rail',solid=.014)
    if kind=='slat': O+=[rail(bh-.05,.085),rail(h+.10,.035)]+[box((x*(w-.10)/4,B((h+bh)/2)+.014,(h+bh)/2+.0),(.036,.009,bh-h-.20),m,.003,(-.09,0,0)) for x in(-1.5,-.5,.5,1.5)]
    elif kind=='ladder': O+=[rail(z,.060) for z in(h+.13,h+.25,h+.37)]
    elif kind=='spindle': O+=[rail(bh-.03,.055)]+[rod((x*(w-.09)/6,y,h),(x*(w-.07)/6,B(bh)+.012,bh-.05),.0065,m) for x in range(-3,4)]
    elif kind=='solid': O+=[rail(bh-.17,.34)]
    elif kind=='cross': O+=[rail(bh-.04,.06),rail(h+.09,.04),rod((-w*.38,B(h+.1)+.006,h+.11),(w*.38,B(bh)+.006,bh-.07),.010,m),rod((w*.38,B(h+.1)+.012,h+.11),(-w*.38,B(bh)+.012,bh-.07),.010,m)]
    elif kind=='bent': O+=[tube([(-w/2+.03,y,h),(-w/2+.02,y+.03,bh-.12),(-.10,y+.06,bh+.01),(.10,y+.06,bh+.01),(w/2-.02,y+.03,bh-.12),(w/2-.03,y,h)],(.013,)*6,m,12,8),tube([(-w/4,y,h),(-w/4+.01,y+.03,bh-.18),(0,y+.045,bh-.10),(w/4-.01,y+.03,bh-.18),(w/4,y,h)],(.009,)*5,m,12,8)]
    if arms: O+=[tube([(x*(w/2-.02),B(h+.24),h+.24),(x*(w/2+.02),0,h+.245),(x*(w/2+.01),-d/2+.02,h+.225)],(.015,.020,.024),m,14,8) for x in(-1,1)]+[rod((x*(w/2),-d/2+.05,h-.02),(x*(w/2+.012),-d/2+.055,h+.22),.013,m) for x in(-1,1)]
    return grp(O,l,(0,0,rz),'chair',sc)
def ibed(l=(0,0,0),rz=0,blk=(.13,.125,.12),dent=0,tag=False):
    "old iron hospital bed, long axis x, pillow end -x, mattress top z .58"
    E=enam(); W,L_=.90,1.96; O=[]
    for x,h in((-L_/2,1.16),(L_/2,.88)):
        O.append(tube([(x,-W/2,.08),(x,-W/2,h*.55),(x,-W/2,h-.10),(x,-W/2+.09,h),(x,0,h+.012),(x,W/2-.09,h),(x,W/2,h-.10),(x,W/2,h*.55),(x,W/2,.08)],(.0155,)*9,E,16,8)); O+=[rod((x,-W/2,z),(x,W/2,z),.010,E) for z in(.36,h-.16)]+[rod((x,y,.36),(x,y,h-.16),.0062,E) for y in np.linspace(-W/2+.09,W/2-.09,8)]
        for y in(-W/2,W/2): t=lathe([(0,-.012),(.034,-.012),(.038,0),(.034,.012),(0,.012)],black,(x,y,.038),n=28); t.rotation_euler=(HP,0,U(-.8,.8)); O+=[t,rod((x,y,.05),(x,y,.10),.011,steel()),ball((x,y,.13),.020,E,(1,1,.6))]
    O+=[rod((-L_/2,y,.36),(L_/2,y,.36),.014,E) for y in(-W/2+.02,W/2-.02)]; ln=clothm('linen9',(.52,.50,.45)); O+=[cush((0,0,.485),(L_-.06,W-.02,.17),ln,.34,lump=.006)]
    pl=cush((-L_/2+.24,0,.635),(.36,.62,.13),ln,.49,(0,-.10,0),.024); O.append(pl); wb=wool('blank%d'%int(blk[0]*99),blk,False) if not once('blank%d'%int(blk[0]*99)) else once('blank%d'%int(blk[0]*99)); dr=.25
    def f(u,v,m0=0):
        x=-.42+u*1.40; s=(v-.5)*(W+2*dr); a=abs(s); sg=1 if s>0 else -1; e=max(0,a-W/2); y=sg*(min(a,W/2)+.018*(1-math.exp(-e*18))+.012*math.sin(x*11+sg)*min(1,e*7)); z=.578-e+m0; z+=.012*nz.noise(V3((x*4,s*5,1)))+.006*nz.noise(V3((x*13,s*12,2)))-.018*max(0,1-abs(a-W/2)/.05)
        z-=dent*math.exp(-((x-.10)/.24)**2-((y-.28)/.20)**2); return (min(x,.95),y,z)
    O.append(grid(80,70,f,wb,'blanket',solid=.005)); O.append(grid(12,70,lambda u,v:(-.50+u*.20,)+f(u*.12,v,.010+.010*math.sin(u*3.1))[1:],ln,'turndown',solid=.003))
    if tag: O.append(box((L_/2+.018,0,.80),(.003,.10,.07),papm(),.001))
    return grp(O,l,(0,0,rz),'bed')
def screenf(l,rz=0,n=3,w=.62,h=1.68,c=(.42,.43,.38),z=.40):
    "ward screen on castors, n folding panels"
    F=enam(); O=[]; x=0; y=0
    for i in range(n):
        a=z*(1 if i%2 else -1); dx,dy=math.cos(a)*w,math.sin(a)*w; p=drape(w-.05,h-.24,sheer('screenc',c,.35),6,.014,0,'panel',i); p.location=(x+dx/2,y+dy/2,.16); p.rotation_euler=(0,0,a); O+=[p]+[rod((x+dx*t,y+dy*t,.05),(x+dx*t,y+dy*t,h),.010,F) for t in(.01,.99)]+[rod((x,y,q),(x+dx,y+dy,q),.008,F) for q in(.15,h-.06)]
        for t in(.01,.99): O.append(ball((x+dx*t,y+dy*t,.028),.028,black,(.5,1,1)))
        x+=dx; y+=dy
    return grp(O,l,(0,0,rz),'screen')
def slipper(l,rz=0):
    m=wool('slip',(.055,.035,.030),False) if not once('slip') else once('slip'); O=[loft(.082,.25,.040,[(-.006,0),(0,.004),(0,.012),(-.004,.014)],leather('sole',(.05,.032,.02)) if not once('sole') else once('sole')),grid(16,14,lambda u,v:((u-.5)*.088*(1-.35*v*v),-.118+.0+.125*(1-v)*1.0,.012+.052*math.sin(math.pi*u)**.6*(1-.62*v)**1.0),m,'upper',solid=.004)]; return grp(O,l,(0,0,rz),'slipper')
def drip(l,h=1.95):
    s=steel(); G=glass(); O=[rod((0,0,.05),(0,0,h),.010,s)]+[tube([(0,0,.10),(math.cos(a)*.16,math.sin(a)*.16,.07),(math.cos(a)*.27,math.sin(a)*.27,.03)],(.010,)*3,s,12,6) for a in(.3,2.4,4.5)]+[tube([(0,0,h),(.05,0,h+.03),(.12,0,h-.01),(.12,0,h-.05)],(.006,)*4,s,10,6),lathe([(0,0),(.012,0),(.014,.02),(.046,.05),(.048,.19),(.03,.205),(.03,.22),(0,.22)],G,(.12,0,h-.29),n=36),lathe([(0,.021),(.043,.051),(.0445,.14),(0,.139)],glass('salin',(.92,.95,.94),0,1.33),(.12,0,h-.29),n=36),tube([(.12,0,h-.29),(.12,.01,h-.6),(.20,.05,h-1.0),(.34,.06,h-1.12)],(.0035,)*4,mat('rubt',(.14,.06,.04),.5),8,8)]; return grp(O,l,name='drip')
def rail_curtain(x0,x1,y,h,m,z0=.18,folds=9,name='cur'):
    "ward curtain on a steel rail with rings"
    s=steel(); O=[rod((x0-.1,y,h+.045),(x1+.1,y,h+.045),.011,s)]; d=drape(x1-x0,h-z0,m,folds,.035,0,name,2); d.location=((x0+x1)/2,y,z0); O.append(d); t=torus((0,0,-95),.021,.0028,s,(0,HP,0))
    for i in range(folds*2+1): O.append(_cp(t,(x0+(x1-x0)*i/(folds*2),y,h+.030),(0,HP,U(-.2,.2))))
    return O
def note(l=(0,0,0),rz=0,k=0):
    "plain invented bank note, no real design"
    if not once('noteM'):
        h,w=300,700; v,u=np.mgrid[0:h,0:w]; x=u/w; y=v/h; A=np.ones((h,w,3),np.float32)*np.array([.46,.50,.40]); b=(np.minimum(np.minimum(u,w-u),np.minimum(v,h-v))); fr=(b>14)&(b<34); g=.5+.5*np.sin(120*x+14*np.sin(y*22))*np.sin(90*y+10*np.sin(x*40)); A[fr]=A[fr]*(.25+.5*g[fr,None]); r=np.hypot((x-.5)/.15,(y-.5)/.36); A[(r<1)]*=(.45+.45*(np.sin(r*50)*.5+.5))[r<1][:,None]; A[np.abs(r-1)<.05]*=.25; ln=(b>40)&(r>1.1)&(np.sin(y*160+5*np.sin(x*20))>.55); A[ln]*=.62
        for cx in(.12,.88):
            for cy in(.22,.78): q=np.hypot((x-cx)/.055,(y-cy)/.13); A[q<1]*=.30
        M,L,b_=base('noteM',(.5,.5,.4),.85); uv=N_(M,'ShaderNodeUVMap').outputs[0]; t=N_(M,'ShaderNodeTexImage'); t.image=image('noteI',A.astype(np.float32)); L.new(uv,t.inputs[0]); n=noi(M,co(M,'obj'),30,8); L.new(mix(M,thr(M,n,.45,.7,.5),t.outputs[0],mix(M,1.,t.outputs[0],(.55,.48,.36),'MULTIPLY')),b_.inputs['Base Color']); bump(M,b_,[(n,.4,.0015)])
    W,D=.156,.066; f=lambda u,v:((u-.5)*W,(v-.5)*D,.0012*math.sin(u*5+k)+.0022*max(0,abs(u-.5)*2-.75)*4*(1 if k%2 else .4)+.0006*nz.noise(V3((u*5,v*4,k)))); o=grid(20,8,f,once('noteM'),'note',uv=lambda u,v:(u,v),solid=.0001); O=[o]+[T('5',((sx)*W*.38,(sy)*D*.28,f(.5+sx*.38,.5)[2]+.0009),.0125,papm(),f='serif',al='CENTER',ex=.00003) for sx in(-1,1) for sy in(-1,1)]; return grp(O,l,(0,0,rz),'note')
def bundle(l,rz=0,n=22,red_=True):
    O=[box((U(-.0008,.0008),U(-.0008,.0008),i*.00045),(.156,.066,.0003),papm('notedge',(.42,.45,.36),.4),0,(0,0,U(-.012,.012))) for i in range(n)]; t=note((0,0,n*.00045+.0002)); O.append(t); z=n*.00045+.0030
    if red_: r=papm('bandred',(.46,.006,.010),.5); O+=[box((0,0,z),(.030,.0685,.0004),r,0)]+[box((0,s*.0342,z/2),(.030,.0004,z),r,0) for s in(-1,1)]
    return grp(O,l,(0,0,rz),'bundle')
def suitcase(l,rz=0,c=(.090,.048,.026),W=.62,D=.40,Hh=.13,openA=1.80):
    "worn travelling case, open, lid hinge at +y"
    m=leather('case9',c,(.22,.13,.07),.42,.5); ln=clothm('lining',(.20,.165,.115)); B=brass(); P=[(-.004,0),(0,.004),(0,Hh),(-.005,Hh),(-.005,.006)]
    a=loft(W,D,.028,P,m,(1,0)); b0=loft(W-.012,D-.012,.024,[(0,.007),(-.0005,Hh-.004)],ln,(1,0)); Lx=[a,b0]; c2=loft(W,D,.028,[(-.004,0),(0,.004),(0,.075),(-.005,.075),(-.005,.006)],m,(1,0)); d2=loft(W-.012,D-.012,.024,[(0,.007),(-.0005,.070)],ln,(1,0)); pk=grid(24,6,lambda u,v:((u-.5)*(W-.05),-D*.30+v*.16,.014+.010*math.sin(v*3.1)+.004*math.sin(u*60)*v),ln,'pocket',solid=.002)
    lid=[c2,d2,pk]; [setattr(o,'location',(0,D/2,.0)) for o in lid]; e=grp(lid,(0,D/2,Hh+.002),(openA,0,0),'lid'); 
    for x in(-1,1):
        for y in(-1,1): Lx.append(box((x*(W/2-.032),y*(D/2-.032),Hh/2),(.068,.068,Hh+.001),leather('corner',(.045,.024,.014),(.20,.12,.07),.4,1) if not once('corner') else once('corner'),.028))
    Lx+=[box((x*.18,-D/2-.004,Hh-.030),(.050,.008,.040),B,.002) for x in(-1,1)]+[tube([(-.075,-D/2-.004,Hh*.55),(-.065,-D/2-.030,Hh*.50),(.065,-D/2-.030,Hh*.50),(.075,-D/2-.004,Hh*.55)],(.008,.010,.010,.008),m,14,8)]
    return grp(Lx+[e],l,(0,0,rz),'suitcase')
def foldc(l,w,d,n,m,rz=0,t=.020): return grp([cush((U(-.004,.004),U(-.004,.004),t*(i+.5)),(w-U(0,.012),d-U(0,.012),t*1.15),m[i%len(m)] if isinstance(m,(list,tuple)) else m,.49,(0,0,U(-.03,.03)),.007) for i in range(n)],l,(0,0,rz),'folded')
def pen(l,rz=0,red_=False,nib=True):
    m=aged('penb',(.016,.014,.014),r=(.08,.2),sc=9); B=brass(); o=[lathe([(0,0),(.0045,.001),(.0058,.012),(.0060,.070),(.0062,.071),(.0062,.074),(.0052,.076),(.0045,.118),(.0036,.122)],m,n=24),lathe([(.0036,.122),(.0022,.128),(.0003,.146)],B,n=12),lathe([(.0061,.0705),(.0065,.0715),(.0065,.0735),(.0061,.0745)],B,n=24)]; return grp(o,l,(0,HP-.04,rz),'pen')
def phone(l,rz=0,c=(.012,.012,.013)):
    m=aged('bake%d'%int(c[0]*999),c,r=(.10,.30),sc=5,bump=.05); O=[loft(.20,.17,.035,[(0,0),(.002,.012),(-.012,.045),(-.045,.080),(-.055,.086)],m),lathe([(0,.004),(.048,.004),(.050,0)],steel(),(0,-.045,.063),n=48),lathe([(0,.003),(.022,.003)],papm(),(0,-.045,.069),n=30)]
    O[1].rotation_euler=O[2].rotation_euler=(.55,0,0); O+=[lathe([(0,.0012),(.0062,.0012)],black,(math.cos(a)*.035,-.045+math.sin(a)*.035*math.cos(.55)-.002,.068+math.sin(a)*.035*math.sin(.55)),n=16) for a in np.arange(10)*.52+.3]
    for o in O[3:]: o.rotation_euler=(.55,0,0)
    O+=[rod((s*.045,.025,.080),(s*.045,.025,.105),.011,m) for s in(-1,1)]+[tube([(-.105,.025,.100),(-.095,.025,.125),(-.05,.025,.135),(.05,.025,.135),(.095,.025,.125),(.105,.025,.100)],(.022,.020,.014,.014,.020,.022),m,20,8),cable_([(.09,.04,.02),(.17,.09,.006),(.26,.05,.006),(.36,.14,.006)],.0028)]; return grp(O,l,(0,0,rz),'phone')
def cable_(P,r=.006,m=None): return tube(P,(r,)*len(P),m or mat('cabl',(.012,.011,.011),.6),10,10,'cable')
def drop(n,f,m,lo=.0006,hi=.0018): b=ball((0,0,-85),1,m); return [_cp(b,f(),s=U(lo,hi)) for _ in range(n)]
def crumbs_(n,x,y,z,r,m,lo=.0004,hi=.0014): return drop(n,lambda:(x+RND.gauss(0,r),y+RND.gauss(0,r),z),m,lo,hi)
def cooltint(e=.06,c=(.32,.42,.62)): world(c,e)
def fogb(d,l,s,c=(1,1,1),an=.4): S.cycles.volume_bounces=0; o=box(l,s,volm('air9',d,None,c,an),0); return o
def grassy(cam,n,rmax,ang,hf,keep=lambda x,y:x>-1e9,h=.16,w=.0045,m=None,**k): return lawn(n,cam,rmax,ang,hf,keep,h,w,m or grassm('grass9'),**k)
def ground(x0,x1,y0,y1,nx,ny,h,m,warp=1.,name='ground'):
    X,Y=np.meshgrid(np.linspace(x0,x1,nx),y0+(y1-y0)*np.linspace(0,1,ny)**warp); i=np.arange(nx*ny).reshape(ny,nx); return npm(name,np.stack([X,Y,h(X,Y)],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),m)
def siding(x0,x1,z0,z1,y,m,holes=(),lap=.115,face=-1):
    "overlapping clapboards on a wall in the xz plane; holes=[(x0,x1,z0,z1)]"
    L=[]; z=z0
    while z<z1:
        X=[(x0,x1)]
        for a,b,c,d in holes:
            if z+lap>c+.01 and z<d-.01: X=[q for s,e in X for q in((s,min(e,a)),(max(s,b),e)) if q[1]-q[0]>.01]
        for s,e in X:
            k=s
            while k<e-.01: q=min(e,k+U(1.8,3.4)); q=e if e-q<.3 else q; L.append(((k+q)/2,y,z+lap/2,q-k-.002,.018,lap+.022,(face*.12,0,U(-.0008,.0008)))); k=q
        z+=lap
    return boxes(L,m,.002,'siding')
def bugs(n,lo,hi,e=3): return drop(n,lambda:[U(lo[k],hi[k]) for k in range(3)],glow('bugm',(1,.85,.55),e),.0025,.005)
def smoke(P,r=(.004,.012,.03,.05),d=1.6): M=volm('smk',d*8,(9,(1,1,.5),.42,.70),(1,1,1),.3); o=tube(P,r,M,14,8,'smoke'); return o
def run(V,pre):
    k=os.environ.get('SC','full'); k,_,one=k.partition('.'); f,vs=V[k]; f()
    for v in vs:
        if one and v[0]!=one: continue
        if len(v)>6: v[6]()
        shoot(pre+v[0],v[1],v[2],v[3],v[4],v[5],6); print('saved',v[0])
# ================= 1 syringe tray =================
def tray9():
    "bedside trolley, top at z 0. Syringe lies on gauze along x, plunger end at x .10. HAND comes in from the right (+x) or from above"
    cooltint(.05); st=steel(); ln=clothm('linen9',(.52,.50,.45)); G=glass(); lq=glass('hot',(.95,.010,.008),0,1.33,.8,2.6)
    box((0,.2,-.012),(1.4,1.0,.022),aged('trol',(.26,.27,.27),(.09,.08,.07),(.14,.40),.8,2,bump=.12),.004); loft(.36,.215,.030,[(-.012,.0005),(-.004,.002),(.002,.010),(.006,.026),(.012,.029),(.013,.0275),(.008,.0245),(.004,.009),(-.004,.0035),(-.012,.003)],st,(0,1),'tray')
    gz=clothm('gauze',(.60,.58,.53),2300,.25); foldc((-.005,.002,.0035),.235,.115,3,gz,.06,.0042); foldc((-.115,.060,.0035),.075,.055,5,gz,.5,.004)
    z=.0275; O=[]; r=.0092; O+=[lathe([(0,0),(.0032,.0005),(.0036,.007),(.0085,.011),(r,.014),(r,.104),(.0150,.1045),(.0150,.1065),(r-.0014,.1068),(r-.0014,.0145),(.002,.0115),(0,.0112)],G,n=48),lathe([(0,.0118),(.0022,.0122),(r-.0016,.0150),(r-.0016,.076),(0,.0765)],lq,n=40),lathe([(0,.0768),(r-.0016,.077),(r-.0017,.0875),(.0030,.0885),(.0030,.128),(.0105,.1285),(.0110,.1305),(.0100,.1325),(0,.1328)],glass('plg',(.90,.93,.93),.02),n=40),lathe([(0,-.013),(.0014,-.0128),(.0022,-.010),(.0024,-.004),(.0042,-.003),(.0044,.0015),(.0036,.003)],aged('hub',(.42,.30,.13),(.10,.07,.03),(.15,.4),1,9),n=24),rod((0,0,-.050),(0,0,-.012),.00042,st)]
    for i in range(21):
        k=.020+i*.0040; a=.95 if i%5==0 else .52; vs=[((r+.00012)*math.cos(t),(r+.00012)*math.sin(t),k+q) for t in np.linspace(HP-a*.8,HP+a*.8,12) for q in(0,.00045)]; O.append(mesh(vs,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(11)],black,'mark',0))
        if i%5==0: t=T(str(i//5),((r+.0003)*math.cos(HP-1.0),(r+.0003)*math.sin(HP-1.0),k),.0042,black,(-HP,HP,0),'sans','CENTER',.00002); O.append(t)
    e=grp(O,(-.052,-.018,z),(0,HP,.10),'syringe'); point((.005,-.012,z+.022),.045,RED,.012); point((-.02,.03,z+.012),.02,RED,.01)
    lathe([(0,0),(.0105,0),(.0110,.002),(.0110,.026),(.0070,.031),(.0070,.036),(.0085,.037),(.0085,.041),(.0060,.041),(.0060,.031),(.0098,.026),(.0098,.003),(0,.002)],G,(.120,.055,.004),n=40); lathe([(0,.004),(.0096,.004),(.0096,.015),(0,.0152)],glass('salin',(.92,.95,.94),0,1.33),(.120,.055,.004),n=30); lathe([(0,.050),(.0072,.049),(.0076,.041),(.0055,.036),(0,.036)],aged('rubs',(.10,.05,.035),r=(.5,.8),sc=9),(.120,.055,.004),n=24)
    cot=clothm('cotw',(.62,.60,.56),300); [ball((-.125+U(-.02,.02),-.055+U(-.012,.012),.011+U(0,.004)),U(.008,.011),cot,(1,U(.8,1),U(.7,.9))) for _ in range(5)]; tube([(.13,-.072,.006),(.09,-.076,.007),(.06,-.074,.0065),(.03,-.066,.006)],(.0022,.0028,.0024,.0006),st,10,6); tube([(.13,-.080,.006),(.09,-.078,.0075),(.06,-.076,.0065),(.03,-.067,.006)],(.0022,.0028,.0024,.0006),st,10,6)
    drop(60,lambda:(U(-.16,.16),U(-.09,.09),.0036),glass('dew',(.95,.97,.97),0,1.33),.0004,.0013)
    # patient's sleeve on a pillow behind, cuff toward the lens on the left
    sm=clothm('sleeve',(.36,.40,.44),700); cush((.10,.42,.02),(.75,.36,.10),ln,.48,(0,0,.05),.02)
    sl=grid(48,70,lambda u,v:(-.22+v*.62,.36+.02*v+(.050+.020*v)*math.cos(u*6.283)*(1+.10*nz.noise(V3((v*7,u*3,0)))),.105+.035*v+(.040+.022*v)*math.sin(u*6.283)*(1+.12*nz.noise(V3((v*9,u*3,5))))+.006*math.sin(v*44+3*math.sin(u*6.283))),sm,'sleeve'); lathe([(.051,0),(.054,.004),(.054,.048),(.050,.052),(.047,.004)],sm,(-.225,.362,.105),n=48).rotation_euler=(0,HP,0); ball((-.196,.310,.112),.006,mat('btn',(.55,.52,.46),.3),(1,.4,1)); ball((-.232,.362,.105),.045,black,(.2,1,1))
    area((-.35,.42,.55),(0,0,.01),5.5,.16,(1,.90,.76)); spot((.55,.75,.35),(0,0,.03),7,40,COOL,.9,.03); area((.1,-.5,.5),(0,.1,.02),.35,.4,(.8,.88,1)); dust(26,(-.2,-.1,.05),(.2,.3,.22),.7)
# ================= 2 casing in the assembly hall =================
def bomb9():
    """floor z 0. Casing axis along y, open mouth toward the camera at y 0, centre z 1.62, radius 1.22. STAND WORKER at (.35..1.0,-1.6), free floor y -5..-0.6"""
    cooltint(.09,(.30,.42,.60)); wc=aged('wetc',(.105,.105,.105),(.030,.030,.032),(.03,.48),0,.55,chip=(.05,.05,.05),bump=.35); grid(2,2,lambda u,v:(-9+18*u,-9+24*v,0),wc,'floor'); bw=plas('hallw',(.17,.18,.185),(.075,.09,.088),1.7,k=.6); wall((-6.2,9),(6.2,9),8,bw); wall((-6.2,-9),(-6.2,9),8,bw); wall((6.2,-9),(6.2,9),8,bw); box((0,0,8),(12.6,18.5,.2),black,0)
    I=irn(); C=aged('case2',(.050,.056,.052),(.10,.065,.040),(.18,.50),.75,1.1,streak=.5,chip=(.22,.21,.19),bump=.25); cz=1.62; E=[]
    sh=lathe([(.62,.02),(.66,-.02),(1.08,-.02),(1.13,.02),(1.16,.10),(1.22,.32),(1.24,.9),(1.20,1.8),(1.02,2.7),(.72,3.3),(0,3.5)],C,n=128,sub=3); E.append(sh); E.append(lathe([(1.095,-.035),(1.145,-.035),(1.150,.02),(1.09,.02),(1.095,-.035)],I,n=128))
    lay=[(.62,.0,.60,'lay1',(.24,.235,.22)),(.52,.14,.46,'lay2',(.10,.095,.09)),(.42,.28,.36,'lay3',(.20,.19,.18)),(.31,.42,.25,'lay4',(.055,.055,.06))]
    for r0,y0,r1,n_,c in lay: E.append(lathe([(r0+.03,y0),(r0,y0-.004),(r1+.02,y0+.01),(r1,y0+.03),(r1-.02,y0+.16)],aged(n_,c,tuple(x*.4 for x in c),(.12,.42),.85,3,chip=(.03,.03,.03)),n=96))
    E.append(lathe([(.25,.50),(.20,.66),(0,.74)],aged('lay4',(0,0,0)),n=64)); nuc=ball((0,0,.52),.155,glow('core',(1,.016,.008),16)); nuc.visible_shadow=False; E.append(nuc)
    rv=ball((0,0,-88),.020,I,(1,1,.6)); bt=lathe([(0,.022),(.018,.022),(.021,.014),(.021,0)],I,(0,0,-89),n=6)
    for i in range(40): a=i/40*6.283; E.append(_cp(rv,(1.115*math.cos(a),1.115*math.sin(a),-.040)))
    for i in range(20): a=i/20*6.283+.05; E.append(_cp(bt,(.74*math.cos(a),.74*math.sin(a),-.024),(math.pi,0,0)))
    for z in(.42,1.25,2.05):
        R=float(np.interp(z,(.32,.9,1.8,2.7),(1.22,1.24,1.20,1.02))); E.append(lathe([(R+.002,z-.05),(R+.012,z-.048),(R+.012,z+.048),(R+.002,z+.05)],C,n=128))
        for i in range(56): a=i/56*6.283; E+=[_cp(rv,((R+.012)*math.cos(a),(R+.012)*math.sin(a),z+s*.030),None,.6) for s in(-1,1)]
    for a in(.6,2.5,3.9,5.4): E.append(tube([(math.cos(a)*.95,math.sin(a)*.95,-.02),(math.cos(a)*.93,math.sin(a)*.93,-.09),(math.cos(a+.12)*.80,math.sin(a+.12)*.80,-.09),(math.cos(a+.18)*.66,math.sin(a+.18)*.66,.02),(math.cos(a+.2)*.50,math.sin(a+.2)*.50,.10)],(.011,)*5,mat('cabl',(.012,.011,.011),.6) if not once('cabl') else once('cabl'),10,8))
    g=grp(E,(0,0,cz),(-HP,0,0),'casing'); chk=mat('chalk',(.60,.60,.56),.95)
    for s,x,z,q in(('UNIT 3',-.42,2.43,.15),('CHECK >',.62,2.32,.085)): t=T(s,(x,-.030,z),q,chk,(HP,U(-.05,.05),0),'hand','CENTER')
    # cradle, hoist, cables
    ye=aged('cradle',(.20,.165,.075),(.06,.045,.025),(.35,.7),.2,1.6,streak=.6,chip=(.05,.045,.04)); wd=oak()
    for y in(.55,2.05): boxes([(s*.98,y,.42,.16,.18,.84,(0,s*.30,0)) for s in(-1,1)]+[(0,y,.10,2.6,.20,.20),(0,y,.33,1.5,.18,.12)],ye,.012)
    boxes([(s*1.18,1.3,.08,.18,2.6,.16) for s in(-1,1)],ye,.012); [box((s*.72,y,.62),(.30,.22,.09),wd,.01,(0,s*-.72,0)) for s in(-1,1) for y in(.55,2.05)]
    boxes([(0,1.3,6.35,12.4,.24,.05),(0,1.3,6.75,12.4,.24,.05),(0,1.3,6.55,12.4,.04,.40)],I,.006); hk=aged('hoist',(.24,.17,.05),(.07,.05,.025),(.3,.6),.2,2,chip=(.05,.045,.04)); cush((0,1.3,5.95),(.62,.42,.46),hk,.25,lump=0); [chain((x,1.3,5.7),(x,1.3,3.45),I,.040,.010) for x in(-.11,.11)]; chain((.42,1.05,5.8),(.42,1.05,1.9),I,.020,.005); chain((.50,1.05,5.8),(.50,1.05,2.1),I,.020,.005); box((0,1.3,3.38),(.36,.16,.20),hk,.02); tube([(0,1.3,3.28),(0,1.3,3.16),(.09,1.3,3.06),(.0,1.3,2.95),(-.09,1.3,3.02)],(.030,.028,.034,.028,.010),I,16,8)
    [tube([(0,1.3,3.02),(s*.6,1.3,2.86),(s*1.12,1.3,2.30)],(.020,)*3,mat('sling',(.30,.24,.13),.9) if not once('sling') else once('sling'),10,8) for s in(-1,1)]
    cb=once('cabl'); tube([(1.15,-.05,.9),(1.5,-.4,.10),(2.2,-1.2,.03),(3.0,-1.0,.03),(4.6,-2.2,.03),(5.9,-1.6,.25)],(.022,)*6,cb,12,12); tube([(-.9,-.06,1.0),(-1.5,-.5,.05),(-1.9,-1.7,.03),(-2.9,-1.3,.03),(-5.9,.4,.4)],(.022,)*5,cb,12,12); T('KEEP CLEAR',(-.9,-1.15,.004),.26,flake('paintw',(.42,.40,.34),.52,9) if not once('paintw') else once('paintw'),(0,0,0),'sans','CENTER'); boxes([(0,-1.45,.003,5.2,.07,.002),(-2.6,.5,.003,.07,3.9,.002),(2.6,.5,.003,.07,3.9,.002)],once('paintw'),0)
    # tool trolley close to the lens, drums and rack at the back
    boxes([(-1.42,-4.35,z,.70,.46,.025) for z in(.28,.80)]+[(-1.42+a*.34,-4.35+b*.22,.45,.03,.03,.86) for a in(-1,1) for b in(-1,1)],I,.004); cush((-1.46,-4.36,.885),(.36,.20,.14),aged('toolb',(.045,.075,.075),(.05,.035,.025),(.3,.6),.4,3,chip=(.20,.18,.15)),.12,lump=0); rod((-1.63,-4.36,.985),(-1.29,-4.36,.985),.010,I); [rod((-1.22+i*.045,-4.47,.822),(-1.19+i*.045,-4.24,.822),.009,steel()) for i in range(3)]
    dr=aged('drum',(.09,.10,.095),(.09,.05,.028),(.35,.7),.5,1.6,streak=.6,chip=(.13,.07,.04)); [lathe([(0,0),(.29,0),(.29,.29),(.303,.30),(.29,.31),(.29,.58),(.303,.59),(.29,.60),(.29,.87),(.30,.885),(.28,.885),(.27,.865),(0,.865)],dr,(x,y,0),n=48) for x,y in((-3.4,2.6),(-4.1,3.1),(-3.6,3.6),(3.9,4.4),(4.4,3.8))]
    [hood((x,y,5.2),aged('hoodm',(.045,.055,.05),r=(.2,.5),sc=3),e,(1,.86,.66),.30,2.8,96,.08) for x,y,e in((-3.2,-.8,1500),(3.4,4.8,900))]; spot((-1.6,-4.6,5.6),(.1,.2,1.5),1250,44,(1,.90,.76),.8,.12); spot((3.8,4.6,4.6),(.2,.4,2.0),1500,46,COOL,.8,.2); point((0,.25,cz),46,RED,.12); spot((0,.3,cz),(0,-3,.0),520,95,RED,1,.12); fogb(.018,(0,-.5,4),(12.3,17,8))
# ================= 3, 5, 7 ward =================
def ward9(cur=False):
    """room x -2.3..2.3, back wall y 4.2, open toward the camera. Bed long axis x at (.05,2.55), top z .58.
    SIT PATIENT at (.15,2.80) facing +y (back to us). Door on the back wall x 1.0..1.85, floor clear y -1..1.9"""
    cooltint(.085,(.42,.50,.66)); W=plas('wardw',(.34,.37,.34),(.115,.165,.150),1.25); F=tilem('wardf',(.27,.265,.24),(.085,.10,.095),.305,r=(.06,.38)); grid(2,2,lambda u,v:(-2.4+4.8*u,-3+7.4*v,0),F,'floor'); wall((-2.3,4.2),(2.3,4.2),3.1,W,[(3.28,4.17,0,2.12)]); wall((-2.3,-3),(-2.3,4.2),3.1,W,[(4.3,5.5,1.05,2.45)]); wall((2.3,-3),(2.3,4.2),3.1,W); box((0,.6,3.15),(4.8,7.6,.1),aged('ceil9',(.30,.30,.27),(.13,.115,.09),(.7,.9),0,.8,chip=(.10,.09,.08)),0)
    boxes([(0,4.13,.07,4.6,.03,.14),(-2.23,.6,.07,.03,7.2,.14),(2.23,.6,.07,.03,7.2,.14)],aged('skirt',(.085,.115,.105),(.03,.03,.025),(.3,.6),0,2,chip=(.20,.18,.15)),.006); T_=aged('trimw',(.33,.34,.30),(.12,.10,.075),(.3,.6),0,1.6,streak=.4,chip=(.09,.07,.05))
    # door ajar with frosted pane, red lamp above
    dx=.98; boxes([(dx-.05,4.12,1.09,.09,.07,2.18),(dx+.94,4.12,1.09,.09,.07,2.18),(dx+.445,4.12,2.17,1.08,.07,.10)],T_,.006); D=[boxes([(.05,0,1.05,.10,.042,2.08),(.83,0,1.05,.10,.042,2.08),(.44,0,.55,.70,.030,.62),(.44,0,.12,.70,.042,.24),(.44,0,.95,.70,.042,.16),(.44,0,2.02,.70,.042,.14)],T_,.004),box((.44,0,1.49),(.70,.006,.94),glass('frost',(.80,.86,.88),.38,1.2,.8),0)]+[lathe([(0,.055),(.02,.054),(.026,.040),(.012,.022),(.010,0)],brass(),(.80,-.02,1.0),n=28)]; D[-1].rotation_euler=(HP,0,0); grp(D,(dx,4.20,0),(0,0,.30),'warddoor'); area((dx+.5,5.6,1.7),(dx+.2,3.6,.6),62,.9,(.72,.84,1)); box((dx+.4,6.4,1.5),(3,.05,3),mat('hallg',(.13,.17,.18),.8,e=.7),0)
    I=irn(); boxes([(dx+.445,4.10,2.36,.20,.05,.10)],I,.01); b=lathe([(0,.105),(.030,.100),(.052,.070),(.056,.02),(.056,0)],glow('redlamp',(1,.018,.012),7),(dx+.445,4.06,2.36),n=32,sub=2); b.rotation_euler=(HP,0,0); [torus((dx+.445,4.06-.02-i*.03,2.36),.059-.006*i,.003,I,(HP,0,0)) for i in range(3)]; point((dx+.445,3.88,2.36),9,RED,.05)
    clock((-.35,4.11,2.28),.17,t=(4,37)); tube([(-1.95,4.12,3.1),(-1.95,4.12,1.6),(-1.95,4.12,.1)],(.028,)*3,T_,14); rod((-1.9,4.12,2.9),(dx+.4,4.12,2.9),.010,I); rod((dx+.445,4.12,2.9),(dx+.445,4.12,2.40),.010,I)
    ibed((.05,2.55,0),dent=.05); ta=enam(); boxes([(-1.42,2.95,.72,.42,.40,.022),(-1.42,2.95,.24,.40,.38,.018)]+[(-1.42+a*.19,2.95+c*.18,.36,.022,.022,.72) for a in(-1,1) for c in(-1,1)],ta,.004); jug((-1.50,3.02,.732),.23); tumbler_((-1.33,2.88,.732)); foldc((-1.42,2.95,.25),.30,.22,3,clothm('linen9',(0,0,0)))
    slipper((.62,1.88,0),.35); slipper((.75,1.92,0),.18); drip((1.28,3.05,0)); screenf((-2.25,.55,0),-.25,2,.60)
    # window with blind, night light
    boxes([(-2.26,1.3+1.2*t,1.75,.07,.07,1.46) for t in(0,.5,1)]+[(-2.26,1.9,z,.07,1.26,.07) for z in(1.05,1.75,2.45)]+[(-2.20,1.9,1.02,.16,1.36,.035)],T_,.005); area((-3.4,1.9,2.4),(.2,2.3,.4),170,1.1,(.55,.70,1))
    if not cur: hood((.0,2.35,2.28),aged('hoodw',(.33,.34,.31),r=(.2,.45),sc=3),120,WARM,.17,.85,125,.05); area((1.6,-2.2,2.6),(.1,2.5,.6),14,1.2,(.8,.88,1))
    clip=[box((0,0,0),(.225,.32,.006),oakv(),.004),box((0,.150,.007),(.09,.022,.010),steel(),.003),tube([(-.02,.155,.012),(0,.168,.014),(.02,.155,.012)],(.002,)*3,steel(),8,6),doc(.205,.275,[('PATIENT RECORD',0,.108,.0088,None,'CENTER'),('NAME',-.086,.082,.0062),('CAL-1',-.045,.080,.0225,redink(),'LEFT')]+[(a,-.086,.052-i*.0165,.0054) for i,a in enumerate(('WARD    B','ADMITTED   MAY','ATTENDING  . . . . . .','SECTION    7','REMARKS'))]+[('~',[(-.086,-.046-i*.019,0),(-.02,-.0455-i*.019,0),(U(.02,.085),-.046-i*.019,0)],.0007,inkm()) for i in range(4)]+[('~',[(-.048,.0665),(.0,.0672),(.042,.0662)],.0013,redink())],(0,-.008,.0035),0,None,.012,3)]
    st_=tube([(.075,.155,.008),(.100,.06,.010),(.094,-.06,.012),(.106,-.15,.010)],(.0011,)*4,mat('strg',(.40,.34,.24),.9),6,8); pc=pencil(); pc.location=(.106,-.15,.011); pc.rotation_euler=(0,HP,-HP+.12); clip+=[st_,pc]; e=grp(clip,(1.055,2.42,.62),(0,0,0),'chart'); e.rotation_euler=Euler((HP-.10,0,HP)).copy(); tube([(1.04,2.40,.76),(1.02,2.42,.80),(1.05,2.44,.76)],(.0022,)*3,steel(),8,6)
    if cur:
        rail_curtain(-1.95,1.75,1.35,2.30,sheer('curt9',(.56,.55,.49),.72),.14,11); [tube([(x,1.35,2.35),(x,1.35,3.1)],(.008,)*2,steel(),10,2) for x in(-1.6,1.4)]; spot((.35,4.0,1.15),(.05,1.2,1.10),330,62,(1,.86,.66),.5,.045); q=ball((.35,4.02,1.15),.05,glow('bulbW',(1,.74,.44),22)); tube([(.35,4.05,1.15),(.40,4.06,.5),(.9,3.9,.02),(2.2,3.7,.02)],(.006,)*4,irn(),8,8)
def tumbler_(l,full=.05,liq=('salin',(.92,.95,.94))):
    G=glass(); return grp([lathe([(0,0),(.031,0),(.033,.003),(.037,.105),(.0355,.105),(.0315,.008),(0,.007)],G,n=40)]+([lathe([(0,.0073),(.0312,.0083),(.0312+.0040*full/.1,full),(0,full-.0004)],glass(liq[0],liq[1],0,1.33),n=36)] if full else []),l,name='glass')
def ward_red(): spot((.35,3.98,1.2),(.05,1.2,1.2),900,75,RED,.6,.05)
# ================= 4 the house being painted =================
def house9():
    """house front in the plane y 0 (x -5..2.4), ground z 0 falling to a bay at the right. Ladder foot (.55,-1.35), rests at z 3.9.
    STAND PAINTER on the rung at z 1.75, facing +y"""
    sky((.62,.46,.32),(.17,.25,.36),(.75,.8,.16),(1,.72,.42),.9,8,.62,.35); old=aged('oldsid',(.27,.255,.225),(.10,.085,.065),(.6,.9),0,1.1,isl=.10,streak=.7,chip=(.13,.085,.05)); new=aged('newsid',(.60,.585,.54),(.42,.39,.34),(.22,.45),0,1.4,isl=.03,bump=.12); win=[(-2.55,-1.45,1.15,3.05),(-2.55,-1.45,4.4,6.2),(1.05,1.05,0,0)]
    siding(-5,.18,.42,6.6,0,new,win); siding(.18,2.4,.42,6.6,0,old,[(1.15,1.95,1.35,3.05)]); box((-1.3,3.1,3.3),(7.36,6.1,6.6),mat('hbody',(.20,.19,.17),.9),0); boxes([(2.42,-.02,3.4,.14,.14,6.4),(-1.3,-.35,6.72,8.0,.95,.10),(-1.3,-.80,6.72,8.1,.10,.20)],aged('trimh',(.52,.50,.45),(.24,.20,.15),(.3,.6),0,1.5,streak=.4,chip=(.13,.09,.06)),.008); box((-1.3,-.03,.22),(7.4,.10,.44),aged('stone',(.17,.16,.145),(.06,.055,.045),(.5,.8),0,1.2),.01)
    Th=once('trimh'); cu=clothm('curt',(.40,.36,.28)); grp(made(_sash,1.02,1.72,None,cu,Th),(-2.0,-.02,1.22),(0,0,0)); grp(made(_sash,.74,1.55,None,cu,Th),(1.55,-.02,1.42),(0,0,0)); grp(made(_sash,1.02,1.62,None,cu,Th),(-2.0,-.02,4.48),(0,0,0))
    # wet brush edge where the new coat stops
    nw=aged('newsid',(0,0,0)); [box((.18+U(-.02,.10),-.014,.50+i*.115),(U(.10,.34),.006,.085),nw,.003,(-.12,0,0)) for i in range(52)]
    lw=aged('ladw',(.22,.150,.085),(.09,.065,.04),(.5,.85),0,1.5,grain=(30,30,3),chip=(.55,.53,.48)); A=V3((.55,-1.35,0)); B_=V3((.55,-.09,4.1)); d=(B_-A).normalized(); an=math.atan2(B_.y-A.y,B_.z-A.z)
    for s in(-1,1): box((A+B_)/2+V3((s*.21,0,0)),(.032,.070,(B_-A).length+.3),lw,.006,(-an,0,0))
    [rod(A+d*(.30+i*.29)+V3((-.23,0,0)),A+d*(.30+i*.29)+V3((.23,0,0)),.017,lw) for i in range(14)]
    rag=foldc(A+d*3.35+V3((.12,-.05,-.02)),.16,.13,2,clothm('ragc',(.42,.36,.30),500),.3,.012); hk=A+d*2.98+V3((-.16,-.06,-.02)); can=lambda l,full=True:grp([lathe([(0,0),(.082,0),(.084,.004),(.083,.176),(.086,.182),(.080,.184),(.074,.176)],aged('tinp',(.36,.36,.35),(.14,.11,.08),(.2,.5),.8,3),n=48),lathe([(0,.150),(.080,.151)],aged('wetp',(.62,.61,.57),(.55,.53,.50),(.05,.12),0,4,bump=.05),n=40),box((0,-.0835,.09),(.09,.003,.10),papm(),.001),tube([(-.083,0,.168),(-.075,-.05,.245),(0,-.075,.275),(.075,-.05,.245),(.083,0,.168)],(.0022,)*5,irn(),8,8)]+[tube([(math.cos(a)*.0855,math.sin(a)*.0855,.182),(math.cos(a)*.0865,math.sin(a)*.0865,.12),(math.cos(a)*.0862,math.sin(a)*.0862,.182-l_)],(.007,.0055,.007),once('wetp'),8,5) for a,l_ in((-1.9,.11),(-1.2,.07),(-.7,.14),(-2.7,.05))],l,name='can')
    can(hk+V3((0,-.10,-.30))); tube([hk+V3((0,-.02,.02)),hk+V3((0,-.09,.03)),hk+V3((0,-.105,-.02))],(.004,)*3,irn(),8,6)
    # ground, drop cloth, tins with the red lid
    hf=lambda x,y:-.10*np.maximum(0,np.asarray(x)-2.6)**1.3*.55-.02*np.maximum(0,-np.asarray(y)-6)+.02*(fbm(np.asarray(x)*1.3,np.asarray(y)*1.3)-.5); ground(-9,30,-9,60,160,160,hf,soil('dirt9',(.10,.075,.045),(.18,.145,.090),2)); grassy((-.35,-4.3),70000,14,.75,hf,lambda x,y:(y<-.25)&(np.hypot((x-.2)/1.25,(y+1.3)/.62)>1)|(x>2.6),.13,.0045,grassm('grassd',(.10,.115,.040),(.24,.21,.10),(.36,.31,.17)),rmin=.4)
    dc=clothm('dropc',(.46,.42,.34),420); grid(60,34,lambda u,v:(-1.05+u*2.5,-1.90+v*1.2,.030+.020*abs(nz.noise(V3((u*7,v*5,1))))+.010*nz.noise(V3((u*19,v*13,4)))),dc,'dropcloth',solid=.003); sp=once('wetp')
    for _ in range(46): x,y=U(-.9,1.3),U(-1.8,-.8); s=U(.004,.018); ball((x,y,.040+.012*abs(nz.noise(V3((x*3,y*4,1))))),s,sp,(1,U(.7,1.2),.12))
    can((-.35,-1.55,.045)); can((-.62,-1.32,.045)); rl=aged('lidr',(.46,.010,.012),(.16,.01,.01),(.2,.45),.2,4,chip=(.35,.34,.32)); grp([lathe([(0,.004),(.060,.004),(.064,.001),(.070,.001),(.074,.010),(.082,.011),(.084,.006),(.084,0)],rl,n=56)],(-.10,-1.63,.050),(.05,-.04,0)); grp([box((0,0,0),(.075,.022,.020),lw,.006),lathe([(.012,0),(.015,.03),(.010,.09),(.014,.15),(0,.155)],lw,(0,0,.01),n=20),box((0,0,-.045),(.072,.018,.075),sp,.006)],(-.36,-1.62,.232),(1.35,.2,.5),'brush'); box((-.36,-1.70,.222),(.05,.10,.004),sp,.001)
    wt=sea(20,14,(.62,.46,.32),50,(4,6),.10,160,2); wt.location.z=-3.2; hm=haze(soil('hill9',(.075,.070,.040),(.15,.125,.070),.02),(.60,.47,.36),420,.9); ground(-40,260,150,420,120,60,lambda x,y:-4+46*np.exp(-((x-70)/48)**2-((y-300)/70)**2)+34*np.exp(-((x-150)/60)**2-((y-330)/80)**2)+22*np.exp(-((x-5)/40)**2-((y-280)/60)**2)+3*fbm(x*.03,y*.03),hm)
    sun((.62,-.75,.42),3.1,(1,.80,.56),1.5); area((-3,-5,1.4),(.3,0,2.4),40,2,(.7,.82,1))
def sea(x,y,hor,sz=60,rep=(8,12),wave=.35,d=120,seed=1):
    M,L,q=base('sea',(.010,.020,.026),.10,IOR=1.33); f=noi(M,co(M),9,6,.65); bump(M,q,[(f,.35,.05)]); haze(M,hor,d); me=bpy.data.meshes.new('sea'); me.from_pydata([(0,0,0),(1,0,0),(1,1,0)],[],[(0,1,2)]); o=bpy.data.objects.new('sea',me); S.collection.objects.link(o); me.materials.append(M); m=o.modifiers.new('o','OCEAN'); m.geometry_mode='GENERATE'; m.size=1; m.spatial_size=sz; m.resolution=9; m.viewport_resolution=9; m.repeat_x,m.repeat_y=rep; m.wave_scale=wave; m.choppiness=.9; m.wind_velocity=9; m.random_seed=seed; m.time=2; o.location=(x-sz*rep[0]/2,y,0); return o
def flake(name,c,amt=.60,sc=22):
    if once(name): return once(name)
    M,L,q=base(name,c,.7); f=noi(M,co(M),sc,10,.72); t=N_(M,'ShaderNodeBsdfTransparent'); x=N_(M,'ShaderNodeMixShader'); L.new(thr(M,f,amt,amt+.03),x.inputs[0]); L.new(q.outputs[0],x.inputs[1]); L.new(t.outputs[0],x.inputs[2]); L.new(x.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); return M
# ================= 6 patient cards =================
def leather9(): return leather('blot',(.030,.045,.036),(.10,.10,.08),.5,.4) if not once('blot') else once('blot')
def blotter(l=(0,0,0),w=.62,d=.44,rz=0):
    gp=aged('blotp',(.14,.165,.13),(.06,.06,.045),(.85,.95),0,3); return grp([box((0,0,.002),(w,d,.004),gp,.001)]+[box((s*(w/2-.03),0,.003),(.07,d+.006,.0055),leather9(),.0015) for s in(-1,1)]+[ribbon([(U(-.2,.2),U(-.14,.14),.0042),(U(-.2,.2),U(-.14,.14),.0042)],U(.0008,.002),inkm()) for _ in range(0)],l,(0,0,rz),'blotter')
def pcard(l,rz=0,tab=0,red_=False,k=0):
    m=papm('cardm%d'%(k%3),[(.56,.50,.38),(.50,.46,.36),(.58,.53,.43)][k%3],.6); r=redink(); I=inkm(); O=[box((0,0,0),(.150,.100,.0006),m,.0003),box((-.052+tab*.026,.0535,0),(.024,.010,.0006),papm('tabr',(.46,.010,.012),.4) if red_ else m,.0003),box((0,.030,.0004),(.140,.0005,.00006),r if red_ else mat('rule',(.20,.10,.09),.9) if not once('rule') else once('rule'),0)]+[box((0,.018-i*.0115,.0004),(.140,.0003,.00005),once('rul2') or mat('rul2',(.16,.20,.26),.9),0) for i in range(6)]+[T('NO.  %03d'%(11+k*7%89),(-.066,.038,.0004),.0058,I),T('NAME',(-.066,.0225,.0004),.0042,I)]+[ribbon([(-.045+j*.012,.0215+U(-.002,.002),.0002) for j in range(6)],.0007,I) if red_ else box((-.02,.0225,.0004),(.045,.0044,.00005),I,0)]
    if red_: O.append(stamp('SELECTED',.022,-.022,.0145,r,.16))
    return grp(O,l,(0,0,rz),'card')
def cards9():
    "desk top z 0, cards in the lamp pool round (0,0). HAND enters from the bottom right; chosen card at (.045,-.02)"
    cooltint(.045); top(-.8,.8,-.6,.7,0,w=.17); blotter((0,-.01,0),.66,.46); k=0
    for j in range(3):
        for i in range(3):
            k+=1; x,y=-.185+i*.185+U(-.006,.006),.140-j*.142+U(-.004,.004)
            if (i,j)==(1,1): pcard((x+.035,y-.022,.0125),.10,1,True,k)
            else: pcard((x,y,.0052),U(-.05,.05),k%4,False,k)
    ashtray().location=(-.345,-.02,0); dlamp((.40,.34,0),-.86,7.5,h=.42,reach=.23); sp=[box((0,0,.007),(.115,.075,.014),irn(),.004),box((0,0,.0145),(.100,.060,.003),aged('padr',(.10,.004,.006),r=(.4,.7),sc=5),.001),box((.012,.082,.006),(.115,.075,.010),irn(),.004,(.12,0,.05))]; grp(sp,(.335,-.10,0),(0,0,-.25),'pad'); grp([lathe([(0,.014),(.016,.014),(.016,.022),(.008,.028),(.007,.045),(.015,.062),(.012,.075),(0,.078)],oakv(),n=28,sub=2),box((0,0,.007),(.062,.022,.014),oakv(),.002)],(.345,-.235,0),(0,0,.4),'stamp')
    cb=[box((0,0,.055),(.175,.30,.11),oak(),.004),box((0,0,.108),(.155,.28,.012),black,0)]+[pcd for pcd in[box((0,-.12+i*.0125,.095),(.148,.0008,.092),papm('cardm%d'%(i%3),(.56,.50,.38)),0,(-.22+U(-.03,.03),0,0)) for i in range(20)]]; grp(cb,(-.41,.27,0),(0,0,.22),'cardbox'); pen((.05,-.262,.006),.35); pc=pencil(); pc.location=(-.30,-.20,.005); pc.rotation_euler=(0,HP,.9); cup((.20,.335,0),.7); [ring for ring in[lathe([(.034,.0003),(.035,.0006),(.037,.0006),(.038,.0003)],aged('ringm',(.045,.022,.010),r=(.2,.5),sc=9),(-.21,.30,.0002),n=48)]]
    spot((-.7,.9,.7),(0,0,0),9,45,COOL,1,.06); crumbs_(60,-.30,-.05,.0008,.05,once('ash')); drop(50,lambda:(U(-.4,.4),U(-.3,.4),.0052),mat('fl',(.5,.48,.42),.9),.0002,.0007)
# ================= 8 lab desk =================
def microscope(l,rz=0,e=.6):
    B=aged('brassm',(.50,.32,.11),(.10,.065,.028),(.12,.42),1,4,bump=.12); K=aged('japan',(.014,.014,.015),(.05,.035,.02),(.10,.35),.2,4,chip=(.30,.20,.08)); O=[tube([(-.055,-.085,.012),(-.060,-.01,.012),(-.035,.060,.013),(0,.075,.014),(.035,.060,.013),(.060,-.01,.012),(.055,-.085,.012)],(.013,.015,.017,.018,.017,.015,.013),K,20,8),box((0,.062,.055),(.030,.036,.09),K,.008),ball((0,.062,.108),.022,B,(1,1,1)),rod((-.030,.062,.108),(.030,.062,.108),.010,B)]
    A=[tube([(0,0,0),(0,.028,.05),(0,.030,.11),(0,-.005,.165),(0,-.040,.170)],(.014,.015,.015,.013,.013),K,18,10),box((0,-.055,-.005),(.090,.090,.006),K,.003),lathe([(.0235,.0005),(.026,.002),(.012,.0036)],B,(0,-.055,-.004),n=40),rod((0,-.055,.075),(0,-.055,.235),.0145,B),lathe([(.0148,0),(.0175,.003),(.0175,.012),(.0148,.015)],B,(0,-.055,.218),n=36),rod((0,-.055,.23),(0,-.055,.272),.0118,B),lathe([(.0118,0),(.0150,.004),(.0158,.012),(.0110,.016),(0,.0155)],K,(0,-.055,.270),n=32),lathe([(0,0),(.018,.002),(.022,.012),(.010,.020),(0,.021)],B,(0,-.055,.060),n=36),rod((0,-.055,.030),(0,-.055,.062),.0072,B,.0095),rod((0,-.055,.022),(0,-.055,.030),.0040,B,.0070),rod((.010,-.062,.050),(.032,-.075,.040),.0065,B),torus((0,-.045,-.052),.021,.003,B,(1.1,0,0)),lathe([(0,0),(.019,.001)],glass('mir',(.9,.93,.95),.02),(0,-.045,-.052),n=36)]+[lathe([(0,.012),(.013,.012),(.0145,.009),(.0145,.002),(.012,0),(0,0)],B,(s*.018,-.018,.168),n=36) for s in(-1,1)]
    for o in A[-2:]: o.rotation_euler=(0,HP,0)
    A+=[box((0,-.055,-.0008),(.076,.026,.0012),glass('slide',(.86,.95,.92),.0,1.4,.95),.0002),box((0,-.055,.0002),(.016,.016,.0004),aged('smear',(.22,.12,.15),r=(.2,.4),sc=20),0)]+[tube([(s*.030,-.030,.002),(s*.032,-.050,.005),(s*.020,-.060,.002)],(.0018,)*3,B,8,6) for s in(-1,1)]
    O.append(grp(A,(0,.062,.112),(.18,0,0),'optics')); return grp(O,l,(0,0,rz),'microscope')
def lab9(word='BENIGN'):
    "bench top z 0. Microscope (-.12,.16), report page at (.09,-.09). HAND brings the page in from the right"
    cooltint(.05); top(-.9,.9,-.6,.8,0,aged('bench9',(.050,.034,.024),(.018,.013,.010),(.14,.45),0,1.4,isl=.12,grain=(3,38,38),chip=(.13,.085,.05)),.20); blotter((.02,-.10,0),.56,.38,-.03); microscope((-.13,.17,0),.55); I=inkm()
    doc(.216,.279,[('LABORATORY REPORT',0,.118,.0092,None,'CENTER'),('SPECIMEN   0417',-.085,.095,.0058),('RECEIVED   MAY',-.085,.083,.0058)]+body(-.085,.060,4,.0050,1.9,2,40)+[('FINDING',-.085,.010,.0060),(word,0,-.020,.0290,None,'CENTER')]+body(-.085,-.056,5,.0050,1.9,5,40)+[('~',[(.02,-.118),(.035,-.112),(.045,-.121),(.060,-.111),(.082,-.117)],.0008,I)],(.085,-.085,.0052),-.10,None,.014,5); doc(.216,.279,body(-.085,.10,20,.0050,1.9,1,40),(.10,-.075,.0045),.05,None,.006,8)
    b=[box((0,0,.016),(.105,.082,.030),oakv(),.003),box((0,.043,.052),(.105,.006,.075),oakv(),.003,(-.18,0,0))]+[box((-.042+i*.0060,0,.030),(.0011,.066,.024),glass('slide',(.86,.95,.92)),0) for i in range(15)]; grp(b,(.27,.17,0),(0,0,-.35),'slidebox'); cup((-.27,-.06,0),2.4); [box((-.02+i*.03,.045+.006*i,.0062+.0013*i),(.076,.026,.0012),glass('slide',(.86,.95,.92)),.0002,(0,0,.3*i)) for i in range(2)]
    grp([lathe([(0,0),(.030,0),(.033,.004),(.033,.045),(.014,.056),(.014,.066),(.012,.066),(.012,.056),(.030,.044),(.030,.005),(0,.004)],G_:=glass(),n=40),lathe([(0,.0045),(.0295,.005),(.0295,.028),(0,.0278)],aged('inkl',(.006,.008,.020),r=(.03,.08),sc=9),n=36),lathe([(0,.066),(.016,.066),(.017,.080),(0,.082)],irn(),n=28)],(.33,.02,0),name='inkpot'); pen((.235,-.175,.006),1.25); cb=irn(); lm=[lathe([(0,0),(.055,0),(.058,.008),(.018,.016),(.010,.03),(.009,.17),(0,.17)],cb,n=40),rod((0,-.045,.165),(0,.045,.165),.030,cb),lathe([(.024,0),(.026,.002),(.026,.012),(0,.013)],glass('lens9',(.95,.96,.92)),(0,-.047,.165),n=36)]; lm[-1].rotation_euler=(HP,0,0); grp(lm,(-.03,.36,0),(0,0,.30),'illum'); spot((-.03,.33,.165),(-.10,.12,.07),2.0,30,(1,.88,.66),.4,.012); ball((-.032,.312,.165),.018,glow('bulbW',(1,.74,.44),22),(1,.3,1))
    dlamp((-.42,.30,0),.75,8,h=.44,reach=.25); spot((.7,.9,.6),(0,0,.1),11,45,COOL,1,.05); box((0,1.05,.5),(3,.04,1.6),plas('labw',(.17,.19,.19),(.09,.11,.11),.25),0); area((.1,-.4,.7),(.08,-.08,0),1.1,.3,(1,.93,.84))
# ================= 9 x-ray of a walking man =================
def xmat(name,c,e,p=2.2,patch=False):
    "additive film look: edges glow, middle stays clear"
    M=bpy.data.materials.new(name); M.use_nodes=True; t=M.node_tree; t.nodes.clear(); L=t.links; o=N_(M,'ShaderNodeOutputMaterial'); em=N_(M,'ShaderNodeEmission'); em.inputs[0].default_value=(*c,1); f=N_(M,'ShaderNodeLayerWeight',Blend=.5).outputs['Facing']; w=N_(M,'ShaderNodeMath',operation='POWER'); L.new(f,w.inputs[0]); w.inputs[1].default_value=p; k=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(w.outputs[0],k.inputs[0]); k.inputs[1].default_value=e; k.inputs[2].default_value=e*.10; L.new(k.outputs[0],em.inputs[1])
    if patch: n=noi(M,co(M),11,6,.6); r=thr(M,n,.44,.56); L.new(mix(M,r,c,(1,.012,.006)),em.inputs[0]); k.inputs[2].default_value=e*.42
    a=N_(M,'ShaderNodeAddShader'); L.new(em.outputs[0],a.inputs[0]); L.new(N_(M,'ShaderNodeBsdfTransparent').outputs[0],a.inputs[1]); L.new(a.outputs[0],o.inputs[0]); return M
def xray9():
    "film plane x -.85..85, z 0..2; the figure walks toward +x in profile at y 0. Bones are pinned to the rig bones, so the same pins work on animated poses"
    from people import Person,fedora
    S.cycles.transparent_max_bounces=40; p=Person('male','xman'); p.leg('L',(.08,-.36,.10),None,(.02,-.10,.02)); p.leg('R',(-.08,.30,.16),None,(-.02,-.07,-.07)); p.hips(dz=-.04); p.turn('spine',(1,0,0),4); p.reach('L',(.27,.20,.95)); p.reach('R',(-.27,-.26,.98)); p.curl('L',32,25); p.curl('R',32,25)
    TR=['hips','spine','chest','clav.L','clav.R','uarm.L','uarm.R','farm.L','farm.R','thigh.L','thigh.R','neck']; cl=xmat('xcloth',(.30,.55,.72),.16,2.6); p.garment('coat',cl,TR,lambda c:c.z<1.51 and c.z>.74 and not(abs(c.x)<.30 and c.z<.80),ease=.020,smooth=26,mass=.5,bend=2.5); p.garment('trousers',cl,['hips','thigh.L','thigh.R','shin.L','shin.R'],lambda c:c.z<1.04 and c.z>.10,ease=.014,smooth=18)
    p.simulate(14,10,pins=lambda g,c:1 if c.z>(1.44 if 'coat' in g['o'].name else .98) else 0); p.finish(xmat('xskin',(.34,.62,.80),.26,2.0)); [setattr(e,'hide_render',True) for e in p.eyes]; bn=xmat('xbone',(.62,.82,.95),.62,1.2,True); J=p.J
    h=fedora(cl,xmat('xband',(.3,.5,.6),.3)); p.pin('head',h if isinstance(h,(list,tuple)) else [h])
    def lb(b,r,a=None,c=None): A,B=(a or J[b][0]),(c or J[b][1]); d=B-A; p.pin(b,[tube([A+d*t for t in(.0,.05,.16,.5,.84,.95,1)],[r*k for k in(1.2,1.75,.95,.78,.95,1.65,1.1)],bn,14,4,'bone')])
    for s,sg in(('L',1),('R',-1)):
        lb('uarm.'+s,.0125); lb('thigh.'+s,.0175); a,b=J['shin.'+s]; lb('shin.'+s,.0155); q=V3((sg*.026,.012,0)); lb('shin.'+s,.0065,a+q,b+q); a,b=J['farm.'+s]; q=V3((sg*.008,.012,0)); lb('farm.'+s,.0080,a+q,b+q); lb('farm.'+s,.0075,a-q,b-q); lb('clav.'+s,.0075); p.pin('thigh.'+s,[ball(J['thigh.'+s][0],.026,bn)]); p.pin('shin.'+s,[ball(J['shin.'+s][0]+V3((0,-.034,.0)),.019,bn,(1,.6,1.1))])
        p.pin('chest',[ball(J['chest'][0]+V3((sg*.095,.085,.10)),1,bn,(.045,.010,.070),(.2,0,sg*.3))]); p.pin('hips',[ball(V3((sg*.075,.030,1.00)),1,bn,(.066,.030,.075),(.35,sg*.35,sg*.5)),torus((sg*.045,-.010,.895),.030,.010,bn,(1.2,0,sg*.5))])
        for g in('thumb','index','middle','ring','little'):
            for k in(1,2,3): lb(f'{g}{k}.{s}',.0040)
            if g!='thumb': lb('hand.'+s,.0042,J['hand.'+s][0]+(J[g+'1.'+s][0]-J['hand.'+s][0])*.18,J[g+'1.'+s][0])
        f,e=J['foot.'+s]; p.pin('foot.'+s,[ball(f+V3((0,.028,-.028)),1,bn,(.022,.034,.022)),ball(f+V3((0,-.012,-.018)),1,bn,(.022,.026,.018))]); [lb('foot.'+s,.0046,f+V3((sg*i*.008,-.02,-.02)),e+V3((sg*i*.013,0,0))) for i in(-2,-1,0,1,2)]; [lb('toe.'+s,.0036,e+V3((sg*i*.013,0,0)),J['toe.'+s][1]+V3((sg*i*.013,0,0))) for i in(-2,-1,0,1,2)]
    for i in range(24):
        z=1.02+i*.0205; y=.052+.018*math.sin((z-1.0)*9)-(.03*max(0,(z-1.38)/.12)); bone='spine' if z<1.17 else 'chest' if z<1.44 else 'neck'; p.pin(bone,[rod((0,y,z-.0072),(0,y,z+.0072),.0175-.004*(i/24),bn),rod((0,y+.012,z),(0,y+.045,z-.012),.0045,bn),rod((-.030,y+.010,z),(.030,y+.010,z),.0040,bn)])
    for i in range(10):
        z=1.405-i*.028; w=[.062,.088,.106,.117,.124,.128,.128,.124,.116,.105][i]; fr=-.088+.004*i
        for sg in(-1,1): P=[(sg*.018,.062,z),(sg*w*.70,.082,z-.004),(sg*w,.020,z-.030),(sg*w*.80,-.055,z-.062),(sg*w*.42,fr,z-.078)]+([(sg*.016,fr-.006,z-.066)] if i<7 else []); p.pin('chest',[tube(P,[.0058]*len(P),bn,8,6,'rib')])
    p.pin('chest',[ball((0,-.092,1.29),1,bn,(.015,.006,.085))]); H0=J['head'][0]; hz=1.585; p.pin('head',[ball((0,.004,hz+.025),1,bn,(.066,.086,.068)),ball((0,-.062,hz-.030),1,bn,(.044,.030,.040)),tube([(-.050,.0,hz-.030),(-.046,-.030,hz-.072),(0,-.088,hz-.090),(.046,-.030,hz-.072),(.050,0,hz-.030)],(.009,)*5,bn,12,8)]+[torus((s*.028,-.084,hz-.004),.018,.004,bn,(HP,0,0)) for s in(-1,1)]+[boxes([(math.sin(a)*.028,-.052-.032*math.cos(a),hz-.062+q,.0055,.005,.011) for a in np.linspace(-1.1,1.1,10) for q in(0,-.013)],bn,.001)])
    mt=mat('xmetal',(.85,.95,1),.5,e=1.5); key=lambda x,z,r:[torus((x,-.105,z),.0085,.0024,mt,(HP,0,0)),rod((x,-.105,z-.008),(x+r,-.105,z-.046),.0022,mt),box((x+r+.004,-.105,z-.042),(.008,.003,.008),mt,0)]; p.pin('hips',key(.105,.955,.006)+key(.112,.952,-.010)+[torus((.108,-.105,.966),.012,.0014,mt,(HP,0,0))]); p.pin('hips',[boxes([(s*.020,-.128,1.045,.004,.004,.034) for s in(-1,1)]+[(0,-.128,1.045+s*.016,.044,.004,.004) for s in(-1,1)]+[(.006,-.130,1.045,.026,.003,.003)],mt,0)])
    p.place((0,0,.02),HP); cooltint(.0); F=mat('film',(.008,.020,.030),.35,e=.55); n=F.node_tree; box((0,.62,1.02),(2.3,.01,2.5),F,0); box((0,-.62,1.02),(.01,.01,.01),F,0); K=mat('filmedge',(.004,.005,.006),.3); boxes([(s*.98,-.30,1.02,.30,.01,2.6) for s in(-1,1)]+[(0,-.30,1.02+s*1.21,2.2,.01,.42) for s in(-1,1)],K,.0); [box((x,-.32,2.03),(.13,.04,.075),steel(),.008) for x in(-.42,.42)]; T('R',(.62,-.31,1.86),.10,mat('xlet',(.75,.9,1),.5,e=1.2),(HP,0,0),'sans'); T('0417',(-.72,-.31,.10),.045,once('xlet'),(HP,0,0),'mono')
    boxes([(-.80+i*.10,-.31,-.0+.055,.004,.002,.018) for i in range(17)],once('xlet'),0); area((-1,-2,3),(0,0,1.9),20,.6,(.7,.85,1)); sc=mat('scratch',(.35,.50,.58),.6,e=.25); [ribbon_ for ribbon_ in[rod((U(-.7,.7),-.30,U(.2,1.8)),(U(-.7,.7),-.30,U(.2,1.8)),.00035,sc) for _ in range(5)]]
# ================= 10 corridor =================
def corridor9(L_=17.,red_=True):
    "corridor x -1.45..1.45, y -2..L_. STAND DOCTORS at (-.55,1.0),(.45,.9) backs to camera; PATIENT walks on x .3, y 3..12"
    cooltint(.06,(.40,.48,.62)); W=plas('corrw',(.36,.37,.32),(.120,.165,.140),1.32); F=tilem('corrf',(.24,.225,.19),(.070,.085,.078),.305,r=(.035,.22)); grid(2,2,lambda u,v:(-1.5+3*u,-2.5+(L_+3)*v,0),F,'floor'); ds=[1.2,4.4,7.6,10.8,14.]; T_=aged('trimw',(.33,.34,.30),(.12,.10,.075),(.3,.6),0,1.6,streak=.4,chip=(.09,.07,.05)); dm=aged('cdoor',(.105,.060,.032),(.04,.022,.013),(.2,.5),0,1.3,grain=(3,3,34))
    for s in(-1,1): wall((s*1.45,-2.5),(s*1.45,L_),2.9,W,[(d+2.5,d+3.4,0,2.08) for d in ds]); boxes([(s*1.425,(L_-2.5)/2,.07,.03,L_+2.5,.14)],aged('skirt',(.075,.09,.08),(.03,.03,.025),(.3,.6),0,2),.004)
    for s in(-1,1):
        for i,d in enumerate(ds):
            boxes([(s*1.43,d+a,1.06,.10,.08,2.12) for a in(-.03,.93)]+[(s*1.43,d+.45,2.12,.10,1.06,.09)],T_,.006); boxes([(s*1.50,d+.45,1.04,.04,.90,2.08)],dm,.003); box((s*1.475,d+.45,1.55),(.012,.52,.60),glass('frost',(.80,.86,.88),.38,1.2,.8),0); box((s*1.49,d+.45,1.55),(.012,.52,.60),glow('warmroom',(1,.70,.40),1.6) if (i+s)%4==1 else mat('dkroom',(.03,.04,.045),.4),0); ball((s*1.45,d+.80,1.0),.026,brass()); n=box((s*1.36,d+.45,2.30),(.16,.014,.11),aged('platec',(.44,.42,.36),sc=5),.002); T(str(11+i*2+(s>0)),(s*1.36,d+.442,2.30),.075,black,(HP,0,0),'sans','CENTER')
    box((0,L_/2-1,2.95),(3,L_+4,.1),aged('ceil9',(.30,.30,.27),(.13,.115,.09),(.7,.9),0,.8),0); gl=glow('globe9',(1,.86,.62),5)
    for y in(2.4,6.6,10.8,15.): b=ball((0,y,2.60),.14,gl); b.visible_shadow=False; rod((0,y,2.72),(0,y,2.9),.02,brass()); lathe([(.05,0),(.09,.02),(.05,.05)],brass(),(0,y,2.70)); point((0,y,2.52),62 if y>3 else 48,(1,.84,.62),.14)
    # glass double doors and exit sign
    y=L_-1.6; boxes([(s*x,y,1.15,.09,.06,2.3) for s in(-1,1) for x in(.05,.80,1.40)]+[(s*.72,y,z,1.42,.06,h) for s in(-1,1) for z,h in((.16,.32),(1.02,.10),(2.24,.12))]+[(0,y,2.62,2.9,.06,.10)],T_,.004); [box((s*.42,y,1.4),(.70,.008,1.7),glass('frost2',(.88,.93,.95),.10,1.2,.9),0) for s in(-1,1)]; area((0,L_+1.2,1.6),(0,0,.6),230,1.9,(.70,.84,1)); box((0,L_+1.5,1.5),(4,.05,3.2),mat('dayg',(.42,.58,.72),.9,e=1.5),0); box((0,y-.10,2.47),(.44,.07,.17),irn(),.006); T('EXIT',(0,y-.138,2.47),.125,glow('exitw',(.92,.95,.80),3.5),(HP,0,0),'sans','CENTER')
    # near things: trolley with the folder, bench, radiator, pipes
    I=enam(); boxes([(-1.10,.35,z,.46,.78,.022) for z in(.30,.84)]+[(-1.10+a*.21,.35+b*.37,.46,.022,.022,.86) for a in(-1,1) for b in(-1,1)]+[(-1.10,.35+b*.38,.93,.46,.014,.014) for b in(-1,1)],I,.004); [ball((-1.10+a*.21,.35+b*.37,.03),.032,black,(.5,1,1)) for a in(-1,1) for b in(-1,1)]; jug((-1.18,.60,.852),.21); foldc((-1.10,.36,.31),.36,.30,4,clothm('linen9',(.52,.50,.45)),0,.03)
    if red_: f=folder(.24,.32,(.42,.012,.014),.010,5,name='redfold'); f.location=(-1.04,.16,.852); f.rotation_euler=(0,0,.35)
    boxes([(1.22,5.6+i*.0,.46-.0,.36,1.7,.035) for i in(0,)]+[(1.22,5.6+a*.7,.22,.30,.05,.44) for a in(-1,1)],oak(),.005); [tube([(-1.36,6.3+i*.075,.10),(-1.36,6.3+i*.075,.4),(-1.36,6.3+i*.075,.72)],(.030,)*3,T_,14,2) for i in range(11)]; [rod((s*1.36,-2,2.72),(s*1.36,L_-1.7,2.72),.024,T_) for s in(-1,1)]
    spot((1.0,-1.8,2.6),(-.8,.6,.8),45,60,(1,.90,.76),.9,.1)
# ================= 11 shed =================
def jar_t(red_=False):
    "one sealed brown jar with a string tag, origin at its foot"
    g=glass('brown',(.52,.20,.050),.02,1.46,.55); ld=aged('jarlid',(.30,.27,.20),(.13,.06,.03),(.25,.6),.7,7,chip=(.12,.05,.025)); O=[lathe([(0,.001),(.052,0),(.057,.006),(.057,.150),(.050,.172),(.043,.180),(.043,.198)],g,n=28,sub=2),lathe([(0,.004),(.0535,.005),(.0535,.128),(0,.129)],aged('jarin',(.060,.026,.010),r=(.05,.2),sc=6),n=24),lathe([(.047,.178),(.048,.180),(.048,.202),(.044,.206),(0,.207)],ld,n=28)]; m=papm('tagr',(.52,.008,.012),.4) if red_ else papm('tagp',(.52,.45,.32),.8); O+=[torus((0,0,.175),.0455,.0016,mat('strg',(.40,.34,.24),.9) if not once('strg') else once('strg')),box((.004,-.0605,.120),(.040,.0012,.062),m,.0004,(-.05,.05,0)),rod((.004,-.047,.174),(.004,-.060,.148),.0009,once('strg'))]+[box((.004,-.0615,.133-i*.012),(.028-.006*i,.0004,.0026),inkm(),0,(-.05,.05,0)) for i in range(3)]; return O
def shed9():
    """shed x -1.35..1.35, y -.6..8.4, shelves both sides, aisle x -.75..75 clear. HAND adds a jar at the gap (-.93,1.15,1.24)"""
    cooltint(.05,(.40,.46,.55)); wd=aged('shedw',(.115,.082,.052),(.035,.025,.017),(.55,.9),0,1.1,isl=.30,streak=.6,grain=(30,30,2.4)); wf=aged('shedf',(.095,.070,.046),(.03,.022,.015),(.5,.9),0,1.1,isl=.3,grain=(34,2.2,34)); planks(-1.4,1.4,-1.6,8.5,0,wf,.17)
    for s in(-1,1): boxes([(s*1.40+U(-.004,.004),-1.5+i*.172,1.25,.024,.166,2.5) for i in range(59)],wd,.002)
    boxes([(-1.4+i*.172,8.45,1.7,.166,.024,3.4) for i in range(17) if not(6<=i<=9)]+[(-1.4+i*.172,8.45,.55,.166,.024,1.1) for i in range(6,10)]+[(-1.4+i*.172,8.45,2.75,.166,.024,1.5) for i in range(6,10)],wd,.002)
    for s in(-1,1): boxes([(s*(.70),-1.5+i*.20,2.98,1.62,.195,.022,(0,s*.62,0)) for i in range(50)],wd,.002)
    boxes([(s*.70,y,2.90,1.62,.06,.10,(0,s*.62,0)) for s in(-1,1) for y in(.2,1.9,3.6,5.3,7.0)]+[(0,y,2.52,2.7,.05,.10) for y in(.2,1.9,3.6,5.3,7.0)],oak(),.005); P=jar_t(); R=jar_t(True); Z=(.12,.50,.88,1.26,1.64,2.02); L=[]
    for s in(-1,1):
        for z in Z: L.append((s*1.10,3.9,z-.014,.36,9.0,.026))
        L+=[(s*(.94 if q else 1.26),y,1.06,.05,.05,2.12) for y in np.arange(-.3,8.4,1.55) for q in(0,1)]
    boxes(L,aged('shelfw',(.150,.105,.066),(.045,.032,.022),(.5,.85),0,1.1,isl=.22,grain=(30,2.4,30)),.003)
    for s in(-1,1):
        for iz,z in enumerate(Z):
            for i in range(66):
                y=-.45+i*.134+U(-.006,.006)
                for d in(0,1):
                    if d==0 and s<0 and iz==3 and i in(12,): continue
                    if d and y<2.0 and i%2: continue
                    if y>4.6 and d: continue
                    x=s*(1.00 if d==0 else 1.15); rd=(s<0 and iz==3 and i==14 and d==0); rz=s*HP+U(-.35,.35); k=U(.96,1.03)
                    for o in(R if rd else P): q=o.copy(); S.collection.objects.link(q); q.matrix_world=Matrix.Translation((x,y,z))@Euler((0,0,rz)).to_matrix().to_4x4()@Matrix.Scale(k,4)@o.matrix_basis
    [setattr(o,'location',o.location+V3((0,0,-60))) for o in P+R]
    I=irn(); f=[rod((0,0,.36),(0,0,1.25),.016,oakv()),tube([(-.05,0,1.25),(-.06,0,1.33),(.06,0,1.33),(.05,0,1.25)],(.012,)*4,oakv(),12,6),tube([(-.09,0,.30),(-.06,0,.345),(.06,0,.345),(.09,0,.30)],(.010,)*4,I,10,6)]+[tube([(x,0,.31),(x,-.012,.15),(x,.0,.0)],(.008,.007,.003),I,8,4) for x in(-.09,-.03,.03,.09)]; grp(f,(.62,.70,0),(-.16,.20,-.4),'fork')
    wb=mat('web',(.45,.45,.43),.8); C=V3((-.70,.35,2.42)); an=[(math.cos(a),math.sin(a)*.95) for a in np.linspace(0,6.283,12)[:-1]]; pw=lambda i,r:C+V3((an[i%11][0]*r,.10*r,an[i%11][1]*r*.9)); [rod(C,pw(i,.34),.0005,wb) for i in range(11)]; [tube([pw(i,r),(pw(i,r)+pw(i+1,r))/2*1+V3((0,0,-.012)),pw(i+1,r)],(.0004,)*3,wb,4,3) for r in(.06,.11,.16,.21,.26,.31) for i in range(11)]
    boxes([(-.36+U(-.01,.01),8.40,1.4,.03,.04,1.0),(.0,8.40,1.4,.03,.04,1.0),(.30,8.40,1.4,.03,.04,1.0),(0,8.40,1.4,.72,.04,.03)],wd,.002); box((0,9.2,1.6),(3,.02,2.6),mat('dayg',(.62,.70,.76),.9,e=3.4),0); area((0,9.0,1.5),(0,0,.5),260,.9,(.86,.92,1)); hood((.0,1.35,2.30),aged('hoodm',(.045,.055,.05),r=(.2,.5),sc=3),105,(1,.80,.55),.15,.4,140,.05); hood((.0,4.6,2.30),once('hoodm'),105,(1,.80,.55),.15,.4,140,.05); spot((1.9,6.2,4.4),(-.7,3.2,.6),10,30,WARM); spot((.4,-1.4,1.9),(-1.0,1.4,1.2),38,60,(.86,.92,1),.9,.08); fogb(.055,(0,3.5,1.5),(2.7,9.8,3.2),(1,.95,.88)); dust(40,(-.7,-.2,.8),(.7,2,2.2),1.2)
# ================= 12 suitcase and money =================
def packing9():
    "table top z 0. Case centre (-.36,.12), money at (.27,-.10). HANDS push from the +y side, x .27"
    cooltint(.05); top(-1.1,1.1,-.6,.85,0,w=.18); suitcase((-.36,.14,0),.10); sh=[clothm('sh1',(.46,.47,.46),700),clothm('sh2',(.24,.30,.36),700),clothm('sh3',(.42,.36,.26),700)]; foldc((-.50,.10,.012),.25,.29,5,sh,.12,.021); foldc((-.21,.13,.012),.22,.27,3,[sh[2],wool('jump',(.075,.045,.035),False)],.08,.026); grp([cush((x,-.128,.0),(.085,.030,.008),sh[0],.45,(0,0,s*.5),.001) for x,s in((-.035,1),(.035,-1))]+[ball((0,-.10-i*.05,.002),.0045,mat('btn',(.55,.52,.46),.3),(1,1,.4)) for i in range(3)],(-.50,.115,.125),(0,0,.12),'collar'); tube([(-.18,.05,.105),(-.12,.10,.112),(-.16,.18,.108),(-.25,.17,.108),(-.27,.08,.108)],(.012,.012,.012,.012,.012),leather('belt',(.05,.028,.016)),4,8)
    # map under everything, own coastline
    mp=papm('mapp',(.50,.48,.38),.7); o,z=sheet(.62,.46,mp,.010,4); O=[o]; I=mat('mapl',(.16,.22,.24),.9); O+=[ribbon([(-.28+i*.045,.05*math.sin(i*.9+k*1.7)+.12-k*.07+U(-.012,.012)) for i in range(13)],.0010 if k else .0022,I if k%2 else inkm(),z) for k in range(6)]+[ribbon([(-.30,y,0),(.30,y,0)],.0005,I,z) for y in(-.15,0,.15)]+[ribbon([(x,-.22),(x,.22)],.0005,I,z) for x in(-.155,0,.155)]+[T(s,(x,y,z(x,y)+.0004),.011,I,(0,0,.1),'hand') for s,x,y in(('North Bay',-.12,.17),('Coast Road',.06,-.03),('County Line',-.20,-.10))]; grp(O,(.12,.24,.0006),(0,0,-.22),'map')
    doc(.216,.279,[('INTEROFFICE MEMO',0,.112,.0092,None,'CENTER')]+body(-.085,.085,5,.0050,1.9,1,40)+[('FIFTY DOLLARS A MONTH',0,.012,.0098,None,'CENTER')]+body(-.085,-.020,7,.0050,1.9,4,40),(.52,.04,.0035),-.20,None,.012,2); bundle((.27,-.10,.004),.22); [note((.20+U(-.05,.05)+i*.035,-.22+U(-.02,.02),.0035+i*.0016),U(-.6,.6),i) for i in range(5)]; pen((.44,-.20,.006),1.1); cup((.62,.36,0),2.2); hat().location=(-.02,.48,.008)
    lt=lambda l,rz:grp([box((0,0,0),(.145,.088,.001),papm('env',(.54,.50,.40)),.0004),box((.055,.028,.0008),(.018,.022,.0004),aged('stampg',(.12,.20,.17),sc=20),0)]+[box((-.01,-.004-i*.010,.0007),(.06-i*.01,.0028,.0001),inkm(),0) for i in range(3)],l,(0,0,rz),'env'); lt((.02,-.30,.0015),.35); lt((.05,-.29,.0028),.12); dlamp((.60,.62,0),-.55,10,h=.46,reach=.26); spot((-1.1,.9,.9),(-.2,.1,.05),24,46,COOL,1,.08); area((-.1,-.9,1.0),(-.1,.05,.05),2.6,.5,(1,.90,.78)); box((0,1.6,.5),(4,.05,2.4),plas('packw',(.21,.19,.15),(.10,.085,.065),.35),0)
# ================= 13 kitchen window =================
def kitchen9():
    """window wall at y 0, sink under it, counter z .92. STAND NURSE at (-.05,-.75) facing +y. Outside ground z -.3; car tail at (.35,4.3); STAND MAN at (1.15,3.9)"""
    cooltint(.10,(.32,.42,.62)); W=plas('kitw',(.33,.31,.24),(.30,.29,.24),1.5); wall((-2.2,.08),(2.2,.08),2.8,W,[(1.55,2.95,1.12,2.32)],.16); tl=tilem('kitt',(.36,.37,.34),None,.108,.004,(.06,.25),True); wall((-2.2,-.008),(2.2,-.008),1.48,tl,[(1.55,2.95,1.12,2.32)],.016,.92); Tm=aged('trimw',(.40,.39,.34),(.15,.12,.085),(.25,.5),0,1.6,streak=.4,chip=(.10,.075,.05))
    boxes([(-.70+1.5*t,0,1.72,.09,.10,1.36) for t in(0,1)]+[(.05,0,2.37,1.68,.12,.11),(.05,-.05,1.09,1.70,.22,.045),(.05,.05,1.72,.045,.05,1.2),(.05,.05,1.74,1.42,.05,.04)],Tm,.005); box((.05,.06,1.72),(1.42,.004,1.2),glass('wpane',(.90,.94,.94),.0,1.1,.95),0); [net(.52,1.16,(x,-.07,1.18),0,6) for x in(-.46,.56)]; net(1.5,.26,(.05,-.085,2.12),0,14); rod((-.75,-.075,2.36),(.85,-.075,2.36),.007,brass())
    cb=aged('cab',(.24,.29,.27),(.08,.08,.065),(.25,.55),0,1.5,streak=.4,chip=(.36,.34,.28)); boxes([(-1.45,-.30,.44,1.44,.58,.88),(1.5,-.30,.44,1.36,.58,.88)],cb,.006); boxes([(x,-.598,.50,.44,.016,.62) for x in(-1.9,-1.43,-.97,1.08,1.55)],cb,.004); [ball((x+.17,-.615,.66),.014,brass()) for x in(-1.9,-1.43,-.97,1.08,1.55)]; top(-2.2,-.62,-.64,-.02,.92,aged('wtop',(.17,.11,.065),(.06,.038,.024),(.25,.6),0,1.4,isl=.12,grain=(3,38,38)),.155); top(.72,2.2,-.64,-.02,.92,once('wtop'),.155)
    e=enam(); boxes([(.05,-.33,.42,1.32,.50,.12)],cb,.004); s=loft(1.30,.56,.05,[(0,.0),(0,.23),(-.004,.24),(-.045,.24),(-.055,.225),(-.065,.06),(-.10,.045)],e,(1,1)); s.location=(.05,-.32,.69); st=steel(); tube([(.05,-.03,1.0),(.05,-.05,1.13),(.05,-.12,1.19),(.05,-.20,1.17),(.05,-.215,1.11)],(.013,.012,.011,.011,.012),st,16,8); [rod((.05+a*.10,-.03,1.0),(.05+a*.10,-.03,1.05),.012,st) for a in(-1,1)]; [box((.05+a*.10,-.03,1.06),(.060,.012,.012),st,.004,(0,0,a*.5)) for a in(-1,1)]; ball((.05,-.215,1.095),.0055,glass('dew',(.95,.97,.97),0,1.33),(1,1,1.5)); ball((.05,-.215,.97),.0045,once('dew'),(1,1,1.6))
    cup((-.85,-.28,.92),.4); jug((1.02,-.24,.92),.22); P=aged('china',(.50,.48,.43)); [grp([lathe([(0,.006),(.07,.006),(.10,.018),(.102,.019),(.07,.002),(0,0)],P,n=48)],(-1.08,-.16-.0,1.04),(1.25,0,U(-.1,.1)),'plate') for _ in(0,)]; [lathe([(0,0),(.085,0),(.075,.075),(.070,.080),(.070,.002)],aged('pot',(.12,.055,.03),r=(.7,.9),sc=4),(x,-.05,1.115),n=32) for x in(.62,)]
    lf=aged('leaf',(.045,.085,.025),(.02,.035,.012),(.35,.6),0,6); [ball((.62+math.cos(a)*.045,-.05+math.sin(a)*.03,1.22+U(-.01,.05)),.030,lf,(1,.55,.25),(U(-.6,.6),U(-.6,.6),a)) for a in np.arange(16)*.9]
    cp_=wool('cape',(.020,.030,.055),False); d=drape(.42,.92,cp_,4,.050,.10,'cape',3); d.location=(-1.12,-.10,1.55-.02); d.scale=(1,-1,1); d.rotation_euler=(0,0,0); d.location=(-1.55,-.13,1.10); lathe([(0,0),(.02,0),(.012,.03),(.016,.05),(0,.055)],brass(),(-1.55,-.03,2.03),n=20).rotation_euler=(HP,0,0)
    # outside at dusk
    sky((.20,.20,.24),(.035,.060,.115),(.5,1,.08),(.75,.38,.22),.9,8,.85,.6); hf=lambda x,y:-.32+.03*(fbm(np.asarray(x)*.9,np.asarray(y)*.9)-.5); ground(-14,14,.4,40,120,140,hf,soil('drive',(.060,.055,.048),(.11,.10,.085),2)); car((.35,6.6,-.32),.10); tr=glow('taillit',(1,.015,.008),16)
    for s in(-1,1): p=V3((.35,6.6,0))+Euler((0,0,.10)).to_matrix()@V3((s*.70,-2.34,.42)); b=ball(p,.050,tr,(1,.5,1)); b.visible_shadow=False; point(p+V3((0,-.15,0)),14,RED,.05)
    jr=jar_t(); wb=aged('crw',(.17,.12,.07),(.06,.04,.025),(.6,.9),0,1.4,isl=.2,grain=(3,30,30)); C=V3((-.42,3.35,-.32)); boxes([(C.x,C.y+s*.19,C.z+.05+i*.085,.56,.014,.075) for s in(-1,1) for i in range(3)]+[(C.x+s*.28,C.y,C.z+.05+i*.085,.014,.38,.075) for s in(-1,1) for i in range(3)]+[(C.x,C.y,C.z+.01,.56,.38,.014)],wb,.002)
    for i in range(4):
        for j in range(3): _=[(lambda q:(S.collection.objects.link(q),setattr(q,'matrix_world',Matrix.Translation((C.x-.20+i*.133,C.y-.125+j*.125,C.z+.02))@o.matrix_basis)))(o.copy()) for o in jr]
    for o in jr: o.location.z-=60
    fw=aged('fenceo',(.115,.105,.09),(.05,.042,.034),(.7,.9),0,1.2,isl=.25,grain=(20,20,2)); boxes([(-10+i*.155,12.5,.55,.145,.022,1.7+U(-.03,.03)) for i in range(130)]+[(0,12.54,z,20,.04,.09) for z in(.2,1.0)],fw,.002); lamp_g=glow('stl',(1,.72,.42),20); rod((3.6,11.5,-.3),(3.6,11.5,3.9),.05,irn()); ball((3.6,11.3,3.85),.10,lamp_g); spot((3.6,11.3,3.8),(.6,5,0),1500,80,(1,.70,.42),.9,.1); spot((-6,1.5,6),(.3,5.6,.4),900,46,(.55,.70,1),.9,.3)
    spot((-1.5,-2.0,2.55),(.0,-.1,1.0),62,80,(1,.80,.56),.9,.07); area((.05,1.0,2.3),(.0,-.8,1.0),14,1.1,(.55,.68,1))
# ================= 14 recorder =================
def tape9():
    "desk top z .76 at y .1..75; chair empty behind it. Recorder at (-.10,.36). Nobody in shot"
    cooltint(.055); top(-.95,.95,-.05,.72,.76,w=.155); legs(-.95,.95,-.05,.72,.76); recorder().location=(-.12,.34,.760); W=plas('tapew',(.16,.18,.175),(.075,.095,.09),1.25); wall((-2.6,2.8),(2.6,2.8),3,W); wall((-2.6,-1.5),(-2.6,2.8),3,W); wall((2.6,-1.5),(2.6,2.8),3,W); planks(-2.6,2.6,-1.5,2.8,0,boards(),.12); boxes([(0,2.73,.08,5.2,.03,.16)],dkwood(),.006); chair((.34,1.42,0),.32,'solid',(.095,.052,.027),1.0,arms=True); ashtray().location=(.40,.30,.762); smoke([(.415,.30,.79),(.42,.31,.92),(.40,.32,1.08),(.45,.33,1.30),(.41,.34,1.62)],(.002,.006,.014,.028,.050),2.2)
    st=steel(); K=mat('bake2',(.012,.011,.011),.3); mic=[lathe([(0,0),(.055,0),(.058,.006),(.050,.014),(.012,.020),(.008,.03),(.008,.11),(0,.11)],irn(),n=40),box((0,0,.158),(.062,.036,.095),st,.014),boxes([(0,-.0185,.128+i*.0085,.050,.003,.0035) for i in range(8)],K,0),box((0,0,.112),(.070,.024,.010),K,.003),ball((.020,-.021,.176),.011,K,(1,.35,1))]; grp(mic,(.215,.16,.760),(0,0,-.35),'mic'); cable_([(.215,.18,.768),(.26,.30,.766),(.18,.52,.766),(.02,.60,.766),(-.12,.52,.80)],.003); doc(.216,.279,body(-.085,.10,18,.0050,1.9,2,40),(-.60,.22,.7625),.25,None,.02,3); pc=pencil(); pc.location=(-.55,.10,.766); pc.rotation_euler=(0,HP,.7); lathe([(.030,.0),(.089,.0),(.089,.0015),(.030,.0015)],st,(.62,.50,.763),n=56); lathe([(.031,.002),(.070,.002),(.070,.008),(.031,.008)],aged('tape',(.045,.022,.012)),(.62,.50,.763),n=48); lathe([(.030,.009),(.089,.009),(.089,.0105),(.030,.0105)],st,(.62,.50,.763),n=56)
    point((.035,.10,.925),.35,RED,.01); hood((.15,.80,2.15),aged('hoodm',(.045,.055,.05),r=(.2,.5),sc=3),105,(1,.86,.64),.20,.85,118,.05); spot((-2.2,2.4,2.5),(.2,1.0,.8),120,40,COOL,.9,.1); area((-.4,-1.2,1.7),(0,.2,.85),4.5,.5,(.85,.9,1)); [boxes([(1.25+i*.105,2.70,1.62+j*.42,.09,.09,.16) for i in range(9)],papm('boxp',(.30,.22,.13)),.004,'boxes') for j in range(2)]; boxes([(1.68,2.66,1.53+j*.42,1.05,.24,.022) for j in range(2)],oak(),.004); fogb(.03,(0,.8,1.5),(5,4,3))
# ================= 15 porch =================
def porch9(mode='dusk',glow_=True):
    """house wall in the plane y 0, porch floor z 0 from y .1 to 2.35, yard z -.55 beyond, looking +y. Doorway x -.52..52.
    SIT OLD MAN in the rocker at (.12,1.30) facing +y. mode 'dawn' is the paper-delivery morning; camera also works from the road at y 13 looking back"""
    dawn=mode=='dawn'
    if dawn: sky((.72,.52,.34),(.20,.30,.44),(-.35,1,.10),(1.2,.72,.36),1.2,10,.75,.35)
    else: sky((.36,.24,.20),(.045,.075,.14),(.35,1,.05),(1.0,.42,.20),1.1,7,.70,.6)
    pt=aged('porchp',(.33,.35,.33) if not dawn else (.36,.34,.29),(.13,.12,.10),(.45,.85),0,1.3,streak=.6,grain=(20,20,2.5),chip=(.12,.085,.055)); fl=aged('porchf',(.150,.135,.115),(.055,.045,.035),(.5,.85),0,1.1,isl=.24,grain=(34,2.4,34),chip=(.22,.22,.20)); sd=aged('psid',(.40,.40,.36),(.17,.15,.12),(.5,.85),0,1.1,isl=.08,streak=.7,chip=(.15,.10,.065))
    planks(-2.9,2.9,.06,2.42,0,fl,.125); siding(-3.2,3.2,-.4,3.3,0,sd,[(-.56,.56,-1,2.16),(1.25,2.15,.85,2.10),(-2.3,-1.4,.85,2.10)],face=1); hk=mat('hbody',(.05,.045,.04),.9); wall((-3.2,-.12),(3.2,-.12),3.3,hk,[(2.64,3.76,0,2.16)],.08); boxes([(-3.2,-3,1.2,.1,6,4.4),(3.2,-3,1.2,.1,6,4.4),(0,-6,1.2,6.4,.1,4.4),(0,-3,3.3,6.4,6,.1),(0,-3,-.05,6.4,6,.08)],hk,0)
    boxes([(s*.58,.02,1.08,.10,.12,2.2) for s in(-1,1)]+[(0,.02,2.2,1.30,.12,.11)],pt,.006); X=aged('scrf',(.24,.27,.25),(.08,.07,.05),(.4,.7),0,2,grain=(20,20,2),chip=(.12,.09,.06)); g_=[boxes([(.04,0,1.04,.075,.028,2.06),(.98,0,1.04,.075,.028,2.06),(.51,0,.12,.90,.028,.22),(.51,0,1.02,.90,.028,.08),(.51,0,2.03,.90,.028,.08)],X,.003)]; wm=bpy.data.materials.new('screenm'); wm.use_nodes=True; q=wm.node_tree; a=N_(wm,'ShaderNodeBsdfTransparent'); b=N_(wm,'ShaderNodeBsdfDiffuse'); b.inputs[0].default_value=(.05,.05,.05,1); k=N_(wm,'ShaderNodeMixShader'); k.inputs[0].default_value=.38; q.links.new(a.outputs[0],k.inputs[1]); q.links.new(b.outputs[0],k.inputs[2]); q.links.new(k.outputs[0],q.nodes['Material Output'].inputs[0]); g_+=[box((.51,0,z),(.86,.001,h),wm,0) for z,h in((.62,.74),(1.52,.94))]; grp(g_,(-.52,.09,.01),(0,0,1.75),'screendoor')
    for x0,ww in((1.7,.9),(-1.85,.9)): grp(made(_sash,.82,1.18,None,clothm('curt',(.40,.36,.28)),pt),(x0,.02,.90),(0,0,math.pi))
    # posts, rail, steps, ceiling, radio, cane, bugs
    for x in(-2.85,-.80,.80,2.85): boxes([(x,2.32,1.25,.10,.10,2.5)],pt,.012); boxes([(x,2.32,z,.15,.15,.05) for z in(.03,.95,2.42)],pt,.008)
    for a,b in((-2.8,-.86),(.86,2.8)): boxes([((a+b)/2,2.32,.90,b-a,.075,.05),((a+b)/2,2.32,.14,b-a,.05,.045)]+[(x,2.32,.52,.032,.032,.74) for x in np.arange(a+.10,b,.135)],pt,.004)
    boxes([(0,2.32,2.56,6.0,.16,.20),(0,1.2,2.68,6.3,2.8,.04)],pt,.006); boxes([(0,2.42+.28*(i+.5),-.155-.155*i-.02,1.5,.30,.04) for i in range(3)]+[(s*.72,2.80,-.36,.05,.90,.36,(-.50,0,0)) for s in(-1,1)],fl,.006); rf=aged('tinroof',(.13,.12,.11),(.09,.05,.03),(.4,.7),.5,1.2,streak=.7); boxes([(0,1.25,2.86,6.5,3.05,.03,(-.13,0,0))]+[(-3.2+i*.4,1.25,2.885,.03,3.05,.03,(-.13,0,0)) for i in range(17)],rf,0)
    if not dawn: c=chair((.12,1.30,.055),math.pi,'slat',(.115,.070,.040),1.03,.47,.44,.42,1.06,True)
    else: c=chair((-1.35,1.25,.055),math.pi-.3,'slat',(.115,.070,.040),1.03,.47,.44,.42,1.06,True)
    m=once('chw131') or oak(); cx,cy,an=(.12,1.30,0) if not dawn else (-1.35,1.25,-.3); grp([tube([(s*.225,-.46,.095),(s*.225,-.22,.030),(s*.225,.10,.016),(s*.225,.36,.050),(s*.225,.52,.115)],(.013,.016,.018,.016,.012),m,12,8) for s in(-1,1)],(cx,cy,0),(0,0,an),'rockers')
    tb=(-.72,1.30) if not dawn else (-2.15,1.35); [lathe([(0,.50),(.20,.50),(.205,.51),(.20,.525),(0,.525)],oakv(),(*tb,0),n=48),rod((*tb,0),(*tb,.5),.022,oakv()),lathe([(0,0),(.13,0),(.12,.03),(0,.04)],oakv(),(*tb,0),n=32)]; bk=aged('radio9',(.13,.060,.028),(.05,.022,.012),(.15,.4),0,2,grain=(3,30,30)); rd=[loft(.27,.15,.045,[(0,0),(.003,.005),(.003,.17),(-.012,.190),(-.030,.196)],bk),boxes([(-.05,-.078,.045+i*.014,.130,.004,.006) for i in range(9)],mat('grl',(.30,.24,.14),.8),0),lathe([(0,.004),(.036,.004),(.038,0)],glow('dialg',(1,.74,.38),1.6),(.078,-.077,.115),n=36)]+[lathe([(0,.016),(.011,.015),(.013,0)],mat('bake2',(.012,.011,.011),.3),(.05+i*.055,-.077,.040),n=20) for i in range(2)]
    for o in rd[2:]: o.rotation_euler=(HP,0,0)
    grp(rd,(*tb,.527),(0,0,-.25),'radio'); cu=(.52,2.20) if not dawn else (-.95,2.18); tube([(cu[0],cu[1]-.18,.0),(cu[0]+.01,cu[1]-.02,.60),(cu[0]+.015,cu[1]+.02,.88),(cu[0]+.0,cu[1]+.0,.975),(cu[0]-.04,cu[1]-.08,.965),(cu[0]-.045,cu[1]-.10,.92)],(.011,.012,.012,.0125,.012,.011),oakv(),14,8,'cane'); tumbler_((tb[0]+.12,tb[1]-.10,.527))
    if glow_ and not dawn: q=ball((.12,1.47,.93),.040,glow('spine',(1,.015,.008),9),(.5,.5,2.2)); q.visible_shadow=False; point((.12,1.44,.93),5.5,RED,.05); point((.12,1.56,.60),2.0,RED,.05)
    hf=lambda x,y:-.55+.10*(fbm(np.asarray(x)*.5,np.asarray(y)*.5)-.5)+.05*(fbm(np.asarray(x)*3,np.asarray(y)*3)-.5)-.0*np.asarray(y); hz=(.62,.46,.32) if dawn else (.26,.19,.17); ground(-60,60,2.2,120,160,220,hf,haze(soil('yard',(.075,.055,.034),(.14,.105,.066),1.3),hz,90,.85),2.); road=lambda x,y:np.abs(x-.03*(y-3)-.12*np.sin(y*.35))>.62
    grassy((0,1.8),150000 if not dawn else 110000,34,.80,hf,lambda x,y:(y>3.2)&(road(x,y)|(y>14)),.20,.0055,haze(grassm('grassp',(.050,.058,.022),(.15,.13,.06),(.26,.21,.11)),hz,70,.85),rmin=1.2,lean=.4)
    fw=haze(aged('fenceo',(.115,.105,.09),(.05,.042,.034),(.7,.9),0,1.2,isl=.25,grain=(20,20,2)),hz,120,.85); boxes([(x,14.6,.02,.09,.09,1.25,(U(-.05,.05),U(-.05,.05),0)) for x in np.arange(-18,18.1,2.25) if abs(x)>1.4],fw,.006); W_=haze(mat('wire9',(.10,.09,.08),.5,.7),hz,120,.85); [wire((a,14.6,z),(a+16.2,14.6,z),W_,.02,.003,.30) for a in(-17.6,1.6) for z in(.0,.24,.46)]
    tl=haze(soil('tline',(.018,.022,.014),(.035,.038,.022),.6),hz,160,.85); [rock((x,92+U(-6,10),1.2),(U(4,7),3,U(2.5,5.5)),tl,300+x,40) for x in range(-70,71,6)]
    if dawn: cotton9(hf,hz)
    if dawn: sun((-.38,1,.17),4.2,(1,.70,.42),1.2); area((0,6,3),(0,1.2,.5),35,3,(.8,.88,1)); area((-.3,-.9,1.9),(.0,1.6,.2),13,.8,(1,.88,.74)); spot((3,13.5,4.5),(0,0,1.2),700,50,(.75,.85,1),.9,.6)
    else: sun((.35,1,.09),1.6,(1,.55,.30),2.0); pb=ball((-.95,.45,2.42),.042,glow('bulbW',(1,.74,.44),22),(1,1,1.2)); pb.visible_shadow=False; lathe([(.03,.09),(.05,.06),(.045,.04)],brass(),(-.95,.45,2.42)); point((-.95,.45,2.40),34,WARM,.045); area((0,-.9,1.9),(.1,1.6,.6),9,.7,(.72,.82,1)); bugs(34,(-1.4,.3,1.95),(-.5,.9,2.62),4); bugs(16,(-.6,2.5,.2),(1.6,7,1.6),2.5)
def cotton9(hf,hz,y0=15.6,y1=46,x0=-26,x1=26):
    "rows of cotton running away from the porch: dark plants with white bolls"
    lf=haze(aged('cleaf',(.055,.065,.028),(.10,.065,.03),(.6,.9),0,4),hz,90,.85); bl=haze(aged('cboll',(.62,.59,.52),(.42,.36,.28),(.85,.95),0,9),hz,110,.85); P=[];Q=[]
    for x in np.arange(x0,x1,1.05):
        for y in np.arange(y0,y1,.42 if y1<30 else .55): k=(x+U(-.08,.08),y+U(-.1,.1)); P+=[(k[0]+U(-.24,.24),k[1]+U(-.2,.2),float(hf(*k))+U(.08,.72)) for _ in range(9)]; Q+=[(k[0]+U(-.27,.27),k[1]+U(-.22,.22),float(hf(*k))+U(.22,.80)) for _ in range(4)]
    V_=np.array([(-.5,0,0),(0,-.32,.05),(.5,0,0),(0,.32,.05)]); n=len(P); many('cleaves',V_,np.array([(0,1,2,3)]),np.array(P),rotr(n),rng.uniform(.09,.17,n),lf); V_,F_=ell(8,5); n=len(Q); many('cbolls',V_,F_,np.array(Q),rotr(n),rng.uniform(.020,.034,n),bl)
# ================= 16 eighteen chairs =================
CH16=[(2.45*math.sin(i/18*6.28319),2.45*math.cos(i/18*6.28319)) for i in range(18)]
def chairs9():
    "circle radius 2.45 round (0,0), all seats face the middle; the tiny chair is at angle 180 (0,-2.45 side seen first) index 11. FUGITIVE walks outside the ring at radius 3.3"
    cooltint(.045); fl=aged('cfloor',(.150,.145,.135),(.055,.05,.045),(.22,.62),0,.7,chip=(.07,.065,.06),bump=.4); grid(2,2,lambda u,v:(-9+18*u,-9+18*v,0),fl,'floor'); ck=mat('crack',(.012,.011,.010),.95)
    for k in range(7):
        p=V3((U(-3,3),U(-3,3),.0006)); a=U(0,6.28); P=[p]
        for _ in range(9): a+=U(-.7,.7); p=p+V3((math.cos(a),math.sin(a),0))*U(.15,.40); P.append(p)
        ribbon([(q.x,q.y) for q in P],.007,ck)
    ks=('slat','ladder','spindle','bent','cross','solid'); cs=((.105,.056,.028),(.17,.10,.05),(.055,.034,.022),(.21,.20,.17),(.13,.045,.025),(.075,.085,.075)); tg=papm('tagp',(.52,.45,.32),.8); sg=mat('strg',(.40,.34,.24),.9)
    for i,(x,y) in enumerate(CH16):
        a=i/18*6.28319; rz=-a+U(-.09,.09); kid=i==11; sc=.52 if kid else U(.97,1.03); x+=U(-.05,.05); y+=U(-.05,.05); chair((x,y,0),rz,ks[(i*5+i//6)%6] if not kid else 'spindle',cs[(i*7+i//5)%6] if not kid else (.30,.27,.20),sc,arms=(i in(4,14)))
        e=[box((0,0,-.045),(.052,.002,.080),tg,.0006),rod((0,0,-.006),(0,.004,.045),.0009,sg),T(str(i+1),(0,-.0016,-.048),.034,inkm(),(HP,0,0),'mono','CENTER')]; g=grp(e,(x,y,0),(0,0,rz+math.pi)); q=Euler((0,0,rz)).to_matrix()@V3((.10*sc,.275*sc,.80*sc)); g.location=V3((x,y,0))+q
    kx,ky=CH16[11]; wd=aged('toyw',(.34,.23,.12),(.13,.08,.04),(.35,.7),0,4,grain=(30,3,30)); rd=V3((-.42*kx/2.45*-1,.0,0)); t=[box((0,0,.085),(.15,.045,.055),wd,.010),box((.080,0,.135),(.045,.040,.090),wd,.010,(0,.35,0)),box((.112,0,.178),(.070,.034,.036),wd,.010,(0,.2,0)),box((0,0,.026),(.20,.065,.012),wd,.004)]+[rod((a*.055,b*.013,.03),(a*.050,b*.013,.075),.008,wd) for a in(-1,1) for b in(-1,1)]+[rod((a*.075,b*.038,.017),(a*.075,b*.046,.017),.017,aged('toyr',(.10,.12,.14),r=(.3,.6),sc=6)) for a in(-1,1) for b in(-1,1)]+[tube([(.115,0,.03),(.20,.04,.004),(.28,-.03,.004),(.36,.03,.004)],(.0016,)*4,sg,6,8),tube([(.075,0,.18),(.05,0,.165),(.045,0,.13)],(.007,.008,.005),aged('mane',(.05,.03,.02),r=(.6,.9)),8,5)]; grp(t,(kx*.80+.10,ky*.80,0),(0,0,.5),'horse')
    drop(120,lambda:(U(-3.4,3.4),U(-3.4,3.4),.001),mat('fl',(.5,.48,.42),.9),.001,.004); [box((U(-3.5,3.5),U(-3.5,3.5),.001),(.21,.29,.0006),papm(),0,(0,0,U(0,3))) for _ in range(3)]
    hood((0,0,4.3),aged('hoodm',(.045,.055,.05),r=(.2,.5),sc=3),1150,(1,.90,.74),.42,4,86,.07); spot((-3.6,4.6,3.8),(0,.0,.4),420,60,COOL,.9,.2); spot((kx*1.6,ky*1.6-1.2,2.6),(kx,ky,.3),40,26,(1,.88,.70),1,.05); fogb(.028,(0,0,2.5),(17,17,4.9)); dust(60,(-2.4,-2.4,.5),(2.4,2.4,3),1.5)
# ================= 17 cemetery fence =================
def van9(l,rz=0):
    "plain 1970s panel van, tail toward local -y"
    B=aged('vanp',(.075,.085,.085),(.05,.04,.03),(.18,.45),.2,1.1,streak=.5,chip=(.12,.07,.045)); K=chrome(); O=[cush((0,2.2,1.28),(1.92,4.4,1.62),B,.13,lump=0),box((0,2.2,.44),(1.80,4.3,.20),black,.02)]+[boxes([(0,-.012,1.25,.012,.012,1.40),(0,-.012,1.95,1.62,.012,.012),(0,-.012,.56,1.62,.012,.012)]+[(s*.81,-.012,1.25,.012,.012,1.40) for s in(-1,1)],black,0)]+[box((s*.40,-.006,1.62),(.58,.016,.40),mat('vang',(.010,.013,.016),.06),.03) for s in(-1,1)]+[box((s*.80,-.03,z),(.06,.03,.10),K,.005) for s in(-1,1) for z in(.75,1.80)]+[box((.09,-.035,1.18),(.03,.03,.14),K,.006),tube([(-1,.02,.45),(-.96,-.10,.45),(0,-.13,.45),(.96,-.10,.45),(1,.02,.45)],(.05,)*5,K,14,8),box((0,-.02,.66),(.32,.012,.13),aged('plate',(.02,.022,.022),sc=5),.002)]
    tm=aged('tyre',(.016,.016,.016),(.03,.028,.025),(.55,.85),0,3)
    for s in(-1,1):
        q=box((s*.885,-.018,.86),(.11,.03,.26),glow('vtail',(1,.014,.008),11),.012); q.visible_shadow=False; O.append(q)
        for y in(.95,3.5): t=lathe([(0,-.10),(.18,-.10),(.32,-.10),(.34,-.06),(.34,.06),(.32,.10),(.18,.10),(0,.10)],tm,(s*.86,y,.34),n=48); t.rotation_euler=(0,HP,0); O.append(t)
    for s in(-1,1): d=bpy.data.lights.new('tl','POINT'); d.energy=26; d.color=RED; d.shadow_soft_size=.07; o=bpy.data.objects.new('tl',d); o.location=(s*.885,-.16,.86); S.collection.objects.link(o); O.append(o)
    return grp(O,l,(0,0,rz),'van')
def cemetery9():
    "fence in the plane y 0, z -.05; low lens at y -2.4. Van at (1.5,5.0), work light mast (-2.3,7). STAND WORKER as silhouette at (-.55,3.2)"
    world((.030,.042,.066),.9); hf=lambda x,y:.05*(fbm(np.asarray(x)*.8,np.asarray(y)*.8)-.5)+.02*(fbm(np.asarray(x)*5,np.asarray(y)*5)-.5); ground(-30,30,-4,60,200,220,hf,soil('wsoil',(.030,.028,.020),(.055,.052,.032),2.2),1.8); g=grassm('grassn',(.030,.050,.018),(.085,.090,.036),(.15,.15,.075)); grassy((-.1,-2.5),170000,16,.62,hf,lambda x,y:(np.abs(x-1.6)>1.6)|(y<3.8),.15,.0048,g,rmin=.16,lean=.5,clump=1.1)
    lv=aged('wleaf',(.13,.065,.022),(.05,.028,.014),(.12,.45),0,8); n=520; x,y=rng.uniform(-2.8,2.8,n),rng.uniform(-2.1,4,n); many('leaves',np.array([(-.5,0,0),(-.1,-.30,.06),(.5,0,.02),(-.1,.30,.05)]),np.array([(0,1,2,3)]),np.stack([x,y,hf(x,y)+rng.uniform(.012,.06,n)],-1),rotz(rng.random(n)*6.28)@rotx(rng.normal(0,.5,n)),rng.uniform(.05,.10,n),lv)
    I=aged('fironn',(.028,.030,.031),(.075,.038,.02),(.30,.65),.6,3); sp=lathe([(0,.115),(.004,.10),(.017,.040),(.007,.012),(.011,.006),(.008,0)],I,(0,0,-70),n=12); gate=(.55,1.5); L=[]
    for x_ in np.arange(-5.5,5.6,.125):
        if gate[0]<x_<gate[1]: continue
        L.append((x_,0,.78,.017,.017,1.66)); _cp(sp,(x_,0,1.61),(U(-.03,.03),U(-.03,.03),0))
    boxes(L+[(a+(b-a)/2,0,z,b-a,.014,.042) for a,b in((-5.5,gate[0]),(gate[1],5.5)) for z in(.22,1.36)],I,.002); boxes([(x_,0,.95,.36,.36,1.95) for x_ in(gate[0]-.05,gate[1]+.05)]+[(x_,0,1.97,.46,.46,.10) for x_ in(gate[0]-.05,gate[1]+.05)],aged('gpost',(.16,.155,.14),(.055,.055,.045),(.35,.8),0,1.6,streak=.6,chip=(.08,.075,.065)),.014); st=aged('stoneg',(.17,.17,.155),(.05,.055,.042),(.5,.85),0,1.6,streak=.6)
    for x_,y_,w,h in((-1.9,2.2,.62,.90),(-3.2,3.6,.70,1.05),(-3.9,1.9,.55,.75),(3.9,3.0,.60,.95),(4.6,5.4,.72,1.15),(-4.8,6.2,.6,.9),(-3.4,8.6,.65,1.0)):
        o=grid(24,2,lambda u,v:((u-.5)*w,0,v*(h+.16*w*math.sin(math.pi*u)**.7)),st,'stone',solid=.11); o.location=(x_,y_,-.03); o.rotation_euler=(U(-.09,.09),U(-.06,.06),U(-.2,.2)); box((x_,y_,.05),(w+.16,.28,.14),st,.012)
    # tarp over a low timber frame, spades on the fence
    tp=aged('tarp',(.075,.095,.085),(.045,.04,.028),(.22,.5),0,2.4); bx=lambda x,y,a,b:max(0,1-max(abs(x)/a,abs(y)/b)); tz=lambda x,y:.42*min(1,2.6*bx(x,y,1.05,.75))**.8+.03*nz.noise(V3((x*4,y*4,2)))+.018*nz.noise(V3((x*11,y*9,5)))+.02; o=grid(90,70,lambda u,v:((u-.5)*2.5,(v-.5)*1.8,tz((u-.5)*2.5,(v-.5)*1.8)),tp,'tarp',solid=.004); o.location=(-.75,2.4,.0); o.rotation_euler=(0,0,.12)
    [box((-.75+a,2.4+b,.03),(.26,.14,.10),st,.02,(0,0,U(0,3))) for a,b in((-1.05,-.75),(.95,-.8),(1.1,.7))]
    def spade(l,rx,ry): grp([rod((0,0,.30),(0,0,1.02),.016,oakv()),tube([(-.06,0,1.11),(-.055,0,1.05),(0,0,1.02),(.055,0,1.05),(.06,0,1.11)],(.010,.010,.013,.010,.010),oakv(),12,6),rod((-.062,0,1.11),(.062,0,1.11),.012,oakv()),grid(10,12,lambda u,v:((u-.5)*.19*(1 if v>.25 else .72+.28*v/.25),-.018*math.cos((u-.5)*3)+.018,.30*v),aged('blade9',(.20,.20,.20),(.10,.06,.035),(.2,.5),.8,5),'blade',solid=.003),tube([(0,.004,.22),(0,0,.32),(0,0,.42)],(.012,.017,.018),I,12,4)],l,(rx,ry,U(-.3,.3)),'spade')
    spade((-1.05,-.30,.0),-.25,.06); spade((-.78,-.26,.0),-.22,-.10); van9((1.55,5.0,.0),-.10)
    rod((-2.3,7,0),(-2.3,7,3.3),.035,I); [tube([(-2.3,7,.9),(-2.3+math.cos(a)*.6,7+math.sin(a)*.6,.02)],(.02,.02),I,8,2) for a in(.5,2.6,4.7)]
    for s in(-1,1): b=box((-2.3+s*.28,6.94,3.35),(.40,.10,.28),glow('wkl',(1,.93,.80),26),.02); b.visible_shadow=False; box((-2.3+s*.28,7.02,3.35),(.44,.10,.32),I,.02)
    spot((-2.3,6.85,3.3),(-.3,.0,.4),3000,95,(1,.92,.78),.8,.12); spot((4.5,11,4.2),(.8,0,.5),1500,60,(.70,.82,1),.9,.2); spot((-1.8,-3.8,1.7),(.0,.3,.5),36,60,(.68,.80,1),1,.3); tr=haze(aged('barkn',(.03,.028,.024),(.012,.011,.01),(.8,.95),0,2),(.05,.065,.09),40,.8)
    for x_,y_,h in((-5.5,13,3.4),(4.8,15,3.8),(-.5,19,3.6),(8.5,20,4)): bare(x_,y_,h,int(abs(x_)*7),tr)
    fogb(.030,(0,8,2.6),(30,24,5.6),(.9,.95,1),.6)
def bare(x,y,h,seed,m,z=-.2):
    r=random.Random(seed)
    def br(p,d,l,rad,k):
        P=[p]
        for i in range(4): d=(d+V3((r.gauss(0,.17),r.gauss(0,.17),r.gauss(.03,.09)))).normalized(); P.append(P[-1]+d*l/4)
        tube(P,[rad*(1-.12*i) for i in range(5)],m,8 if k>1 else 5,2,'br')
        if k: [br(P[r.choice((2,3,4))],(d+V3((r.gauss(0,.62),r.gauss(0,.62),r.gauss(.1,.35)))).normalized(),l*r.uniform(.58,.8),rad*.50,k-1) for _ in range(3 if k>2 else 4)]
    br(V3((x,y,z)),V3((0,0,1)),h,.20,4)
# ================= 18 front door =================
def door9():
    """house front in the plane y 0, step top z .16. STAND WIDOW in the doorway (.0,.25); MAN at (.12,-.95) facing +y with the folder at (.12,-1.15,.98).
    The folder prop rests on the porch bench until a hand takes it"""
    world((.045,.060,.095),.8); sd=aged('dsid',(.24,.26,.25),(.10,.09,.075),(.5,.85),0,1.1,isl=.08,streak=.6,chip=(.13,.09,.06)); Tm=aged('trimh',(.46,.45,.40),(.20,.17,.13),(.3,.6),0,1.5,streak=.4,chip=(.13,.09,.06)); siding(-3,3,.0,3.6,0,sd,[(-.62,.62,-1,2.45),(1.15,2.05,1.05,2.35)]); wall((-3,.12),(3,.12),3.6,mat('hbody',(.05,.045,.04),.9),[(2.42,3.58,0,2.40),(4.17,5.03,1.07,2.33)],.08)
    boxes([(s*.56,-.02,1.28,.14,.14,2.36) for s in(-1,1)]+[(0,-.03,2.52,1.40,.18,.16),(0,-.06,2.62,1.52,.24,.05)],Tm,.008); dm=aged('fdoor',(.055,.085,.075),(.022,.030,.027),(.16,.42),0,1.4,grain=(3,3,30),chip=(.17,.13,.09)); d=door(.96,2.16,dm); d.location=(-.48,.10,.17); d.rotation_euler=(0,0,1.02); st=aged('stone',(.19,.18,.16),(.07,.065,.055),(.4,.8),0,1.2,chip=(.08,.075,.07)); boxes([(0,-.62,.08,1.9,1.25,.16),(0,-1.42,.02,2.3,.45,.12),(0,.1,.155,1.0,.3,.03)],st,.014); grid(2,2,lambda u,v:(-5+10*u,-7+7*v,-.02),aged('wetp9',(.085,.083,.078),(.03,.03,.03),(.06,.45),0,.7,bump=.4),'path')
    mt=wool('mat9',(.115,.080,.045),False); m=box((0,-.42,.172),(.72,.42,.022),mt,.006); pd=m.modifiers.new('x','SUBSURF'); pd.subdivision_type='SIMPLE'; pd.levels=pd.render_levels=0; V_=np.array([(-.5,-.5,0),(.5,-.5,0),(.2,.2,1),(-.2,.2,1)]); n=9000; P=np.stack([rng.uniform(-.35,.35,n),rng.uniform(-.625,-.215,n),np.full(n,.180)],-1); many('coir',V_,np.array([(0,1,2,3)]),P,rotz(rng.random(n)*6.28)@rotx(rng.normal(0,.35,n)),np.stack([np.full(n,.0022),np.full(n,.0022),rng.uniform(.010,.018,n)],-1),mt); T('WELCOME',(0,-.42,.197),.105,mat('matk',(.025,.018,.012),.95),(0,0,0),'sans','CENTER',.0015)
    # hallway inside, warm
    W=plas('halw',(.40,.34,.23),(.20,.15,.09),1.0); boxes([(-1.0,2,1.3,.08,3.8,2.7),(1.0,2,1.3,.08,3.8,2.7),(0,3.9,1.3,2.1,.08,2.7),(0,2,2.65,2.1,3.8,.08),(0,2,.12,2.1,3.8,.08)],W,0); boxes([(.72,2.2,.55,.36,.7,.04)]+[(.72+a*.13,2.2+b*.3,.35,.04,.04,.40) for a in(-1,1) for b in(-1,1)],oak(),.004); point((.1,1.9,2.2),40,WARM,.12); [box((x,3.84,1.65),(.30,.03,.40),dkwood(),.006) or 0 for x in(-.35,.20)]; [box((x,3.82,1.65),(.22,.02,.31),papm(),0) for x in(-.35,.20)]
    # porch lamp, letter box, bench with hat and folder, plant
    B=brass(); I=irn(); lm=[box((0,-.02,0),(.10,.03,.20),I,.01),tube([(0,-.03,.03),(0,-.12,.12),(0,-.17,.07)],(.009,)*3,I,12,6),lathe([(.02,.10),(.075,.045),(.080,.040),(.066,.036)],I,(0,-.17,-.03),n=6),lathe([(.062,.036),(.052,-.12),(.03,-.13)],shade_m('plg',(.90,.70,.42),3.0),(0,-.17,-.03),n=6),lathe([(.056,-.12),(.058,-.13),(.02,-.155),(0,-.17)],I,(0,-.17,-.03),n=6)]; lm[3].visible_shadow=False; grp(lm,(-.90,-.0,2.06),name='porchlamp'); point((-.90,-.19,1.98),58,(1,.78,.48),.05); lb=[box((0,0,0),(.24,.09,.30),aged('lbox',(.05,.06,.065),(.07,.04,.025),(.3,.6),.5,4),.012),box((0,-.048,.08),(.18,.006,.03),black,.002)]; grp(lb,(.86,-.055,1.32),name='letterbox'); T('17',(.86,-.106,1.24),.055,B,(HP,0,0),'serif','CENTER')
    boxes([(1.55,-.42+i*.105,.60,1.20,.092,.028) for i in range(4)]+[(1.55+a*.5,-.27+b*.15,.30,.055,.055,.60) for a in(-1,1) for b in(-1,1)],aged('bench',(.14,.10,.065),(.05,.035,.022),(.5,.85),0,1.2,isl=.2,grain=(3,30,30)),.005); f=folder(.24,.32,(.42,.31,.17),.010,5,name='pufold'); f.location=(1.32,-.30,.618); f.rotation_euler=(0,0,.12); r=redink(); q=[T('Pu',(0,0,.0125),.105,r,(0,0,0),'serif','CENTER')]+[boxes([(0,s*.068,.0123,.17,.006,.0002) for s in(-1,1)]+[(s*.085,0,.0123,.006,.142,.0002) for s in(-1,1)],r,0)]; grp(q,(1.32,-.33,.618),(0,0,.22),'pumark'); h=hat((.050,.045,.042)); h.location=(1.80,-.28,.622); h.rotation_euler=(0,0,.5)
    lathe([(0,0),(.13,0),(.17,.26),(.18,.27),(.18,.30),(.165,.30),(.16,.27),(0,.26)],aged('pot',(.12,.055,.03),r=(.7,.9),sc=4),(-1.05,-.45,.16-.16),n=40); lf=aged('leaf',(.045,.085,.025),(.02,.035,.012),(.35,.6),0,6); [ball((-1.05+math.cos(a*2.4)*U(.05,.24),-.45+math.sin(a*2.4)*U(.05,.20),U(.32,.72)),.055,lf,(1,.5,.18),(U(-.8,.8),U(-.8,.8),a)) for a in range(90)]; grp(made(_sash,.84,1.24,glow('winl',(1,.66,.34),.9),clothm('curt',(.40,.36,.28)),Tm),(1.60,-.02,1.08))
    # railing near the lens
    boxes([(-1.02,-1.2,.90,.055,1.1,.05)]+[(-1.02,-1.7+i*.14,.48,.026,.026,.82) for i in range(8)],I,.004); spot((2.2,-4.2,3.2),(0,-.4,.8),170,50,COOL,.9,.3); spot((-1.4,-3.4,1.9),(1.3,-.3,.7),45,34,(1,.88,.70),1,.12); lv=aged('wleaf',(.13,.065,.022),(.05,.028,.014),(.12,.45),0,8); n=60; many('leaves',np.array([(-.5,0,0),(-.1,-.30,.06),(.5,0,.02),(-.1,.30,.05)]),np.array([(0,1,2,3)]),np.stack([rng.uniform(-2,2,n),rng.uniform(-3.6,-1.7,n),np.full(n,.0)],-1),rotz(rng.random(n)*6.28)@rotx(rng.normal(0,.3,n)),rng.uniform(.05,.09,n),lv)
# ================= 19, 20 the memo =================
MEMO={'word':'PLUTONIUM','lines':None}
def memo9(inked=0.,words=None):
    """desk top z .76, memo at (0,.0). Door in the back wall y 3.0 with light and a walker's shadow in the gap. HAND flattens the page from the bottom right.
    inked 0..1 draws the pen stroke over the word at page point (0,-.012)"""
    cooltint(.05); top(-.95,.95,-.40,.62,.76,w=.17); legs(-.95,.95,-.40,.62,.76); blotter((0,.0,.76),.64,.46); I=inkm(); L=[('MEMORANDUM',0,.118,.0105,None,'CENTER'),('DATE   DEC 1972',-.085,.096,.0058),('TO     ALL SECTIONS',-.085,.085,.0058),('~',[(-.087,.076),(0,.0763),(.087,.076)],.0006,I)]+(words or MEMO['lines'] or body(-.085,.060,5,.0052,2.0,1,38))+[(MEMO['word'],0,-.012,.0185,None,'CENTER')]+body(-.085,-.044,7,.0052,2.0,5,38)
    if inked: r=redink('wetink',(.40,.004,.008)); b=r.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value=1; b.inputs['Roughness'].default_value=.12; w=.068*2*inked; L+=[('~',[(-.068+w*t,-.0125+.0012*math.sin(t*9+k*2)+k*.0042) for t in np.linspace(0,1,9)],.0052,r) for k in(-1,0,1)]
    doc(.216,.279,L,(0,.005,.7652),.03,None,.016,7); doc(.216,.279,body(-.085,.10,20,.0050,1.9,3,40),(-.012,.010,.7645),-.05,None,.006,8); tube([(-.098,.128,.768),(-.092,.129,.7688),(-.084,.130,.768)],(.0005,)*3,steel(),6,4)
    dlamp((-.36,.32,.76),.65,8.5,h=.44,reach=.26); pn=pen((.095,-.030,.775),2.55) if not inked else pen((-.068+.136*inked+.104,.058,.835),0); 
    if inked: pn.rotation_euler=Euler((0,2.45,.50)); pn.location=V3((-.068+.136*inked,-.007,.7668))-pn.rotation_euler.to_matrix()@V3((0,0,.146))
    phone((.42,.28,.76),-.5); f=folder(.235,.31,(.40,.29,.16),.008,4); f.location=(-.34,-.06,.764); f.rotation_euler=(0,0,.22); ashtray().location=(.36,-.06,.762); cup((.27,.34,.76),1.0); W=plas('memow',(.19,.20,.19),(.085,.10,.095),1.2); wall((-2.2,3),(2.2,3),2.8,W,[(1.75,2.69,0,2.10)]); wall((-2.2,-2),(-2.2,3),2.8,W); wall((2.2,-2),(2.2,3),2.8,W); planks(-2.2,2.2,-2,3.6,0,boards(),.12)
    boxes([(-.49,2.93,1.07,.09,.09,2.14),(.53,2.93,1.07,.09,.09,2.14),(.02,2.93,2.15,1.11,.09,.09)],dkwood(),.006); d=door(.90,2.03,dkwood()); d.location=(-.43,3.0,.055); box((.02,4.4,1),(3,.05,2.6),mat('dayg2',(.9,.85,.7),.9,e=.5),0); boxes([(-.18,3.22,.10,.10,.24,.20),(.10,3.30,.10,.10,.24,.20)],black,.02); area((.1,4.2,.35),(0,2.6,.0),95,.35,(1,.86,.62)); area((.1,3.35,.035),(.0,1.0,.0),9,.12,(1,.86,.62)); chair((.55,1.5,0),2.6,'solid'); boxes([(-1.5,2.7,.62+i*.60,.62,.50,.55) for i in range(3)],aged('cabm',(.10,.115,.105),(.05,.045,.035),(.25,.5),.5,1.6,chip=(.14,.13,.12)),.006); spot((1.9,2.4,2.4),(.1,.2,.8),46,44,COOL,1,.08); area((.1,-.7,1.5),(0,.0,.77),1.6,.35,(1,.92,.80))
V9={
 'tray':(tray9,[('syringe',(-.16,-.36,.20),(.0,.03,.030),52,.40,5.6),('syringe_wide',(.24,-.55,.46),(.0,.08,.02),44,.72,5.6)]),
 'bomb':(bomb9,[('bomb',(-.75,-6.4,1.25),(.05,0,2.05),31,6.2,8),('bomb_core',(.75,-2.3,1.35),(0,.2,1.64),34,2.4,5.6)]),
 'ward':(ward9,[('ward',(-.75,-1.75,1.35),(.12,2.9,1.12),29,4.4,4),('ward_chart',(1.95,1.75,1.02),(1.06,2.42,.63),50,1.15,4)]),
 'wardcurtain':(lambda:ward9(True),[('curtain',(-.35,-2.1,1.35),(-.05,1.4,1.30),29,3.4,5.6),('curtain_red',(-.35,-2.1,1.35),(-.05,1.4,1.30),29,3.4,5.6,ward_red)]),
 'house':(house9,[('house',(-.55,-4.6,.85),(.50,0,2.75),27,4.6,8),('house_tin',(-.75,-2.65,.50),(-.12,-1.35,.20),40,1.3,5.6)]),
 'cards':(cards9,[('cards',(0,-.01,1.02),(0,.0,0),44,1.0,8),('cards_low',(.12,-.62,.34),(.01,.02,.0),42,.66,5.6)]),
 'lab':(lab9,[('lab',(.10,-.74,.52),(.0,.05,.055),42,.80,5.6),('lab_word',(.12,-.36,.26),(.083,-.10,.005),50,.37,5.6)]),
 'xray':(xray9,[('xray',(0,-4.6,1.02),(0,0,1.02),62,4.6,16),('xray_close',(.25,-2.3,1.28),(.02,0,1.18),62,2.3,11)]),
 'corridor':(corridor9,[('corridor',(-.25,-1.7,1.45),(.05,6,1.18),28,4,5.6),('corridor_low',(-.35,-1.15,1.25),(-1.05,.6,.92),30,1.5,4)]),
 'shed':(shed9,[('shed',(.12,-1.5,1.45),(-.10,4,1.30),27,3.2,5.6),('shed_gap',(-.10,.55,1.50),(-1.0,1.25,1.33),40,1.05,4)]),
 'packing':(packing9,[('packing',(-.05,-1.15,.85),(-.20,.10,.03),34,1.4,5.6),('packing_money',(.36,-.62,.36),(.26,-.09,.0),44,.62,4)]),
 'kitchen':(kitchen9,[('kitchen',(-.25,-2.35,1.60),(.05,0,1.50),30,2.4,5.6),('kitchen_glass',(.02,-.62,1.62),(.28,4.3,.45),42,4.6,4)]),
 'tape':(tape9,[('tape',(-.05,-1.25,1.28),(.06,.5,.98),36,1.6,4),('tape_reels',(-.42,-.28,1.24),(-.08,.36,.97),42,.75,4)]),
 'porch':(porch9,[('porch',(-.10,-1.35,1.45),(.06,2,1.05),25,2.7,5.6),('porch_chair',(-.42,.35,1.30),(.10,1.35,.86),30,1.15,4)]),
 'chairs':(chairs9,[('chairs',(0,-6.3,2.65),(0,.0,.35),30,5.5,8),('chairs_small',(CH16[11][0]*.02+.2,-.35,.95),(CH16[11][0],CH16[11][1],.25),38,2.2,4)]),
 'cemetery':(cemetery9,[('cemetery',(-.15,-2.45,.34),(.15,2.5,1.05),27,3.0,5.6),('cemetery_van',(1.05,-1.9,.95),(1.35,5,.95),40,5.5,4)]),
 'door':(door9,[('door',(-.45,-3.9,1.45),(.10,0,1.22),32,3.6,5.6),('door_folder',(.95,-1.35,1.25),(1.42,-.30,.63),38,1.2,4)]),
 'memo':(memo9,[('memo',(.05,-.40,1.24),(.0,.12,.76),34,.58,4),('memo_door',(.10,-.62,1.02),(.02,3,.62),32,3.4,2.8)]),
 'memoink':(lambda:memo9(.72),[('memo_ink',(.03,-.20,.95),(.0,-.005,.765),50,.28,5.6)]),
}
if __name__=='__main__': run(V9,'v09_')
