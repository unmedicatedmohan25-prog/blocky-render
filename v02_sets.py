# 1950s apartment with a two-way mirror + hidden cell, foggy hill street, stairwell, bar booth. Sets only, no people.
# apartment(...) street() stairwell(...) bar() build geometry and lights and never render. breathe(v,stain) and reveal(v) animate the apartment.
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','slides')]
from worn import *
from mathutils import Euler
RND=random.Random(7); U=RND.uniform; V3=Vector; R_=math.radians
WARM=(1,.83,.62); COOL=(.50,.66,1.); RED=(1,.012,.010)
# ---------- shaders ----------
def aged(name,c,dirt=None,r=(.35,.8),metal=0,sc=1,isl=0,streak=0,chip=None,bump=.3,grain=None,edge=0,**k):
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
    if edge:
        # rubbed edges: rounded normal against true normal, broken up by noise
        bv=N_(M,'ShaderNodeBevel',samples=4); bv.inputs[0].default_value=edge; dt=N_(M,'ShaderNodeVectorMath',operation='DOT_PRODUCT'); L.new(bv.outputs[0],dt.inputs[0]); L.new(g.outputs['Normal'],dt.inputs[1]); q=ramp(M,.80,.985,(1,1,1),(0,0,0)); L.new(dt.outputs['Value'],q.inputs[0]); q2=ramp(M,.42,.56,(.15,.15,.15),(1,1,1)); L.new(f.outputs['Fac'],q2.inputs[0]); col=mix(M,mix(M,1.,q.outputs[0],q2.outputs[0],'MULTIPLY'),col,tuple(min(1,x*2.2+.03) for x in c))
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
def damask(n=1024):
    "own ogee damask, drawn from maths"
    v,u=np.mgrid[0:n,0:n]/n-.5; m=np.zeros((n,n)); S_=lambda d,w=.004: np.clip(.5-d/w,0,1)
    def el(cx,cy,a,b,t,uu,vv): x=(uu-cx)*np.cos(t)+(vv-cy)*np.sin(t); y=-(uu-cx)*np.sin(t)+(vv-cy)*np.cos(t); return (np.sqrt((x/a)**2+(y/b)**2)-1)*min(a,b)
    og=np.abs(np.abs(u)-.25*(1+np.cos(2*np.pi*v)))/np.sqrt(1+(.5*np.pi*np.sin(2*np.pi*v))**2); m=np.maximum(m,S_(og-.013)); m=np.maximum(m,S_(np.abs(og-.030)-.003))
    for du,dv in((0,0),(1,1),(-1,1),(1,-1),(-1,-1)):
        x=np.abs(u-du*.5); y=v-dv*.5
        for k,(r,l,w) in enumerate(((0,.17,.034),(.42,.155,.030),(.85,.135,.027),(1.32,.12,.024),(1.85,.10,.021))): m=np.maximum(m,S_(el(math.sin(r)*l*.62,math.cos(r)*l*.72-.02,w,l*.50,-r,x,y))); m=np.minimum(m,1-S_(el(math.sin(r)*l*.62,math.cos(r)*l*.72-.02,w*.20,l*.36,-r,x,y))*.9)
        m=np.maximum(m,S_(el(0,-.045,.030,.030,0,x,y))); m=np.minimum(m,1-S_(el(0,-.045,.013,.013,0,x,y))); m=np.maximum(m,S_(el(0,-.15,.009,.085,0,x,y)))
        for s,c in((-.12,.055),(-.18,.045)): m=np.maximum(m,S_(el(c,s,.014,.045,-1.0,x,y)))
        m=np.maximum(m,S_(el(0,.215,.020,.034,0,x,y)))
    return m
def wallpaper(c=(.27,.225,.145),p=(.085,.070,.046)):
    if 'wallpaper' in bpy.data.materials: return bpy.data.materials['wallpaper']
    M,L,b=base('wallpaper',c,.8); uv=N_(M,'ShaderNodeUVMap').outputs[0]; t=N_(M,'ShaderNodeTexImage'); t.image=image('damask',damask()); L.new(uv,t.inputs[0]); P=N_(M,'ShaderNodeNewGeometry').outputs['Position']; n=N_(M,'ShaderNodeTexNoise',Scale=1.5,Detail=12,Roughness=.7); f=N_(M,'ShaderNodeTexNoise',Scale=30,Detail=8); L.new(P,n.inputs['Vector']); L.new(P,f.inputs['Vector'])
    mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5,5,.3); L.new(P,mp.inputs[0]); s=N_(M,'ShaderNodeTexNoise',Scale=1.5,Detail=8); L.new(mp.outputs[0],s.inputs['Vector'])
    fd=mix(M,f.outputs['Fac'],(.75,.75,.75),(.25,.25,.25)); mk=mix(M,1.,t.outputs[0],fd,'MULTIPLY'); mk2=mix(M,1.,mk,(2.0,2.0,2.0),'MULTIPLY'); col=mix(M,mk2,c,p); k=ramp(M,.42,.70,(0,0,0),(.8,.8,.8)); L.new(n.outputs['Fac'],k.inputs[0]); col=mix(M,k.outputs[0],col,(.075,.055,.032)); k=ramp(M,.55,.72,(0,0,0),(.7,.7,.7)); L.new(s.outputs['Fac'],k.inputs[0]); col=mix(M,k.outputs[0],col,(.045,.032,.020))
    sx=N_(M,'ShaderNodeSeparateXYZ'); L.new(uv,sx.inputs[0]); fr=N_(M,'ShaderNodeMath',operation='PINGPONG'); fr.inputs[1].default_value=.5; L.new(sx.outputs[0],fr.inputs[0]); k=ramp(M,.004,.010,(.75,.75,.75),(0,0,0)); L.new(fr.outputs[0],k.inputs[0]); col=mix(M,k.outputs[0],col,(.03,.022,.014))
    # stain: runs through the printed pattern first, value node 'Stain' 0..1
    st=N_(M,'ShaderNodeValue'); st.name='Stain'; st.outputs[0].default_value=0; d=N_(M,'ShaderNodeVectorMath',operation='DISTANCE'); L.new(P,d.inputs[0]); d.inputs[1].default_value=(-2.0,-2.6,1.75); a=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(n.outputs['Fac'],a.inputs[0]); a.inputs[1].default_value=1.6; m_=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(d.outputs['Value'],m_.inputs[0]); m_.inputs[1].default_value=.42; L.new(m_.outputs[0],a.inputs[2]); q=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(st.outputs[0],q.inputs[0]); q.inputs[1].default_value=2.3; q.inputs[2].default_value=0; z=N_(M,'ShaderNodeMath',operation='SUBTRACT'); L.new(q.outputs[0],z.inputs[0]); L.new(a.outputs[0],z.inputs[1]); k=ramp(M,0,.22,(0,0,0),(1,1,1)); L.new(z.outputs[0],k.inputs[0]); y=mix(M,1.,k.outputs[0],mix(M,t.outputs[0],(.16,.16,.16),(1,1,1)),'MULTIPLY'); col=mix(M,y,col,(.36,.002,.004))
    L.new(col,b.inputs['Base Color']); q=ramp(M,0,1,(.82,)*3,(.42,)*3); L.new(mix(M,.5,mk,y,'LIGHTEN'),q.inputs[0]); L.new(q.outputs[0],b.inputs['Roughness']); u=N_(M,'ShaderNodeBump',Strength=.35,Distance=.0015); L.new(t.outputs[0],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.3,Distance=.005); L.new(n.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal']); return M
def twoway():
    "mirror from the room, dim window from the cell. Value node 'Reveal': 0 = plain mirror, 1 = the cell shows through"
    M=bpy.data.materials.new('twoway'); M.use_nodes=True; t=M.node_tree; t.nodes.clear(); L=t.links; o=N_(M,'ShaderNodeOutputMaterial'); rv=N_(M,'ShaderNodeValue'); rv.name='Reveal'; rv.outputs[0].default_value=0
    P=N_(M,'ShaderNodeNewGeometry'); f=N_(M,'ShaderNodeTexNoise',Scale=9,Detail=12,Roughness=.72); L.new(P.outputs['Position'],f.inputs['Vector']); sp=ramp(M,.63,.70,(1,1,1),(.10,.085,.07)); L.new(f.outputs['Fac'],sp.inputs[0]); rr=ramp(M,.40,.75,(.012,)*3,(.16,)*3); L.new(f.outputs['Fac'],rr.inputs[0])
    gl=N_(M,'ShaderNodeBsdfAnisotropic') if hasattr(bpy.types,'ShaderNodeBsdfAnisotropic') else N_(M,'ShaderNodeBsdfGlossy'); L.new(mix(M,1.,sp.outputs[0],(.74,.76,.72),'MULTIPLY'),gl.inputs['Color']); L.new(rr.outputs[0],gl.inputs['Roughness']); tr=N_(M,'ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.80,.86,.84,1)
    a=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(rv.outputs[0],a.inputs[0]); a.inputs[1].default_value=.80; a.inputs[2].default_value=0; bk=N_(M,'ShaderNodeMath',operation='MAXIMUM'); L.new(a.outputs[0],bk.inputs[0]); b2=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(P.outputs['Backfacing'],b2.inputs[0]); b2.inputs[1].default_value=.90; L.new(b2.outputs[0],bk.inputs[1]); c=N_(M,'ShaderNodeMath',operation='MAXIMUM'); L.new(bk.outputs[0],c.inputs[0]); L.new(N_(M,'ShaderNodeLightPath').outputs['Is Shadow Ray'],c.inputs[1]); m=N_(M,'ShaderNodeMixShader'); L.new(c.outputs[0],m.inputs[0]); L.new(gl.outputs[0],m.inputs[1]); L.new(tr.outputs[0],m.inputs[2]); L.new(m.outputs[0],o.inputs[0]); return M
def hide_lights():
    'lamps light things but are never seen as discs, not even through glass or in the mirror'
    bpy.context.view_layer.update(); cut_=APT.get('cut')
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.visible_camera=False; o.visible_transmission=False; l=o.matrix_world.translation; o.visible_glossy=not APT.get('room') or not(l.y>2.1 or l.x<-1.9 or l.y<-1.2 or o.data.type=='AREA' or (cut_ and l.x>1.2))
def fog(d,l,s,an=.45):
    M=bpy.data.materials.new('fog'); M.use_nodes=True; t=M.node_tree; t.nodes.clear(); o=N_(M,'ShaderNodeOutputMaterial'); v=N_(M,'ShaderNodeVolumeScatter',Density=d,Anisotropy=an); t.links.new(v.outputs[0],o.inputs['Volume']); S.cycles.volume_bounces=0; return box(l,s,M,0)
# ---------- geometry ----------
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
# ---------- shared materials ----------
def brass(): return aged('brass',(.42,.27,.09),(.060,.040,.018),(.22,.55),1,2,edge=0.002)
def chrome(): return aged('chromeA',(.55,.55,.55),(.14,.12,.10),(.08,.35),1,3)
def dkwood(): return aged('dkwood',(.095,.046,.024),(.018,.010,.006),(.22,.55),0,1.2,grain=(3,3,38),edge=0.005)
def hwood(): return aged('hwood',(.125,.062,.031),(.018,.010,.006),(.20,.50),0,1.2,grain=(3,38,38),edge=0.006)
def boards(): return aged('boards',(.15,.085,.045),(.030,.018,.010),(.24,.62),0,1,isl=.38,grain=(34,2.2,34),bump=.35)
def trim(): return aged('trim',(.24,.215,.17),(.075,.055,.036),(.35,.7),0,1.4,streak=.5,chip=(.10,.075,.05),edge=0.006)
def paperm(): return aged('oldpaper',(.52,.45,.32),(.30,.22,.12),(.8,.95),0,4)
def tin(): return aged('tin',(.20,.21,.20),(.055,.045,.035),(.28,.6),.85,3)
# ---------- props ----------
def tumbler(full=None,r=.041,h=.092,ice=0):
    "heavy rocks glass. full = height of liquid in m"
    G=glass(); O=[lathe([(0,0),(r*.86,0),(r*.90,.004),(r,h-.002),(r*.985,h),(r*.955,h-.001),(r*.855,.016),(0,.014)],G,n=48)]
    if full: ri=lambda z:(r*.855+(r*.955-r*.855)*(z-.016)/(h-.016))+.0004; O.append(lathe([(0,.0137),(ri(.016),.0158),(ri(full),full),(ri(full)-.002,full-.0008),(0,full-.001)],glass('redliq',(.80,.006,.008),0,1.34,.75,.09),n=48))
    for i in range(ice): a=i*2.3+.4; O.append(cush((math.cos(a)*.014,math.sin(a)*.013,(full or .05)+.001+i*.004),(.024,.023,.022),glass('ice',(.93,.95,.96),.10,1.31),.16,(U(-.5,.5),U(-.5,.5),a),.002))
    return grp(O,name='tumbler')
def martini(full=.0):
    G=glass(); O=[lathe([(0,0),(.032,0),(.033,.002),(.008,.006),(.0035,.014),(.0032,.070),(.006,.078),(.050,.122),(.0492,.1225),(.005,.0815),(0,.081)],G,n=48)]
    if full: O+=[lathe([(0,.0806),(.0056,.0813),(.040,.1125),(0,.1123)],glass('gin',(.975,.98,.94),0,1.34),n=48),ball((.012,.004,.108),.0085,aged('olive',(.12,.15,.03),r=(.2,.4)),(1,1,1.2),(.9,.3,0)),rod((-.030,-.012,.126),(.020,.009,.1055),.0009,brass())]
    return grp(O,name='martini')
def pitcher(full=.13):
    G=glass(); n=48; P=[(0,0),(.048,0),(.052,.006),(.060,.06),(.055,.12),(.045,.17),(.049,.205),(.047,.206),(.0425,.17),(.0525,.12),(.0575,.06),(.049,.012),(0,.010)]; o=lathe(P,G,n=n,sub=3)
    for v in o.data.vertices:
        a=math.atan2(v.co.y,v.co.x); k=max(0,(v.co.z-.16)/.046)
        if abs(a)<.75: v.co.x+=k*k*.022*(1-abs(a)/.75)**.8; v.co.z+=k*k*.006*(1-abs(a)/.75)
    O=[o,tube([(-.050,0,.180),(-.086,0,.188),(-.104,0,.140),(-.094,0,.075),(-.057,0,.050)],(.0065,.0062,.006,.006,.0065),G,14,8)]
    r=lambda z:float(np.interp(z,(.010,.06,.12,.17),(.049,.0575,.0525,.0425)))+.0004
    O.append(lathe([(0,.0097)]+[(r(z),z) for z in np.linspace(.012,full,9)]+[(0,full-.0004)],glass('gin',(.975,.98,.94),0,1.34),n=48)); q=glass('ice',(.93,.95,.96),.10,1.31)
    for i in range(5): a=i*1.4; O.append(cush((math.cos(a)*.024,math.sin(a)*.022,full-.012-.017*(i%2)),(.026,.025,.024),q,.16,(U(-.6,.6),U(-.6,.6),a),.002))
    dm=glass('dew',(.95,.97,.97),0,1.33); b=ball((0,0,-75),1,dm)
    for i in range(110): z=U(.015,full+.01); a=U(0,6.283); s=U(.0006,.0019); q=_cp(b,((r(z)+.0030)*math.cos(a),(r(z)+.0030)*math.sin(a),z),s=(s,s,s*U(1,1.5))); O.append(q)
    return grp(O,name='pitcher')
def ring_wet(r=.036): return lathe([(r-.0035,.0003),(r-.002,.0011),(r,.0011),(r+.0014,.0003)],glass('dew',(.95,.97,.97),0,1.33),n=48)
def tray(r=.17): return lathe([(0,.002),(r-.012,.002),(r-.004,.004),(r,.016),(r+.004,.0165),(r+.003,.013),(r-.002,0),(0,0)],aged('silver',(.46,.44,.40),(.08,.065,.045),(.10,.42),1,6,bump=.15,edge=0.002),n=72)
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
def fringe_lamp(bulb=22,shade=(.62,.42,.20),h=.62):
    B=brass(); O=[lathe([(0,0),(.075,0),(.078,.012),(.060,.022),(.022,.035),(.016,.06),(.030,.085),(.036,.12),(.026,.17),(.012,.20),(.016,.215),(.009,.225),(.008,h*.62)],B,n=40,sub=3)]
    z0,z1=h*.58,h; sh=shade_m('shade%d'%int(shade[0]*100),shade); P=[(.165+.008,z0),(.150,z0+.05),(.115,z0+.14),(.090,z1-.02),(.088,z1)]; o=lathe(P,sh,n=96,sub=5)
    for v in o.data.vertices: a=math.atan2(v.co.y,v.co.x); r=math.hypot(v.co.x,v.co.y); k=1-.045*abs(math.sin(a*6)); v.co.x*=k; v.co.y*=k
    d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.0012; O.append(o); f=shade_m('fringe',(.30,.19,.09)); L=[]
    for i in range(190): a=i/190*6.283; k=(1-.045*abs(math.sin(a*6)))*.174; l=.052+U(-.004,.004); L.append((k*math.cos(a),k*math.sin(a),z0-l/2+.002,.0026,.0026,l,(U(-.06,.06),U(-.06,.06),a)))
    O+=[boxes(L,f,0,'fringe'),lathe([(.0875,z1),(.090,z1+.003),(.0885,z1-.006)],B),ball((0,0,z0+.09),.030,glow('bulbw',(1,.72,.42),9),(1,1,1.25))]; e=grp(O,name='lamp')
    d=bpy.data.lights.new('bulb','POINT'); d.energy=bulb; d.color=WARM; d.shadow_soft_size=.035; l=bpy.data.objects.new('bulb',d); S.collection.objects.link(l); l.location=(0,0,z0+.09); l.parent=e; O[-1].visible_shadow=False; return e
def perfume():
    a=grp([lathe([(0,0),(.022,0),(.034,.012),(.036,.030),(.026,.048),(.009,.058),(.009,.066),(0,.066)],glass('cut',(.80,.74,.62),.02),n=8),ball((0,0,.080),.014,brass(),(1,1,1.15))],name='scent'); b=grp([box((0,0,.030),(.045,.022,.06),glass('cut2',(.55,.62,.60),.02),.005),lathe([(0,.06),(.008,.06),(.008,.075),(0,.076)],brass()),tube([(0,0,.07),(.02,.004,.078),(.045,.01,.062)],(.003,.003,.003),mat('hose',(.03,.02,.03),.8),8),ball((.056,.012,.052),.015,wool('puff',(.10,.05,.08),False))],name='atomiser'); return a,b
def notebook(m=None):
    P=paperm(); C=leather('nbk',(.022,.020,.020),(.12,.10,.08),.45,1.2); O=[box((0,0,.004),(.305,.215,.004),C,.002)]+[box((s*.0745,0,.0095),(.146,.205,.008),P,.001,(0,s*-.03,0)) for s in(-1,1)]
    O.append(boxes([(s*.0745+U(-.006,.006),.080-i*.0145,.0148+abs(s)*.0,U(.07,.122),.0011,.0004,(0,s*-.03,U(-.006,.006))) for s in(-1,1) for i in range(11)],mat('pencil',(.05,.05,.055),.7),0)); return grp(O,name='notebook')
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
def toilet_stool():
    "folding camp commode: varnished seat ring, tube legs, enamel pail"
    W=aged('seatw',(.16,.075,.035),(.04,.02,.01),(.12,.4),0,2,grain=(9,1.5,3),edge=0.006); T=chrome(); n=56; vs=[];fs=[]; P=[(0,.0),(.004,.012),(.03,.020),(.070,.020),(.096,.010),(.098,-.004),(.094,-.012),(.002,-.012)]
    for j in range(n):
        a=j/n*6.283; c,s=math.cos(a),math.sin(a); egg=1+.10*s
        for d,z in P: vs.append((c*(.105+d),s*(.135*egg+d),z))
    k=len(P); fs=[(j*k+i,((j+1)%n)*k+i,((j+1)%n)*k+(i+1)%k,j*k+(i+1)%k) for j in range(n) for i in range(k)]; o=mesh(vs,fs,W,'seat',0); o.data.shade_smooth(); o.location=(0,0,.43); O=[o]
    for s in(-1,1): O+=[tube([(s*.185,-.17,.02),(s*.185,0,.215),(s*.185,.17,.41)],(.0105,)*3,T,14,6),tube([(s*.170,.17,.02),(s*.170,0,.215),(s*.170,-.17,.41)],(.0105,)*3,T,14,6),rod((s*.15,0,.215),(s*.205,0,.215),.007,T)]+[lathe([(0,0),(.016,0),(.014,.035),(0,.036)],mat('rub',(.012,.012,.012),.9),(s*(.185 if y<0 else .170),y,0),n=16) for y in(-.175,.175)]
    O+=[rod((-.185,y,z),(.185,y,z),.0095,T) for y,z in((-.17,.41),(.17,.41),(-.13,.065),(.13,.065))]; O.append(lathe([(0,.13),(.092,.13),(.105,.145),(.128,.405),(.134,.408),(.130,.41),(.124,.405),(.100,.15),(0,.14)],aged('enam',(.42,.41,.37),(.13,.075,.04),(.12,.4),0,2.4,chip=(.02,.018,.018)),n=48)); return grp(O,name='stool')
def badge():
    L=leather('redcase',(.27,.002,.005),(.20,.035,.025),.5,1.6); B=brass(); O=[box((0,-.052,.005),(.082,.10,.010),L,.004),box((0,.052,.006),(.082,.10,.010),L,.004,(.10,0,0)),rod((-.040,0,.006),(.040,0,.006),.0055,L)]
    sh_=[V3(q) for q in((0,.036,0),(.012,.031,0),(.026,.034,0),(.029,.018,0),(.027,-.004,0),(.018,-.024,0),(0,-.040,0),(-.018,-.024,0),(-.027,-.004,0),(-.029,.018,0),(-.026,.034,0),(-.012,.031,0),(0,.036,0))]; sh_=spl(sh_,5)[:-1]; vs=[(0,0,.0052)];n=len(sh_)
    for k_,z in((1,.0),(.96,.0032),(.84,.0036),(.80,.0026),(.30,.0052)): vs+=[(q.x*k_,q.y*k_,z) for q in sh_]
    fs=[(1+k*n+i,1+k*n+(i+1)%n,1+(k+1)*n+(i+1)%n,1+(k+1)*n+i) for k in range(4) for i in range(n)]+[(0,1+4*n+i,1+4*n+(i+1)%n) for i in range(n)]; q=mesh(vs,fs,B,'shield',25); q.location=(0,-.052,.0102); O.append(q)
    for i,(s,sz) in enumerate((('FEDERAL',.0052),('AGENT',.0068))): t=text(s,(0,-.040-i*.011,.0156),sz,ink); O.append(t)
    O.append(box((0,.052,.0125),(.066,.082,.0006),paperm(),0,(.10,0,0))); O.append(boxes([(0,.078-i*.010,.0156-i*.001,U(.03,.05),.0012,.0004,(.10,0,0)) for i in range(5)],mat('pencil',(.05,.05,.055),.7),0)); return grp(O,name='badge')
def matchbook(): return grp([box((0,0,.003),(.040,.050,.005),aged('mb',(.05,.10,.10),sc=9),.001),box((0,.012,.012),(.040,.026,.0008),aged('mb',(.05,.10,.10)),0,(.55,0,0)),boxes([(-.016+i*.0036,.008,.0072,.0016,.030,.0012) for i in range(10)],paperm(),0),boxes([(-.016+i*.0036,.024,.0074,.0022,.005,.002) for i in range(10)],mat('mh',(.03,.03,.035),.9),.0004)],name='matches')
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
# ---------- 1. apartment ----------
APT={}
def _sm(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def _swell(a,z,op):
    e=_sm(a/.35)*_sm(z/.35)*_sm((2.75-z)/.35)*_sm((op-a)/.45); return e*(.34*math.exp(-((a-.95)/.42)**2-((z-1.85)/.50)**2)+.28*math.exp(-((a-1.75)/.36)**2-((z-1.15)/.42)**2)+.18*math.exp(-((a-2.35)/.30)**2-((z-2.05)/.38)**2)+.038*math.sin(z*10.5+a*2.4)*math.exp(-((a-1.3)/.9)**2)+.012*math.sin(a*17+z*3))
def _rip(u,v): return .07*max(0,math.sin(u*9+v*5))*_sm(min(u,1-u,v,1-v)*6)
def reveal(v): bpy.data.materials['twoway'].node_tree.nodes['Reveal'].outputs[0].default_value=v
def breathe(v,stain=None):
    "0..1 pose of the walls, curtains, rug, picture and lamp. Call per frame, or keyframe the shape keys the same way"
    for o in bpy.data.objects:
        k=getattr(o.data,'shape_keys',None) if o.type=='MESH' else None
        if k and 'breathe' in k.key_blocks: k.key_blocks['breathe'].value=v
        if k and 'float' in k.key_blocks and o.name.startswith('roomdrape'): k.key_blocks['float'].value=v*.85
    p=APT.get('picture')
    if p: x=p['x0']; d=_swell(x+2.3,1.72,3.1)*v; p.location=(x,-2.575+d,1.72); p.rotation_euler=(.10*v,-.055-.20*v,math.pi+.12*v)
    if APT.get('lamp2'): APT['lamp2'].rotation_euler=(.05*v,.07*v,0)
    if stain is not None: bpy.data.materials['wallpaper'].node_tree.nodes['Stain'].outputs[0].default_value=stain
def _paper(p,ax,a0,a1,z0,z1,face,op=None,den=9):
    "papered panel on plane ax=p; face=+1/-1 towards the room"
    if a1-a0<.01 or z1-z0<.01: return
    W=wallpaper(); nu=max(2,int((a1-a0)*den)); nv=max(2,int((z1-z0)*den)); a_=lambda u:a0+(a1-a0)*u; z_=lambda v:z0+(z1-z0)*v
    def f(u,v,k=0): a,z=a_(u),z_(v); d=p+face*k*(_swell(a+(2.6 if ax=='x' else 2.3),z,op) if k else 0); return (d,a,z) if ax=='x' else (a,d,z)
    return grid(nu,nv,f,W,'paper',uv=lambda u,v:(a_(u)/.42,z_(v)/.60),key='breathe' if op else None,kf=lambda u,v:f(u,v,1))
def apartment(rev=0.,br=0.,stain=0.,cutaway=False,drink='table',cell_back=True,badge_out=False,lampW=60,old=False):
    """room x -2.3..2.3, y -2.6..2.0, z 0..2.75. mirror 0.96 x 1.12 centred (0,2.0,1.56). hidden cell x -1.15..1.15, y 2.15..4.05.
    cutaway=True drops everything right of x=1.15 so both rooms show from +x."""
    X1=1.15 if cutaway else 2.3; MW,MH,MZ=.96,1.12,1.56; mz0,mz1=MZ-MH/2,MZ+MH/2; APT['room']=1; APT['cut']=cutaway; T=trim(); W=dkwood(); B=brass(); world((.020,.022,.026),.8)
    planks(-2.3,X1,-2.6,2.0,0,boards()); box(((X1-2.3)/2,.7,-.05),(X1+2.3,6.8,.05),black,0); ceil=aged('ceil',(.23,.21,.175),(.10,.075,.045),(.7,.9),0,.8,chip=(.10,.08,.055)); box(((X1-2.3)/2,-.3,2.775),(X1+2.3,4.6,.05),ceil,0)
    # papered walls: mirror wall, left (window), back (door), right
    for a0,a1,z0,z1 in((-2.3,-MW/2,0,2.75),(MW/2,X1,0,2.75),(-MW/2,MW/2,0,mz0),(-MW/2,MW/2,mz1,2.75)): _paper(2.0,'y',a0,a1,z0,z1,-1,den=2)
    wy0,wy1,wz0,wz1=-.35,.65,.85,2.25; [_paper(-2.3,'x',*q,1,2.25,16) for q in((-2.6,wy0,0,2.75),(wy1,2.0,0,2.75),(wy0,wy1,0,wz0),(wy0,wy1,wz1,2.75))]
    dx0,dx1=.80,1.66
    if cutaway: _paper(-2.6,'y',-2.3,X1,0,2.75,1,3.1,10)
    else:
        [_paper(-2.6,'y',*q,1,3.1,16) for q in((-2.3,dx0,0,2.75),(dx1,2.3,0,2.75),(dx0,dx1,2.08,2.75))]; _paper(2.3,'x',-2.6,2.0,0,2.75,-1,den=2); APT['door']=door(dx1-dx0,2.08,aged('doorp',(.15,.125,.09),(.05,.036,.024),(.3,.6),0,1.4,chip=(.06,.04,.025),edge=0.006))
        APT['door'].location=(dx1,-2.60,0); APT['door'].rotation_euler=(0,0,math.pi); boxes([(dx0-.05,-2.585,1.06,.10,.03,2.12),(dx1+.05,-2.585,1.06,.10,.03,2.12),(1.23,-2.585,2.14,1.10,.035,.13)],T,.006)
    sk=[((X1-2.3)/2,1.985,.09,X1+2.3,.03,.18),((X1-2.3)/2,1.975,.012,X1+2.3,.05,.024),(-2.285,-.3,.09,.03,4.6,.18),(-1.5+.0,-2.585,.09,1.6+1.4,.03,.18),((X1-2.3)/2,1.97,2.70,X1+2.3,.06,.10),(-2.27,-.3,2.70,.06,4.6,.10),((X1-2.3)/2,-2.57,2.70,X1+2.3,.06,.10)]
    if not cutaway: sk+=[(2.285,-.3,.09,.03,4.6,.18),(2.27,-.3,2.70,.06,4.6,.10),(2.0,-2.585,.09,.5,.03,.18)]
    boxes(sk,T,.008,'skirting')
    # window, street glow outside, curtains
    boxes([(-2.29,wy0-.05,1.55,.06,.10,1.62),(-2.29,wy1+.05,1.55,.06,.10,1.62),(-2.28,.15,2.31,.08,1.24,.12),(-2.25,.15,.82,.16,1.26,.05),(-2.36,.15,1.55,.05,1.0,.05),(-2.36,.15,wz0+.03,.05,1.0,.06),(-2.36,.15,wz1-.03,.05,1.0,.06),(-2.36,wy0+.025,1.55,.05,.05,1.4),(-2.36,wy1-.025,1.55,.05,.05,1.4)],T,.005,'window'); box((-2.37,.15,1.55),(.005,1.0,1.4),glass('pane',(.80,.86,.88),.12),0); box((-3.4,.15,1.6),(.02,3.4,2.6),glow('night',(.10,.16,.26),.55),0)
    P=wool('plum',(.066,.016,.044),mud=False); rod((-2.17,-.75,2.44),(-2.17,1.05,2.44),.016,B); [ball((-2.17,y,2.44),.034,B) for y in(-.78,1.08)]
    for y,t,sd in((-.40,.40,1),(.72,.40,5)):
        d=drape(.72,2.36,P,6,.040,t,'roomdrape',sd); d.location=(-2.17,y,.06); d.rotation_euler=(0,0,-math.pi/2); d.scale=(1 if y<0 else -1,1,1) ; [lathe([(.018,-.003),(.022,0),(.018,.003)],B,(-2.17,y-.33+i*.11,2.44),n=16) for i in range(7)]
    # mirror: opening, bevelled two-way glass, worn gilt frame
    g=grid(1,1,lambda u,v:(-MW/2+u*MW,2.022,mz0+v*MH),twoway(),'mirrorglass'); G=aged('gilt',(.36,.235,.085),(.045,.028,.014),(.25,.6),1,2.5,chip=(.10,.035,.020),edge=0.005)
    frame(0,MZ,MW-.02,MH-.02,[(0,-.02),(0,.012),(.010,.020),(.020,.016),(.030,.030),(.052,.052),(.070,.056),(.080,.044),(.092,.046),(.100,.030),(.102,0)],G,2.0,(.024,.019))
    cr=[]
    for s in(-1,1):
        for k,(r,l) in enumerate(((.25,.16),(.75,.14),(1.2,.115))): cr.append(tube([(0,1.965,mz1+.10),(s*math.sin(r)*l*.6,1.945,mz1+.10+math.cos(r)*l*.62),(s*math.sin(r)*l*1.1,1.962,mz1+.10+math.cos(r)*l*.92)],(.012,.021,.004),G,12,6))
        cr.append(tube([(s*.05,1.965,mz1+.095),(s*.16,1.95,mz1+.135),(s*.25,1.955,mz1+.105),(s*.22,1.955,mz1+.085)],(.013,.013,.010,.006),G,12,8))
    ball((0,1.945,mz1+.12),.026,G)
    # dresser with lamp, scent bottles, hairbrush-free clutter
    DW=hwood(); boxes([(0,1.755,.805,1.50,.47,.030),(0,1.775,.45,1.42,.41,.66),(0,1.775,.07,1.36,.38,.03)]+[(sx*.68,y,.06,.06,.06,.12) for sx in(-1,1) for y in(1.60,1.95)],DW,.006,'dresser'); boxes([(x,1.566,z,.66,.018,.185) for x in(-.35,.35) for z in(.235,.445,.655)],DW,.007)
    for x in(-.35,.35):
        for z in(.235,.445,.655): [tube([(x+s*.19-.035,1.556,z),(x+s*.19-.03,1.535,z-.012),(x+s*.19+.03,1.535,z-.012),(x+s*.19+.035,1.556,z)],(.0035,)*4,B,8,5) for s in(-1,1)]
    APT['lamp1']=fringe_lamp(lampW); APT['lamp1'].location=(-.60,1.74,.82)
    a,b=perfume(); a.location=(.42,1.80,.82); b.location=(.53,1.70,.82); b.rotation_euler=(0,0,.5); ln=grid(46,30,lambda u,v:(.10+(u-.5)*.52,1.72+(v-.5)*.33,.8212+.0012*math.sin(u*40)*math.sin(v*31)),aged('lace',(.34,.29,.20),(.17,.12,.07),(.85,.95),0,5),'doily',solid=.001)
    q=ashtray(); q.location=(.28,1.63,.822); boxes([(-.24+U(-.01,.01),1.66,.8235+i*.0016,.10,.15,.0014,(0,0,U(-.25,.25)+.3)) for i in range(4)],paperm(),0)
    # settee, second lamp, tilted picture (back wall)
    F=wool('olivevelvet',(.105,.085,.040),mud=False); X0=-1.05
    def settee(): cush((0,0,.27),(1.62,.70,.24),F,.25); [cush((s*.38,-.03,.42),(.74,.64,.17),F,.45,(0,0,s*.01),.02) for s in(-1,1)]; [cush((s*.38,.27,.72),(.74,.20,.52),F,.42,(-.16,0,0),.022) for s in(-1,1)]; cush((0,.36,.55),(1.66,.14,.74),F,.4); [cush((s*.86,.0,.40),(.17,.74,.50),F,.48) for s in(-1,1)]; [lathe([(0,0),(.018,0),(.028,.10),(.030,.15),(0,.15)],W,(sx*.80,sy,0),n=16) for sx in(-1,1) for sy in(-.28,.32)]
    st=grp(made(settee),(X0,-2.10,0),(0,0,math.pi),'settee')
    def rtable(r=.24,h=.58): lathe([(0,h),(r-.01,h),(r,h-.008),(r-.004,h-.024),(r-.03,h-.03),(0,h-.03)],DW,n=56); lathe([(.020,h-.03),(.030,h-.08),(.018,h*.6),(.034,h*.42),(.022,h*.28),(.030,.16)],W,sub=3); [tube([(0,0,.18),(math.cos(a)*r*.55,math.sin(a)*r*.55,.12),(math.cos(a)*r*.92,math.sin(a)*r*.92,.012)],(.020,.016,.014),W,12,6) for a in(.5,2.6,4.7)]
    grp(made(rtable,.20,.60),(-2.03,-1.55,0),name='sidetable'); APT['lamp2']=fringe_lamp(62); APT['lamp2'].location=(-2.03,-1.55,.60)
    n=256; yy,xx=np.mgrid[0:n,0:n]/n; A=np.stack([.20+.22*yy,.20+.20*yy,.16+.16*yy],-1)*.8; br_=np.abs(yy-.42-.20*np.abs(np.sin((xx-.22)*math.pi/.56)))<.007; tw=((np.abs(xx-.22)<.014)|(np.abs(xx-.78)<.014))&(yy>.22)&(yy<.66); dk=np.abs(yy-.40)<.012; A[(br_|tw|dk)]*=.30; A[yy<.24]*=.45
    pm,L,bb=base('print',(1,1,1),.35); ti=N_(pm,'ShaderNodeTexImage'); ti.image=image('printi',A.astype(np.float32)); L.new(N_(pm,'ShaderNodeUVMap').outputs[0],ti.inputs[0]); L.new(ti.outputs[0],bb.inputs['Base Color']); bb.inputs['Coat Weight'].default_value=.6
    def pict(): grid(1,1,lambda u,v:((u-.5)*.62,0,(v-.5)*.46),pm,'print',uv=lambda u,v:(u,v)); frame(0,0,.62,.46,[(0,-.004),(0,.012),(.012,.018),(.034,.022),(.046,.010),(.048,-.012)],G,0)
    pc=APT['picture']=grp(made(pict),name='picture'); pc['x0']=-1.0
    # rug, cocktail table, record cabinet, armchair
    RG=aged('rug',(.115,.080,.050),(.040,.028,.022),(.9,.98),0,2.2,bump=.6); RG2=aged('rug2',(.045,.052,.050),(.02,.02,.02),(.9,.98),0,3,bump=.6); rx,ry=(-.35,-.45); w,h=2.3,1.7
    rf=lambda i,ins:(lambda u,v,k=0:(rx+(u-.5)*(w-ins),ry+(v-.5)*(h-ins),.008+i*.0035+.003*nz.noise(V3((((u-.5)*(w-ins))*3,((v-.5)*(h-ins))*3,0)))+k*_rip((u-.5)*(w-ins)/w+.5,(v-.5)*(h-ins)/h+.5)))
    for i,(ins,m) in enumerate(((0,RG),(.16,RG2),(.24,RG),(.70,RG2),(.78,RG))): f=rf(i,ins); grid(60,44,f,m,'rug',key='breathe',kf=lambda u,v,f=f:f(u,v,1))
    boxes([(rx+s*(w/2+.03),ry-h/2+i*.0105,.006,.075,.0045,.004,(0,0,U(-.25,.25))) for s in(-1,1) for i in range(int(h/.0105))],paperm(),0,'rugfringe')
    tb=grp(made(rtable,.29,.60),(.30,.62,0),name='cocktailtable')
    D=[]; dr=tumbler(.052,ice=2); D.append(dr); tr=tray(.165); D.append(tr); cl=tumbler(None); cl.location=(-.075,.045,.003); dr.location=(.035,-.035,.003); D.append(cl); r_=ring_wet(.037); r_.location=(-.03,-.085,.0022); D.append(r_); nk=grid(20,20,lambda u,v:((u-.5)*.13-.21,(v-.5)*.13-.10,.0015+.0016*math.sin(u*9+v*7)+.016*_sm((u-.75)*4)),aged('napkin',(.42,.39,.33),(.24,.19,.13),(.85,.95),0,6),'napkin',solid=.0008); D.append(nk)
    APT['drink']=grp(D,(.30,.62,.60) if drink=='table' else (.06,1.66,.822),name='drinktray')
    if not cutaway:
        def chair(): cush((0,0,.28),(.70,.70,.24),F,.3); cush((0,-.04,.43),(.56,.60,.16),F,.45,lump=.02); cush((0,.30,.70),(.70,.18,.66),F,.42,(-.14,0,0)); [cush((s*.34,-.02,.44),(.16,.72,.40),F,.48) for s in(-1,1)]; [lathe([(0,0),(.016,0),(.026,.16),(0,.16)],W,(sx*.28,sy,0),n=16) for sx in(-1,1) for sy in(-.28,.30)]
        grp(made(chair),(1.62,1.12,0),(0,0,-.62),'armchair'); boxes([(2.05,-.55,.72,.46,.95,.03),(2.07,-.55,.40,.40,.90,.62)],DW,.006); boxes([(1.866,-.55+s*.225,.41,.012,.42,.54) for s in(-1,1)],DW,.006)
        K=mat('bake',(.012,.011,.011),.25); q=[box((0,0,.06),(.36,.40,.12),leather('tolex',(.040,.043,.042),(.15,.13,.10),.6,.6),.01),lathe([(0,0),(.14,0),(.142,.006),(.05,.0075),(.049,.0085),(0,.0085)],mat('shellac',(.010,.010,.010),.16),(-.01,-.02,.122),n=64),lathe([(0,0),(.048,0),(0,.0004)],aged('label',(.16,.12,.05),sc=9),(-.01,-.02,.1306),n=32),tube([(.14,.14,.16),(.13,.04,.165),(.07,-.05,.145)],(.006,.005,.006),chrome(),10,6),lathe([(0,0),(.022,0),(.018,.04),(0,.04)],K,(.14,.14,.12),n=20)]; grp(q,(2.05,-.62,.735),(0,0,.1),'record'); boxes([(2.02+U(-.01,.01),-.22+i*.006,.41+.5*0+.48,.30,.004,.30,(.16,0,0)) for i in range(9)],paperm(),0)
        q=hat((.060,.052,.045)); q.location=(1.95,-.98+.12,.755)
    if cutaway:
        sd=aged('cutsiding',(.105,.10,.09),(.035,.03,.026),(.42,.75),0,.9,isl=.18,streak=.8,chip=(.06,.05,.04)); z_=[z for z in np.arange(-4,-.30,.13)]+[z for z in np.arange(3.02,7,.13)]; boxes([(1.17,1.2,z+.065,.022,9,.145,(0,.10,0)) for z in z_]+[(1.17,y,z+.065,.022,w,.145,(0,.10,0)) for z in np.arange(-.30,3.02,.13) for y,w in((-3.4+.0,1.4),(5.05,1.8))],sd,.002)
        boxes([(1.15,.95,-.16,.10,6.6,.26),(1.15,.95,2.90,.10,6.6,.22),(1.15,-2.68,1.4,.10,.14,3.3),(1.15,4.12,1.4,.10,.14,3.3)],T,.01); boxes([(1.13,2.0,1.37,.03,.03,2.74),(1.13,2.15,1.37,.03,.03,2.74),(1.12,2.075,1.37,.045,.095,2.7)],bpy.data.materials.get('stud') or aged('stud',(.21,.135,.070),(.075,.045,.024),(.7,.92),0,1.3,isl=.25,grain=(26,26,2)),.003); area((3.6,3.2,2.2),(0,3.0,1.0),60,1.2,(.62,.74,1)); area((3.4,.6,2.6),(0,.8,.8),70,1.2,WARM); spot((3.2,-3.5,5.5),(1.2,1.8,3.2),700,70,COOL,1,.3); spot((3.6,6.5,-1.0),(1.2,2.2,-1.2),600,80,COOL,1,.3)
    dust(40,(-1.6,-1.2,.6),(1.4,1.8,2.3),.12)
    _cell(cell_back,cutaway,badge_out)
    # lights: dresser lamp is the key, corner lamp fills the back, cool edge from the window
    area((-.2,-.3,2.68),(-.1,.2,0),34,1.6,(1,.86,.68)); spot((-.95,1.05,2.55),(.15,1.75,1.0),90,70,WARM,1,.18); spot((-1.95,-1.5,2.35),(-1.0,-2.4,.6),70,110,WARM,1,.25); spot((-3.1,.15,2.1),(.6,.3,.6),420,60,COOL,.8,.25)
    pt=(.335,.585,.66) if drink=='table' else (.095,1.625,.88); spot((pt[0]+.55,pt[1]+.35,pt[2]+.75),pt,38,20,(1,.86,.70),.8,.03); spot((pt[0]-.45,pt[1]-.5,pt[2]+.35),pt,14,26,(1,.9,.78),.9,.08)
    if old:
        z0=.8225; L=[]; ck_=mat('crackline',(.004,.004,.004),.6); c0=V3((.17,2.017,1.74)); ed=[(-.47,1.30),(-.30,1.02),(-.05,1.01),(.30,1.01),(.47,1.35),(.47,1.95),(.22,2.11),(-.10,2.11),(-.47,1.86)]
        for i,(x,z) in enumerate(ed):
            a=V3((x,2.017,z)); q=[c0]+[c0.lerp(a,t)+V3((RND.uniform(-.018,.018),0,RND.uniform(-.018,.018))) for t in(.25,.5,.75)]+[a]; tube(q,(.0014,.0012,.0010,.0009,.0006),ck_,5,3); L.append(q)
        for k in(1,2): [tube([L[i][k],(L[i][k]+L[(i+1)%9][k])/2+V3((RND.uniform(-.01,.01),0,RND.uniform(-.01,.01))),L[(i+1)%9][k]],(.0007,)*3,ck_,5,2) for i in range(9) if (i+k)%3]
        lp=box((-.16,1.62,z0+.0008),(.20,.27,.0008),paperm(),0,(0,0,.16)); [text(t,(-.16+(-.10+0)*0+.13*0,0,0),.01,ink) for t in()]; boxes([(-.16-y_*math.sin(.16)+U(-.004,.004),1.62+y_*math.cos(.16),z0+.0015,U(.10,.15),.0022,.0003,(0,0,.16)) for y_ in np.arange(-.02,.10,.014)],ink,0); t=text('REDRAWN',(-.16+.105*math.sin(.16),1.62-.105*math.cos(.16),z0+.002),.010,ink,(0,0,.16)); q=ring_wet(.037); q.location=(.20,1.60,z0); mo=aged('moth',(.16,.13,.095),r=(.9,1),sc=20); [ball((-.015+s*.011,1.575,z0+.003),1,mo,(.012,.008,.0012),(0,s*.2,s*.5)) for s in(-1,1)]; ball((-.015,1.575,z0+.004),1,mo,(.0025,.010,.0025))
        for x,z,w,h in((-1.15,2.05,.22,.5),(.92,1.75,.18,.42)): grid(8,14,lambda u,v,x=x,z=z,w=w,h=h:(x+(u-.5)*w*(1-.5*v),1.992-.10*(1-v)**2.2-.01*math.sin(u*6),z+(v-.5)*h-.05*(1-v)**2),paperm(),'peel')
    breathe(br,stain); reveal(rev); hide_lights()
def _cell(back,cut,badge_out):
    "narrow observation cell behind the glass"
    y0,y1,H_=2.15,4.05,2.45; ST=aged('stud',(.21,.135,.070),(.075,.045,.024),(.7,.92),0,1.3,isl=.25,grain=(26,26,2)); LT=aged('lath',(.17,.115,.065),(.05,.032,.02),(.8,.95),0,1.4,isl=.40,grain=(2.5,30,30)); LY=aged('lathy',(.17,.115,.065),(.05,.032,.02),(.8,.95),0,1.4,isl=.40,grain=(30,2.5,30)); CB=aged('cellfloor',(.075,.055,.038),(.025,.018,.012),(.6,.9),0,1,isl=.3,grain=(34,2,34)); B=brass(); T=tin()
    planks(-1.15,1.15,2.0,y1,0,CB,.14); box((0,3.05,H_+.03),(2.4,2.0,.04),black,0); boxes([(-1.15+i*.4,3.1,H_-.07,.045,1.95,.14) for i in range(7)],ST,.003,'joists')
    zz=np.arange(.02,H_,.046); mw=.50; L=[]
    for z in zz:
        for a,b in((-1.15,-mw),(mw,1.15)) if .97<z<2.15 else ((-1.15,1.15),): L.append(((a+b)/2,y0-.105+.0,z,b-a,.007,.036,(0,U(-.003,.003),0)))
    boxes(L,LT,.001,'lath'); pl=aged('keys',(.19,.18,.16),(.10,.085,.07),(.85,.95),0,3); boxes([(x+U(-.05,.05),y0-.110,z+.023,U(.05,.16),.012,.013,(U(-.3,.3),0,0)) for z in zz[::1] for x in np.arange(-1.1,1.1,.17) if not(-mw-.05<x<mw+.05 and .93<z<2.2) and RND.random()<.7],pl,.003,'keys')
    boxes([(x,y0-.05,H_/2,.045,.095,H_) for x in(-1.12,-.80,-.525,.525,.80,1.12)]+[(0,y0-.05,z,1.02,.095,.045) for z in(.955,2.165)]+[(x,y0-.05,.47,.045,.095,.92) for x in(-.18,.18)]+[(0,y0-.05,2.31,.045,.095,.25)],ST,.003,'studs')
    for s in(-1,1):
        if s>0 and cut: continue
        boxes([(s*1.235,(y0+y1)/2,z,.007,y1-y0+.1,.036) for z in zz],LY,.001,'lathside'); boxes([(s*1.185,y,H_/2,.095,.045,H_) for y in(2.45,2.85,3.25,3.65,4.02)]+[(s*1.185,2.65,1.22,.09,.36,.045)],ST,.003); box((s*1.26,3.05,1.2),(.02,2.1,2.5),pl,0)
    if back: boxes([(0,y1+.01,z,2.3,.007,.036) for z in zz],LT,.001); box((0,y1+.03,1.2),(2.4,.02,2.5),pl,0)
    # back wall dressing, seen when the mirror turns clear
    if back:
        c=drape(.44,1.05,wool('coatw',(.050,.046,.042),mud=False),4,.045,0,'coat',3); c.location=(.46,y1-.06,.78); c.rotation_euler=(0,0,math.pi); rod((.46,y1,1.83),(.46,y1-.09,1.86),.006,T); boxes([(-.42,y1-.11,1.46,.80,.20,.022)],ST,.003); boxes([(-.76+i*.032,y1-.11,1.565,.026,.17,.185,(0,.0 if i<17 else .16,0)) for i in range(18)],aged('tapebox',(.16,.13,.085),(.06,.045,.03),(.6,.9),0,3,isl=.55),.002); point((.05,y1-.55,2.28),5,COOL,.05)
    # shelf under the glass
    boxes([(0,2.335,.905,1.30,.36,.028)]+[(s*.55,2.33,.80,.035,.30,.035,(.55,0,0)) for s in(-1,1)],aged('shelf',(.19,.115,.060),(.045,.028,.016),(.35,.7),0,1.3,grain=(2.5,30,30),edge=0.006),.004,'shelf'); zt=.919
    p=APT['pitcher']=pitcher(); p.location=(.30,2.32,zt); p.rotation_euler=(0,0,2.5); g=APT['martini']=martini(1); g.location=(.10,2.27,zt); q=notebook(); q.location=(-.20,2.36,zt); q.rotation_euler=(0,0,.14+math.pi); APT['notebook']=q; q=pencil(); q.location=(-.15,2.33,zt+.0195); q.rotation_euler=(0,math.pi/2,.75); q=ashtray(); q.location=(-.47,2.42,zt); [setattr(ring_wet(.034),'location',l) for l in((.02,2.44,zt),(.19,2.42,zt))]
    q=grp([lathe([(0,0),(.028,0),(.031,.01),(.031,.075),(.024,.088),(.024,.094),(.022,.094),(.028,.072),(.028,.01),(0,.008)],glass(),n=32),lathe([(0,.094),(.027,.094),(.027,.108),(0,.109)],T)]+[ball((math.cos(i*2.4)*.013,math.sin(i*2.4)*.013,.018+.009*(i//2)),.0092,aged('olive',(.12,.15,.03),r=(.2,.4)),(1,1,1.2),(i,i,0)) for i in range(9)],(.47,2.42,zt),name='olives')
    s=APT['stool']=toilet_stool(); s.location=(.02,3.02,0); s.rotation_euler=(0,0,.10)
    # recorder on a crate, wires, mic on the frame
    boxes([(-.74+a,2.75+b,z,.46 if b else .02,.02 if b else .40,.09) for z in(.06,.17,.28,.39) for a,b in((0,-.2),(0,.2),(-.22,0),(.22,0))]+[(-.74,2.75,.445,.47,.42,.018)],aged('crate',(.19,.125,.068),(.06,.04,.022),(.75,.95),0,1.6,isl=.3,grain=(3,30,30),edge=0.004),.002,'crate'); r=APT['recorder']=recorder(); r.location=(-.74,2.75,.455); r.rotation_euler=(0,0,.95)
    wm=[mat('w%d'%i,c,.6) for i,c in enumerate(((.012,.012,.013),(.05,.035,.018),(.02,.03,.035)))]
    for i in range(5): o=U(-.012,.012); tube([(-.95,2.68+o,.50),(-1.05+o,2.40,.72),(-.86+o*2,2.075+i*.004-.0+.06,1.15+o),(-.83+o*2,2.12+i*.004,1.75),(-.70,2.125+i*.004,2.27+o),(-.2+.1*i,2.12,2.245+o),(.05*i,2.13,2.20)],(.0036,)*7,wm[i%3],8,10)
    [box((x,2.108,z),(.05,.012,.012),T,.002,(0,r_,0)) for x,z,r_ in((-.83,1.45,0),(-.70,2.24,.8))]; k=[lathe([(0,0),(.018,0),(.021,.01),(.021,.045),(.012,.055),(0,.056)],T,n=24)]; q=grp(k,(.20,2.14,2.18),(math.pi/2+.4,0,0),'mic')
    hk=rod((.80,2.12,1.80),(.80,2.18,1.83),.0035,T); q=APT['hat']=hat(); q.location=(.80,2.165,1.72); q.rotation_euler=(-1.36,0,.10)
    tp=lathe([(.019,-.05),(.052,-.05),(.052,.05),(.019,.05),(.019,-.05)],aged('tissue',(.45,.42,.36),(.30,.25,.19),(.9,.98),0,5),(1.06,2.72,.78),n=40); tp.rotation_euler=(math.pi/2,0,0); rod((1.06,2.63,.78),(1.06,2.86,.78),.006,T); grid(10,12,lambda u,v:(1.06-.051-.004*math.sin(v*3),2.67+u*.10,.78-.16*v),bpy.data.materials['tissue'],'sheet',solid=.0006)
    boxes([(.62+i*.012,2.33,1.02+i*.0,.004,.10,.15,(0,.12,0)) for i in range(0)],T,0) if 0 else None
    if badge_out: q=APT['badge']=badge(); q.location=(.16-.02,2.30,zt); q.rotation_euler=(0,0,math.pi-.18); g.location=(.42,2.24,zt); p.location=(.40,2.42,zt)
    dust(25,(-.8,2.3,.6),(.8,3.6,2.1),.08)
    # light: what leaks through the glass, one thin blue edge from a gap above, red pilot lamp near the knees
    area((0,2.05,1.6),(0,3.2,1.0),16,.9,WARM); spot((.95,3.95,2.35),(.0,2.75,.75),130,50,COOL,.7,.05); spot((-.95,3.7,2.35),(.75,2.2,1.5),70,50,COOL,.8,.05); spot((-.70,2.60,.62),(.05,3.0,.52),9,75,RED,1,.02)
# ---------- 2. hill street ----------
GR=.17
def gz(y): return GR*y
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
    L=[]
    for a in np.linspace(0,1,22): x=.44*math.cos(math.pi*a); z=.70+.34*math.sin(math.pi*a)**.6; p,n_=on(x,-4,z,(0,1,0)); p and L.append(p+n_*.001)
    O.append(tube(L,(.0045,)*len(L),black,6,2))
    pp,_=on(0,-4,.64,(0,1,0)); O.append(box((0,(pp.y if pp else -2.2)-.02,.64),(.30,.012,.14),aged('plate',(.02,.022,.022),sc=5,r=(.4,.7)),.003))
    return grp(O,loc,(pitch,0,rz),'car')
def lamp_post(l,e=260,on=True):
    I=aged('iron2',(.030,.034,.033),(.06,.035,.02),(.35,.7),.6,2); lathe([(0,0),(.17,0),(.17,.05),(.12,.09),(.13,.45),(.085,.55),(.060,.75),(.045,2.0),(.040,3.6),(.075,3.66),(.05,3.72),(.09,3.80)],I,l,n=24,sub=2); g=lathe([(.09,3.80),(.17,3.95),(.18,4.10),(.12,4.30),(.05,4.36)],shade_m('globe',(.75,.62,.42),2.2 if on else 0),l,n=32,sub=4); g.visible_shadow=False; lathe([(.05,4.35),(.07,4.38),(.02,4.46),(0,4.52)],I,l,n=24)
    if on: point((l[0],l[1],l[2]+4.08),e,(1,.76,.48),.12)
def house(y0,w,col,FX=-5.6,main=False,H_=9.2,seed=0,escape=False):
    r=random.Random(seed); zb=gz(y0); T=aged('trim%d'%seed,tuple(min(.5,c*1.9+.03) for c in col),tuple(c*.6 for c in col),(.35,.7),0,1,streak=.6,chip=(.05,.04,.03)); SD=aged('siding%d'%seed,col,tuple(c*.4 for c in col),(.42,.75),0,.9,isl=.16,streak=.75,chip=(.09,.075,.055)); y1=y0+w; D0,D1=y0+1.0,y0+2.35; dz0=zb+1.55; dz1=dz0+2.55; L=[]; z=zb-.4
    while z<zb+H_:
        op=main and dz0-1.2<z<dz1
        for a,b in((y0,D0),(D1,y1)) if op else ((y0,y1),): L.append((FX,(a+b)/2,z+.065,.022,b-a,.145,(0,-.10,0)))
        z+=.13
    boxes(L,SD,.002,'siding'); 
    if main: box((FX-3.2-1.6,(y0+y1)/2,zb+H_/2-.4),(6.4,w-.02,H_),black,0); boxes([(FX-.8,(y0+D0)/2-.01,zb+H_/2,1.6,D0-y0-.03,H_-.05),(FX-.8,(y1+D1)/2+.01,zb+H_/2,1.55,y1-D1-.03,H_-.05),(FX-.8,(D0+D1)/2,(dz1+zb+H_)/2,1.55,1.5,zb+H_-dz1)],black,0)
    else: box((FX-3.3,(y0+y1)/2,zb+H_/2-.6),(6.5,w-.02,H_+1),black,0)
    boxes([(FX+.03,y,zb+H_/2,.10,.16,H_) for y in(y0+.08,y1-.08)]+[(FX+.25,(y0+y1)/2,zb+H_+.10,.75,w+.1,.20),(FX+.12,(y0+y1)/2,zb+H_-.18,.40,w,.30),(FX+.06,(y0+y1)/2,zb+H_-.55,.12,w,.12)]+[(FX+.28,y0+.3+i*.42,zb+H_-.12,.42,.10,.26) for i in range(int((w-.4)/.42))],T,.012,'cornice'); [boxes([(FX+.05,(y0+y1)/2,zb+z_,.12,w,.14)],T,.01) for z_ in((4.25,) if main else (3.1,6.1))]
    def win(y,z,ww,hh,lit=None,cur=None): return grp(made(_sash,ww,hh,lit,cur,T),(FX+.02,y,z),(0,0,math.pi/2),'win')
    plm=wool('plumw',(.10,.030,.060),mud=False)
    if main:
        by=D1+1.75; bz=zb+4.6; pts=[V3((FX,by-1.45,0)),V3((FX+.85,by-.75,0)),V3((FX+.85,by+.75,0)),V3((FX,by+1.45,0))]; rg=glow('redroom',(1,.035,.022),3.2)
        for i in range(3):
            a,b=pts[i],pts[i+1]; c=(a+b)/2; l=(b-a).length; an=math.atan2((b-a).y,(b-a).x); 
            def face(): boxes([(0,.02,.30,l,.05,.75),(0,.02,2.72,l,.05,.45)]+[(s*(l/2-.05),.0,1.4,.13,.09,3.0) for s in(-1,1)],T,.006); boxes([(0,-.02,.35,l*.66,.03,.40)],T,.01)
            grp(made(face),(c.x,c.y,bz),(0,0,an),'bayface'); lit=(i<2); grp(made(_sash,l-.42,1.62,rg if lit else None,plm if lit else None,T),(c.x,c.y,bz+.76),(0,0,an),'baywin')
        for z_,k in((-.10,1.08),(-.24,.94),(2.98,1.10),(3.10,1.18)): 
            Pq=[V3((FX,by+(p.y-by)*k,0)) if j in(0,3) else V3((FX+.85*k,by+(p.y-by)*k,0)) for j,p in enumerate(pts)]; vs=[(p.x,p.y,bz+z_+q) for q in(0,.13) for p in Pq]; mesh(vs,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],T,'baytrim',20)
        point((FX+.10,by,bz+1.9),30,(1,.05,.03),.15); point((FX+1.5,by-.6,bz+1.5),16,(1,.03,.02),.3)
        win(D0+.65,bz+.70,.80,1.70); gy=by+.1; boxes([(FX+.03,gy,zb+1.35+.35,.05,2.5,2.35)]+[(FX+.07,gy-1.05+i*.42,zb+1.7,.03,.34,2.1) for i in range(6)],aged('garage',tuple(c*.7 for c in col),tuple(c*.3 for c in col),(.4,.7),0,1.4,streak=.6,chip=(.05,.04,.03)),.01)
        # recessed porch, steps, red-lit street door
        CO=aged('stone',(.17,.16,.145),(.06,.055,.045),(.18,.5),0,1.2,chip=(.07,.065,.06),edge=0.012); cy=(D0+D1)/2; W_=D1-D0; ns=8; sh=(dz0-gz(cy)-.05)/ns; px=FX-.42
        boxes([(FX+.02+(ns-i)*.29-.145+.01,cy,gz(cy)+.05+sh*(i+.5)-.3,.31,W_-.12,sh+.6) for i in range(ns)]+[((px+FX)/2+.05,cy,dz0-.09,.60,W_,.18)],CO,.010,'stoop')
        boxes([(FX+.02+(ns-i)*.29-.145,cy+s*(W_/2+.03),gz(cy)+.05+sh*(i+.5)-.1,.30,.16,sh+.9) for i in range(ns) for s in(-1,1)],CO,.012,'cheek')
        for s in(-1,1):
            yy=cy+s*(W_/2+.03); a=V3((FX+.02+ns*.29,yy,gz(cy)+.05+.95)); b=V3((FX+.10,yy,dz0+.90)); I=aged('iron2',(.030,.034,.033),(.06,.035,.02),(.35,.7),.6,2); rod(a,b,.022,I); rod(a-V3((0,0,.95)),a+V3((0,0,.12)),.030,I); ball(a+V3((0,0,.16)),.045,I); [rod(a.lerp(b,t)-V3((0,0,.75)),a.lerp(b,t),.009,I) for t in np.linspace(.08,1,9)]
        PW=aged('porch',(.115,.075,.045),(.035,.022,.014),(.3,.6),0,1.2,streak=.4,grain=(20,20,2)); boxes([((px+FX)/2,cy+s*(W_/2+.012),(dz0+dz1)/2,.46,.03,2.6) for s in(-1,1)]+[((px+FX)/2,cy,dz1+.01,.46,W_,.03)],PW,0); boxes([(px,cy+s*(W_/2-.09),(dz0+dz1)/2,.08,.20,2.6) for s in(-1,1)]+[(px,cy,dz0+2.12,.08,W_,.07),(px,cy,dz1-.03,.08,W_,.10)],T,.008)
        boxes([(FX+.10,cy+s*(W_/2+.09),(dz0+dz1)/2-.05,.20,.20,2.7) for s in(-1,1)]+[(FX+.16,cy,dz1+.17,.36,W_+.55,.16),(FX+.22,cy,dz1+.29,.50,W_+.70,.09)],T,.014,'portal')
        rr=glow('reddoor',(1,.022,.014),5); box((px-.06,cy,dz0+2.32),(.01,W_-.3,.30),rr,0); dd=door(.98,2.08,aged('streetdoor',(.050,.028,.020),(.018,.011,.008),(.18,.45),0,1.4,grain=(3,3,34),edge=0.006),'2'); dd.location=(px+.02,cy-.49,dz0); dd.rotation_euler=(0,0,math.pi/2); box((px+.044,cy,dz0+1.42),(.012,.50,.80),rr,.004); boxes([(px+.054,cy,dz0+1.42,.012,.018,.80),(px+.054,cy,dz0+1.42,.012,.50,.018)],aged('streetdoor',(0,0,0)),0)
        bl=ball((FX-.16,cy,dz1-.24),.075,glow('redbulb',(1,.03,.02),26)); bl.visible_shadow=False; rod((FX-.16,cy,dz1-.17),(FX-.16,cy,dz1),.012,brass()); point((FX-.10,cy,dz1-.26),110,RED,.07); spot((FX-.2,cy,dz1-.1),(FX+3.6,cy-.6,gz(cy)),900,62,RED,.8,.08)
    else:
        n_=int(w/2.1)
        for k in range(n_):
            y=y0+w*(k+.5)/n_
            for z_ in(3.75,6.75): win(y,zb+z_,.95,1.65)
        [win(y0+w*(k+.5)/n_,zb+1.05,.95,1.5) for k in range(1,n_)]
        if escape:
            I=aged('iron2',(.030,.034,.033),(.06,.035,.02),(.35,.7),.6,2); ys,ye=y0+.5,y0+w*.62; Q=[]
            for z_ in(3.55,6.55): z=zb+z_; Q+=[(FX+.55,y,z,.95,.03,.025) for y in np.arange(ys,ye,.10)]+[(FX+x,(ys+ye)/2,z-.03,.04,ye-ys,.06) for x in(.1,1.0)]+[(FX+1.02,y,z+.48,.016,.016,.95) for y in np.arange(ys,ye+.05,.13)]+[(FX+1.02,(ys+ye)/2,z+q,.03,ye-ys,.03) for q in(.5,.95)]+[(FX+.55,y,z+.95,.95,.025,.025) for y in(ys,ye)]
            boxes(Q,I,0,'escape'); z=zb+3.55
            for x in(.45,.90): rod((FX+x,ys+.5,z),(FX+x,ye-.3,z+3),.018,I)
            boxes([(FX+.675,ys+.5+(ye-ys-.8)*t,z+3*t,.45,.13,.02) for t in np.linspace(.03,.97,13)],I,0)
def street(fogd=.030):
    """steep street climbing +y (z=0.17*y). house front x=-5.6 on the left. pavement x -3.4..-1.2, road x -1.2..7.
    red-lit door up 8 steps at y about 8.2; red bay window above it to the right"""
    world((.018,.024,.034),.55); AS=aged('asphalt',(.030,.031,.033),(.012,.012,.013),(.07,.42),0,.9,bump=.9); pt=math.atan(GR); f=lambda x0,x1,dz,nx=2:(lambda u,v:(x0+(x1-x0)*u,-8+68*v,gz(-8+68*v)+dz))
    grid(4,4,f(-1.2,9,0),AS,'road'); st=1/math.cos(pt); CO=aged('pave',(.105,.100,.092),(.040,.037,.033),(.08,.45),0,.8,isl=.18,bump=.5)
    boxes([(-2.35+(i-.5)*1.1,-8+j*1.2,gz(-8+j*1.2)+.09,1.088,1.19*st,.10,(pt,0,0)) for i in range(2) for j in range(56)]+[(-4.4+(i-.5)*1.1,-8+j*1.2,gz(-8+j*1.2)+.09,1.088,1.19*st,.10,(pt,0,0)) for i in range(2) for j in range(56)]+[(-1.17,-8+j*1.8,gz(-8+j*1.8)+.05,.16,1.79*st,.20,(pt,0,0)) for j in range(37)],CO,.008,'paving')
    # rails, slot and setts
    sm=aged('setts',(.060,.058,.055),(.020,.019,.018),(.06,.36),0,2,isl=.35,bump=.7); X=(1.65,2.72); L=[]
    for j in range(250):
        y=-6+j*.135; n=11
        for i in range(n):
            x=X[0]-.34+i*.17+(j%2)*.04
            if min(abs(x-X[0]),abs(x-X[1]),abs(x-(X[0]+X[1])/2))<.075: continue
            L.append((x,y,gz(y)+U(0,.007),.155,.122,.05,(pt+U(-.03,.03),U(-.03,.03),0)))
    boxes(L,sm,.012,'setts'); RL=aged('railm',(.42,.42,.42),(.10,.07,.05),(.10,.35),1,2); [box((x+s*.035,20,gz(20)+.018),(.028 if x!=(X[0]+X[1])/2 else .016,54*st,.03),RL,.003,(pt,0,0)) for x in(X[0],X[1],(X[0]+X[1])/2) for s in(-1,1)]
    house(-1.2,7.4,(.10,.095,.085),seed=3); house(6.2,6.6,(.125,.120,.105),main=True,seed=1); house(12.8,8.4,(.085,.070,.055),seed=2,escape=True,H_=10.4); house(21.2,7,(.11,.11,.10),seed=4); house(28.2,8,(.085,.085,.08),seed=5,H_=11)
    for y,h in((-2,8),(7,9),(16,10.5),(26,9)): box((12.4,y+4,gz(y)+h/2),(5,8.6,h),bpy.data.materials['siding3'],.02)
    car((-.18,3.2,gz(3.2)),0,pt); lamp_post((-1.55,15.2,gz(15.2)+.12),420); lamp_post((-1.55,30,gz(30)+.12),420); lamp_post((7.6,22,gz(22)),380)
    K=mat('wire',(.01,.01,.01),.8); [tube([(x,-6,8.2+z),(x+.2,12,8.0+z+gz(12)*.9),(x,34,8.6+z+gz(34))],(.011,)*3,K,6,10) for x,z in((2.2,0),(-1.5,.7),(-1.1,1.1))]
    hy=dict(c=(-1.0,6.4)); I=aged('iron2',(.030,.034,.033)); boxes([(-1.75+U(-.5,.5),U(4,14),0,.2,.28,.001) for i in range(0)],I,0) if 0 else None
    # paper, puddle sheen, dustbins by the steps
    for i,(x,y) in enumerate(((-3.9,6.65),(-4.5,6.75))): z=gz(y)+.14; lathe([(0,0),(.20,0),(.235,.58),(.245,.59),(.24,.60),(.10,.69),(.02,.70),(0,.70)],aged('zinc',(.16,.165,.165),(.06,.05,.04),(.22,.55),.9,2),(x,y,z),n=36)
    fog(fogd,(1,26,9),(30,72,32),.55)
    spot((8,-6,9),(-3,9,4),1300,55,COOL,1,.6); spot((-1,24,13),(-2,5,2),5200,48,(.62,.74,1),.9,.5); spot((3.2,-2.6,4.2),(-1.2,3.2,1.3),110,60,(1,.86,.70),1,.6)
# ---------- 3. stairwell ----------
def stairwell(ajar=.42,bulbs=True,red=True):
    """entry hall y -3.9..0 at z 0, 14 steps up along +y (rise .18, tread .27), landing z 2.52 from y 3.78 to 6.1, apartment door at the end, x -.6..+.6"""
    world((.012,.016,.024),.18); W=dkwood(); B=brass(); up=aged('stplaster',(.20,.18,.14),(.085,.062,.040),(.6,.85),0,.9,streak=.7,chip=(.10,.085,.065)); lo=aged('stlower',(.070,.085,.072),(.028,.030,.024),(.25,.55),0,1.1,streak=.5,chip=(.12,.10,.075)); X=.66; n=14; rs,td=.18,.27; YT=n*td; ZT=n*rs; YE=6.1
    TR=aged('tread',(.105,.060,.032),(.030,.018,.010),(.25,.55),0,1.2,isl=.25,grain=(2.5,30,30),edge=0.008); boxes([(0,i*td+td/2,(i+1)*rs-.018,2*X,td+.03,.036) for i in range(n)],TR,.008,'treads'); boxes([(0,i*td+.012,(i+.5)*rs-.018,2*X,.02,rs-.036) for i in range(n+0)]+[(0,YT+.012,ZT-.12,2*X,.02,.16)],aged('riser',(.115,.10,.075),(.035,.027,.018),(.4,.7),0,1.4,chip=(.05,.03,.02)),.002,'risers')
    planks(-X,X,YT,YE,ZT,boards()); box((0,(YT+YE)/2,ZT-.05),(2*X,YE-YT,.05),black,0)
    # runner with brass rods
    P=[]; [P.extend(((i*td-.018,i*rs+.004),(i*td-.018,(i+1)*rs+.003),(i*td+td-.020,(i+1)*rs+.003))) for i in range(n)]; P+=[(YT-.018,ZT+.004),(YT+.4,ZT+.005),(YE-.25,ZT+.005)]; S2=[V3((0,-.35,.006))]+[V3((0,a,b)) for a,b in P]
    def run(wd,m,dz): vs=[(s*wd,p.y-(dz if 0 else 0),p.z+dz) for p in S2 for s in(-1,1)]; o=mesh(vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(S2)-1)],m,'runner',30); d=o.modifiers.new('b','BEVEL'); d.width=.012; d.segments=3; d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.006; d.offset=1; return o
    run(.40,aged('runA',(.105,.085,.045),(.04,.03,.018),(.88,.97),0,3,bump=.7),0); run(.335,aged('runB',(.050,.060,.050),(.020,.022,.018),(.88,.97),0,3,bump=.7),.0022)
    for i in range(n): y,z=i*td-.010,i*rs+.018; rod((-.43,y,z),(.43,y,z),.006,B); [ball((s*.435,y,z),.011,B) for s in(-1,1)]
    # walls: full height sides with a rising dado
    for s in(-1,1):
        box((s*(X+.05),1.1,2.6),(.10,10.4,5.4),up,0); q=[(-3.9,0),(0,0),(YT,ZT),(YE,ZT)]; vs=[]
        for y,z in q: vs+=[(s*(X-.012),y,z-.2),(s*(X-.012),y,z+1.12)]
        mesh(vs,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(3)],lo,'dado',0)
        for h,r in((1.13,.020),(.0,0)):
            if r: tube([(s*(X-.008),y,z+h) for y,z in((-3.9,0),(-.05,0),(.05,.03),(YT-.05,ZT-.03),(YT+.05,ZT),(YE,ZT))],(r,)*6,W,10,6)
        boxes([(s*(X-.012),-1.95,.09,.024,3.9,.18),(s*(X-.012),(YT+YE)/2,ZT+.09,.024,YE-YT,.18)],W,.005)
    R1=[V3((X-.085,-.35,.86)),V3((X-.085,0,.90)),V3((X-.085,YT,ZT+.90)),V3((X-.085,YT+.35,ZT+.92))]; tube([R1[0]+V3((.06,0,-.02)),R1[0]]+R1[1:]+[R1[3]+V3((.06,.04,-.02))],(.022,)*6,B,16,10)
    for t in(.02,.35,.68,.98): p=R1[1].lerp(R1[2],t); tube([p+V3((0,0,-.02)),p+V3((.02,0,-.06)),p+V3((.085,0,-.07))],(.008,.007,.010),B,10,5)
    # hex tile entry, cracked and with gaps
    s_=.052; vs=[];fs=[];cn=0
    for j in range(int(4.1/(s_*1.5))):
        for i in range(int(2*X/(s_*1.732))+1):
            cx=-X+(i+.5*(j%2))*s_*1.732; cy=-3.95+j*s_*1.5
            if RND.random()<.022 or cy>-.03: continue
            k=len(vs); z=U(-.0012,.0012); vs+=[(cx+math.sin(a)*s_*.95,cy+math.cos(a)*s_*.95,z+.004) for a in[q*math.pi/3 for q in range(6)]]+[(cx+math.sin(a)*s_*.95,cy+math.cos(a)*s_*.95,-.004) for a in[q*math.pi/3 for q in range(6)]]; fs+=[tuple(range(k+5,k-1,-1))]+[(k+q,k+(q+1)%6,k+6+(q+1)%6,k+6+q) for q in range(6)]
    mesh(vs,fs,aged('hex',(.30,.285,.24),(.09,.075,.055),(.12,.45),0,1.6,isl=.30),'hex',0); box((0,-1.95,-.012),(2*X,4.1,.02),mat('grout',(.022,.020,.018),.9),0)
    # mailbox row, buzzer, notice, umbrella
    MB=[]; 
    for i in range(6): y=-1.14+i*.155; MB+=[(-X+.030,y,1.32,.06,.145,.36)]
    BR=aged('mailb',(.17,.125,.060),(.045,.032,.018),(.25,.55),1,2.2); boxes(MB,BR,.004); boxes([(-X+.063,-1.14+i*.155,1.44,.004,.095,.022) for i in range(6)],black,0); boxes([(-X+.063,-1.14+i*.155,1.37,.004,.090,.030) for i in range(6)],paperm(),.001); [ball((-X+.066,-1.14+i*.155,1.22),.008,B,(.4,1,1)) for i in range(6)]; boxes([(-X+.066,-1.14+2*.155,1.455,.05,.085,.002,(0,.35,.1)),(-X+.07,-1.14+4*.155,1.452,.06,.09,.002,(0,.5,-.1))],paperm(),0)
    boxes([(X-.006,-.9,1.62,.004,.21,.29,(.04,0,0)),(X-.006,-.62,1.55,.004,.13,.18,(-.06,0,0))],paperm(),0)
    # end wall, ajar door, red room behind
    dw,dh=.86,2.05; T=trim(); boxes([(s*(dw/2+(X-dw/2)/2),YE+.05,ZT+dh/2,X-dw/2,.10,dh) for s in(-1,1)]+[(0,YE+.05,ZT+dh+.36,2*X,.10,.72)],up,0); boxes([(s*(dw/2+.055),YE-.012,ZT+1.05,.11,.035,2.12) for s in(-1,1)]+[(0,YE-.014,ZT+dh+.06,dw+.24,.04,.13)],T,.008); boxes([(s*(dw/2+.01),YE+.05,ZT+dh/2,.02,.11,dh) for s in(-1,1)],T,.002)
    d=APT['aptdoor']=door(dw-.012,dh-.01,None,'2'); d.location=(-dw/2+.006,YE+.028,ZT+.006); d.rotation_euler=(0,0,ajar)
    box((0,YE+1.7,ZT+1.4),(3,.03,3),aged('redwall',(.32,.27,.20),(.13,.10,.07),(.7,.9),0,1,streak=.5),0); box((0,YE+.9,ZT-.02),(3,1.8,.04),boards(),0); box((-1.2,YE+.9,ZT+1.4),(.03,1.8,3),up,0); box((1.2,YE+.9,ZT+1.4),(.03,1.8,3),up,0); box((0,YE+.9,ZT+2.8),(3,1.8,.03),up,0)
    c_=RED if red else WARM; spot((.55,YE+1.45,ZT+2.0),(.05,YT-.6,ZT-.1),420 if red else 260,75,c_,.6,.05); point((.1,YE+.9,ZT+1.5),34 if red else 26,c_,.15)
    box((0,1.1,ZT+2.72),(2*X,10.4,.04),up,0); box((0,-3.95,1.5),(2*X,.05,5.5),up,0) 
    # lamps: bare bulb over the lower flight, wall lamp near the door (off centre)
    if bulbs:
        bz=2.92; tube([(.10,1.0,5.2),(.102,1.0,4.0),(.10,1.0,bz+.10)],(.004,)*3,black,8,6); lathe([(0,.10),(.018,.10),(.020,.05),(.016,.04),(0,.04)],B,(.10,1.0,bz),n=20); q=ball((.10,1.0,bz),.034,glow('bulbw',(1,.72,.42),9),(1,1,1.2)); q.visible_shadow=False; point((.10,1.0,bz),38,WARM,.034)
    lp=(-X+.10,YT+.95,ZT+1.72); lathe([(0,-.05),(.03,-.05),(.045,0),(.03,.05),(0,.05)],B,(-X+.012,lp[1],lp[2]-.06)); tube([(-X+.01,lp[1],lp[2]-.06),(-X+.08,lp[1],lp[2]-.09),(lp[0],lp[1],lp[2]-.03)],(.008,)*3,B,10); lathe([(.030,-.02),(.075,.02),(.085,.09),(.070,.13)],shade_m('shade62',(.62,.42,.20)),lp,n=36,sub=4); point((lp[0],lp[1],lp[2]+.05),30,WARM,.03); spot((-.42,YT+.7,ZT+2.1),(.02,YE,ZT+1.15),75 if red else 170,52,WARM,.9,.06)
    spot((-.35,-3.6,2.7),(.1,.6,.5),110,60,COOL,1,.25); dust(50,(-.5,-1.6,.6),(.5,5,4)); fog(.020,(0,1.9,2.6),(1.30,11.6,5.2),.4)
# ---------- 4. bar booth ----------
def neon(s,loc,rot,size,c,e):
    o=text(s,loc,size,glow('neon'+s,c,e),rot,'arialbd.ttf'); o.data.fill_mode='NONE'; o.data.extrude=0; o.data.bevel_depth=size*.028; o.data.bevel_resolution=3; return o
def bar():
    """you sit at y -0.95 (eye 1.18) facing +y; her seat centre (0,.78), seat top z .47, table top z .75 (x -.55..55, y -.36..36).
    window wall x=-1.0, aisle on the right, back bar at y 4.6"""
    world((.012,.016,.024),.18); W=dkwood(); HW=hwood(); B=brass(); LE=leather('boothhide',(.030,.052,.040),(.13,.11,.075),.34,.7)
    # table
    boxes([(0,0,.732,1.10,.72,.036)],aged('tabletop',(.095,.045,.022),(.030,.015,.008),(.07,.32),0,1.3,grain=(2.2,30,30),Coat_Weight=.5,Coat_Roughness=.12,edge=0.008),.010); boxes([(0,s*.363,.732,1.105,.008,.030) for s in(-1,1)]+[(s*.553,0,.732,.008,.72,.030) for s in(-1,1)],chrome(),.002); lathe([(0,0),(.24,0),(.25,.015),(.05,.05),(.038,.10),(.038,.70),(.09,.715),(0,.715)],aged('castiron',(.03,.03,.03),(.05,.03,.02),(.4,.7),.7,2),n=36)
    # channelled booths, near one only shows at the frame edge
    def booth():
        cush((0,.02,.36),(1.28,.56,.20),LE,.38,lump=.014); box((0,.06,.13),(1.26,.46,.26),W,.004); n=10; w=1.26/n
        for i in range(n): x=-.63+w*(i+.5); tube([(x,.24,.44),(x,.275,.66),(x,.315,.92),(x,.335,1.16),(x,.375,1.235),(x,.45,1.22)],(w*.50,w*.56,w*.56,w*.55,w*.50,w*.30),LE,16,6)
        boxes([(0,.46,.62,1.32,.06,1.24),(0,.44,1.265,1.36,.15,.035)],W,.008); boxes([(.665,.20,.60,.035,.58,1.24)],W,.01); [ball((-.6+i*.05,.235,.455),.006,B) for i in range(25)]
    b0=made(booth); grp(b0,(0,.52,0),name='seatHers'); copyset(b0,(0,-.62,0),(0,0,math.pi))
    # hat stand hook + hat and coat on the booth end post
    boxes([(.72,1.02,1.0,.09,.09,2.0),(.72,1.02,2.02,.13,.13,.05)],W,.010); [tube([(.72,.975,1.80),(.72,.93,1.79),(.72,.915,1.83)],(.007,.007,.009),B,10,5)]; q=hat((.070,.060,.050)); q.location=(.72,.915,1.735); q.rotation_euler=(1.30,.12,0)
    ct=wool('coatw',(.050,.046,.042),mud=False); c=drape(.36,1.02,ct,4,.040,.0,'coat',3); c.location=(.80,.93,.60); c.rotation_euler=(0,0,math.pi+.2)
    # window with rain and a cool sign
    x=-1.0; boxes([(x-.03,1.2,.45,.08,6.8,.90),(x-.03,1.2,2.75,.08,6.8,.70)]+[(x-.03,y,1.65,.08,.10,1.55) for y in(-1.0,.95,2.4,4.0)],W,.006); boxes([(x+.03,.2,.915,.20,4.2,.04)],HW,.008)
    RG,L,b=base('rainglass',(.9,.95,.95),.02,Transmission_Weight=1,IOR=1.3); v=N_(RG,'ShaderNodeTexVoronoi',Scale=60); mp=N_(RG,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.55); L.new(N_(RG,'ShaderNodeTexCoord').outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],v.inputs['Vector']); k=ramp(RG,.10,.34,(1,1,1),(0,0,0)); L.new(v.outputs['Distance'],k.inputs[0]); u=N_(RG,'ShaderNodeBump',Strength=.9,Distance=.004); L.new(k.outputs[0],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); q=box((x-.04,1.5,1.65),(.006,5.4,1.5),RG,0); q.visible_shadow=False
    TEAL=(.10,.75,.72); neon('BAR',(x-.16,1.52,1.86),(math.pi/2,0,math.pi/2),.40,TEAL,9); [rod((x-.16,1.1,z),(x-.16,1.98,z),.010,glow('neon2',(.95,.55,.16),6)) for z in(1.62,)]; box((x-3.5,3,2),(.02,14,5),glow('foggy',(.055,.085,.12),.5),0); [ball((x-2.6,y,z),.12,glow('bok',(1,.68,.36),9)) for y,z in((2.6,2.5),(4.1,2.35),(5.2,2.3))]
    neon('COCKTAILS',(1.15,4.50,2.775),(math.pi/2,0,0),.21,TEAL,7); point((1.15,4.30,2.72),9,TEAL,.10); point((x+.10,1.5,1.80),7,TEAL,.10); area((x-.3,.6,1.8),(.2,.4,.8),9,1.0,(.45,.75,.95))
    # drapes at the window, panelled back area
    # room shell and floor
    ck=[]; ck2=[]; s=.30
    for i in range(20):
        for j in range(28): (ck if (i+j)%2 else ck2).append((-1.0+s*(i+.5),-2+s*(j+.5),-.01+U(-.0008,.0008),s-.003,s-.003,.02))
    boxes(ck,aged('chk1',(.18,.165,.135),(.06,.05,.038),(.12,.5),0,1.2,isl=.15),.0015); boxes(ck2,aged('chk2',(.022,.022,.022),(.04,.036,.03),(.10,.45),0,1.2,isl=.2),.0015); box((2,2,2.95),(6.2,8.4,.04),aged('tinceil',(.12,.095,.065),(.05,.036,.024),(.4,.7),0,1),0)
    # bar counter with stools, back bar mirror and bottles
    boxes([(2.0,3.55,1.08,5.4,.58,.055)],HW,.014); boxes([(2.0,3.62,.53,5.3,.40,1.06)],W,.004); boxes([(-.45+i*.62,3.41,.55,.50,.025,.72) for i in range(9)],W,.010); rod((-.6,3.30,.17),(4.6,3.30,.17),.025,B)
    CU=wool('stoolv',(.05,.055,.045),False)
    def stool(): lathe([(0,0),(.19,0),(.20,.012),(.04,.04),(.026,.08),(.026,.70),(.06,.72),(0,.72)],chrome(),n=32); cush((0,0,.755),(.34,.34,.10),LE,.48,lump=.004); lathe([(.172,-.012),(.180,0),(.172,.012)],chrome(),(0,0,.735),n=40)
    s0=made(stool); grp(s0,(.35,3.02,0)); [copyset(s0,(x_,3.02+U(-.05,.05),0)) for x_ in(-.35,1.05,1.75)]
    boxes([(2.0,4.62,1.5,5.6,.05,3.0)],W,0); mir=mat('bmir',(.42,.42,.38),.06,1); box((1.2,4.585,1.98),(3.8,.01,1.15),mir,0); boxes([(1.2,4.56,z,3.95,.06,.07) for z in(1.38,2.59)]+[(x_,4.56,1.98,.08,.07,1.28) for x_ in(-.72,.57,1.85,3.1)],HW,.01); boxes([(1.2,4.45,z,3.8,.24,.028) for z in(1.40,1.80)]+[(1.2,4.40,.92,3.9,.42,.05)],HW,.005)
    Bs=[]
    for k,(c_,P) in enumerate((((.20,.10,.03),[(0,0),(.038,0),(.040,.01),(.040,.17),(.016,.215),(.0145,.285),(.017,.29),(.017,.30),(0,.30)]),((.05,.12,.06),[(0,0),(.034,0),(.036,.01),(.036,.19),(.014,.25),(.013,.315),(0,.32)]),((.55,.52,.42),[(0,0),(.045,0),(.046,.01),(.044,.14),(.018,.19),(.016,.24),(.022,.245),(.022,.275),(0,.28)]),((.10,.05,.02),[(0,0),(.050,0),(.052,.01),(.052,.11),(.017,.17),(.015,.22),(0,.225)]))): Bs.append((lathe(P,glass('btl%d'%k,c_,.02),(0,0,-85-k),n=24),lathe([(.0408+.0*k,.05),(.0410,.05),(.0410,.13),(.0408,.13)] if k<3 else [(.0525,.03),(.0527,.03),(.0527,.09),(.0525,.09)],paperm(),(0,0,-85-k),n=24)))
    for z in(1.414,1.814):
        x_=-.62
        while x_<3.0: k=RND.randrange(4); y=4.44+U(-.03,.03); [_cp(o,(x_,y,z),(0,0,U(0,6))) for o in Bs[k]]; x_+=U(.095,.15)
    [area((x_,4.38,2.52),(x_,4.5,1.4),7,.5,WARM) for x_ in(-.1,1.2,2.5)]
    q=[lathe([(0,0),(.05,0),(.052,.01),(.012,.03),(.010,.13),(.10,.20)],B,n=30,sub=2)]
    # pendant over the table: the main light
    PZ=1.60; rod((0,.02,PZ+.16),(0,.02,2.95),.006,black); o=lathe([(.030,PZ+.17),(.036,PZ+.13),(.10,PZ+.085),(.165,PZ),(.168,PZ-.004)],aged('pend',(.035,.055,.045),(.02,.02,.018),(.18,.4),0,3),(0,.02,0),n=56,sub=4); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.002; q=ball((0,.02,PZ+.045),.036,glow('bulbw',(1,.72,.42),9)); q.visible_shadow=False; spot((0,.02,PZ+.03),(0,.02,0),70,118,WARM,.35,.036)
    # table dressing: ONE glass
    zt=.7505; G=glass(); D=[lathe([(0,0),(.034,0),(.035,.002),(.009,.006),(.0038,.013),(.0034,.085),(.007,.093),(.030,.099),(.046,.115),(.0505,.141),(.0497,.1415),(.0445,.1155),(.029,.1005),(0,.0965)],G,n=56),lathe([(0,.0962),(.0292,.1003),(.0449,.1155),(.0483,.133),(.0470,.1322),(0,.1320)],glass('redliq',(.80,.006,.008),0,1.34,.75,.09),n=56),rod((-.022,.012,.105),(.060,-.018,.196),.0026,mat('straw',(.45,.006,.008),.4))]; APT['bardrink']=grp(D,(.055,.115,zt),name='bardrink')
    q=ring_wet(.034); q.location=(-.10,-.02,zt); q=ring_wet(.033); q.location=(.17,-.06,zt); q=ashtray(); q.location=(-.27,.10,zt); q=matchbook(); q.location=(-.20,-.09,zt); q.rotation_euler=(0,0,.5); nk=grid(20,20,lambda u,v:((u-.5)*.125,(v-.5)*.125,.0012+.0016*math.sin(u*9+v*7)+.014*_sm((u-.75)*4)),aged('napkin',(.42,.39,.33),(.24,.19,.13),(.85,.95),0,6),'napkin',solid=.0008); nk.location=(.055,.115,zt-.0006); nk.rotation_euler=(0,0,.35)
    boxes([(.31,.05,zt+.008+.075,.004,.10,.15,(0,-.14,.5)),(.325,.05,zt+.008+.075,.004,.10,.15,(0,.14,.5))],aged('menu',(.075,.105,.085),(.03,.04,.03),(.4,.8),0,6),.001); boxes([(.310-.0,.05,zt+.008+.12-i*.013,.0062,U(.04,.075),.0025,(0,-.14,.5)) for i in range(7)],paperm(),0)
    q=lathe([(0,0),(.027,0),(.030,.004),(.028,.05),(.016,.075),(.018,.082),(0,.09)],glass(),(-.42,.20,zt),n=10); [point((a,3.2,2.5),16,WARM,.1) for a in(.6,2.6)]
    spot((.9,2.6,2.4),(0,.55,1.0),60,40,COOL,.9,.15); dust(40,(-.6,-.4,.85),(.6,2.4,1.9)); fog(.013,(1.6,1.6,1.45),(5.0,7.2,2.88),.4)
# ---------- 5. stage corner, window deal, kitchen table, last shelf ----------
def ribmic(h=1.52):
    C=chrome(); O=[lathe([(0,0),(.15,0),(.155,.012),(.05,.03),(.016,.05),(.0115,.08),(.0115,h-.12),(.016,h-.11),(0,h-.10)],C,n=40)]; pill=lathe([(0,-.075),(.022,-.070),(.033,-.045),(.034,.045),(.022,.070),(0,.075)],aged('micin',(.03,.03,.03),r=(.5,.8)),(0,0,h),n=32,sub=2,squash=.72); O.append(pill)
    for i in range(12): a=i/12*6.283; O.append(tube([(.030*math.cos(a)*.7,.021*math.sin(a)*.7,h-.074),(.037*math.cos(a),.027*math.sin(a),h-.04),(.037*math.cos(a),.027*math.sin(a),h+.04),(.030*math.cos(a)*.7,.021*math.sin(a)*.7,h+.074)],(.0024,)*4,C,6,4))
    O+=[lathe([(.036,-.006),(.0395,-.006),(.0395,.006),(.036,.006)],C,(0,0,h),n=32,squash=.74),tube([(0,.0,h-.12),(0,.045,h-.10),(0,.045,h-.03),(0,.03,h)],(.007,)*4,C,10)]; return grp(O,name='mic')
def stage():
    """empty small club stage. boards at z 0 from y -.4 to 3, front edge y -.4; microphone (0,.6); back wall y 3.0; curtain edge on the right.
    a figure at (-1.5..-0.6, -1.2) in the lamp beam throws its shadow on the back wall"""
    world((.012,.016,.024),.25); planks(-3,3,-.4,3,0,boards(),.12); box((0,-.42,-.30),(6,.05,.62),dkwood(),.004); box((0,-3,-.62),(8,5.2,.04),aged('pitfloor',(.05,.045,.04),r=(.2,.6)),0); box((0,3.03,2),(7,.05,5),aged('stagewall',(.24,.215,.17),(.08,.06,.04),(.6,.9),0,.8,streak=.7,chip=(.11,.09,.07)),0); boxes([(0,3.0,1.05,7,.03,.05),(0,3.0,.08,7,.03,.16)],dkwood(),.005)
    m=ribmic(); m.location=(0,.6,0); m.rotation_euler=(0,0,.25); tube([(0,.65,1.35),(.03,.70,.6),(.05,.72,.05),(.25,.55,.007),(.55,.80,.007),(.30,1.15,.007),(.75,1.45,.007),(1.6,1.3,.007)],(.0045,)*8,black,8,10)
    P=wool('stagered',(.30,.004,.008),mud=False)
    for x,w in((1.62,1.25),): d=drape(w,3.7,P,7,.085,0,'roomdrape',2); d.location=(x,1.5,.02); d.rotation_euler=(0,0,math.pi)
    # one white flower, loose petals
    pm=aged('petal',(.62,.60,.54),(.42,.34,.22),(.6,.8),0,14); O=[]
    for r_,n,t in((.052,7,.25),(.040,6,.65),(.026,5,1.1)):
        for i in range(n): a=i/n*6.283+r_*40; g=grid(6,6,lambda u,v,r_=r_,t=t:((u-.5)*r_*1.0*math.sin(math.pi*min(1,.18+v*.80)),r_*v*math.cos(t)+.003,.004+r_*v*math.sin(t)+.010*(u-.5)**2*4*(1-v)-.006*v*v),pm,'petal',solid=.0006); g.rotation_euler=(0,0,a); O.append(g)
    O+=[ball((0,0,.014),.006,aged('pist',(.40,.33,.12))),tube([(0,0,.004),(.05,-.05,.006),(.12,-.075,.004)],(.0025,.002,.002),aged('stem',(.06,.09,.035)),8)]; grp(O,(-.24,.10,.004),(.25,.10,.6),'flower')
    for i in range(6): g=grid(6,6,lambda u,v:((u-.5)*.035*math.sin(math.pi*min(1,.18+v*.8)),.042*v,.003+.012*(v-.5)**2),pm,'petal',solid=.0005); g.location=(-.24+U(-.35,.4),.10+U(-.25,.35),.001); g.rotation_euler=(0,0,U(0,6))
    q=ashtray(); q.location=(.36,-.12,0); spot((-1.9,-3.6,1.35),(.1,2.4,1.35),1500,42,(1,.88,.72),.35,.045); spot((2.4,2.4,3.4),(0,.6,.8),160,50,COOL,.8,.1); spot((-1.2,-1.4,2.8),(-.1,.3,.1),75,30,WARM,.8,.08); dust(60,(-1,-1,.3),(1,2,2.3),.3); fog(.028,(0,.2,1.9),(6.4,6.2,5.0),.5)
def deal():
    "night window corner. sill top z .95 at y 1.70..1.95 with a sealed envelope, floor clear for one man at (-.35,.95) facing +y, radiator under, chair with hat on the right"
    world((.014,.018,.026),.45); T=trim(); pl=aged('upwall',(.17,.175,.155),(.06,.055,.04),(.6,.9),0,.8,streak=.7,chip=(.10,.085,.065)); planks(-2,2,-2,2,0,boards()); W,z0,z1=1.10,.95,2.25; boxes([(s*(W/2+.8),2.06,1.4,1.6,.12,2.8) for s in(-1,1)]+[(0,2.06,z0/2-.02,W,.12,z0-.04),(0,2.06,2.55,W,.12,.6)],pl,0); boxes([(0,1.85,z0-.02,W+.30,.36,.04),(0,1.985,z0-.09,W+.2,.03,.10)]+[(s*(W/2+.05),1.985,1.6,.11,.04,1.42) for s in(-1,1)]+[(0,1.98,z1+.07,W+.3,.05,.14)]+[(s*(W/2-.025),2.05,1.6,.05,.05,1.3) for s in(-1,1)]+[(0,2.05,z,W,.05,.05) for z in(z0+.03,1.58,z1-.03)]+[(0,2.05,1.6,.025,.04,1.3)],T,.005)
    RG,L,b=base('rainglass',(.9,.95,.95),.02,Transmission_Weight=1,IOR=1.3); v=N_(RG,'ShaderNodeTexVoronoi',Scale=55); mp=N_(RG,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.5); L.new(N_(RG,'ShaderNodeTexCoord').outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],v.inputs['Vector']); k=ramp(RG,.10,.34,(1,1,1),(0,0,0)); L.new(v.outputs['Distance'],k.inputs[0]); u=N_(RG,'ShaderNodeBump',Strength=.9,Distance=.004); L.new(k.outputs[0],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); q=box((0,2.06,1.6),(W,.005,1.3),RG,0); q.visible_shadow=False
    box((0,7,2),(14,.02,8),glow('nightf',(.06,.085,.12),.6),0); [ball((x,5.5,z),.11,glow('bok',(1,.68,.36),9)) for x,z in((-.75,2.55),(.55,2.2),(1.2,2.6))]
    I=aged('rad',(.21,.20,.175),(.07,.05,.035),(.35,.7),.2,2,streak=.5,chip=(.07,.045,.03)); [cush((-.42+i*.094,1.86,.44),(.070,.15,.66),I,.45,lump=.001) for i in range(10)]; [rod((-.46,1.86,z),(.47,1.86,z),.022,I) for z in(.16,.72)]; rod((.52,1.86,0),(.52,1.86,.18),.014,I); ball((.52,1.86,.2),.03,brass())
    zt=z0+.001; ev=aged('kraft',(.40,.29,.16),(.24,.16,.08),(.75,.95),0,5); O=[box((0,0,.004),(.235,.145,.006),ev,.0015),mesh([(-.115,.070,.0078),(.115,.070,.0078),(0,-.018,.0092)],[(0,2,1)],ev,'flap',0),lathe([(0,.005),(.011,.0052),(.014,.0040),(.0165,.0046),(.019,.0022),(.0195,0)],aged('wax',(.36,.003,.006),(.20,.002,.004),(.18,.4),0,8),(0,-.010,.0085),n=30)]; grp(O,(-.12,1.79,zt),(0,0,.22),'envelope'); q=ashtray(); q.location=(.33,1.84,zt)
    def chair(): boxes([(0,0,.45,.42,.42,.035)]+[(sx*.18,sy*.18,.22,.035,.035,.44) for sx in(-1,1) for sy in(-1,1)]+[(sx*.18,.19,.70,.035,.03,.55) for sx in(-1,1)]+[(0,.19,z,.36,.022,.07) for z in(.68,.80,.92)],dkwood(),.006); h=hat(); h.location=(0,0,.475); h.rotation_euler=(0,0,.5)
    grp(made(chair),(.98,1.30,0),(0,0,-.5),'chair'); spot((.7,5.2,3.6),(-.2,1.2,.6),900,36,COOL,.7,.12); spot((-1.5,-.5,2.3),(0,1.85,1.0),130,50,WARM,.8,.08); spot((-.5,.9,2.2),(-.1,1.8,.95),20,30,WARM,.9,.05); dust(20,(-.6,0,.8),(.6,1.7,2),.1)
def letter():
    "dark kitchen table, top z .75, x -.7..7, y -.45..45; writer sits at -y (seat y -.75), right hand space around (.10,-.08)"
    world((.014,.018,.026),.35); K=aged('ktop',(.17,.092,.045),(.045,.026,.014),(.22,.55),0,1.2,grain=(2.2,28,28),edge=.006); boxes([(0,-.36+i*.18,.732,1.45,.177,.036) for i in range(5)],K,.004); boxes([(sx*.62,sy*.36,.36,.06,.06,.72) for sx in(-1,1) for sy in(-1,1)],K,.005); planks(-2,2,-1.5,2,0,boards()); box((0,1.75,1.4),(4,.05,2.8),aged('kwall',(.13,.15,.13),(.05,.05,.04),(.5,.9),0,.8,streak=.7,chip=(.10,.085,.065)),0)
    z=.7505; q=box((-.02,-.12,z+.001),(.21,.28,.0012),paperm(),0,(0,0,.10)); rI=mat('redink',(.30,.002,.004),.6); random.seed(5)
    for j in range(8):
        x=-.095; y=-.015-j*.0-.0; yy=-.030-.022*j; e=.085 if j<7 else -.01
        while x<e:
            w=random.uniform(.010,.030); n=max(4,int(w/.0022)); pts=[]
            for i in range(n): px,py=x+w*i/n,yy+.0034*math.sin(i*2.1+j)*random.uniform(.5,1.1); c,s=math.cos(.10),math.sin(.10); pts.append((-.02+px*c-(py+.12)*s*1,-.12+px*s+(py+.12)*c,z+.0019))
            tube(pts,(.00050,)*len(pts),rI,4,2); x+=w+.007
    F=mat('penb',(.010,.010,.012),.12); G=brass(); O=[lathe([(0,0),(.0045,.001),(.0062,.03),(.0064,.075),(.0050,.105),(.0035,.118),(0,.119)],F,n=24,sub=2),lathe([(.0066,.056),(.0070,.057),(.0070,.061),(.0066,.062)],G,n=24),lathe([(.0033,.118),(.0024,.126),(.0002,.139)],G,n=12)]; grp(O,(.17,-.05,z+.0065),(math.pi/2,0,2.1),'pen')
    ev=aged('envl',(.46,.40,.29),(.28,.21,.12),(.8,.95),0,5); box((-.33,.06,z+.0015),(.22,.12,.0025),ev,.0008,(0,0,-.25)); W_=chrome(); gl=[]
    for s in(-1,1): t=[(s*.034+.023*math.cos(a),0,.022+.020*math.sin(a)) for a in np.linspace(0,6.283,17)]; gl+=[tube(t,(.0011,)*17,W_,8,2),tube([(s*.057,0,.026),(s*.060,.06,.024),(s*.058,.115,.010)],(.0011,)*3,W_,8)]
    gl.append(tube([(-.011,0,.026),(0,-.003,.031),(.011,0,.026)],(.0011,)*3,W_,8)); grp(gl,(.33,.12,z),(0,0,-.5),'glasses')
    EN=aged('mug',(.40,.38,.33),(.14,.09,.05),(.12,.4),0,2.5,chip=(.03,.03,.03)); grp([lathe([(0,0),(.036,0),(.040,.006),(.042,.085),(.0405,.086),(.038,.012),(0,.009)],EN,n=48),lathe([(0,.066),(.0400,.066)],mat('coffee',(.016,.007,.003),.06),n=48),tube([(.041,0,.070),(.068,0,.068),(.070,0,.034),(.041,0,.022)],(.0055,)*4,EN,12)],(-.27,.24,z),(0,0,2.4),'mug')
    l=APT['klamp']=fringe_lamp(24); l.location=(.40,.36,z); boxes([(0,1.70,2.0,.9,.05,1.1)],trim(),.006); box((0,1.67,2.0),(.76,.01,.96),glow('nightk',(.05,.08,.13),.35),0); spot((-.7,1.3,2.1),(0,-.1,.75),70,42,COOL,.8,.1); spot((.45,.10,1.55),(-.03,-.12,.75),14,42,WARM,.9,.06)
def boxes7():
    "record store after the shredding. one beam at (0,.3); standing spot (-.1,.2); steel shelf y 2.2 with seven boxes at z 1.05; paper drift on the floor"
    world((.012,.016,.024),.3); CO=aged('concf',(.075,.072,.066),(.03,.028,.025),(.16,.55),0,.7,bump=.5); box((0,2,-.02),(9,12,.04),CO,0); box((0,3.0,2.5),(9,.05,6),aged('concw',(.13,.13,.12),(.05,.045,.04),(.7,.9),0,.6,streak=.8,chip=(.08,.075,.07)),0); st=aged('rack2',(.075,.085,.083),(.09,.045,.022),(.35,.6),.5,2.4); SH=(.25,1.03,1.81,2.59)
    boxes([(x,y,1.45,.045,.045,2.9) for x in(-1.55,1.55) for y in(1.95,2.45)]+[(0,2.2,z,3.1,.52,.03) for z in SH]+[(0,1.945,z-.02,3.1,.012,.06) for z in SH],st,.002); b=ball((0,0,-90),.009,st,(1,.5,1)); [_cp(b,(x,1.923,z+q)) for x in(-1.55,1.55) for z in SH for q in(-.012,.012)]
    cb=aged('carton',(.25,.175,.105),(.10,.065,.038),(.8,.95),0,3,bump=.6); tp=aged('redtape',(.42,.003,.006),(.25,.01,.01),(.3,.6),0,8); x=-1.27
    for i in range(7): w=.355; h=.29+.02*(i%3==1); a=U(-.06,.06); y=2.14+U(-.03,.03); z=1.047; O=[box((0,0,h/2),(w,.38,h),cb,.006),box((0,-.1905,h*.5),(.050,.0014,h),tp,0),box((0,0,h+.0008),(.050,.384,.0014),tp,0),box((-.105,-.1908,h*.45),(.10,.001,.07),paperm(),0)]; grp(O,(x+.02,y,z),(0,0,a),'box%d'%(i+1)); x+=.418
    PP=paperm(); L=[]; R7=random.Random(9)
    def strip(x,y,z,l,rx,ry,rz): L.append((x,y,z,l,.0055,.0005,(rx,ry,rz)))
    for i in range(5200): a=R7.uniform(0,6.283); d=abs(R7.gauss(0,1.1)); x_,y_=d*math.cos(a)*1.2,.35+d*math.sin(a); y_<2.9 and strip(x_,y_,.004+max(0,.20*(1-d/1.2))*R7.random(),R7.uniform(.10,.27),R7.uniform(-.5,.5),R7.uniform(-.25,.25),R7.uniform(0,3.14))
    for i in range(420): strip(R7.gauss(0,.62),R7.uniform(-1.1,1.8),R7.uniform(.2,3.4),R7.uniform(.08,.24),R7.uniform(0,3),R7.uniform(0,3),R7.uniform(0,3))
    boxes(L,PP,0,'strips'); box((.27,-.25,1.72),(.20,.007,.0007),tp,0,(.7,.5,.8)); D=dkwood()
    boxes([(1.30,.95,.16,.62,.42,.045)],D,.005); [grp([lathe([(0,-.018),(.05,-.018),(.055,0),(.05,.018),(0,.018)],black,n=28)],(1.30+a,.95+c,.065),(math.pi/2,0,.4),'wheel') for a in(-.24,.24) for c in(-.15,.15)]; box((1.30,.95,.21),(.30,.22,.05),leather('ledger',(.05,.045,.04)),.004,(0,0,.3)); tube([(.55,1.4,5),(.55,1.4,3.05)],(.004,.004),black,8); ball((.55,1.4,2.98),.035,glass('deadbulb',(.5,.5,.48)),(1,1,1.25))
    spot((.1,.1,5.2),(0,.35,0),2300,24,(1,.92,.80),.45,.08); spot((-.8,-.9,3.6),(0,2.1,1.15),210,40,WARM,.8,.1); spot((2.6,2.7,3.6),(0,.6,1.0),200,50,COOL,.8,.1); fog(.026,(0,1,2.6),(8,7,5.6),.45)
# ---------- camera views ----------
VIEWS={
 'aged':   (lambda:apartment(rev=.12,drink='dresser',lampW=26,old=True), (-.02,.72,1.34),(-.01,2.0,1.16),29,1.0,4,9),
 'stage':  (stage, (-.42,-2.05,.92),(.10,1.4,1.12),30,2.7,5,5),
 'deal':   (deal, (.42,.42,1.52),(-.10,1.95,1.12),30,1.5,3.2,7),
 'letter': (letter, (-.02,-.62,1.30),(.03,.06,.76),32,.78,3.2,7),
 'strips': (boxes7, (.0,-3.3,1.25),(0,1.4,1.55),29,3.5,5.6,4),
 'seven':  (boxes7, (.25,-.55,1.42),(0,2.1,1.16),25,2.65,4,4),
 'room':   (lambda:apartment(), (.62,-1.75,1.42),(-.02,2.0,1.22),30,2.75,4,9),
 'mirror': (lambda:apartment(rev=.85,drink='dresser'), (.20,.02,1.40),(-.03,2.0,1.40),32,1.75,4,9),
 'drink':  (lambda:apartment(rev=.45,drink='dresser'), (.24,1.02,1.10),(.085,1.72,.985),44,.68,2.8,12),
 'cell':   (lambda:apartment(cell_back=False), (.30,4.50,1.62),(-.07,2.2,1.13),27,2.0,4,9),
 'shelf':  (lambda:apartment(cell_back=False), (.46,2.98,1.26),(.17,2.20,1.02),42,.80,3.2,12),
 'badge':  (lambda:apartment(cell_back=False,badge_out=True), (.10,2.80,1.40),(.06,2.31,.92),46,.66,3.2,12),
 'both':   (lambda:apartment(cutaway=True), (7.6,2.25,1.75),(0,2.02,1.22),46,7.2,8,9),
 'breathe':(lambda:apartment(br=1,stain=.62), (1.05,.75,1.50),(-1.62,-1.95,1.42),21,4.2,5.6,7),
 'street': (street, (.95,-1.9,1.28),(-3.0,8.2,4.05),29,9.5,8,4),
 'stairs': (stairwell, (.08,-3.5,1.38),(-.02,4.6,2.40),36,6.0,5.6,5),
 'door':   (lambda:stairwell(.30,red=False), (.16,3.45,3.98),(-.01,6.1,3.70),33,2.65,3.2,5),
 'bar':    (bar, (.05,-.84,1.21),(0,.62,1.02),24,.98,2.8,9)}
if __name__=='__main__':
    n=os.environ.get('SC','room'); f,c,t,l,fo,fs,bo=VIEWS[n]; f(); hide_lights(); print('TRIS',sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH')); shoot('v02_'+n,c,t,l,fo,fs,bo)
