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
V9={
 'tray':(tray9,[('syringe',(-.16,-.36,.20),(.0,.03,.030),52,.40,5.6),('syringe_wide',(.24,-.55,.46),(.0,.08,.02),44,.72,5.6)]),
 'bomb':(bomb9,[('bomb',(-.75,-6.4,1.25),(.05,0,2.05),31,6.2,8),('bomb_core',(.75,-2.3,1.35),(0,.2,1.64),34,2.4,5.6)]),
 'ward':(ward9,[('ward',(-.75,-1.75,1.35),(.12,2.9,1.12),29,4.4,4),('ward_chart',(1.95,1.75,1.02),(1.06,2.42,.63),50,1.15,4)]),
 'wardcurtain':(lambda:ward9(True),[('curtain',(-.35,-2.1,1.35),(-.05,1.4,1.30),29,3.4,5.6),('curtain_red',(-.35,-2.1,1.35),(-.05,1.4,1.30),29,3.4,5.6,ward_red)]),
 'house':(house9,[('house',(-.55,-4.6,.85),(.50,0,2.75),27,4.6,8),('house_tin',(-.75,-2.65,.50),(-.12,-1.35,.20),40,1.3,5.6)]),
 'cards':(cards9,[('cards',(0,-.01,1.02),(0,.0,0),44,1.0,8),('cards_low',(.12,-.62,.34),(.01,.02,.0),42,.66,5.6)]),
 'lab':(lab9,[('lab',(.10,-.74,.52),(.0,.05,.055),42,.80,5.6),('lab_word',(.12,-.36,.26),(.083,-.10,.005),50,.37,5.6)]),
}
if __name__=='__main__': run(V9,'v09_')
