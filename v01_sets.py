import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','slides'))
from worn import *
# Empty sets, video 1. Every set is a function; VIEWS lists the cameras. Units are metres, z up, cameras look toward +y.
# ================= numpy helpers =================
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
def grid(x0,x1,y0,y1,nx,ny,h,m,name='ground',warp=1.):
    "height field, finer near y0 when warp>1"
    X,Y=np.meshgrid(np.linspace(x0,x1,nx),y0+(y1-y0)*np.linspace(0,1,ny)**warp); i=np.arange(nx*ny).reshape(ny,nx); return npm(name,np.stack([X,Y,h(X,Y)],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),m)
def cp(o,l,r=(0,0,0),s=1): q=o.copy(); q.location=l; q.rotation_euler=r; q.scale=(s,)*3 if isinstance(s,(int,float)) else s; S.collection.objects.link(q); return q
def join(objs,name):
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); o.name=name; return o
def tpl(*o): [setattr(q,'location',(0,0,-900-3*i)) for i,q in enumerate(o)]
def lathe(P,m,l=(0,0,0),n=48,solid=.002,name='lathe'):
    a=np.arange(n)/n*6.28319; P=np.array(P,float); V=np.stack([np.outer(P[:,0],np.cos(a)),np.outer(P[:,0],np.sin(a)),np.outer(P[:,1],1+0*a)],-1).reshape(-1,3); i=np.arange(n*len(P)).reshape(len(P),n); j=np.roll(i,-1,1); o=npm(name,V,np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4),m); o.location=l
    if solid: d=o.modifiers.new('s','SOLIDIFY'); d.thickness=solid
    return o
# ================= materials =================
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
def cakem(name='cakem',macro=False,ember=False):
    "pressed linseed cake: tan crumb, dark husk flecks, scorched rim"
    M,L,q=base(name,(.46,.32,.18),.9,Specular_IOR_Level=.22); P=co(M,'obj'); t=N_(M,'ShaderNodeAttribute',attribute_name='tone').outputs['Fac']; n=noi(M,P,150,8,.7); f=noi(M,P,700,6,.7); v=N_(M,'ShaderNodeTexVoronoi',Scale=420); L.new(P,v.inputs['Vector'])
    col=mix(M,t,(.34,.205,.100),(.56,.385,.215)); col=mix(M,thr(M,n,.38,.66),mix(M,.42,col,(.13,.066,.028)),col); col=mix(M,thr(M,f,.60,.68,.8),col,(.70,.57,.38)); col=mix(M,thr(M,v.outputs['Color'],.84,.87,.8),col,(.065,.026,.010)); d=N_(M,'ShaderNodeAttribute',attribute_name='dark').outputs['Fac']; col=mix(M,d,col,(.13,.065,.028))
    p=N_(M,'ShaderNodeAttribute',attribute_name='paint').outputs['Fac']; col=mix(M,p,col,mix(M,n,(.42,.0015,.003),(.66,.004,.006))); L.new(col,q.inputs['Base Color']); bump(M,q,[(f,.7,.0007),(n,.8,.0016)])
    if macro: q.inputs['Emission Color'].default_value=(1,.012,.006,1); g=N_(M,'ShaderNodeAttribute',attribute_name='glow').outputs['Fac']; e=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(g,e.inputs[0]); e.inputs[1].default_value=42; L.new(e.outputs[0],q.inputs['Emission Strength'])
    if ember: q.inputs['Emission Color'].default_value=(1,.13,.012,1); L.new(thr(M,noi(M,P,45,6,.7),.50,.66,ember),q.inputs['Emission Strength'])
    return M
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
# ================= props =================
CR,CH=.027,.0105        # cake radius and half height (about 5 cm wide; the true ones were nearer 2.5 cm)
def cake_arr(nu,nv,seed=0,rag=1.,mark=False,R=CR,H=CH,crack=False):
    t=np.linspace(0,np.pi,4000); p=5.; s=(np.abs(np.sin(t)/R)**p+np.abs(np.cos(t)/H)**p)**(-1/p); r,z=s*np.sin(t),s*np.cos(t); a=np.concatenate([[0],np.cumsum(np.hypot(np.diff(r),np.diff(z)))]); q=np.linspace(0,a[-1],nv+1); r,z=np.interp(q,a,r),np.interp(q,a,z); u=np.arange(nu)/nu*6.28319
    X,Y,Z=np.outer(r,np.cos(u)),np.outer(r,np.sin(u)),np.outer(z,1+0*u); rr=np.hypot(X,Y)/R; rim=smooth(.72,1.,rr); e=10.*seed
    d=(fbm(X*70+e,Y*70,Z*70,3)-.5)*.0026+(fbm(X*330+e,Y*330,Z*330,4)-.5)*.0028*(1+rim); pit=smooth(.63,.74,fbm(X*200+e,Y*200,Z*200,3,5)); d=d-pit*.0013-rim*smooth(.56,.72,fbm(X*85+e,Y*85,Z*85,3,9))*.0030*rag
    glow=0*X
    if crack:
        yy=X/R*.35+.10+.30*(fbm(X*95+3,0*X,0,4)-.5)+.03*(fbm(X*700,Y*700,0,2)-.5); D=np.abs(Y/R-yy); w=.042+.050*smooth(-.9,.5,X/R)*vn(X*260,0*X); br=np.abs(X/R-.15-.25*(Y/R-yy)-.16*(fbm(Y*120,0*X,0,3)-.5))+9*(Y/R<yy); D=np.minimum(D,br*1.3); on=(Z>-H*.5); d=d-.0062*(1-smooth(w*.55,w,D))*on; glow=(1-smooth(w*.25,w*.62,D))*on
    nx,ny,nz_=X/R*rim,Y/R*rim,np.sign(Z)*(1-rim*.75); X2,Y2,Z2=X+nx*d,Y+ny*d,Z+nz_*d; Z2=Z2-smooth(.0,.75,1-rr)*.0013*np.sign(Z)
    dark=np.clip(smooth(.80,1.02,rr)*.55*vn(X*160,Y*160,Z*160,3)+pit*.55,0,1); paint=0*X
    if mark:
        # stencilled War Department arrow: shaft and two barbs, broken by the stencil bridges
        x,y=X/R,Y/R; seg=lambda ax,ay,bx,by:np.hypot(x-(ax+(bx-ax)*(h:=np.clip(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2),0,1))),y-(ay+(by-ay)*h)); D=np.minimum(seg(0,-.60,0,.36),np.minimum(seg(-.44,-.02,-.10,.50),seg(.44,-.02,.10,.50))); paint=(1-smooth(.085,.125,D+(fbm(X*500,Y*500,0,3)-.5)*.10))*(Z>0)*(1-pit*.9)*smooth(.30,.42,fbm(X*260+4,Y*260,0,3,8)+.05)
    i=np.arange(nu*(nv+1)).reshape(nv+1,nu); j=np.roll(i,-1,1); return np.stack([X2,Y2,Z2],-1).reshape(-1,3),np.stack([i[:-1],i[1:],j[1:],j[:-1]],-1).reshape(-1,4),{'dark':dark.ravel(),'paint':paint.ravel(),'glow':glow.ravel()}
def hero_cake(m,seed=1,mark=True,nu=900,nv=520,name='hero_cake',crack=False,tone=.75):
    V,F,a=cake_arr(nu,nv,seed,1.,mark,crack=crack); a['tone']=np.full(len(V),tone); a['dark']=a['dark']*(.35 if tone>1 else 1); return npm(name,V,F,m,a)
def cakes(P,m,name='cakes',nu=30,nv=16,tilt=.05,R=None,kinds=3):
    "many cakes as few meshes; P = centres (n,3)"
    P=np.asarray(P,float); k=np.arange(len(P))%kinds; rng.shuffle(k); out=[]
    for i in range(kinds):
        s=k==i; n=s.sum()
        if n: V,F,a=cake_arr(nu,nv,20+i); q=rotz(rng.random(n)*6.28)@rotx(rng.normal(0,tilt,n)) if R is None else R[s]; out.append(many(name,V,F,P[s],q,rng.uniform(.95,1.05,n),m,a))
    return out
def heap(cx,cy,rx,ry,z0,H,yaw=0,pit=.057):
    "cake centres piled in jittered packed layers under a dome"
    P=[]; k=0
    while k*.0205<H:
        f=math.sqrt(max(0,1-k*.0205/H)); ny=int(2*ry/(pit*.87))+1
        for j in range(ny):
            for i in range(int(2*rx/pit)+1):
                x,y=-rx+(i+.5*((j+k)%2)+.3*(k%3))*pit+random.gauss(0,.005),-ry+(j+.33*(k%3))*pit*.87+random.gauss(0,.005)
                if (x/rx)**2+(y/ry)**2<(f+random.gauss(0,.03))**2 and (k==0 or (x/rx)**2+(y/ry)**2>(f-.42)**2): P.append((cx+math.cos(yaw)*x-math.sin(yaw)*y,cy+math.sin(yaw)*x+math.cos(yaw)*y,z0+CH+k*.0205+random.gauss(0,.002)))
        k+=1
    return np.array(P)
def crumbs(P,m,lo=.0006,hi=.0026,name='crumbs'):
    V,F=ell(7,5); n=len(P); V=V*(1+1.3*(rng.random(len(V))-.5))[:,None]; return many(name,V,F,P,rotr(n),(lo+(hi-lo)*rng.random(n)**4)[:,None]*rng.uniform(.6,1.2,(n,3)),m,{'dark':0*V[:,0]+.08,'paint':0*V[:,0]},False)
def seeds_(P,Nr,m,L=.0021):
    "flat glossy linseeds pressed into a surface; Nr = normals"
    V,F=ell(12,8); V=V*np.array([1,.52,.24])*(1-.25*V[:,:1]*np.array([0,1,1])); n=len(P); Nr=Nr/np.linalg.norm(Nr,axis=1)[:,None]; a=np.cross(Nr,rng.normal(size=(n,3))); a/=np.linalg.norm(a,axis=1)[:,None]; R=np.stack([a,np.cross(Nr,a),Nr],-1); return many('seeds',V,F,P,R@rotx(rng.normal(0,.35,n)),rng.uniform(.75,1.1,n)*L,m)
def tray(st,m,nx=13,ny=8,nu=30,nv=16,miss=.02,W=.80,D=.52):
    "baking tray full of cakes, origin at tray centre underside"
    ps=[box((0,0,.002),(W,D,.004),st,0)]+[box((x,0,.012),(.006,D,.024),st,.002) for x in(-W/2,W/2)]+[box((0,y,.012),(W,.006,.024),st,.002) for y in(-D/2,D/2)]+[rod((-W/2,y,.024),(W/2,y,.024),.004,st) for y in(-D/2,D/2)]+[rod((x,-D/2,.024),(x,D/2,.024),.004,st) for x in(-W/2,W/2)]
    P=[((i-(nx-1)/2+(j%2)*.28-.14)*(W-.07)/(nx-.3)+random.gauss(0,.0016),(j-(ny-1)/2)*(D-.05)/ny+random.gauss(0,.0016),.004+CH+random.uniform(0,.0008)) for i in range(nx) for j in range(ny) if random.random()>miss]; return join(ps+cakes(P,m,'c',nu,nv),'tray')
def hood(l,m,e,c=(1,.86,.66),r=.24,up=3.,sp=112,soft=.05):
    "enamel factory lamp with cable; light falls straight down"
    x,y,z=l; o=lathe([(.028,.20),(.040,.15),(.055,.13),(.10,.105),(.17,.06),(r-.01,.0),(r,-.022),(r+.004,-.03)],m,l); rod((x,y,z+.18),(x,y,z+.27),.024,m); rod((x,y,z+.26),(x,y,z+up),.0045,black); ball((x,y,z+.015),.042,mat('bulb',c,.3,e=26),(1,1,1.25)); spot((x,y,z-.05),(x,y,0),e,sp,c,.55,soft); return o
def crate(wd,m=None,w=.46,d=.34,h=.26,full=False,ink_=None,lid=True,hero=False):
    "slatted wooden box, origin centre of the underside, front is -y"
    ps=[box((0,0,.008),(w,d,.014),wd,.002)]
    for i in range(3):
        z=.045+i*(h-.02)/3; j=lambda:random.uniform(-.003,.003); ps+=[box((j(),y,z),(w+j(),.012,(h-.02)/3-.007),wd,.002,(0,random.uniform(-.006,.006),0)) for y in(-d/2,d/2)]+[box((x,j(),z),(.012,d-.012,(h-.02)/3-.007),wd,.002) for x in(-w/2,w/2)]
    ps+=[box((x,y,h/2),(.045,.012,h),wd,.002) for x in(-w/2+.03,w/2-.03) for y in(-d/2-.012,d/2+.012)]
    if lid: ps+=[box((0,-d/2+d*(i+.5)/3,h+.004),(w+.02,d/3-.006,.012),wd,.002,(0,0,random.uniform(-.006,.006))) for i in range(3)]
    nl=mat('nail',(.10,.09,.08),.4,.9); ps+=[ball((x+random.uniform(-.01,.01),-d/2-.0185,z),.0035,nl,(1,.4,1)) for x in(-w/2+.03,w/2-.03) for z in(.045,.12,.2)]
    if full:
        P=heap(0,0,w/2+.02,d/2+.02,h-.075,.13); P=P[(np.abs(P[:,0])<w/2-.03)&(np.abs(P[:,1])<d/2-.03)]; ps+=cakes(P,m,'c',36,20,.28)
    return join(ps,'crate')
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
def sheepm():
    F,L,q=base('fleece',(.34,.31,.25),.95,Sheen_Weight=.25); P=co(F,'obj'); a=noi(F,P,5,8); f=noi(F,P,60,6); z=N_(F,'ShaderNodeSeparateXYZ'); L.new(P,z.inputs[0]); c=mix(F,thr(F,a,.35,.68),(.20,.17,.12),(.42,.38,.31)); c=mix(F,thr(F,z.outputs[2],.30,.52,0,.8),c,(.07,.052,.034)); c=mix(F,thr(F,f,.50,.68,.6),c,(.09,.07,.045)); L.new(c,q.inputs['Base Color']); bump(F,q,[(f,.9,.012)]); return F,worn_('sheepface',(.030,.027,.024),(.05,.04,.03),(.10,.09,.075),.75,14,'obj',edge=0,chips=.66,b=.5),worn_('horn',(.19,.15,.10),r=.6,sc=22,kind='obj',edge=0,b=.6)
def sheep(MT,graze=0.,seed=0):
    "Scottish Blackface ewe facing -y, 0.70 m at the shoulder, 1.05 m long, origin on the ground"
    F,B,Hn=MT; e=seed*3.1; body=[ball((0,.05,.50),1,F,(.215,.43,.225)),ball((0,-.24,.52),1,F,(.19,.20,.215)),ball((0,.36,.51),1,F,(.20,.17,.205)),ball((0,.0,.62),1,F,(.15,.36,.12))]; hz=.86-.60*graze; hy=-.56-.10*graze; hd=Vector((0,hy,hz)); nk=Vector((0,-.34,.60))
    for t in(.0,.25,.5,.72): p=nk.lerp(hd+Vector((0,.05,.0)),t); body.append(ball(p,1,F,(.145-.075*t,.145-.065*t,.155-.075*t)))
    for x in(-.10,.10):
        for y in(-.24,.36): body.append(ball((x,y,.36),1,F,(.075,.085,.14)))
    o=fuse(body,F,.013,3,'sheep'); me=o.data; n=len(me.vertices); V=np.empty(n*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); Nn=np.empty(n*3,np.float32); me.vertices.foreach_get('normal',Nn); Nn=Nn.reshape(-1,3)
    d=.050*(np.abs(fbm(V[:,0]*13+e,V[:,1]*13,V[:,2]*13,3)-.5)*2-.18)+.03*(fbm(V[:,0]*4+e,V[:,1]*4,V[:,2]*4,2)-.5); V2=V+Nn*d[:,None]; me.vertices.foreach_set('co',V2.ravel().astype(np.float32)); me.update()
    # fleece locks: short bent strands all over
    k=rng.integers(0,n,26000); g=Nn[k]+rng.normal(0,.45,(len(k),3)); g[:,2]-=.75; g/=np.linalg.norm(g,axis=1)[:,None]; ln=rng.uniform(.018,.050,len(k)); s=np.cross(g,rng.normal(size=g.shape)); s/=np.linalg.norm(s,axis=1)[:,None]; t=np.linspace(0,1,4); wv=np.sin(t*7)[None,:,None]*s[:,None]*.005; C=V2[k][:,None]+g[:,None]*(ln[:,None]*t)[:,:,None]+wv-np.array([0,0,1])*(ln[:,None]*t**2*.4)[:,:,None]; w=np.cross(g,s)[:,None]*(.0036*(1-t*.8))[None,:,None]; W=np.stack([C-w,C+w],2).reshape(-1,3); q=np.arange(3)*2; f=np.stack([q,q+1,q+3,q+2],-1); lk=npm('locks',W,(f[None]+(np.arange(len(k))*8)[:,None,None]).reshape(-1,4),F)
    def fuzz(o,n,l,w,m):
        me=o.data; k0=len(me.vertices); V=np.empty(k0*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); N1=np.empty(k0*3,np.float32); me.vertices.foreach_get('normal',N1); N1=N1.reshape(-1,3); i=rng.integers(0,k0,n); g=N1[i]*.55+rng.normal(0,.25,(n,3))+np.array([0,-.25,-.75]); g/=np.linalg.norm(g,axis=1)[:,None]; s=np.cross(g,N1[i]); s/=np.linalg.norm(s,axis=1)[:,None]+1e-6; L_=(l*rng.uniform(.5,1.2,n))[:,None]; a=V[i]; W=np.stack([a-s*w,a+s*w,a+g*L_*.6+s*w*.6,a+g*L_],1).reshape(-1,3); return npm('fuzz',W,np.array([(0,1,2,3)])+np.arange(n)[:,None]*4,m)
    ps=[o,lk]; dn=Vector((0,-.62-.1*graze,-.78-.55*graze)).normalized(); 
    head=[ball(hd+Vector((0,.03,.02)),1,B,(.058,.068,.066)),ball(hd+dn*.06,1,B,(.050,.054,.054)),ball(hd+dn*.115,1,B,(.040,.043,.044)),ball(hd+dn*.165,1,B,(.034,.036,.034)),ball(hd+dn*.03+Vector((0,-.012,.028)),1,B,(.046,.04,.034))]; h=fuse(head,B,.007,5,'head'); ps+=[h,fuzz(h,9000,.013,.0007,B)]; ey=mat('eye',(.012,.009,.006),.08)
    for s_ in(-1,1):
        ps.append(ball(hd+dn*.035+Vector((s_*.047,-.018,.030)),.0125,ey)); ps.append(ball(hd+Vector((s_*.100,.035,-.004)),1,B,(.052,.012,.021),(0,s_*.45,s_*.35))); ps.append(ball(hd+dn*.185+Vector((s_*.013,-.022,.010)),.006,black,(1,.6,1)))
        ps.append(tube([hd+Vector((s_*a,b,c)) for a,b,c in((.030,.04,.070),(.075,.075,.105),(.130,.085,.070),(.150,.055,.010),(.135,.005,-.030),(.150,-.045,-.015))],[.020,.020,.017,.013,.009,.004],Hn,14,6,'horn')); hv=ps[-1].data; c0=np.empty(len(hv.vertices)*3,np.float32); hv.vertices.foreach_get('co',c0); c0=c0.reshape(-1,3); g_=c0[:len(c0)//14*14].reshape(-1,14,3); m_=g_.mean(1,keepdims=True); g_[:]=m_+(g_-m_)*(1+.09*np.sin(np.arange(len(g_))*2.4))[:,None,None]; hv.vertices.foreach_set('co',c0.ravel()); hv.update()
    for i,(x,y) in enumerate(((-.10,-.25),(.10,-.25),(-.10,.36),(.10,.36))): j=.03*math.sin(i*2.3+seed); bk=.05 if y>0 else 0; ps.append(tube([(x,y,.36),(x*1.0,y+j*.5+bk,.22),(x,y+j,.055),(x,y+j-.012,.028)],[.038,.024,.019,.024],B,12,5,'leg')); ps.append(fuzz(ps[-1],2200,.014,.0008,B)); ps.append(ball((x,y+j-.018,.018),1,black,(.026,.034,.022)))
    ps.append(tube([(0,.53,.56),(0,.58,.47),(.01,.575,.33)],[.034,.036,.018],F,12,5,'tail')); return join(ps,'sheep')
def rope(P,m,r=.006): return tube(P,[r]*len(P),m,8,5,'rope')
def tether(a,b,hf,m):
    "slack rope from collar a down to stake b, resting on the ground"
    a,b=Vector(a),Vector(b); P=[a]
    for i in range(1,8): t=i/8; q=a.lerp(b,t); g=float(hf(q.x,q.y))+.05; P.append(Vector((q.x+.07*math.sin(t*9),q.y,max(g,a.z+(g-a.z)*min(1,t*2.1)))))
    return rope(P+[b],m)
def letters(s,l,size,m,rot,font='arialbd.ttf'): o=text(s,l,size,m,rot,font); o.data.extrude=.0004; return o
def flake(name,c,amt=.60,sc=22):
    "sign paint that has partly fallen off"
    M,L,q=base(name,c,.7); f=noi(M,co(M),sc,10,.72); t=N_(M,'ShaderNodeBsdfTransparent'); x=N_(M,'ShaderNodeMixShader'); L.new(thr(M,f,amt,amt+.03),x.inputs[0]); L.new(q.outputs[0],x.inputs[1]); L.new(t.outputs[0],x.inputs[2]); L.new(x.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); return M
def warning(l,yaw,old=False,W=.62,H=.46,tilt=0,post=1.5):
    "red board on a post; faces -y before yaw. l = ground point of the post"
    sm=worn_('signred',(.30,.006,.006) if old else (.44,.004,.007),(.05,.02,.012),(.095,.040,.018),.6,3.2 if old else 5,'pos',edge=.004,chips=.525 if old else .635,streak=.85 if old else .6); wt=flake('signwhite',(.46,.43,.36) if old else (.62,.59,.52),.535 if old else .63); pw=wood_('post',(.13,.105,.08) if old else (.17,.115,.07),'pos',2); z=post-.27; ps=[box((0,.045,post/2-.15),(.085,.075,post+.3),pw,.006),box((0,0,z),(W,.010,H),sm,.002)]
    for x in(-W/2+.03,W/2-.03):
        for y in(-H/2+.03,H/2-.03): ps.append(ball((x,-.006,z+y),.008,mat('bolt',(.10,.05,.03),.6,.6),(1,.5,1)))
    f=-.0062; ps+=[box((0,f,z+s_*(H/2-.052)),(W-.10,.0008,.006),wt,0) for s_ in(-1,1)]+[box((s_*(W/2-.052),f,z),(.006,.0008,H-.10),wt,0) for s_ in(-1,1)]
    ps+=[letters(t,(0,f-.0004,z+y),s_,wt,(1.5708,0,0)) for t,y,s_ in(('DANGER',.105,.118),('KEEP OUT',.010,.066),('CONTAMINATED GROUND',-.062,.034),('LANDING PROHIBITED',-.115,.034))]
    e=bpy.data.objects.new('sign',None); S.collection.objects.link(e)
    for o in ps: o.parent=e
    e.location=l; e.rotation_euler=(tilt*.4,tilt,yaw); return e
def sea(x,y,hor,sz=60,rep=(8,12),wave=.35,d=120,seed=1):
    "ocean surface at z=0, corner region centred on x, running from y outward"
    M,L,q=base('sea',(.006,.011,.013),.10,IOR=1.33); P=co(M); f=noi(M,P,9,6,.65); L.new(thr(M,noi(M,P,.9,7),.4,.65,.22,.06),q.inputs['Roughness']); bump(M,q,[(f,.35,.05)]); haze(M,hor,d); me=bpy.data.meshes.new('sea'); me.from_pydata([(0,0,0),(1,0,0),(1,1,0)],[],[(0,1,2)]); o=bpy.data.objects.new('sea',me); S.collection.objects.link(o); me.materials.append(M); m=o.modifiers.new('o','OCEAN'); m.geometry_mode='GENERATE'; m.size=1; m.spatial_size=sz; m.resolution=11; m.viewport_resolution=11; m.repeat_x,m.repeat_y=rep; m.wave_scale=wave; m.choppiness=.9; m.wind_velocity=9; m.random_seed=seed; m.time=2; o.location=(x-sz*rep[0]/2,y,0); return o
def foam(hf,x0,x1,y0,y1,hor):
    "broken surf only where the ground meets the water"
    M,L,q=base('foam',(.55,.56,.55),.8); f=noi(M,co(M),1.1,12,.72,None,1.6); a=N_(M,'ShaderNodeAttribute',attribute_name='shore').outputs['Fac']; k=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(thr(M,f,.46,.58),k.inputs[0]); L.new(a,k.inputs[1]); t=N_(M,'ShaderNodeBsdfTransparent'); x=N_(M,'ShaderNodeMixShader'); L.new(k.outputs[0],x.inputs[0]); L.new(t.outputs[0],x.inputs[1]); L.new(q.outputs[0],x.inputs[2]); L.new(x.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); haze(M,hor,400,.0001)
    X,Y=np.meshgrid(np.linspace(x0,x1,260),np.linspace(y0,y1,300)); h=hf(X,Y); s=(smooth(-.75,.02,h)**1.6*(1-smooth(.08,.22,h))*.85); i=np.arange(X.size).reshape(X.shape); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); F=F[s.ravel()[F].max(1)>.01]; npm('foam',np.stack([X,Y,np.maximum(.10,h+.03)],-1).reshape(-1,3),F,M,{'shore':s.ravel()})
def bricks(name,x0,x1,z0,z1,y,m,hole=None,bw=.225,bh=.075,dp=.11,gap=.010):
    "wall of separate bricks facing -y, front face at y; hole(x,z)->True leaves the brick out"
    P=[]; 
    for j in range(int((z1-z0)/bh)):
        for i in range(int((x1-x0)/bw)+1):
            x,z=x0+(i+.5*(j%2))*bw,z0+(j+.5)*bh
            if not(hole and hole(x,z)): P.append((x,y+dp/2+random.gauss(0,.0025),z))
    n=len(P); V,F=CUBE; o=many(name,V,F,np.array(P),rotz(rng.normal(0,.010,n))@rotx(rng.normal(0,.008,n)),np.array([bw-gap,dp,bh-gap])*rng.uniform(.985,1.01,(n,3)),m,None,False); d=o.modifiers.new('b','BEVEL'); d.width=.0045; d.segments=2; return o
def brickm(name='brickm',c1=(.085,.034,.024),c2=(.30,.135,.080),soot=.5,plume=None):
    M,L,q=base(name,c1,.9); P=co(M); t=N_(M,'ShaderNodeAttribute',attribute_name='tone').outputs['Fac']; a=noi(M,P,2.2,9,.65); f=noi(M,P,70,7,.7); c=mix(M,t,c1,c2); c=mix(M,thr(M,f,.55,.70,.7),c,tuple(x*.3 for x in c1)); c=mix(M,thr(M,a,.40,.66,soot),c,(.016,.013,.012))
    if plume:
        mp=N_(M,'ShaderNodeMapping'); mp.inputs['Location'].default_value=(-plume[0]/plume[3],-plume[1]/plume[3],-plume[2]/plume[4]); mp.inputs['Scale'].default_value=(1/plume[3],1/plume[3],1/plume[4]); L.new(P,mp.inputs[0]); g=N_(M,'ShaderNodeVectorMath',operation='LENGTH'); L.new(mp.outputs[0],g.inputs[0]); w=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(a,w.inputs[0]); w.inputs[1].default_value=1.3; L.new(g.outputs['Value'],w.inputs[2]); c=mix(M,thr(M,w.outputs[0],.95,1.75,0,.93),c,(.010,.009,.009))
    L.new(c,q.inputs['Base Color']); bump(M,q,[(f,.8,.004)]); return M
# ================= 1 bakery =================
def bakery(mark=True):
    """Hall x -3.2..3.2, y -3..24, 5 m high. Belt along +y, x -.48..+.48, top z .88.
    STAND: workers at x=+1.0 or x=-1.0, y=1.6 / 3.0 / 4.6 facing the belt (0.45 m clear floor each side); walking lane x=1.0..1.7"""
    cm=cakem(); st=worn_('traysteel',(.17,.17,.165),(.030,.020,.012),(.10,.045,.02),.38,9,'obj',.85,.003,.66,.7); fr=worn_('frame',(.045,.062,.058),r=.42,sc=5,chips=.60); fl=worn_('floor',(.075,.071,.066),(.02,.017,.014),(.022,.019,.017),.34,1.3,edge=0,chips=.60,streak=0,b=.4,bd=.006); br=brickm(soot=.75); en=worn_('enamel',(.028,.055,.045),r=.25,sc=9,kind='obj',edge=.004,chips=.68,streak=0)
    box((0,10,-.05),(6.6,28,.1),fl,0); [box((0,-3+i*1.5,.0005),(6.4,.010,.003),black,0) for i in range(18)]
    for s in(-1,1):
        w=bricks('wall',-3,24,0,5,0,br); w.rotation_euler=(0,0,-s*1.5708); w.location=(s*3.2,21 if s>0 else 0,0)
        for i in range(8): box((s*3.12,-1.5+i*3.4,2.5),(.24,.34,5),fr,.01)
        for i in range(7): y=.2+i*3.4; box((s*3.17,y,3.0),(.03,1.5,1.7),mat('blackout',(.010,.011,.013),.7),0); [box((s*3.14,y+k*.375-.75,3.0),(.03,.028,1.7),fr,0) for k in range(5)]; [box((s*3.14,y,2.15+k*.42),(.03,1.5,.028),fr,0) for k in range(5)]
    bricks('end',-3.2,3.2,0,5,23,br); box((0,10,5.05),(6.6,28,.1),mat('roof',(.02,.02,.02),.9),0)
    for i in range(8): y=-1.5+i*3.4; box((0,y,4.7),(6.4,.12,.16),fr,.01); [rod((x,y,4.7),(x+.8,y,4.1),.02,fr) for x in(-2.4,-.8,.8)]; [rod((x+.8,y,4.1),(x+1.6,y,4.7),.02,fr) for x in(-2.4,-.8,.8)]; box((0,y,4.1),(4.9,.08,.07),fr,.005)
    # belt
    bl,L,q=base('belt',(.045,.040,.034),.7); P=co(bl); L.new(mix(bl,thr(bl,noi(bl,P,5,10,.7),.40,.66),(.026,.022,.018),(.10,.080,.055)),q.inputs['Base Color']); w1=N_(bl,'ShaderNodeTexWave',Scale=110); w1.bands_direction='Y'; L.new(P,w1.inputs['Vector']); bump(bl,q,[(w1.outputs['Fac'],.4,.001)]); box((0,9.5,.87),(.90,22,.012),bl,0)
    for s in(-1,1): box((s*.475,9.5,.845),(.035,22,.11),fr,.004); rod((s*.475,-1.5,.955),(s*.475,20.5,.955),.011,st); [rod((s*.475,-1.2+i*1.2,.90),(s*.475,-1.2+i*1.2,.955),.008,fr) for i in range(19)]; [box((s*.46,-1.2+i*2.0,.40),(.06,.06,.80),fr,.004) for i in range(11)]; box((s*.46,9.5,.25),(.03,21,.04),fr,.003)
    ro=rod((-.46,0,-9),(.46,0,-9),.032,st); [cp(ro,(0,-1.4+i*.30,.80),ro.rotation_euler) or 0 for i in range(0)]; 
    for i in range(70): q=ro.copy(); q.location=(0,-1.4+i*.3,.822); S.collection.objects.link(q)
    T=[tray(st,cm,miss=[0,.03,.06][k]) for k in range(3)]; N0=tray(st,cm,13,8,64,40,.01); N1=tray(st,cm,13,8,64,40,.03)
    for i in range(34): cp((N0,N1)[i%2] if i<4 else T[i%3],(random.uniform(-.012,.012),-.95+i*.60,.876),(0,0,random.gauss(0,.014)+(3.1416 if random.random()<.5 else 0)))
    if mark: h=hero_cake(cm,1,True,420,240,'marked_cake',tone=1.35); h.location=(.055,-.215,.876+.004+CH*3.15+.009); h.rotation_euler=(.62,.05,-.12); h.scale=(1.18,)*3; h['note']='the one red mark'
    P=np.stack([rng.uniform(-.44,.44,900),rng.uniform(-1.2,4,900),np.full(900,.877)],-1); crumbs(P,cm,.001,.004)
    # tall tray trolleys both sides
    B=[]
    for x in(-.42,.42):
        for y in(-.28,.28): B.append(box((x,y,.95),(.030,.030,1.75),fr,.003)); B.append(ball((x,y,.05),.045,black,(.5,1,1)))
        B+=[box((x,0,.16+j*.135),(.022,.56,.012),fr,0) for j in range(12)]
    B=join(B,'trolley')
    for s,x in((-1,-2.35),(1,2.35)):
        for i in range(9):
            y=1.0+i*1.55+(0 if s<0 else .5); a=random.uniform(-.09,.09)+1.5708; cp(B,(x,y,0),(0,0,a))
            for j in range(12):
                if random.random()>.10: cp(random.choice(T),(x+random.uniform(-.02,.02),y,.17+j*.135),(0,0,a))
    tpl(B,N0,N1,*T,ro)
    # line shaft with flat belts, pipes, valve
    rod((-1.55,-2,3.7),(-1.55,22,3.7),.028,st); lb=leather('drive',(.05,.030,.018),(.11,.07,.04),.6,.5)
    for i in range(5): y=2.4+i*4.2; rod((-1.55,y-.07,3.7),(-1.55,y+.07,3.7),.24,fr); rod((-.72,y-.06,.55),(-.72,y+.06,.55),.16,fr); [box(((-1.55-.72)/2+d,y,(3.7+.55)/2),(.006,.09,3.23),lb,0,(0,-.258,0)) for d in(-.20,.20)]
    for z,r in((3.45,.055),(3.62,.032),(3.75,.032)): rod((2.95,-3,z),(2.95,23,z),r,fr)
    rod((2.95,3.2,0),(2.95,3.2,3.45),.04,fr); bpy.ops.mesh.primitive_torus_add(major_radius=.12,minor_radius=.012,location=(2.86,3.2,1.4),rotation=(0,1.5708,0)); fin(bpy.context.object,worn_('wheel',(.10,.085,.06),r=.5,chips=.62),True)
    # floor clutter along the right lane: feed sacks, bucket, broom, crates, puddle, scattered cakes
    sk,L,q=base('sack',(.23,.17,.10),.95); P=co(sk,'obj'); wv=noi(sk,P,260,3); L.new(mix(sk,noi(sk,P,5,8),(.12,.085,.05),(.32,.24,.14)),q.inputs['Base Color']); bump(sk,q,[(wv,.6,.003),(noi(sk,P,9,5),.6,.03)]); V=[]; F=[]; u=np.linspace(-1,1,44); X,Y=np.meshgrid(u,u); t=((1-np.abs(X)**2.6)*(1-np.abs(Y)**3.4)).clip(0)**.55
    for k in(1,-1): i=np.arange(44*44).reshape(44,44)+(0 if k>0 else 44*44); V.append(np.stack([X*(.29-.035*(1-Y**2)*0-.03*np.abs(Y)**2*0+.0)*(1-.10*(1-np.abs(X))*0)*(.90+.10*np.abs(Y)**3),Y*.43*(.92+.08*np.abs(X)**3),k*(.115*t*(1+.55*(fbm(X*2.2,Y*2.2,k*3,3)-.5))+.012*np.abs(fbm(X*9,Y*3.5,k,3)-.5)*(np.abs(Y)>.0)*(.3+np.abs(Y)**2)*(t>.02))],-1).reshape(-1,3)); q=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); F.append(q if k>0 else q[:,::-1])
    Sk=npm('sack',np.concatenate(V),np.concatenate(F),sk)
    for x,y,z,a in((1.50,1.25,.10,.2),(1.54,1.30,.28,-.12),(1.47,1.22,.455,.4),(1.55,2.15,.10,-.1),(1.52,6.2,.11,.1),(1.50,7.0,.11,-.2)): cp(Sk,(x,y,z),(0,random.uniform(-.05,.05),a))
    cw=wood_('crwood',(.17,.11,.06),'obj',0); c1,c2=crate(cw),crate(cw,cm,full=True,lid=False); [cp(o,l,(0,0,a)) for o,l,a in((c1,(1.32,-.35,0),.2),(c2,(1.30,-.36,.275),.05),(c1,(1.42,4.2,0),-.2),(c1,(1.40,4.18,.275),.1),(c1,(-1.35,5.2,0),.3))]; tpl(Sk,c1,c2)
    lathe([(.0,.004),(.12,.004),(.15,.27),(.156,.275)],st,(1.18,3.25,0)); wt=mat('puddle',(.030,.028,.026),.06); [npm('puddle',np.stack([x0+rr*np.cos(t),y0+1.7*rr*np.sin(t),0*t+.0022],-1),[tuple(range(60))],wt,None,False) for x0,y0,k in((.72,.75,.55),(.92,2.6,.7),(1.15,5.0,1.2)) for t in[np.arange(60)/60*6.28319] for rr in[k*(.20+.22*fbm(np.cos(t)*1.3+x0*9,np.sin(t)*1.3+y0,0,4))]]
    n=16; cakes(np.stack([rng.uniform(.62,1.5,n),rng.uniform(-.8,5,n),np.full(n,CH+.001)],-1),cm,'dropped',44,26,.05)
    # close to the lens: enamel scoop bin edge and hanging gloves rail
    rod((.36,-1.02,.99),(.36,-.80,.99),.010,st)
    for s in(-1,1):
        for i in range(4): hood((s*1.72,2.1+i*4.6,2.75),en,240,(1,.82,.60),.25,2.0,116)
    for i in range(8): y=.85+i*2.6; hood((.0,y,2.35),en,(230 if i else 330),(1,.84,.62),.25,2.4,104)
    spot((.4,-1.9,2.3),(1.32,-.35,.45),60,34,(1,.88,.70),.9,.08); spot((-2.6,20,4.4),(0,3,.9),2600,46,(.55,.70,1),1,.4); spot((2.7,-1.8,3.2),(0,.6,.9),60,50,(.55,.68,1),1,.4); spot((-.8,-1.3,2.0),(.05,-.2,.90),70,30,(1,.90,.74),.9,.05)
    box((0,10,2.45),(6.3,27,4.8),volm('air',.022),0); box((0,8.2,1.75),(2.2,11,1.7),volm('steam',.34,(1.5,(1,.7,.55),.50,.72),an=.3),0); S.cycles.volume_bounces=0; world((.010,.014,.022),.5)
# ================= 2 cake macro =================
def cake_macro(mark=True,broken=True,crack=False):
    """Bench top z=0, marked cake centred at (0,0), 5.4 cm wide. HAND SPACE: x +.03..+.25, y -.05..+.10, z 0..+.15 is clear; a pinch at (+.027,0,.012) meets the rim. crack=True: one cake alone, red light in the crack, no stamp."""
    if crack: mark=broken=False
    cm=cakem('cakemacro',True); sd,L,q=base('linseed',(.10,.038,.012),.28,Coat_Weight=.25); t=N_(sd,'ShaderNodeAttribute',attribute_name='tone').outputs['Fac']; L.new(mix(sd,t,(.045,.016,.007),(.20,.085,.026)),q.inputs['Base Color'])
    st=worn_('bench',(.115,.115,.115),(.030,.018,.010),(.085,.036,.014),.33,22,'pos',.9,.0,.63,.35,.35,.0012); box((0,.3,-.01),(1.6,1.4,.02),st,0)
    # scratches
    [rod((x,y,-.00005),(x+dx,y+dy,-.00005),.00022,mat('scr',(.32,.31,.30),.3,1)) for x,y,dx,dy in[(random.uniform(-.2,.2),random.uniform(-.15,.25),random.uniform(-.06,.06),random.uniform(-.05,.05)) for _ in range(46)]]
    def studded(o,n,lo=-9):
        me=o.data; m=len(me.vertices); V=np.empty(m*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); Nn=np.empty(m*3,np.float32); me.vertices.foreach_get('normal',Nn); Nn=Nn.reshape(-1,3); w=np.hypot(V[:,0],V[:,1])*(V[:,2]>lo)+1e-6; k=rng.choice(m,n,p=w/w.sum()); s=seeds_(V[k]-Nn[k]*.00042,Nn[k]+rng.normal(0,.22,(n,3)),sd); c=crumbs(V[k[::-1]]+Nn[k[::-1]]*.0002,cm,.0003,.0011); s.parent=o; c.parent=o; return o
    h=studded(hero_cake(cm,1,mark,1500,900,'marked_cake',crack),150 if crack else 210); h.location=(0,0,CH+.0006); h.rotation_euler=(0,0,-.12)
    for i,(x,y,z,rx,rz) in enumerate(((-.052,.040,CH,0,1),(.012,.064,CH,0,2),(-.022,.112,CH,.02,3),(-.085,.10,CH,0,2.2),(.048,.118,CH,0,.4),(-.050,.052,CH*3.1,.12,.7),(.03,.175,CH,0,0),(-.045,.185,CH,0,0),(-.11,.17,CH,0,0),(.10,.185,CH,0,0))[:0 if crack else 99]): o=hero_cake(cm,i+2,False,360,200,'cake'); o.location=(x,y,z+.0004); o.rotation_euler=(rx,0,rz); (studded(o,130) if i<6 else None)
    if broken:
        # a snapped half: seeds and crumb inside
        o=hero_cake(cm,14,False,700,420,'half'); me=o.data; m=len(me.vertices); V=np.empty(m*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); cut=.003+.005*(fbm(V[:,1]*120,V[:,2]*120,0,3)-.5)+.0022*(fbm(V[:,1]*480,V[:,2]*480,0,3,4)-.5); far=V[:,0]>cut; V[far,0]=cut[far]; me.vertices.foreach_set('co',V.ravel()); me.update(); studded(o,170); o.location=(-.066,-.022,CH+.0006); o.rotation_euler=(0,0,-1.1)
    n=2600; a=rng.random(n)*6.283; r=.026+rng.exponential(.028,n); P=np.stack([-.02+r*np.cos(a),-.008+r*np.sin(a),np.full(n,.0005)],-1); crumbs(P,cm,.0003,.0021); k=90; seeds_(np.stack([rng.normal(-.03,.05,k),rng.normal(-.01,.045,k),np.full(k,.0006)],-1),np.tile([0,0,1.],(k,1))+rng.normal(0,.2,(k,3)),sd,.0022)
    if crack: [box((0,y,.004),(.50,.004,.012),st,.0015) for y in(-.115,.16)]; [box((x,.02,.004),(.004,.28,.012),st,.0015) for x in(-.21,.21)]
    pp=worn_('kraft',(.26,.18,.10),(.10,.06,.03),(.12,.08,.045),.85,14,edge=0,chips=.7,b=.6,bd=.0012); o=grid(-.32,-.06,-.02,.40,90,110,lambda x,y:.0008+.010*fbm(x*14,y*14,0,3)*smooth(-.06,-.20,x),pp,'paper'); o.location.z=.0002
    world((.012,.016,.024),.25); spot((-.40,.10,.40),(0,.01,.0),19,46,(1,.88,.70),.7,.03); spot((.42,.40,.16),(0,.02,.01),6,40,(.55,.70,1),.9,.03); spot((.10,-.55,.55),(0,0,0),2.2,40,(.75,.83,1),1,.12)
# ================= 3 + 6 island =================
def isle_h(x,y):
    x,y=np.asarray(x,float),np.asarray(y,float); e=np.maximum(0,np.hypot((x-1.2)/10.5,(y-7.)/19.)+.22*(fbm(x*.16+3,y*.16,0,3)-.5)); return np.maximum(-2.5,1.55*(1-e**2.4)+.62*(fbm(x*.33,y*.33,0,4,2)-.5)+.12*(fbm(x*1.7,y*1.7,0,3,6)-.5))
def island(sheep_=True,old=False,cam=(0,-4,2.9),far=False):
    """Low heath island 21 x 38 m in grey sea; camera side is the south end. Ground height = isle_h(x,y).
    STAND: open turf x -1..+2.5, y 1.5..4 (in front of the sheep), men can also stand on the ridge x 0, y 14..18 as silhouettes. SHEEP list = tethered ewes. old=True: decades later, no sheep. sheep_='gone': only the stakes, slack ropes and empty collars."""
    hor=(.20,.225,.25) if not old else (.225,.23,.225); H=(900 if far else 210) if not old else 130
    sky(hor,(.055,.066,.085),(.35,1,.16),(1.0,.80,.58) if not old else (.8,.78,.7),.55 if not old else .25,14,1.5,.85,1.7)
    hz=lambda M,d=H:haze(M,hor,d); g0=(.075,.085,.032) if not old else (.13,.105,.050); g1=(.165,.135,.066) if not old else (.33,.24,.12)
    so=hz(soil('turf',(.040,.036,.018),(.075,.060,.030),1.6)); P=co(so); q=so.node_tree.nodes['Principled BSDF']; z=N_(so,'ShaderNodeSeparateXYZ'); so.node_tree.links.new(P,z.inputs[0]); c0=q.inputs['Base Color'].links[0].from_socket; so.node_tree.links.new(mix(so,thr(so,z.outputs[2],.25,.62,0,1),c0,(.030,.028,.026)),q.inputs['Base Color'])
    grid(-14,16,-18,32,420,620,isle_h,so,'island'); sea(0,-60 if not far else -240,hor,60,(9,11 if not far else 14),.42 if not far else .55,(1500 if far else 520) if not old else 300); foam(isle_h,-14,16,-18,30,hor)
    gm=hz(grassm('grassm',g0,g1,(.31,.26,.16))); lawn(330000,(6,-62),110,.30,isle_h,lambda x,y:isle_h(x,y)>.35,.30,.0021,gm,rmin=40,clump=1.05,lean=.6,wind=.5) if far else lawn(330000,cam,34,.62,isle_h,lambda x,y:isle_h(x,y)>.42+.25*fbm(x*2,y*2),.115 if not old else .24,.0036,gm,rmin=.9,clump=1.05,lean=.5,wind=.38)
    rk=hz(worn_('rockm',(.060,.058,.055),(.020,.019,.016),(.17,.165,.13),.8,2.6,edge=0,chips=.62,b=.8,bd=.02)); k=0
    for i in range(420):
        x,y=random.uniform(-11,13),random.uniform(-4,28); h=float(isle_h(x,y))
        if -.35<h<.50 or random.random()<.045 and h>0 and not(abs(x)<4.8 and 1<y<17.5): s=random.uniform(.10,.48)*(1.2 if h<.4 else .7); rock((x,y,h-.05*s),(s,s*random.uniform(.6,1),s*random.uniform(.4,.7)),rk,i,30); k+=1
    for i,(x,y,k) in enumerate(((.95,-1.9,.30),(1.45,-1.2,.20),(.42,-.6,.16),(1.7,1.2,.36),(-1.7,2.4,.28))): rock((x,y,float(isle_h(x,y))-k*.02),(k,k*.8,k*.52),rk,70+i,54)
    # far mainland hills across the sound
    ml=haze(soil('hills',(.030,.034,.030),(.055,.052,.042),.02),hor,760,.90); grid(-420,420,330,760,300,120,lambda x,y:-3+92*smooth(330,560,y)*fbm(x*.006+2.2,y*.006,0,7)**1.35*(1+.5*np.sin(x*.012+.7))-26*np.abs(fbm(x*.017,y*.017,0,6,5)-.5),ml,'hills')
    rp=wood_('ropem',(.24,.18,.10),'pos',0,3); sw=wood_('stake',(.15,.11,.07),'pos',2); out=[]
    if sheep_:
        MT=sheepm(); [haze(m,hor,H) for m in MT]; A=[sheep(MT,0.,0),sheep(MT,1.,1),sheep(MT,.35,2)]; bk=worn_('collar',(.05,.03,.02),r=.6,edge=0)
        for i,(x,y,a,k) in enumerate(((.10,4.7,-.75,0),(1.35,6.4,.9,1),(-1.9,7.8,.4,1),(.45,9.2,-1.2,2),(2.7,10.2,-.4,0),(-1.0,12.0,1.3,1),(1.6,13.4,.5,0),(3.6,14.6,-1.0,1),(-.1,16.0,-.2,2))):
            h=float(isle_h(x,y))
            if sheep_=='gone':
                sx,sy=x+(1.05 if i%2 else -1.0),y+.25; g=float(isle_h(sx,sy)); rod((sx,sy,g-.15),(sx+.02,sy,g+.42),.022,sw,.026); bpy.ops.mesh.primitive_torus_add(major_radius=.094,minor_radius=.011,location=(x,y,h+.035),rotation=(.12,.10,a)); fin(bpy.context.object,bk,True); (None if i else (box((x-.05,y-.15,h+.052),(.075,.105,.004),worn_('tagred',(.46,.004,.008),r=.7,sc=30,edge=.002),.001,(.25,.12,.5)),rod((x-.035,y-.095,h+.06),(x-.02,y-.09,h+.045),.0025,rp))); bpy.ops.mesh.primitive_torus_add(major_radius=.030,minor_radius=.008,location=(sx+.015,sy,g+.33)); fin(bpy.context.object,rp,True); rope([(sx+.02,sy,g+.33),(sx*.8+x*.2,sy-.05,g+.10)]+[(sx+(x-sx)*t+.10*math.sin(t*8),sy+(y-sy)*t+.08*math.cos(t*7),float(isle_h(sx+(x-sx)*t,sy))+.045) for t in(.35,.5,.65,.8,.92)]+[(x+(.094 if sx>x else -.094),y,h+.04)],rp); continue
            o=cp(A[k],(x,y,h-.015),(0,0,a),random.uniform(.94,1.05)); out.append(o); R=Matrix.Rotation(a,3,'Z'); gz=(0,1,.35)[k]; c=Vector((x,y,h))+R@Vector((0,-.45-.05*gz,.70-.40*gz)); bpy.ops.mesh.primitive_torus_add(major_radius=.094,minor_radius=.011,location=c+R@Vector((0,-.02,0)),rotation=(.75+.5*gz,0,a)); fin(bpy.context.object,bk,True)
            sx,sy=x+(1.05 if i%2 else -1.0),y+.25; g=float(isle_h(sx,sy)); rod((sx,sy,g-.15),(sx+.02,sy,g+.42),.022,sw,.026); bpy.ops.mesh.primitive_torus_add(major_radius=.030,minor_radius=.008,location=(sx+.015,sy,g+.33)); fin(bpy.context.object,rp,True); tether(c+R@Vector((.05 if i%2 else -.05,-.02,-.09)),(sx,sy,g+.33),isle_h,rp)
        tpl(*A)
        warning((-.52,-.62,float(isle_h(-.52,-.62))),.30,False,tilt=-.035,post=1.75)
        sun((-1,-.38,.46),5.2,(1,.90,.78),3)
    else:
        sun((-1,-.45,.7),4.2,(.90,.93,1),14)
    S.view_settings.exposure=.15; return out
def island_old():
    """Same land about fifty years on. Fence runs from the lens to the shore on the right; sign near-left. STAND: x -.2..+1, y 1..3 inside the wire. """
    island(False,True); wm=worn_('rustwire',(.10,.050,.025),(.03,.015,.01),(.16,.07,.03),.8,30,met=.4,edge=0); pw=wood_('oldpost',(.135,.118,.098),'pos',2); li=haze(worn_('lichen',(.16,.155,.12),r=.9,sc=12,edge=0),(.235,.235,.225),75); f=lambda x,y:float(isle_h(x,y))
    line=[(1.30,-2.55),(1.75,.1),(2.0,2.7),(1.8,5.3),(1.35,7.9),(.7,10.5),(-.2,13.0),(-1.4,15.4),(-2.9,17.6)]; top=[]
    for i,(x,y) in enumerate(line):
        g=f(x,y); t=random.uniform(-.09,.09)+(.22 if i==3 else 0); u=random.uniform(-.07,.07); q=box((x+t*.6,y+u*.6,g+.55),(.085,.08,1.5),pw,.008,(-u,t,random.uniform(-.3,.3))); top.append([Vector((x+t*z,y+u*z-.045,g+z)) for z in(.35,.68,1.02,1.22)])
    for a,b in zip(top,top[1:]):
        for j in range(4):
            if (j==1 and a is top[2]) : 
                p=a[1]; tube([p,p+Vector((.08,.5,-.10)),p+Vector((-.05,.95,-.42)),p+Vector((.12,1.2,-.60)),p+Vector((.25,1.1,-.52))],[.0017]*5,wm,6,6); continue
            wire(a[j],b[j],wm,random.uniform(.02,.07),.0019,.17 if (a[0].y<6 and j>1) else 0)
    # sheep wool snagged long ago is gone; what is left: stakes with frayed rope
    sw=wood_('stake2',(.12,.10,.08),'pos',2); rp=wood_('rope2',(.15,.125,.09),'pos',0,3)
    for x,y in((-.75,4.4),(.35,6.6),(-1.6,8.2),(.0,10.4)): g=f(x,y); rod((x,y,g-.1),(x+.07,y+.02,g+.40),.022,sw,.026); tether((x+.055,y+.02,g+.31),(x+.55,y-.35,g+.03),isle_h,rp)
    warning((-.50,-1.10,f(-.50,-1.10)-.05),.26,True,tilt=.085,post=1.72)
# ================= 4 aircraft =================
def country(z0,size=2600):
    "patchwork farmland seen from the air; origin under the hatch; built full size, then halved about the origin"
    old=set(bpy.data.objects)
    r=random.Random(11); Rs=[]
    def cut(x0,y0,x1,y1,k):
        w,h=x1-x0,y1-y0
        if k==0 or (w*h<15000 and r.random()<.6) or w*h<6500: Rs.append((x0,y0,x1,y1)); return
        t=r.uniform(.36,.64)
        if w>h*r.uniform(.8,1.25): cut(x0,y0,x0+w*t,y1,k-1); cut(x0+w*t,y0,x1,y1,k-1)
        else: cut(x0,y0,x1,y0+h*t,k-1); cut(x0,y0+h*t,x1,y1,k-1)
    cut(-size*.45,-size*.15,size*.55,size*.85,12); wx=lambda x,y:x*.94-y*.34+46*np.sin(y*.006+1)+28*np.sin(x*.011); wy=lambda x,y:y*.94+x*.34+46*np.sin(x*.007)+22*np.sin(y*.013+2)
    hz=lambda M:haze(M,(.030,.042,.062),1900,.9); M,L,b=base('fields',(.1,.1,.08),.95); t=N_(M,'ShaderNodeAttribute',attribute_name='tone').outputs['Fac']; P=co(M,'obj'); c=mix(M,t,(.045,.075,.040),(.30,.29,.17)); c=mix(M,thr(M,noi(M,P,.02,8,.7),.35,.7,.5),c,(.06,.065,.045)); q=N_(M,'ShaderNodeTexWave',Scale=.11,Distortion=1.5); mp=N_(M,'ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,.36); L.new(P,mp.inputs[0]); L.new(mp.outputs[0],q.inputs['Vector']); c=mix(M,thr(M,q.outputs['Fac'],.2,.8,.38),c,(.05,.055,.035)); L.new(c,b.inputs['Base Color']); hz(M)
    V=[];F=[];T=[]; g=np.linspace(0,1,7)
    for x0,y0,x1,y1 in Rs:
        X,Y=np.meshgrid(x0+(x1-x0)*g,y0+(y1-y0)*g); k=len(V)*49; i=np.arange(49).reshape(7,7)+k; V.append(np.stack([wx(X,Y),wy(X,Y),0*X+z0],-1).reshape(-1,3)); F.append(np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)); T.append(np.full(49,r.random()**1.3))
    npm('fields',np.concatenate(V),np.concatenate(F),M,{'tone':np.concatenate(T)},False)
    H=[]
    for x0,y0,x1,y1 in Rs:
        for (ax,ay),(bx,by) in(((x0,y0),(x1,y0)),((x0,y0),(x0,y1))):
            n=int(math.hypot(bx-ax,by-ay)/5.5); full=r.random()
            for i in range(n):
                if r.random()<(.94 if full>.2 else .35): u=(i+r.random())/n; H.append((ax+(bx-ax)*u+r.gauss(0,1),ay+(by-ay)*u+r.gauss(0,1),r.choice((2.6,3,3.2,3.4,6.5)) if r.random()<.5 else 3))
    for _ in range(9):
        cx,cy=r.uniform(-500,700),r.uniform(100,1800); H+=[(cx+r.gauss(0,50),cy+r.gauss(0,32),r.uniform(5,8)) for _ in range(330)]
    H=np.array(H); V,F=ell(7,5); V=V*(1+.5*(rng.random(len(V))-.5))[:,None]; tm=hz(soil('trees',(.016,.026,.016),(.030,.040,.022),.4,'obj')); n=len(H); many('trees',V,F,np.stack([wx(H[:,0],H[:,1]),wy(H[:,0],H[:,1]),z0+H[:,2]*.55],-1),rotz(rng.random(n)*6.28),H[:,2:3]*np.array([1,1,.95])*rng.uniform(.8,1.2,(n,3)),tm)
    w=base('river',(.02,.03,.04),.12)[0]; hz(w); Y=np.linspace(-300,2200,160); X=-40+.10*Y+95*np.sin(Y*.0052+1.2)+30*np.sin(Y*.017); V=np.concatenate([np.stack([X-13,Y,0*Y+z0+1.2],-1),np.stack([X+13+5*np.sin(Y*.03),Y,0*Y+z0+1.2],-1)]); i=np.arange(159); npm('river',V,np.stack([i,i+160,i+161,i+1],-1),w); rd=hz(mat('road',(.36,.34,.29),.9)); X=150-.55*Y+60*np.sin(Y*.004); V=np.concatenate([np.stack([X-3.5,Y,0*Y+z0+.8],-1),np.stack([X+3.5,Y,0*Y+z0+.8],-1)]); npm('road',V,np.stack([i,i+160,i+161,i+1],-1),rd)
    hm=hz(mat('roofs',(.11,.075,.06),.9)); V=np.array([(-.5,-.5,0),(.5,-.5,0),(.5,.5,0),(-.5,.5,0),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5),(-.5,0,1),(.5,0,1)]); F=np.array([(0,1,5,4),(2,3,7,6),(4,5,9,8),(6,7,8,9),(1,2,6,5),(3,0,4,7)]); n=60; x=np.concatenate([rng.normal(95,32,n//2),rng.uniform(-400,600,n//2)]); y=np.concatenate([rng.normal(330,45,n//2),rng.uniform(0,1300,n//2)]); many('farms',V,F,np.stack([x,y,0*x+z0],-1),rotz(rng.normal(.35,.3,n)),np.stack([rng.uniform(10,20,n),rng.uniform(7,11,n),rng.uniform(7,10,n)],-1),hm,None,False)
    for o in bpy.data.objects:
        if o not in old: o.scale=(.5,)*3
def aircraft(falling=True):
    """Bomber fuselage along +y, floor z 0, radius 1.2 (centre z .92). Open floor hatch x -.40..+.40, y .95..2.35. Chute enters it from the right.
    STAND: crewman at x=-.72, y=1.5 facing +x (floor 0.40 m wide there, head room 1.95), or kneeling behind the hatch at (0,2.85); second man at (.55,.35)."""
    gr=worn_('primer',(.060,.078,.052),(.022,.018,.012),(.24,.235,.22),.42,5,edge=.005,chips=.615,streak=.5); al=worn_('alu',(.30,.305,.30),(.05,.04,.03),(.10,.09,.075),.34,7,met=.9,edge=.003,chips=.66,streak=.5); wd=wood_('cratew',(.175,.125,.080),'obj',0); fw=wood_('ply',(.11,.085,.060),'pos',1); cm=cakem(); C=(0,.92); R=1.22
    X=np.linspace(-.44*np.pi-1.2,.44*np.pi+1.2,120); ys=np.linspace(-2.4,9,120); A,Y=np.meshgrid(X,ys); i=np.arange(A.size).reshape(A.shape); npm('skin',np.stack([R*np.sin(A),Y,C[1]+R*np.cos(A)],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),gr)
    # ribs, stringers, rivets
    for k in range(20):
        y=-2.0+k*.55; a=np.linspace(-2.25,2.25,60); prof=[(R-.002,-.020),(R-.075,-.020),(R-.075,.012),(R-.069,.012),(R-.069,-.014),(R-.002,-.014)]; V=np.array([[(r*math.sin(t),y+d,C[1]+r*math.cos(t)) for r,d in prof] for t in a]).reshape(-1,3); n=len(prof); F=[(j*n+m,j*n+(m+1)%n,(j+1)*n+(m+1)%n,(j+1)*n+m) for j in range(59) for m in range(n)]; npm('rib',V,F,gr,None,False)
        a=np.linspace(-2.2,2.2,64); V,F=ell(8,4); many('rivet',V,F,np.stack([(R-.036)*np.sin(a),0*a+y-.021,C[1]+(R-.036)*np.cos(a)],-1),rotz(0*a),np.tile([.006,.003,.006],(64,1)),al)
    for t in np.linspace(-2.1,2.1,17): box((.0+(R-.012)*math.sin(t),3.3,C[1]+(R-.012)*math.cos(t)),(.022,11.4,.022),gr,0,(0,t,0))
    # floor with the hole
    x0,x1,y0,y1=-.40,.40,.95,2.35; fl=worn_('flooral',(.105,.105,.10),(.03,.024,.016),(.21,.205,.19),.55,6,met=0,edge=.004,chips=.60,streak=0)
    for l,s in(((0,(-2.4+y0)/2,-.012),(2.0,y0+2.4,.024)),((0,(y1+9)/2,-.012),(2.0,9-y1,.024)),(((-1.+x0)/2,(y0+y1)/2,-.012),(1.+x0,y1-y0,.024)),(((1.+x1)/2,(y0+y1)/2,-.012),(1.-x1,y1-y0,.024))): box(l,s,fl,.002)
    for l,s in(((x0,(y0+y1)/2,-.17),(.02,y1-y0,.36)),((x1,(y0+y1)/2,-.17),(.02,y1-y0,.36)),((0,y0,-.17),(x1-x0,.02,.36)),((0,y1,-.17),(x1-x0,.02,.36))): box(l,s,gr,.003)
    for l,s in(((x0-.02,(y0+y1)/2,.012),(.045,y1-y0+.08,.022)),((x1+.02,(y0+y1)/2,.012),(.045,y1-y0+.08,.022)),((0,y0-.02,.012),(x1-x0,.045,.022)),((0,y1+.02,.012),(x1-x0,.045,.022))): box(l,s,al,.005)
    a=[(x,y) for y in np.arange(y0,y1,.09) for x in(x0-.03,x1+.03)]+[(x,y) for x in np.arange(x0,x1,.09) for y in(y0-.03,y1+.03)]; V,F=ell(8,4); many('riv2',V,F,np.array([(x,y,.024) for x,y in a]),rotz(np.zeros(len(a))),np.tile([.007,.007,.004],(len(a),1)),al)
    # hatch door folded back against the left wall
    box((-.98,1.65,.50),(.03,1.36,.80),gr,.006,(0,.16,0)); [box((-.955,1.05+i*.4,.50),(.025,.04,.74),al,.003,(0,.16,0)) for i in range(4)]
    # chute: sheet trough from the right wall into the hole
    p,q=Vector((1.02,1.75,.92)),Vector((.16,1.60,-.22)); d=(q-p); T=d.normalized(); W=Vector((-T.y,T.x,0)).normalized(); U=T.cross(W).normalized(); U=U if U.z>0 else -U; hw=.17; sec=[(-hw,.10),(-hw,.02),(-hw+.02,0),(hw-.02,0),(hw,.02),(hw,.10)]; V=[p+d*t+W*a+U*b for t in np.linspace(0,1,14) for a,b in sec]; n=6; F=[(j*n+m,j*n+m+1,(j+1)*n+m+1,(j+1)*n+m) for j in range(13) for m in range(5)]; o=npm('chute',[tuple(v) for v in V],F,al,None,False); o.modifiers.new('s','SOLIDIFY').thickness=.004
    for s in(-hw,hw): rod(p+W*s+U*.10,q+W*s+U*.10,.008,al)
    rod((.62,1.52,0),p+d*.45+W*-hw,.012,gr); rod((.62,1.86,0),p+d*.45+W*hw,.012,gr)
    B=np.array([tuple(W),tuple(-T),tuple(U)]).T; n=46; k=rng.random(n); Q=np.array([p+d*(.06+.86*t)+W*random.uniform(-.12,.12)+U*(CH+.006+random.uniform(0,.018)) for t in k]); cakes(Q,cm,'sliding',40,24,R=np.tile(B,(n,1,1))@rotz(rng.random(n)*6)@rotx(rng.normal(0,.18,n)))
    h=hero_cake(cm,1,True,420,240,'marked_cake'); t=.56; h.matrix_world=Matrix.Translation(p+d*t+U*(CH*3.2))@Matrix(B.tolist()).to_4x4()@Matrix.Rotation(.2,4,'X')
    if falling: n=34; z=-.35-rng.random(n)**1.5*7; cakes(np.stack([rng.normal(.05,.10,n)-z*.012,1.62+rng.normal(0,.09,n)-z*.10,z],-1),cm,'falling',40,24,R=rotr(n))
    # crates: stacked right and left, one open at the head of the chute
    A=[crate(wd) for _ in range(3)]; O=crate(wd,cm,full=True,lid=False); rs=flake('stencilred',(.50,.004,.007),.66,30)
    def put(o,l,a,mk=False):
        cp(o,l,(0,0,a))
        if mk: M=Matrix.Translation(l)@Matrix.Rotation(a,4,'Z'); [setattr(box((0,0,0),s,rs,0),'matrix_world',M@Matrix.Translation(v)@Matrix.Rotation(r,4,'Y')) for v,s,r in(((0,-.1785,.115),(.016,.001,.13),0),((-.030,-.1785,.155),(.016,.001,.085),.65),((.030,-.1785,.155),(.016,.001,.085),-.65))]
    put(O,(1.0-.12,2.12,.62),1.35); box((.86,2.12,.31),(.40,.52,.62),gr,.01)
    for x,y,z,a,m in((.70,.52,0,.12,0),(.72,.50,.275,-.05,0),(-.72,.42,0,-.1,0),(-.70,.44,.275,.10,1),(.66,2.95,0,.05,0),(.68,2.95,.275,-.08,0),(-.64,3.1,0,.10,0),(-.66,3.12,.275,-.04,0),(-.2,3.35,0,.03,0),(.25,3.42,0,-.06,0),(-.17,3.36,.275,.09,0),(.27,3.40,.275,.0,0),(-.65,3.12,.55,.1,0),(.0,3.36,.55,-.05,1),(.66,3.0,.55,.12,0)): put(random.choice(A),(x,y,z),a,m)
    # static line, cable looms, webbing
    for k in range(3): tube([(-.78+.03*k,y,1.78+.03*k-.02*math.sin(y*3)) for y in np.linspace(-2,9,12)],[.009]*12,black,8,4)
    rod((.35,-2,1.95),(.35,9,1.95),.006,al)
    # night country far below: real fields, hedges, trees and a river, moonlit
    country(-1050,5600); tpl(*A,O)
    npm('bulkhead',[(R*math.sin(t),4.6,C[1]+R*math.cos(t)) for t in np.linspace(0,6.2832,48,False)],[tuple(range(48))],gr,None,False); box((-.02,4.56,.82),(.66,.05,1.42),gr,.03); [box((x,4.55,.92),(.05,.07,1.9),gr,.004) for x in(-.62,.62)]; rod((.22,4.5,.80),(.22,4.44,.80),.018,al); rod((.22,4.45,.80),(.10,4.45,.80),.012,al)
    sun((-.5,.7,.42),5.5,(.60,.74,1),.6); spot((-.36,1.0,-.30),(.1,1.9,-3),60,95,(.75,.85,1),.9,.05); spot((-.2,-1.9,1.75),(.1,1.6,.3),60,75,(1,.86,.68),1,.2); world((.010,.015,.026),1.); lm=worn_('lampm',(.05,.05,.05),r=.4)
    lathe([(.02,.05),(.05,.03),(.075,-.02)],lm,(.10,1.15,1.93)); ball((.10,1.15,1.915),.026,mat('bul',(1,.80,.55),.3,e=20)); spot((.10,1.15,1.88),(.18,1.70,0),200,120,(1,.80,.56),.8,.03); point((-.78,4.1,1.35),3.5,(.50,.66,1),.12); box((0,3.3,.92),(2.2,11.2,2.1),volm('cabin',.035),0); S.cycles.volume_bounces=0
# ================= 5 pasture =================
def past_h(x,y): return .26*(fbm(np.asarray(x)*.22,np.asarray(y)*.22,0,3,4)-.5)+.05*(fbm(np.asarray(x)*1.9,np.asarray(y)*1.9,0,3,7)-.5)+.004*np.maximum(0,np.asarray(y,float)-6)**1.25
def pasture(low=True,cam=None):
    """Night meadow, ground = past_h(x,y). Cakes lie round (0,0)..(0,2.2); the marked one at (.02,.0). Rail fence y 9, farm at y 30.
    STAND COWS: heads down at (.55,1.7) for the low view, bodies at (1.1,3.4), (-1.6,5.2), (.6,7.2); 1.4 m at the shoulder. """
    cam=cam or ((0,-.62) if low else (.0,-3.6)); hor=(.050,.066,.092); sky(hor,(.010,.014,.026),(.25,1,.16),(.42,.50,.62),.65,12,1.2,.85,2.0); hz=lambda M,d=60:haze(M,hor,d,.9)
    so=hz(soil('mud',(.034,.026,.015),(.055,.044,.022),2.4)); grid(-9,9,-5,16,300,380,past_h,so,'field'); grid(-60,60,16,90,120,80,past_h,so,'field2'); gm=hz(grassm('meadow',(.040,.075,.020),(.11,.12,.042),(.19,.19,.085)))
    P=[(.02,.0)]+[(-.15,.17),(.16,.22),(-.06,.44),(.23,.52),(-.25,.60),(.05,.80),(.33,.95),(-.33,1.05),(-.02,1.25),(.25,1.5),(-.22,1.7),(.5,1.35),(-.55,1.5)]+[(random.gauss(0,.9),random.uniform(1.8,6)) for _ in range(46)]
    A=np.array(P); near=lambda x,y,r:np.min(np.hypot(np.asarray(x)[...,None]-A[:14,0],(np.asarray(y)[...,None]-A[:14,1])*(.75)),-1)>r
    if low: lawn(150000,cam,26,.55,past_h,lambda x,y:near(x,y,.031)&((y>.05)|(np.abs(x-.02)>.052+.06*rng.random(x.shape))),.085,.0030,gm,rmin=.10,clump=1.2,lean=.5)
    else: lawn(300000,cam,30,.55,past_h,lambda x,y:near(x,y,.034),.10,.0036,gm,rmin=.8,clump=1.1,lean=.5)
    cm=cakem('cakewet'); h=hero_cake(cm,1,True,900,520,'marked_cake'); h.location=(.02,.0,float(past_h(.02,0))+.0120); h.rotation_euler=(.36,.07,.10); Q=np.array([(x,y,float(past_h(x,y))+.013+.006*random.random()) for x,y in P[1:]]); cakes(Q[:13],cm,'cakes',180,100,.16); cakes(Q[13:],cm,'cakes_far',40,24,.16)
    n=260; k=rng.integers(0,8,n); X=A[k]+rng.normal(0,.035,(n,2)); crumbs(np.stack([X[:,0],X[:,1],past_h(X[:,0],X[:,1])+.004],-1),cm,.0008,.003)
    if low:
        dw=bpy.data.materials.new('dew'); dw.use_nodes=True; b=dw.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.02; b.inputs['Transmission Weight'].default_value=1; b.inputs['IOR'].default_value=1.33; V,F=ell(12,8); n=520; x,y=rng.uniform(-.25,.25,n),rng.uniform(-.25,.9,n); many('dew',V,F,np.stack([x,y,past_h(x,y)+rng.uniform(.015,.075,n)],-1),rotz(0*x),rng.uniform(.0006,.0018,n),dw)
        if 0: fl=mat('clover',(.36,.33,.31),.8); V,F=ell(8,6); [many('clover',V*np.array([.35,.35,1]),F,np.tile((x,y,float(past_h(x,y))+.085),(40,1))+rng.normal(0,.005,(40,3)),rotr(40),np.full(40,.006),fl) or rod((x,y,float(past_h(x,y))),(x,y,float(past_h(x,y))+.082),.0011,gm) for x,y in((-.12,.02),(.17,.10),(-.30,.40),(.36,.62),(-.42,.9))]
    # rail fence, gate, farm with one lit window, bare trees
    fw=hz(wood_('fencew',(.13,.105,.08),'pos',2)); f=lambda x,y:float(past_h(x,y))
    for i in range(13): x=-9+i*1.5; box((x,9,f(x,9)+.5),(.11,.10,1.25),fw,.01,(random.uniform(-.05,.05),random.uniform(-.05,.05),0)); [box((x+.75,8.93,f(x+.75,9)+z),(1.56,.035,.10),fw,.005,(0,random.uniform(-.025,.025),0)) for z in(.42,.78,1.05)]
    pl=hz(worn_('plaster',(.30,.28,.24),(.06,.05,.04),(.10,.08,.06),.9,.9,edge=0,chips=.60),90); tb=hz(wood_('beam',(.045,.032,.022),'pos',2),90); rf=hz(worn_('tiles',(.10,.045,.032),(.02,.015,.012),(.05,.03,.02),.95,2,edge=0),90); gx,gy=(-2.6,30); g=f(gx,gy)-.2
    box((gx,gy,g+2.2),(9,7,4.4),pl,0); V=[(gx-4.9,gy-4.1,g+4.2),(gx+4.9,gy-4.1,g+4.2),(gx+4.9,gy,g+8.8),(gx-4.9,gy,g+8.8),(gx+4.9,gy+4.1,g+4.2),(gx-4.9,gy+4.1,g+4.2)]; o=npm('roof',V,[(0,1,2,3),(3,2,4,5)],rf,None,False); o.modifiers.new('s','SOLIDIFY').thickness=.25
    for i in range(7): box((gx-4.4+i*1.467,gy-3.53,g+2.2),(.20,.10,4.4),tb,0)
    for z in(.15,2.3,4.3): box((gx,gy-3.54,g+z),(9,.10,.20),tb,0)
    for x,r in((-3.67,.55),(3.67,-.55)): [box((gx+x,gy-3.55,g+z),(.16,.08,2.3),tb,0,(0,r,0)) for z in(1.25,3.3)]
    lit=mat('window',(1,.62,.28),.5,e=2.6); dk=mat('darkwin',(.02,.025,.035),.1)
    for x,z,m in((-2.2,1.3,dk),(.73,1.3,lit),(2.2,1.3,dk),(-.73,3.4,dk),(2.2,3.4,dk),(-2.2,3.4,dk)): box((gx+x,gy-3.52,g+z),(.85,.09,1.05),m,0); box((gx+x,gy-3.6,g+z),(.05,.05,1.05),tb,0); box((gx+x,gy-3.6,g+z+.1),(.85,.05,.05),tb,0)
    box((gx+6.6,gy+2,g+1.7),(4.2,8,3.4),tb,0); o=npm('roof2',[(gx+4.3,gy-2.4,g+3.3),(gx+8.9,gy-2.4,g+3.3),(gx+8.9,gy+2,g+6),(gx+4.3,gy+2,g+6)],[(0,1,2,3)],rf,None,False); box((gx-3,gy,g+9),(.8,.8,1.8),brickm(),.02); bk=hz(wood_('bark',(.05,.042,.034),'pos',2),80)
    def tree(x,y,h,seed):
        r=random.Random(seed)
        def br(p,d,l,rad,k):
            P=[p]
            for i in range(4): d=(d+Vector((r.gauss(0,.17),r.gauss(0,.17),r.gauss(.03,.09)))).normalized(); P.append(P[-1]+d*l/4)
            tube(P,[rad*(1-.12*i) for i in range(5)],bk,8 if k>1 else 5,2,'br')
            if k: [br(P[r.choice((2,3,4))],(d+Vector((r.gauss(0,.62),r.gauss(0,.62),r.gauss(.1,.35)))).normalized(),l*r.uniform(.58,.8),rad*.50,k-1) for _ in range(3 if k>2 else 4)]
        br(Vector((x,y,f(x,y)-.2)),Vector((0,0,1)),h,.24,4)
    tree(4.3,17.5,2.9,3); tree(-7.2,24,3.2,8); hb=hz(soil('hedge',(.020,.028,.012),(.034,.042,.018),2),70); [rock((x,36+random.uniform(0,7),g+.6),(random.uniform(2.2,3.6),2.2,random.uniform(1.6,3.4)),hb,200+x,60) for x in range(-34,38,3)]
    sun((-1,-.28,.42),2.3,(.58,.72,1),2)
    if low: spot((-.55,.75,.62),(.02,.05,.0),30,60,(1,.88,.70),.8,.03); spot((.30,-.75,.45),(.02,.0,.02),7,30,(.78,.86,1),1,.08)
    else: spot((-3.4,-1.2,2.7),(.1,.7,0),800,44,(1,.88,.70),.9,.10)
# ================= 7 furnace =================
def furnace():
    """Brick furnace face at y 1.6, arched mouth 1.0 wide x 1.05 high, sill z .55. STAND: stoker at (-.95,.25) or (1.0,.35) facing the fire, for a wide lens; (-.60,.55) for the main view; floor clear x -1.5..1.5, y -.8..+.9 except the barrow at (.55,-.35)."""
    br=brickm('fbrick',(.085,.034,.022),(.27,.115,.066),.62,(0,1.6,2.15,.75,1.15)); mo=soil('mortar',(.060,.054,.047),(.03,.026,.022),8); ir=worn_('castiron',(.030,.030,.031),(.03,.015,.008),(.11,.045,.018),.52,8,met=.5,edge=.006,chips=.60); hw,sz,sp=.50,.55,1.10
    ins=lambda x,z,g=0:abs(x)<hw+g and z>sz-g and (z<sp or math.hypot(x,z-sp)<hw+g); Y0=1.6; bricks('front',-3.2,3.2,0,4.4,Y0,br,lambda x,z:ins(x,z,.165) and not(z<sz-.02) or (z>sp and math.hypot(x,z-sp)<hw+.235))
    # mortar plate with the mouth cut out
    a=np.linspace(0,np.pi,40); inn=[(hw+.02,sz)]+[((hw+.02)*math.cos(t),sp+(hw+.02)*math.sin(t)) for t in a]+[(-hw-.02,sz)]; bm=bmesh.new(); iv=[bm.verts.new((x,Y0+.012,z)) for x,z in inn]; ov=[bm.verts.new((x*9,Y0+.012,(z-sz)*9 if z>sz else -.2)) for x,z in inn]; [bm.faces.new((iv[i],iv[i+1],ov[i+1],ov[i])) for i in range(len(iv)-1)]; bm.faces.new((iv[0],ov[0],ov[-1],iv[-1])); M_(bm,mo,'mortar',0,False)
    V,F=CUBE; n=19; t=(np.arange(n)+.5)/n*np.pi; R=np.stack([np.stack([np.sin(t),0*t,np.cos(t)],-1),np.tile([0,1.,0],(n,1)),np.stack([-np.cos(t),0*t,np.sin(t)],-1)],-1).transpose(0,2,1)*1.; o=many('arch',V,F,np.stack([(hw+.125)*np.cos(t),0*t+Y0+.045,sp+(hw+.125)*np.sin(t)],-1),R,np.tile([.083,.13,.215],(n,1)),br,None,False); o.modifiers.new('b','BEVEL').width=.004
    [box((s*(hw+.115),Y0+.045,sz+.0375+i*.075),(.20,.13,.066),br,.004,(0,0,random.gauss(0,.01))) for s in(-1,1) for i in range(8)]
    # iron mouth ring, sill, doors folded open, bolts, strap hinges
    ring=[(hw+.005,sz)]+[((hw+.005)*math.cos(t),sp+(hw+.005)*math.sin(t)) for t in a]+[(-hw-.005,sz)]; bm=bmesh.new(); L0=[[bm.verts.new((x*(1+k*.0),y,z)) for x,z in[(p[0]*(1+g),sz+(p[1]-sz)*(1+g*.8)) for p in ring]] for y,g,k in((Y0+.5,0,0),(Y0-.045,0,0),(Y0-.045,.10,0),(Y0,.10,0))]; [bm.faces.new((L0[r][i],L0[r][i+1],L0[r+1][i+1],L0[r+1][i])) for r in range(3) for i in range(len(ring)-1)]; M_(bm,ir,'mouth',.012,False); box((0,Y0-.05,sz-.03),(1.32,.26,.06),ir,.008)
    for s in(-1,1):
        P=[(0,sz+.01),(hw-.01,sz+.01)]+[((hw-.01)*math.cos(t),sp+(hw-.01)*math.sin(t)) for t in np.linspace(0,np.pi/2,16)]; bm=bmesh.new(); bm.faces.new([bm.verts.new((s*(x-hw),0,z)) for x,z in P]); d=M_(bm,ir,'door',.035,False); ps=[d]+[box((s*(-hw/2),-.028,z),(hw*.95,.018,.055),ir,.004) for z in(.72,1.08)]+[ball((s*(-hw*k),-.040,z),.012,ir,(1,.6,1)) for k in(.12,.4,.68,.9) for z in(.72,1.08)]+[tube([(s*(-hw+.05),-.03,.82),(s*(-hw+.05),-.075,.85),(s*(-hw+.05),-.075,.97),(s*(-hw+.05),-.03,1.0)],[.011]*4,ir,10,5)]; o=join(ps,'door'); o.location=(s*(hw+.055),Y0-.06,0); o.rotation_euler=(0,0,s*(1.95 if s>0 else 1.80)); o['hinge']='rotate z to 0 to shut'
    a_=[(s*(hw+.03)*1.06,Y0-.052,z) for s in(-1,1) for z in(.65,.85,1.05)]+[((hw*1.06)*math.cos(t),Y0-.052,sp+(hw*1.06)*math.sin(t)) for t in np.linspace(.15,3.0,9)]; [ball(q,.013,ir,(1,.55,1)) for q in a_]
    # chamber
    ch=brickm('chamber',(.10,.05,.03),(.20,.10,.06),.7); [box(l,s,ch,0) for l,s in(((0,Y0+1.75,1.1),(1.5,.1,1.6)),((-.72,Y0+.95,1.1),(.1,1.6,1.6)),((.72,Y0+.95,1.1),(.1,1.6,1.6)),((0,Y0+.95,1.85),(1.5,1.6,.1)),((0,Y0+.95,sz-.05),(1.5,1.7,.1)))]
    hp=lambda x,y:sz+.02+.42*np.exp(-(np.asarray(x)/.40)**2-((np.asarray(y)-(Y0+.75))/.48)**2); em=cakem('burning',ember=.55); cakes(heap(0,Y0+.70,.56,.62,sz-.01,.44),em,'burning',44,26,.42); ball((0,Y0+.72,sz-.03),1,em,(.42,.46,.40))
    cm=cakem(); cakes(np.array([(x+random.gauss(0,.008),Y0-.09+random.uniform(-.045,.045),sz+CH+.001) for x in(-.40,-.31,-.17,-.10,.06,.13,.22,.36,.43)]),cm,'sill',60,36,.08)
    # flames: glowing gas, thin at the edges
    M=bpy.data.materials.new('fire'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); L=q.links; o=q.nodes.new('ShaderNodeOutputMaterial'); e=q.nodes.new('ShaderNodeEmission'); P=co(M); f=noi(M,P,3.4,5,.62,(1.5,1.5,.62),1.6); z=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,z.inputs[0]); g=N_(M,'ShaderNodeMapRange'); L.new(z.outputs[2],g.inputs[0]); [setattr(g.inputs[i],'default_value',v) for i,v in((1,sz+.15),(2,1.75),(3,.12),(4,-.16))]; s=N_(M,'ShaderNodeMath',operation='ADD'); L.new(f,s.inputs[0]); L.new(g.outputs[0],s.inputs[1]); k=N_(M,'ShaderNodeValToRGB'); r=k.color_ramp; r.elements[0].position=.50; r.elements[0].color=(0,0,0,1); r.elements[1].position=.74; r.elements[1].color=(1,.46,.07,1); x=r.elements.new(.60); x.color=(1,.105,.004,1); L.new(s.outputs[0],k.inputs[0]); L.new(k.outputs[0],e.inputs[0]); L.new(thr(M,s.outputs[0],.50,.72,1),(m:=N_(M,'ShaderNodeMath',operation='MULTIPLY')).inputs[0]); m.inputs[1].default_value=2.3; L.new(m.outputs[0],e.inputs[1]); L.new(e.outputs[0],o.inputs['Volume']); box((0,Y0+.80,1.18),(1.30,1.45,1.22),M,0)
    point((0,Y0+.55,1.25),7,(1,.42,.10),.22); point((0,Y0+.10,1.0),26,(1,.42,.11),.20)
    # room
    fl=worn_('ffloor',(.060,.054,.049),(.02,.016,.013),(.020,.017,.015),.36,1.5,edge=0,chips=.60,streak=0,b=.4,bd=.006); box((0,-1,-.05),(7,7,.1),fl,0); box((-3.2,-1,2.2),(.1,7,4.4),br,0); box((3.2,-1,2.2),(.1,7,4.4),br,0)
    rod((-1.55,Y0-.20,0),(-1.55,Y0-.20,4.4),.09,ir); [rod((-1.55,Y0-.20,z),(-1.55,Y0-.20,z+.05),.13,ir) for z in(.6,2.1,3.6)]; bpy.ops.mesh.primitive_cylinder_add(radius=.11,depth=.05,location=(1.15,Y0-.03,1.75),rotation=(1.5708,0,0)); fin(bpy.context.object,ir); bpy.ops.mesh.primitive_cylinder_add(radius=.092,depth=.054,location=(1.15,Y0-.032,1.75),rotation=(1.5708,0,0)); fin(bpy.context.object,mat('dial',(.42,.39,.32),.5)); box((1.17,Y0-.062,1.775),(.006,.002,.10),black,0,(0,.7,0)); [box((0,Y0-.012,z),(6.4,.03,.10),ir,.004) for z in(2.35,3.3)]
    # barrow heaped with cakes close to the lens, shovel, spilled cakes, ash
    wd=wood_('barrow',(.15,.10,.06),'obj',1); bx,by=.42,-.55; ps=[box((0,0,.33),(.66,.88,.03),wd,.004)]+[box((s*.345,0,.45),(.028,.90,.27),wd,.004,(0,s*.13,0)) for s in(-1,1)]+[box((0,s*.45,.44),(.70,.028,.24),wd,.004) for s in(-1,1)]+[rod((s*.24,-1.0,.40),(s*.24,.62,.27),.022,wd) for s in(-1,1)]+[rod((s*.26,-.35,.0),(s*.26,-.35,.32),.02,wd) for s in(-1,1)]; o=join(ps,'barrow'); o.location=(bx,by,0); o.rotation_euler=(0,0,.16); bpy.ops.mesh.primitive_torus_add(major_radius=.17,minor_radius=.028,location=(bx-.11,by+.66,.198),rotation=(0,1.5708,.16)); fin(bpy.context.object,ir,True)
    cakes(heap(bx,by,.37,.47,.42,.22,.16),cm,'heap',50,28,.30); box((bx,by,.42),(.60,.80,.03),black,0,(0,0,.16)); h=hero_cake(cm,1,True,420,240,'marked_cake'); h.location=(bx-.05,by-.13,.655); h.rotation_euler=(.42,-.10,.1)
    n=70; x,y=rng.normal(-.05,.55,n),rng.uniform(-.2,1.3,n); s=~((np.abs(x-bx)<.45)&(y<.1)); cakes(np.stack([x,y,0*x+CH+.001],-1)[s],cm,'floor',44,26,.06); crumbs(np.stack([rng.normal(0,.7,2200),rng.uniform(-.6,1.5,2200),np.full(2200,.002)],-1),mat('ash',(.10,.09,.08),.95),.001,.006)
    sh=worn_('shovel',(.10,.10,.10),r=.4,met=.8,edge=.004,chips=.58); rod((-.98,Y0-.10,1.32),(-.86,Y0-.42,.32),.017,wd); o=grid(-.13,.13,-.17,.17,14,16,lambda x,y:.03*(x/.13)**2+.03*(y/.17)**4,sh,'blade'); o.modifiers.new('s','SOLIDIFY').thickness=.004; o.location=(-.845,Y0-.47,.17); o.rotation_euler=(1.27,0,-.35)
    world((.010,.014,.024),.35); spot((2.6,-2.6,3.6),(.2,1.0,1.0),700,56,(.50,.66,1),1,.35); spot((-2.6,-1.4,3.4),(.4,-.5,.5),260,40,(1,.86,.68),1,.3); box((0,-.7,2.2),(6.3,4.55,4.3),volm('smoke',.030,(1.1,(1,1,.6),.30,.75)),0); S.cycles.volume_bounces=0
    n=70; V,F=ell(6,4); many('sparks',V,F,np.stack([rng.normal(0,.35,n),Y0-rng.random(n)*1.3,.8+rng.random(n)*1.9],-1),rotr(n),np.stack([rng.uniform(.0007,.0014,n)]*2+[rng.uniform(.002,.007,n)],-1),mat('spark',(1,.22,.03),.5,e=30))
# ================= cameras: name -> (set, camera args for shoot) =================
VIEWS={
 'bakery':(bakery,((.19,-.84,1.25),(-.02,2.1,.60),27,.72,6.5)),
 'bakery_wide':(bakery,((1.62,-1.75,1.62),(.20,5,.98),25,3.4,5.6)),
 'cake':(cake_macro,((.030,-.175,.135),(.0,.012,.006),60,.215,9)),
 'cake_crack':(lambda:cake_macro(crack=True),((.02,-.20,.125),(.0,.006,.002),52,.232,8)),
 'cake_low':(cake_macro,((.055,-.165,.052),(-.008,.02,.012),62,.175,8)),
 'island':(island,((0,-4.,None),(.15,8,1.55),32,6.5,5.6)),
 'island_sheep':(island,((-1.10,2.65,None),(-.13,5.0,1.93),38,2.0,5.6)),
 'island_gone':(lambda:island('gone'),((-.15,2.75,None),(.42,8,1.05),30,2.4,5.6)),
 'island_far':(lambda:island(True,far=True),((6,-62,34),(1.2,10,1.5),44,None,8)),
 'aircraft':(aircraft,((-.30,-.62,1.74),(.08,1.95,-.10),25,2.3,5.6)),
 'aircraft_hatch':(aircraft,((-.30,.62,1.35),(.10,1.75,-.45),28,1.4,4)),
 'pasture':(pasture,((.0,-.40,.135),(.0,1.0,.030),30,.42,5.6)),
 'pasture_wide':(lambda:pasture(False),((.0,-3.6,1.45),(-.1,9,1.05),32,4,4)),
 'island_old':(island_old,((0,-4.,None),(.35,8,1.6),32,3.0,5.6)),
 'furnace':(furnace,((-.10,-2.35,1.36),(.03,1.6,1.02),30,2.6,4)),
 'furnace_mouth':(furnace,((-.35,-.05,1.12),(.05,1.9,.92),30,1.7,4)),
}
STANDS={'bakery':[(1.0,3.0,0,1),(-1.0,4.6,0,1)],'bakery_wide':[(.98,3.0,0,1),(1.30,6.5,0,1),(-1.0,4.6,0,1)],'island':[(.75,2.6,None,1),(0,15,None,1)],'island_old':[(.45,1.4,None,1)],'aircraft':[(-.70,1.5,0,1),(0,2.80,0,.62)],'furnace':[(-.60,.55,0,1)],'pasture_wide':[(1.1,3.4,None,1)]}
def standin(x,y,z,k):
    "grey 1.75 m dummy, only for checking size and space (scene name + _man)"
    g=mat('dummy',(.3,.3,.32),.8); z=float(isle_h(x,y) if os.environ['SC'].startswith('isl') else past_h(x,y)) if z is None else z; [ball((x+a,y,z+h*k),1,g,(rx,ry,rz*k)) for a,h,rx,ry,rz in((0,1.62,.085,.10,.125),(0,1.20,.21,.13,.33),(0,.88,.17,.13,.16),(-.09,.45,.08,.09,.46),(.09,.45,.08,.09,.46),(-.25,1.08,.05,.06,.34),(.25,1.08,.05,.06,.34))]
def view(name):
    man=name.endswith('_man'); name=name[:-4] if man else name; f,c=VIEWS[name]; f(); [standin(*q) for q in STANDS.get(name,[]) if man]; l=c[0]
    if l[2] is None: l=(l[0],l[1],float(isle_h(l[0],l[1]))+(2.15 if name!='island_sheep' else .80))
    shoot('v01_'+name+('_man' if man else ''),l,c[1],c[2],c[3],c[4],6)
if __name__=='__main__': view(os.environ.get('SC','bakery'))
