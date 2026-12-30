import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','slides')]
from worn import *
# Empty sets, video 12 (bats) and shared helpers for 14. Metres, z up, cameras look toward +y. The bat is modelled in cm and placed at .01.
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
# ================= bat =================
def flat(d): return {k:v for k,v in d.items()}
def ellsd(P,c,r):
    q=(P-np.array(c,float)); r=np.array(r,float); a=np.sqrt(((q/r)**2).sum(-1))+1e-9; b=np.sqrt(((q/r**2)**2).sum(-1))+1e-9; return a*(a-1)/b
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def star(sd,c,D,tmax,n=70):
    "surface of an implicit shape seen from its middle, along directions D"
    c=np.array(c,float); lo=np.zeros(D.shape[:-1]); hi=np.full(D.shape[:-1],tmax); done=np.zeros(D.shape[:-1],bool); pv=0*lo
    for t in np.linspace(.02,1,n)*tmax:
        f=sd(c+D*t)>0; w=f&~done; hi=np.where(w,t,hi); lo=np.where(w,pv,lo); done|=f; pv=np.full_like(lo,t)
    for _ in range(14): m=(lo+hi)/2; f=sd(c+D*m[...,None])>0; hi=np.where(f,m,hi); lo=np.where(f,lo,m)
    return c+D*hi[...,None]
def wrapF(nv,nu): i=np.arange(nu*nv).reshape(nv,nu); j=np.roll(i,-1,1); return np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4)
def gridF(nv,nu): i=np.arange(nu*nv).reshape(nv,nu); return np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
def vnorm(V,F):
    a=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]); N=np.zeros_like(V); [np.add.at(N,F[:,k],a) for k in range(4)]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def pick(V,F,n,w=None,seed=0):
    "n random spots on a quad mesh, weighted per vertex: corner ids and weights"
    g=np.random.default_rng(seed); a=np.linalg.norm(np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]),axis=1)
    if w is not None: a=a*w[F].mean(1)
    f=np.searchsorted(np.cumsum(a)/a.sum(),g.random(n)).clip(0,len(F)-1); u,v=g.random(n),g.random(n); return F[f],np.stack([(1-u)*(1-v),u*(1-v),u*v,(1-u)*v],-1)
def at_(A,pk): return np.einsum('nk...,nk->n...',A[pk[0]],pk[1])
def strands(R,N,C,Ln,NP=6,lift=.4,clump=.45,cell=.22,seed=1,wig=.10):
    "fur: roots, normals, comb directions, lengths -> points"
    g=np.random.default_rng(seed); n=len(R); C=C-N*(C*N).sum(-1,keepdims=True); C/=np.linalg.norm(C,axis=1,keepdims=True)+1e-9; lf=lift*(.75+.5*g.random(n))[:,None]; C=C+g.normal(0,.16,(n,3)); s=np.linspace(0,1,NP)[None,:,None]
    P=R[:,None]+Ln[:,None,None]*(N[:,None]*lf[:,None]*(1.5*s-.62*s**2)+C[:,None]*(.30*s+.70*s**1.7)*np.sqrt(np.maximum(.1,1-(lf[:,None]*.8)**2)))
    q=np.floor((R+(np.stack([vn(R[:,0]*2.3,R[:,1]*2.3,R[:,2]*2.3,k) for k in(1,2,3)],-1)-.5)*cell*1.6)/cell).astype(int); _,i=np.unique(q,axis=0,return_inverse=True); i=i.ravel(); k=np.bincount(i); T=np.stack([np.bincount(i,P[:,-1,a])/k for a in range(3)],-1)[i]; amt=(clump*(.4+.6*g.random(n)))[:,None,None]
    P=P+(T-P[:,-1])[:,None]*s**1.8*amt; f=g.normal(0,1,(n,1,3)); return P+f*np.sin(s*5+g.random(n)[:,None,None]*6)*s*wig*Ln[:,None,None]
def curves(P,r0,r1,m,name='fur'):
    n,k=P.shape[:2]; h=bpy.data.hair_curves.new(name); h.add_curves([k]*n); h.attributes['position'].data.foreach_set('vector',P.astype(np.float32).ravel()); a=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT'); a.data.foreach_set('value',np.tile(np.linspace(r0,r1,k),n).astype(np.float32)); h.materials.append(m); o=bpy.data.objects.new(name,h); S.collection.objects.link(o); return o
def furm(name,a=(.022,.012,.008),b=(.165,.096,.056),rough=.34):
    M=bpy.data.materials.new(name); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); h=q.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization='COLOR'; i=q.nodes.new('ShaderNodeHairInfo'); c=mix(M,thr(M,i.outputs['Intercept'],.10,.95),a,b); c=mix(M,thr(M,i.outputs['Random'],.1,.9,.55),c,tuple(x*.38 for x in b)); c=mix(M,thr(M,noi(M,co(M,'obj'),.9,4),.42,.62,.5),c,(.20,.128,.08))
    [q.links.new(c,x) for x in h.inputs if x.name=='Color']; [setattr(x,'default_value',{'Roughness':rough,'Radial Roughness':.45,'Random Color':.15,'Random Roughness':.2}[x.name]) for x in h.inputs if x.name in('Roughness','Radial Roughness','Random Color','Random Roughness')]; q.links.new(h.outputs[0],o.inputs[0]); return M
def batskin(name='batskin',c=(.075,.042,.032),warm=(.42,.11,.055),tr=.30,sc=1.,r=.42):
    "thin living skin: crinkles, veins, light through it"
    M,L,q=base(name,c,r,Specular_IOR_Level=.55,Sheen_Weight=.12); P=co(M,'obj'); a=noi(M,P,1.1*sc,9,.65); f=noi(M,P,9*sc,6,.65); w=mix(M,.38,P,N_(M,'ShaderNodeTexNoise',Scale=1.3*sc,Detail=6).outputs['Color']); v=N_(M,'ShaderNodeTexVoronoi',Scale=1.5*sc); v.feature='DISTANCE_TO_EDGE'; L.new(w,v.inputs['Vector']); v2=N_(M,'ShaderNodeTexVoronoi',Scale=5.2*sc); v2.feature='DISTANCE_TO_EDGE'; L.new(w,v2.inputs['Vector'])
    k=ma(M,'MULTIPLY',thr(M,v.outputs['Distance'],.0,.030,0,.75),thr(M,noi(M,P,.8*sc,4),.40,.62)); k2=thr(M,v2.outputs['Distance'],.01,.09,0,.40); col=mix(M,a,tuple(x*.5 for x in c),tuple(x*1.7 for x in c)); col=mix(M,thr(M,f,.52,.68,.5),col,(.16,.105,.082)); col=mix(M,k,col,tuple(x*.35 for x in c)); L.new(col,q.inputs['Base Color']); L.new(thr(M,f,.35,.65,r*1.5,r*.6),q.inputs['Roughness'])
    cr=noi(M,P,3.2*sc,6,.6,(3.2,3.2,.45),.8); bump(M,q,[(f,.45,.00012),(k2,-.4 if 0 else .35,.0001),(cr,.55,.0005)]); t=N_(M,'ShaderNodeBsdfTranslucent'); L.new(mix(M,k,mix(M,a,tuple(x*.6 for x in warm),warm),(.16,.035,.022)),t.inputs[0]); x=N_(M,'ShaderNodeMixShader'); x.inputs[0].default_value=tr; L.new(q.outputs[0],x.inputs[1]); L.new(t.outputs[0],x.inputs[2]); L.new(x.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); return M
def bmats():
    if 'batfur' in bpy.data.materials: return {k:bpy.data.materials[k] for k in('batfur','facefur','batskin','earskin','face','clawm','eyem','bone','mouthm','toothm')}
    d={'batfur':furm('batfur'),'facefur':furm('facefur',(.020,.011,.008),(.125,.072,.044)),'batskin':batskin(),'earskin':batskin('earskin',(.085,.045,.035),(.60,.15,.08),.36,1.6),'bone':batskin('bone',(.105,.060,.046),(.4,.1,.05),.08,2.2)}
    M,L,q=base('face',(.10,.052,.040),.46,Subsurface_Weight=.25,Subsurface_Scale=.0008); q.inputs['Subsurface Radius'].default_value=(1,.35,.2); P=co(M,'obj'); a=noi(M,P,3,8); f=noi(M,P,22,5); pk=N_(M,'ShaderNodeAttribute',attribute_name='pink').outputs['Fac']; c=mix(M,a,(.045,.024,.019),(.13,.072,.056)); c=mix(M,pk,c,(.17,.055,.048)); mo=N_(M,'ShaderNodeAttribute',attribute_name='mouth').outputs['Fac']; c=mix(M,mo,c,(.20,.055,.048)); L.new(c,q.inputs['Base Color']); L.new(thr(M,f,.35,.65,.55,.30),q.inputs['Roughness']); bump(M,q,[(f,.6,.00015),(a,.3,.0004)]); d['face']=M
    d['clawm'],L,q=base('clawm',(.055,.032,.022),.28); d['eyem'],L,q=base('eyem',(.006,.003,.002),.04,Coat_Weight=1.,Coat_Roughness=.02); d['mouthm'],_,_=base('mouthm',(.26,.05,.045),.3,Subsurface_Weight=.3,Subsurface_Scale=.001); d['toothm'],_,_=base('toothm',(.75,.68,.52),.25); return d
HS=1.24; HC=np.array((0,-.42,4.08)); BC=np.array((0,0,.4))          # head and body middles, body upright, belly toward -y, cm
def headsd(y):
    hz=np.array((0,-.05,-.28)); an=y*.72; c,s=math.cos(an),math.sin(an)
    def jaw(P):                                             # swing the chin down around its hinge
        q=P-hz; Y=q[...,1]*c-(-q[...,2])*0; yy=q[...,1]*c+q[...,2]*s*1.0; zz=-q[...,1]*s+q[...,2]*c; return np.stack([q[...,0],yy,zz],-1)+hz
    def f(P):
        P=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1); e=lambda *a:ellsd(P,*a); d=e((0,.12,.10),(.95,1.0,.84)); d=smin(d,e((.48,-.32,-.22),(.44,.48,.42)),.25); d=smin(d,e((0,-.70,-.10),(.47,.62,.36)),.22); d=smin(d,e((.21,-.98,-.20),(.25,.34,.21)),.09); d=smin(d,e((.34,-.56,.33),(.22,.22,.11)),.14); d=smin(d,e((0,-1.30,.00),(.19,.12,.13)),.07); d=smin(d,e((.115,-1.38,.02),(.085,.09,.085)),.04)
        J=jaw(P); d=smin(d,ellsd(J,(0,-.56,-.50),(.36,.60,.17)),.06+.04*(y>0)); m=ellsd(jaw(P) if y<=0 else P-0,(0,-1.02,-.405),(.62,.62,.018)) if y<.02 else ellsd(np.stack([P[...,0],(P[...,1]-hz[1])*math.cos(an/2)+(P[...,2]-hz[2])*math.sin(an/2)+hz[1],-(P[...,1]-hz[1])*math.sin(an/2)+(P[...,2]-hz[2])*math.cos(an/2)+hz[2]],-1),(0,-1.0,-.40),(.33,.72,.02+.36*y)); d=smax(d,-m,.05)
        d=smax(d,-e((.47,-.86,.14),(.205,.19,.185)),.05); d=smax(d,-e((.135,-1.49,.03),(.040,.10,.045)),.03); return d
    return f
def headgeo(y=0,nv=190,nu=220):
    t=np.linspace(0,1,nv); th=np.pi*(.35*t+.65*t**1.7); u=np.arange(nu)/nu*6.28319; D=np.stack([np.outer(np.sin(th),np.cos(u)),-np.outer(np.cos(th),1+0*u),np.outer(np.sin(th),np.sin(u))],-1); V=star(headsd(y),(0,0,-.02),D,2.2); x,yy,z=np.abs(V[...,0]),V[...,1],V[...,2]
    lip=smooth(-.75,-1.0,yy)*smooth(-.02,-.14,z)*smooth(-.42,-.34,z); V=V+D*(lip*.022*np.sin(x*46+3*vn(x*4,yy*4,z*4)))[...,None]+D*((fbm(V[...,0]*5,yy*5,z*5,3,4)-.5)*.045)[...,None]
    eye=np.hypot(np.hypot(x-.46,yy+.80),(z-.13)); nose=np.hypot(np.hypot(x*.9,yy+1.36),z); inside=smooth(.0,.05,y*1.)*np.clip((np.linalg.norm(V,axis=-1)<.80)&(yy<-.35)&(z<-.2)&(x<.32),0,1)
    ln=.05+.10*smooth(-1.15,-.7,yy)+.36*smooth(-.75,-.1,yy); ln=ln*smooth(.17,.30,eye)*smooth(.17,.34,nose)*(1-inside); ln=np.where(z<-.3,np.minimum(ln,.07+.4*smooth(-.7,.2,yy)),ln); return V.reshape(-1,3),wrapF(nv,nu),{'pink':(smooth(.34,.12,nose)*.8+.25*smooth(.30,.17,eye)).ravel(),'mouth':inside.astype(float).ravel(),'len':ln.ravel()}
def bodysd(P):
    e=lambda *a:ellsd(np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1),*a); d=e((0,0,.2),(1.42,1.12,2.5)); d=smin(d,e((.35,-.22,1.35),(1.10,1.05,1.35)),.5); d=smin(d,e((0,.12,-1.7),(1.0,.9,1.55)),.5); return smin(d,e((0,-.12,2.85),(.98,.92,.95)),.5)
def bodygeo(nv=150,nu=170): th=np.linspace(0,np.pi,nv); u=np.arange(nu)/nu*6.28319; D=np.stack([np.outer(np.sin(th),np.sin(u)),-np.outer(np.sin(th),np.cos(u)),np.outer(np.cos(th),1+0*u)],-1); V=star(bodysd,BC,D,4.5); return V.reshape(-1,3),wrapF(nv,nu)
RZ=(-5.2,-4.4,-3.4,-2.,0,1.4,2.4,3.1); RX=(.40,.55,.92,1.42,1.80,1.86,1.62,1.30); RY=(.40,.50,.75,1.10,1.38,1.48,1.36,1.15)
def shell(z,a,o=0): "point round the body at height z, angle a from the belly"; return np.stack([(np.interp(z,RZ,RX)+o)*np.sin(a),-(np.interp(z,RZ,RY)+o)*np.cos(a)-.05,z],-1)
def folded(m,mb,mc,g,nu=150,nv=110,nf=5):
    "one closed wing down the left flank (x>0); returns objects"
    u=np.linspace(0,1,nv)[:,None]; v=np.linspace(0,1,nu)[None]; z=2.62-7.0*u-.55*u*v*(1-v)*4*(u>.5)*(u-.5); z=z-.5*smooth(.8,1.,u)*np.cos(v*6.283*2.5)*.35; q=np.sin(np.pi*np.clip(u*.93+.03,0,1))**.7; af=np.radians(46+16*q-2*u+18*smooth(.7,1,u)); ab=np.radians(60+84*q+16*u); a=af+(ab-af)*v
    ph=v*nf+.10*np.sin(u*7+v*5); w=1-np.abs((ph%1)*2-1); w=w**.8; am=(.05+.25*q)*(1-.25*v); o=.10+.10*(1-v)+am*w+(fbm(v*9,u*5,0,4,g)-.5)*.16*q+(fbm(v*40,u*9,0,3,g+4)-.5)*.045; V=shell(z,a,o); W=[npm('wing',V.reshape(-1,3),gridF(nv,nu),m)]; W[0].modifiers.new('s','SOLIDIFY').thickness=.022
    def at(uu,vv,oo): zz=2.62-7.0*uu; qq=np.sin(np.pi*np.clip(uu*.93+.03,0,1))**.7; A=np.radians(46+16*qq-2*uu+18*smooth(.7,1,uu)); B=np.radians(60+84*qq+16*uu); return shell(np.array(zz),np.array(A+(B-A)*vv),oo)
    fa=[at(k,-.02,.20+.10*math.sin(k*4.2)) for k in np.linspace(.0,.66,8)]; W.append(tube(fa,(.17,.155,.15,.16,.18,.205,.22,.17),mb,16,8,'forearm')); W.append(ball(tuple(at(.665,0,.20)),.23,mb,(1,.9,1.15))); W.append(ball(tuple(at(.0,.1,.22)),.20,mb,(1,.95,1.1)))
    for k in range(1,nf): W.append(tube([at(t,(k-.5+.0)/nf+.01*math.sin(t*9+k),.13+(.05+.25*math.sin(math.pi*min(1,t*.93+.03))**.7)*(1-.25*k/nf)+.015) for t in np.linspace(.02,.97-.05*k*(k%2),12)],[.075-.0045*i for i in range(12)],mb,8,4,'finger')); W.append(ball(tuple(at(.42+.04*k,(k-.5)/nf,.13+.235)),.075,mb))
    w0=Vector(at(.0,-.1,.30)); W.append(tube([w0,w0+Vector((-.10,-.16,.12)),w0+Vector((-.24,-.24,.20)),w0+Vector((-.34,-.20,.30))],(.09,.10,.085,.055),mb,10,5,'thumb')); t0=w0+Vector((-.34,-.20,.30)); W.append(tube([t0,t0+Vector((-.09,-.04,.05)),t0+Vector((-.13,.03,.13)),t0+Vector((-.10,.10,.17))],(.055,.045,.028,.004),mc,8,5,'claw')); return W
def flip(objs):
    "mirror a list of objects to the other side"
    out=[]
    for o in objs:
        q=o.copy(); q.data=o.data.copy(); n=len(q.data.vertices); a=np.zeros(n*3,np.float32); q.data.vertices.foreach_get('co',a); a=a.reshape(-1,3); T=np.array(o.matrix_basis); a=a@T[:3,:3].T+T[:3,3]; a[:,0]*=-1; q.data.vertices.foreach_set('co',a.ravel().astype(np.float32)); q.matrix_basis=Matrix.Identity(4); q.data.flip_normals(); S.collection.objects.link(q); out.append(q)
    return out
def ear(m,nu=46,nv=54):
    s=np.linspace(0,1,nv)[:,None]; t=np.linspace(-1,1,nu)[None]; w=.66*(.42+.58*np.sin(np.pi*np.clip(s*.80+.12,0,1)))*np.sqrt(np.clip(1-s**5.5,0,1)); cup=1.15-.45*s; w=w*1.18; x=w*np.sin(t*cup)/np.sin(cup); y=-(np.cos(t*cup)-np.cos(cup))*-.62*w/.6; y=.62*w*(np.cos(t*cup)); y=y+.018*np.sin(s*60)*(1-t*t)*smooth(.15,.4,s)-.22*s**2+.05*np.sin(t*5+2)*s; z=1.72*s*(1-.10*t*t)+.03*np.sin(t*9)*s**4; return npm('ear',np.stack([x+0*z,y+0*z,z+0*x],-1).reshape(-1,3),gridF(nv,nu),m)
def lids(eye,m):
    "upper and lower eyelid for the eye on +x; eye 1 open, 0 shut"
    out=[]; nu,nv=28,12
    for up in(1,-1):
        A=1.50*(1-eye)+.42*eye if up>0 else .10+.0*eye; A=(1.62-1.25*eye) if up>0 else (.25-.15*eye); e=np.linspace(0,1,nv)[:,None]*A; h=np.linspace(-1.35,1.35,nu)[None]; r=.232+.006*np.sin(e*22); p0=1.25 if up>0 else -1.45; an=p0-up*e; x=r*np.sin(h); yy=-r*np.cos(h)*np.cos(an); z=r*np.sin(an)*np.sqrt(np.clip(np.cos(h),0,1)+.02)*1.; out.append(npm('lid',np.stack([x+0*z,yy+0*z,z],-1).reshape(-1,3),gridF(nv,nu),m)); out[-1].modifiers.new('s','SOLIDIFY').thickness=.022
    return out
EYE=np.array((.43,-.735,.145)); _B={}
def bat(eye=.55,yawn=0.,capsule=False,tag=False,lit=True,fur=1.,pose='hang',tilt=0.,seed=0,head=0.):
    """a bat as a collection. Place with put(): the origin is the bar its toes hold, head down, belly toward -y, 9 cm tall.
    eye 0 shut..1 open; yawn 0..1; capsule = clipped canister with red lamp (lit); fur 1 hero, .12 crowd; head = turn in radians; fly pose: see flyer()."""
    key=(eye,yawn,capsule,tag,lit,fur,pose,seed,head)
    if key in _B: return _B[key]
    m=bmats(); old=set(S.collection.objects); lo=fur<.3; g=seed*13
    hv=(80,96) if lo else (190,220); HV,HF,HA=headgeo(yawn,*hv); BV,BF=bodygeo(*((60,72) if lo else (150,170))); c_,s_=math.cos(head),math.sin(head); RH=np.array(((c_,-s_,0),(s_,c_,0),(0,0,1)))@np.array(((1,0,0),(0,math.cos(-.18),-math.sin(-.18)),(0,math.sin(-.18),math.cos(-.18))))
    HF=HF if (vnorm(HV,HF)*HV).sum(-1).mean()>0 else HF[:,::-1]; BF=BF if (vnorm(BV,BF)*(BV-BC)).sum(-1).mean()>0 else BF[:,::-1]; hw=lambda V:V@RH.T*HS+HC; MH=Matrix.Translation(HC)@Matrix(RH.tolist()).to_4x4()@Matrix.Scale(HS,4); npm('bathead',hw(HV),HF,m['face'],{k:HA[k] for k in('pink','mouth')}); npm('batbody',BV,BF,m['face'])
    E=[ear(m['earskin'],*((16,16) if lo else (46,54)))]; E[0].matrix_basis=Matrix.Translation((.60,.02,.42))@Matrix.Rotation(.50,4,'Y')@Matrix.Rotation(.62,4,'Z')@Matrix.Rotation(.20,4,'X'); tr=tube([(.52,-.40,.40),(.60,-.50,.55),(.66,-.50,.70)],(.10,.09,.03),m['earskin'],8,4,'tragus'); e=ball(tuple(EYE),.215,m['eyem']); L=lids(eye,m['face']); 
    for q in L: q.matrix_basis=Matrix.Translation(EYE)@Matrix.Rotation(.50,4,'Z')
    A=E+[tr,e]+L; bpy.context.view_layer.update()
    for q in A+flip(A): q.matrix_basis=MH@q.matrix_basis if q in A else MH
    if not lo: E[0].modifiers.new('s','SOLIDIFY').thickness=.03
    if yawn>.05:
        an=yawn*.72; hz=Vector((0,-.05,-.28)); RJ=Matrix.Translation(hz)@Matrix.Rotation(an,4,'X')@Matrix.Translation(-hz); T=[ball((0,-.70,-.40),.2,m['mouthm'],(.8,1.9,.32))]; T[0].matrix_basis=RJ@T[0].matrix_basis
        for sx in(-1,1):
            for x,y0,h in((.17,-1.02,.19),(.09,-1.10,.07),(.24,-.86,.08),(.27,-.70,.08)):
                for up in(1,0): a_=Vector((sx*x,y0,-.33 if up else -.42)); q=rod(a_,a_+Vector((0,-.02,-h if up else h)),.030,m['toothm'],.004); T.append(q); up or setattr(q,'matrix_basis',RJ@q.matrix_basis)
        for q in T: q.matrix_basis=MH@q.matrix_basis
    # fur
    N=vnorm(HV,HF); N*=np.sign((N*HV).sum(-1).mean()); n=int(34000*fur); pk=pick(HV,HF,n,(HA['len']>.012)*1.,g+2); R=at_(HV,pk); Nr=at_(N,pk); ln=at_(HA['len'],pk)*np.random.default_rng(g).uniform(.6,1.25,n); cd=np.stack([R[:,0]*.5,1.2+0*ln,.35+R[:,2]*.5],-1); P=strands(R,Nr,cd,ln,5 if lo else 7,.42,.4,.13,g+3); k_=(1/fur)**.42; curves(hw(P.reshape(-1,3)).reshape(P.shape),.0062*k_,.0016*k_,m['facefur'],'headfur')
    N=vnorm(BV,BF); N*=np.sign((N*(BV-BC)).sum(-1).mean()); an=np.degrees(np.arctan2(np.abs(BV[:,0]),-BV[:,1])); cov=smooth(48,62,an)*smooth(158,140,an)*smooth(2.6,2.0,BV[:,2]) if pose=='hang' else 0*an; n=int(62000*fur); pk=pick(BV,BF,n,1-.75*cov,g+4); R=at_(BV,pk); Nr=at_(N,pk); ln=(.55-.36*at_(cov,pk))*np.random.default_rng(g+1).uniform(.6,1.2,n)*(1-.35*smooth(-2.5,-3.4,R[:,2])); cd=np.stack([R[:,0]*.12,0*ln,-1+0*ln],-1); curves(strands(R,Nr,cd,ln,5 if lo else 7,.40,.55,.24,g+5),.0072*k_,.0018*k_,m['batfur'],'bodyfur')
    # legs, toes over the bar, tail
    zg=-5.35; G=[]
    G.append(tube([(.55,.15,-2.7),(.88,-.30,-3.35),(.70,.0,-4.1),(.55,-.08,-4.62)],(.30,.20,.13,.115),m['bone'],12,6,'leg')); G.append(tube([(.55,-.08,-4.6),(.56,-.30,-4.85),(.58,-.50,-5.08)],(.12,.15,.13),m['bone'],10,5,'foot'))
    for i in range(5): x=.40+i*.085; G.append(tube([(.52+(x-.57)*.5,-.42,-4.98),(x,-.55,-5.25),(x+(x-.57)*.3,-.46,-5.62),(x+(x-.57)*.4,-.22,-5.84)],(.05,.052,.046,.04),m['bone'],8,4,'toe')); G.append(tube([(x+(x-.57)*.4,-.22,-5.84),(x+(x-.57)*.4,.02,-5.92),(x+(x-.57)*.4,.22,-5.84),(x+(x-.57)*.4,.33,-5.66)],(.04,.036,.024,.004),m['clawm'],7,4,'toeclaw'))
    flip(G); tube([(0,.45,-2.8),(.03,.85,-3.7),(.05,1.02,-4.8),(-.03,1.15,-6.2)],(.16,.11,.08,.03),m['bone'],10,6,'tail')
    s=np.linspace(0,1,24)[:,None]; t=np.linspace(-1,1,31)[None]; z=-2.7-1.75*s*(1-.22*np.cos(t*3.1416/1)*0-.25*(1-t*t)*-1*0); x=t*(.55+.42*np.sin(s*2.4)); y=.45+.55*s-(np.abs(t)**1.6)*(.45+.55*s)+.05*np.sin(t*14+s*3)*s; npm('tailskin',np.stack([x+0*z,y+0*z,z+0*x+.25*s*(1-t*t)*-1],-1).reshape(-1,3),gridF(24,31),m['batskin']).modifiers.new('s','SOLIDIFY').thickness=.02
    if pose=='hang': W=folded(m['batskin'],m['bone'],m['clawm'],g,*((44,40) if lo else (150,110))); bpy.context.view_layer.update(); flip(W)
    else: spread(m,pose,lo)
    if capsule: canister(lit)
    if tag: label()
    new=[o for o in S.collection.objects if o not in old]; col=bpy.data.collections.new('bat'); up=Matrix.Translation((0,0,5.45)); bpy.context.view_layer.update()
    for o in new: o.matrix_basis=up@o.matrix_basis; col.objects.link(o); S.collection.objects.unlink(o)
    _B[key]=col; return col
def spread(m,phi,lo=False):
    "open wings, phi = flap angle in radians, body upright"
    P={'S':(1.1,1.6),'E':(3.7,-.1),'W':(7.0,2.9),'3':(14.3,.3),'4':(11.0,-2.7),'5':(7.6,-3.4),'A':(.9,-4.2),'2':(9.6,2.75)}; P={k:np.array(v,float) for k,v in P.items()}; n=10 if lo else 34; W=[]
    def lift(X): r=np.maximum(0,X[...,0]-.9); a=phi*(.75+.04*r); sag=.30*np.sin(np.clip(r/13,0,1)*9.4)*0; return np.stack([.9*np.sign(X[...,0])*(X[...,0]>.9)+np.where(X[...,0]>.9,r*np.cos(a),X[...,0]),r*np.sin(a)+sag,X[...,1]],-1)
    def patch(a0,a1,b0,b1,sc,bl):
        s=np.linspace(0,1,n)[:,None,None]; t=np.linspace(0,1,n)[None,:,None]; A=a0+(a1-a0)*s; B=b0+(b1-b0)*s; c=(a0+b0)/2; X=A+(B-A)*t; mid=4*t*(1-t); X=X+(c-X)*(sc*mid*s**3); Q=lift(X); Q[...,1]+=(bl*mid*np.sin(np.pi*np.clip(s*.85+.08,0,1)))[...,0]+(fbm(X[...,0]*1.4,X[...,1]*1.4,0,3)-.5)*.16; W.append(npm('mem',Q.reshape(-1,3),gridF(n,n),m['batskin']))
    patch(P['W'],P['3'],P['W'],P['4'],.13,.35); patch(P['W'],P['4'],P['W'],P['5'],.13,.5); patch(P['W'],P['5'],P['E'],(P['5']+P['A'])/2+np.array((0,.7)),.10,.7); patch(P['E'],(P['5']+P['A'])/2+np.array((0,.7)),P['S'],P['A'],.10,.5); patch(P['S'],P['E'],P['S'],P['W'],.0,-.2); patch(P['W'],P['2'],P['W'],P['3'],.05,.1)
    T=lambda pts,r,mm:W.append(tube([lift(np.array(q)) for q in pts],r,mm,6 if lo else 12,3 if lo else 8,'wbone')); T((P['S'],(P['S']+P['E'])/2,P['E']),(.32,.24,.20),m['bone']); T((P['E'],(P['E']+P['W'])/2,P['W']),(.21,.16,.17),m['bone'])
    for k in '2345': T((P['W'],P['W']+(P[k]-P['W'])*.35+np.array((0,.12)),P['W']+(P[k]-P['W'])*.7+np.array((0,.06)),P[k]),(.10,.075,.055,.02),m['bone'])
    bpy.context.view_layer.update(); flip(W)
def canister(lit=True):
    st=bpy.data.materials.get('capm') or frostmetal(); br=bpy.data.materials.get('brass') or worn_('brass',(.52,.33,.11),(.05,.035,.02),(.10,.05,.02),.30,1.2,'obj',1,.02,.66,.4,.3,.0001); st_=bpy.data.materials.get('strap') or wool('strap',(.20,.17,.115),False); y=-1.92
    o=lathe([(.02,-.98),(.20,-.97),(.30,-.90),(.33,-.80),(.33,-.62),(.30,-.60),(.30,-.55),(.33,-.53),(.33,.50),(.30,.53),(.30,.60),(.34,.62),(.34,.80),(.29,.88),(.12,.92),(.02,.92)],st,(0,y,.70),56,0); 
    for z in(.36,1.02): 
        a=np.linspace(0,6.283,17); tube([(.385*math.cos(q),y+.385*math.sin(q),z) for q in a],[.045]*17,br,8,3,'clip'); tube([(0,y+.36,z),(.0,y+.62,z+.02)],(.05,.05),br,8,2); 
    for z,k in((.36,.0),(1.02,.3)): 
        a=np.linspace(-1.25,1.25,15); tube([tuple(shell(np.array(z+k*abs(q)),np.array(q),.05-.06*abs(q))) for q in a],[.055]*15,st_,8,4,'cord')
    lathe([(.0,1.0),(.07,.99),(.09,.95),(.09,.90)],mat('lampred',(1,.006,.008),.2,e=16 if lit else 0) if 'lampred' not in bpy.data.materials else bpy.data.materials['lampred'],(0,y,.70),24,0); tube([(.10*math.cos(q),y+.10*math.sin(q),1.625) for q in np.linspace(0,6.283,13)],[.022]*13,br,8,3)
    if lit: d=bpy.data.lights.new('caplamp','POINT'); d.energy=.012; d.color=(1,.02,.02); d.shadow_soft_size=.0012; q=bpy.data.objects.new('caplamp',d); q.location=(0,y-.35,1.85); S.collection.objects.link(q)
def frostmetal():
    M,L,q=base('capm',(.34,.35,.35),.36,Metallic=1.); P=co(M,'obj'); a=noi(M,P,2.2,9,.7); f=noi(M,P,26,5); s=noi(M,P,6,5,.6,(8,8,.4)); fr=thr(M,a,.50,.60); g=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(fr,g.inputs[0]); L.new(thr(M,f,.40,.52),g.inputs[1]); c=mix(M,s,(.13,.135,.14),(.46,.46,.45)); L.new(mix(M,g.outputs[0],c,(.70,.77,.84)),q.inputs['Base Color']); L.new(mix(M,g.outputs[0],(1,1,1),(0,0,0)),q.inputs['Metallic']); L.new(mix(M,g.outputs[0],mix(M,s,(.22,.22,.22),(.48,.48,.48)),(.8,.8,.8)),q.inputs['Roughness']); bump(M,q,[(f,.5,.0001),(g.outputs[0],.6,.0002)]); return M
def label():
    p=bpy.data.materials.get('tagp') or leather('tagp',(.46,.37,.23),(.6,.5,.36),.9,.02); o=box((1.55,-.75,-4.35),(1.0,.03,1.7),p,.01,(.10,.22,.25)); s=bpy.data.materials.get('strap') or wool('strap',(.20,.17,.115),False); tube([(.70,-.28,-4.5),(1.0,-.62,-4.75),(1.32,-.76,-5.0)] if 0 else [(.62,-.22,-4.45),(.95,-.55,-4.05),(1.30,-.72,-3.75)],(.03,.03,.03),s,6,5,'string'); [box((1.55+.0*k,-.772,-4.25-.22*k),(.62-.1*(k%2),.006,.045),ink,0,(.10,.22,.25)) for k in range(3)]; tube([(.665+.17*math.cos(q),-.02+.17*math.sin(q),-4.42) for q in np.linspace(0,6.283,13)],[.03]*13,s,6,3)
def put(col,l,yaw=0,s=1.,pitch=0,roll=0,up=False):
    "hang a bat (or stand it, up=True). l = the bar under its toes; yaw 0 faces -y"
    o=bpy.data.objects.new('bat',None); o.instance_type='COLLECTION'; o.instance_collection=col; o.location=l; o.rotation_mode='QUATERNION'; from mathutils import Euler
    o.rotation_quaternion=Euler((pitch,roll,yaw)).to_quaternion()@Euler((0,0 if up else math.pi,0)).to_quaternion(); o.scale=(.01*s,)*3; S.collection.objects.link(o); return o
def flyers(n=4): "cheap open-winged bats at different wing beats"; return [bat(1.,0,False,False,False,.05,p) for p in np.linspace(-.75,.85,n)]
def flock(path,n,rad=1.5,s=1.,seed=5,kinds=4,scale=1.):
    "n flying bats along a list of points (metres); returns the objects"
    g=np.random.default_rng(seed); F=flyers(kinds); c=spl(path,24); out=[]
    for i in range(n):
        k=g.random()*(len(c)-2); j=int(k); d=(c[j+1]-c[j]).normalized(); r=rad*(.35+1.1*j/len(c)); q=c[j]+Vector(g.normal(0,r,3)); d=(d+Vector(g.normal(0,.28,3))).normalized(); o=bpy.data.objects.new('flyer',None); o.instance_type='COLLECTION'; o.instance_collection=F[g.integers(len(F))]; o.location=q; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y')@Matrix.Rotation(math.pi+g.normal(0,.3),3,'Z').to_quaternion(); o.scale=(.01*scale*g.uniform(.85,1.15),)*3; S.collection.objects.link(o); out.append(o)
    return out
# ================= roof beam =================
def beam(n=5,capsule=True,hero=dict(eye=.5)):
    "under a barracks roof. Bats hang from the batten at y=0, z=2.60. Standing room: y<-.7 or y>.8, floor at z=0."
    w=wood_('rafter',(.17,.115,.070),'obj',0,1.3,.8); w2=wood_('roofb',(.105,.075,.050),'obj',0,1.1,.85); w3=wood_('batten',(.22,.15,.09),'obj',0,2.2,.75)
    box((0,.10,2.735),(4.6,.16,.20),w,.008); rod((-2.3,0,2.60),(2.3,0,2.60),.0052,worn_('wire',(.20,.19,.18),(.05,.03,.02),(.18,.075,.03),.42,60,'obj',.8,0,.55,.3,.4,.0004))
    for x in np.arange(-2.1,2.2,.62): box((x,1.8,3.25-.36-.10),(.07,6.2,.17),w,.006,(-.197,0,0)); [rod((x+d,.012,2.66),(x+d,-.004,2.592),.0022,bpy.data.materials['wire']) for d in(-.03,.27)]
    for i in range(39): y=-1.4+i*.155; q=box((0,y,3.25-y*.20),(4.7,.149,.022),w2,.003,(-.197,0,0)); q.location.z+=random.uniform(-.004,.004)
    web(( .62,.03,2.63),.30); fl=wood_('planks',(.13,.09,.06),'obj',1,1.2,.7); [box((x,2,-.02),(.145,9,.04),fl,.004) for x in np.arange(-2.6,2.7,.15)]; wl=wood_('wallb',(.12,.085,.055),'obj',0,1.1,.85); [box((0,4.4,.09+k*.18),(5.4,.03,.172),wl,.004) for k in range(20) if not 7<=k<=11]; [box((sx,4.4,1.62),(1.75,.03,.92),wl,0) for sx in(-1.8,1.8)]
    [box((x,4.38,1.62),(.05,.06,.95),w3,.004) for x in(-.95,0,.95)]; box((0,4.38,1.62),(1.9,.06,.05),w3,.004); H1=bat(capsule=capsule,tag=capsule,**hero); put(H1,(0,0,2.60),.10); g=random.Random(3)
    K=[bat(eye=0.,capsule=capsule,seed=1,head=.35,fur=.5),bat(eye=.8,capsule=capsule,seed=2,head=-.3,fur=.5)]; X=[-.155,.17,-.33,.36,.66,-.58,-.80]; [put(K[i%2],(X[i],0,2.60),g.uniform(-.5,.5),g.uniform(.93,1.05)) for i in range(max(0,n-1))]
    world((.012,.017,.028),.35); spot((-.80,-1.25,2.72),(0,0,2.53),170,36,(1,.84,.64),.9,.09); spot((.75,1.05,2.40),(0,0,2.55),28,40,(.52,.68,1),.9,.05); spot((.4,7.5,2.6),(0,0,1.6),900,30,(.50,.62,1),.6,.4); area((0,4.9,1.62),(0,0,1.8),16,1.6,(.42,.55,1)); box((0,1.9,1.8),(5.2,5.6,3.5),volm('air',.030),0); S.cycles.volume_bounces=0
def web(c,r):
    m=mat('web',(.55,.55,.56),.6); c=Vector(c); A=[c+Vector((math.cos(a),0,math.sin(a)))*r*random.uniform(.7,1) for a in np.linspace(3.2,5.9,8)]; [tube([c,(c+a)/2+Vector((0,.01,-.006)),a],(.00018,)*3,m,4,4) for a in A]
    for k in range(3,13): tube([c.lerp(a,k/13)+Vector((0,0,.004*random.random())) for a in A],[.00012]*8,m,4,3)
# ================= bat cave =================
def cave_h(x,y): "ceiling height"; return 3.55+.75*(fbm(x*.33+3,y*.33,0,4,2)-.5)*2+.30*np.abs(fbm(x*1.1,y*1.1,0,4,5)-.5)*2-.55*smooth(.62,.78,fbm(x*.9,y*.9,0,2,9))*fbm(x*3,y*3,0,3,4)-.075*np.asarray(x)**2+.035*y
def cavem():
    M,L,q=base('cavem',(.14,.105,.075),.6); P=co(M); a=noi(M,P,.9,10,.68); f=noi(M,P,14,8,.7); d=noi(M,P,2.2,8,.6,(1,1,.25)); c=mix(M,thr(M,a,.35,.65),(.055,.042,.034),(.24,.175,.12)); c=mix(M,thr(M,d,.55,.72,.7),c,(.33,.29,.23)); c=mix(M,thr(M,f,.56,.72,.7),c,(.03,.022,.018)); L.new(c,q.inputs['Base Color']); L.new(thr(M,a,.38,.62,.92,.42),q.inputs['Roughness']); bump(M,q,[(f,.7,.012),(a,.5,.05)]); return M
def cave(n=8500,cam=(0,-2.0,2.72)):
    "ceiling thick with bats. Floor flat round (0,0), standing room x -1.2..1.2, y -2..6. Mouth of the cave at y=17."
    m=cavem(); g=np.random.default_rng(8); grid(-5.5,5.5,-4,17,420,760,cave_h,m,'ceiling'); grid(-5.5,5.5,-4,17,240,420,lambda x,y:.10*(fbm(x*1.3,y*1.3,0,5,3)-.5)*2+.13*np.asarray(x)**2*smooth(1.1,3.2,np.abs(x))+.35*smooth(.70,.8,fbm(x*.8,y*.8,0,3,12)),m,'cavefloor')
    # stone teeth
    for i in range(46):
        x,y=g.uniform(-3.8,3.8),g.uniform(-.5,15); z=float(cave_h(np.array(x),np.array(y))); h=g.uniform(.12,.75)*(1+abs(x)*.25); r=h*g.uniform(.13,.24); k=np.linspace(0,1,40); th=np.arange(28)/28*6.283; K,T=np.meshgrid(k,th,indexing='ij'); R=r*((1-K)**1.5+.05)*(1+.35*(vn(T*1.5,K*5,i)-.5)+.14*np.sin(K*30+2*vn(T,K*3,i))); npm('tite',np.stack([x+R*np.cos(T)+.04*K*h,y+R*np.sin(T),z+.10-K*(h+.10)],-1).reshape(-1,3),wrapF(40,28),m)
    # crowd: thick patches, bare rock between
    K2=[bat(eye=1.,fur=.5,seed=4),bat(eye=0.,fur=.5,seed=5,head=.4),bat(eye=.6,fur=.5,seed=6,head=-.3)]; K=[bat(eye=0.,fur=.13,seed=1),bat(eye=.7,fur=.13,seed=2,head=.4),bat(eye=.3,fur=.13,seed=3,head=-.45)]; X=[]; N=n*9; x,y=g.uniform(-4,4,N),-1.75+15*g.random(N)**1.7; p=fbm(x*.75+1,y*.75,0,3,21); ok=(p>.41)&(g.random(N)<smooth(.40,.50,p)); x,y=x[ok],y[ok]; cell={}
    for a,b in zip(x,y):
        q=(int(a//.072),int(b//.062))
        if q in cell or len(cell)>=n: continue
        cell[q]=1; z=float(cave_h(np.array(a),np.array(b))); o=put((K2 if math.hypot(a-cam[0],b-cam[1])<1.7 else K)[g.integers(3)],(a,b,z-.004),g.normal(0,.7),g.uniform(.9,1.12),g.normal(0,.10),g.normal(0,.10))
    flock([(0,3.5,2.0),(.3,8,2.2),(0,13,2.0),(.2,19,3.2)],190,.42,seed=2,scale=1.5); world((.10,.14,.22),.02); area((0,18.5,2.2),(0,0,2.6),900,3.2,(.50,.66,1)); spot((1.0,-2.6,1.1),(-.3,2.6,3.6),1500,66,(1,.80,.56),.9,.05); spot((-.7,-2.6,2.1),(0,-.6,3.4),60,70,(1,.84,.64),1,.05); box((0,8,2.2),(9,20,6),volm('cavemist',.028),0); S.cycles.volume_bounces=0
# ================= fire =================
def ma(M,op,a,b=0.,c=None,cl=False):
    n=N_(M,'ShaderNodeMath',operation=op,use_clamp=cl)
    for i,v in enumerate((a,b) if c is None else (a,b,c)):
        if isinstance(v,(int,float)): n.inputs[i].default_value=v
        else: M.node_tree.links.new(v,n.inputs[i])
    return n.outputs[0]
def clock(M,speed=1.):
    "seconds, so flames and smoke move when frames do"
    n=N_(M,'ShaderNodeValue'); d=n.outputs[0].driver_add('default_value').driver; d.expression='frame/24*%g'%speed; return n.outputs[0]
def volbase(name): M=bpy.data.materials.new(name); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); v=q.nodes.new('ShaderNodeVolumePrincipled'); q.links.new(v.outputs[0],o.inputs['Volume']); v.inputs['Density'].default_value=0; return M,q.links,v
def flames(l,sz,power=5.,sc=.55,dense=.30,seed=0,yaw=0,rise=3.5,cut=.33):
    "a box of living fire standing on l; sz = (width, depth, height)"
    M,L,v=volbase('flame'); P=co(M,'obj'); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); X,Y,Z=s.outputs; h=ma(M,'MULTIPLY_ADD',Z,1/sz[2],.5); T=clock(M,rise); cb=N_(M,'ShaderNodeCombineXYZ'); k=.42; L.new(ma(M,'ADD',X,seed*7.3),cb.inputs[0]); L.new(Y,cb.inputs[1]); L.new(ma(M,'SUBTRACT',ma(M,'MULTIPLY',Z,k),ma(M,'MULTIPLY',T,k)),cb.inputs[2]); n=noi(M,cb.outputs[0],sc,6,.56,None,1.1); r=ma(M,'MAXIMUM',ma(M,'ABSOLUTE',ma(M,'DIVIDE',X,sz[0])),ma(M,'ABSOLUTE',ma(M,'DIVIDE',Y,sz[1])))
    side=ma(M,'MULTIPLY',ma(M,'MAXIMUM',ma(M,'SUBTRACT',r,.24),0.),1.5); th=ma(M,'ADD',ma(M,'MULTIPLY_ADD',ma(M,'POWER',ma(M,'MAXIMUM',h,0.),.9),.36,cut),side); f=ma(M,'MULTIPLY',ma(M,'SUBTRACT',n,th),7.,cl=True); f=ma(M,'MULTIPLY',f,thr(M,h,.0,.04)); hot=ma(M,'MULTIPLY',f,ma(M,'SUBTRACT',1.15,ma(M,'MULTIPLY',h,.75)),cl=True)
    kr=N_(M,'ShaderNodeValToRGB'); e=kr.color_ramp.elements; e[0].position=.0; e[0].color=(1,.035,.002,1); e[1].position=1; e[1].color=(1,.40,.065,1); q=e.new(.45); q.color=(1,.13,.007,1); L.new(hot,kr.inputs[0]); L.new(kr.outputs[0],v.inputs['Emission Color']); L.new(ma(M,'MULTIPLY',ma(M,'POWER',hot,1.5),power*.40),v.inputs['Emission Strength']); L.new(ma(M,'MULTIPLY',f,dense),v.inputs['Density']); v.inputs['Color'].default_value=(.10,.05,.03,1)
    o=box((l[0],l[1],l[2]+sz[2]/2),sz,M,0,(0,0,yaw)); o.name='flames'; return o
def smoke(l,sz,wind=(.35,.05),dense=.5,sc=.16,seed=0,r0=.16,grey=.16):
    "leaning column from l; bends downwind and widens"
    M,L,v=volbase('smoke'); P=co(M,'obj'); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); X,Y,Z=s.outputs; z=ma(M,'ADD',Z,sz[2]/2); h=ma(M,'DIVIDE',z,sz[2]); x0=ma(M,'ADD',X,sz[0]/2-sz[0]*r0-1); x=ma(M,'SUBTRACT',x0,ma(M,'MULTIPLY',z,wind[0])); y=ma(M,'SUBTRACT',Y,ma(M,'MULTIPLY',z,wind[1])); r=ma(M,'SQRT',ma(M,'ADD',ma(M,'MULTIPLY',x,x),ma(M,'MULTIPLY',y,y))); r=ma(M,'DIVIDE',r,ma(M,'MULTIPLY_ADD',z,.17,sz[0]*r0)); T=clock(M,2.2); cb=N_(M,'ShaderNodeCombineXYZ'); L.new(ma(M,'ADD',x,seed*11.),cb.inputs[0]); L.new(y,cb.inputs[1]); L.new(ma(M,'SUBTRACT',ma(M,'MULTIPLY',z,.75),T),cb.inputs[2]); n=noi(M,cb.outputs[0],sc,7,.60,None,.7)
    d=ma(M,'SUBTRACT',ma(M,'ADD',n,.12),ma(M,'MULTIPLY',ma(M,'POWER',r,1.6),.42)); d=thr(M,d,.36,.62); d=ma(M,'MULTIPLY',d,thr(M,h,.0,.05)); d=ma(M,'MULTIPLY',d,ma(M,'SUBTRACT',1.,ma(M,'MULTIPLY',h,.8))); L.new(ma(M,'MULTIPLY',d,dense),v.inputs['Density']); v.inputs['Color'].default_value=(grey,grey*.95,grey*.92,1); v.inputs['Anisotropy'].default_value=.25
    o=box((l[0]+sz[0]/2-sz[0]*r0-1,l[1],l[2]+sz[2]/2),sz,M,0); o.name='smoke'; return o
def embers(l,sz,n=260,lean=.35,seed=4,size=(.004,.015)):
    g=np.random.default_rng(seed); V,F=ell(6,4); h=g.random(n)**1.5; P=np.stack([l[0]+g.normal(0,.35,n)*sz[0]*(1+h)+h*sz[2]*lean,l[1]+g.normal(0,.35,n)*sz[1],l[2]+h*sz[2]],-1); r=g.uniform(*size,n); m=bpy.data.materials.get('ember') or mat('ember',(1,.14,.012),.5,e=22); return many('embers',V,F,P,rotr(n),np.stack([r*.7,r*.7,r*g.uniform(1,5.5,n)],-1),m)
def firelight(l,e,r=1.2,c=(1,.30,.065)): point(l,e*.24,c,r)
# ================= timber buildings =================
class Pile:
    "boxes gathered into one mesh"
    def __init__(s): s.b=[]
    def add(s,c,z,yaw=0.,tilt=0.): s.b.append((*c,*z,yaw,tilt))
    def make(s,name,m,at=(0,0,0),yaw=0.):
        if not s.b: return
        a=np.array(s.b,float); Rz=rotz(np.full(1,yaw))[0]; R=Rz[None]@rotz(a[:,6])@rotx(a[:,7]); return many(name,*CUBE,a[:,:3]@Rz.T+np.array(at),R,a[:,3:6],m,sm=False)
def pine(name,c=(.40,.29,.17),burn=0.,paint=None,z0=0,zh=6):
    "new sawn boards, optionally painted; burn 0..1 chars them and leaves glowing seams"
    M,L,q=base(name,c,.72,Specular_IOR_Level=.3); P=co(M); t=N_(M,'ShaderNodeAttribute',attribute_name='tone').outputs['Fac']; of=N_(M,'ShaderNodeVectorMath',operation='SCALE'); cx=N_(M,'ShaderNodeCombineXYZ'); [L.new(t,i) for i in cx.inputs]; L.new(cx.outputs[0],of.inputs[0]); of.inputs[3].default_value=37; pp=N_(M,'ShaderNodeVectorMath',operation='ADD'); L.new(P,pp.inputs[0]); L.new(of.outputs[0],pp.inputs[1]); g=noi(M,pp.outputs[0],2.2,8,.62,(.7,.7,16),.5); a=noi(M,P,.5,8); f=noi(M,P,9,6); col=mix(M,g,tuple(x*.62 for x in c),tuple(x*1.25 for x in c))
    if paint: col=mix(M,thr(M,f,.60,.66,.8,.0),mix(M,a,tuple(x*.75 for x in paint),paint),col)
    col=mix(M,t,mix(M,.25,col,(.02,.014,.01)),col); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); col=mix(M,thr(M,ma(M,'ADD',s.outputs[2],ma(M,'MULTIPLY',f,.5)),.35,.95,0,.55),col,(.20,.145,.09))
    if burn:
        b=ma(M,'ADD',ma(M,'MULTIPLY',a,1.3),ma(M,'MULTIPLY_ADD',s.outputs[2],.30/zh,burn-1.12)); k=thr(M,b,.36,.50); cr=N_(M,'ShaderNodeTexVoronoi',Scale=13); cr.feature='DISTANCE_TO_EDGE'; L.new(P,cr.inputs['Vector']); col=mix(M,k,col,mix(M,f,(.006,.005,.005),(.035,.030,.028))); eg=ma(M,'MULTIPLY',ma(M,'MULTIPLY',thr(M,cr.outputs['Distance'],.0,.05,0,1),thr(M,noi(M,P,1.7,6),.56,.68)),k); q.inputs['Emission Color'].default_value=(1,.10,.008,1); L.new(ma(M,'MULTIPLY',eg,2.6),q.inputs['Emission Strength'])
    L.new(col,q.inputs['Base Color']); bump(M,q,[(g,.4,.004),(f,.3,.004)]); return M
def wallrow(P,a,b,z0,z1,holes=(),row=.20,top=None,drop=0.,g=None,skin=.028):
    "lapped boards from a to b (xy), holes = (s0,s1,z0,z1) along it, top(s) = height limit"
    a,b=np.array(a,float),np.array(b,float); W=np.linalg.norm(b-a); d=(b-a)/W; yaw=math.atan2(d[1],d[0]); nx=np.array((d[1],-d[0]))
    for k in range(int(math.ceil((z1-z0)/row-1e-6))):
        z=z0+(k+.5)*row; seg=[(0.,W)]
        if top is not None: s=np.linspace(0,W,241); ok=s[np.array([top(q) for q in s])>z]; seg=[(ok[0],ok[-1])] if len(ok) else []
        for h in holes:
            if h[2]<z<h[3]: seg=[t for s0,s1 in seg for t in((s0,min(s1,h[0])),(max(s0,h[1]),s1)) if t[1]-t[0]>.03]
        for s0,s1 in seg:
            n=max(1,round((s1-s0)/3.4)); cut=np.linspace(s0,s1,n+1)
            for i in range(n):
                if drop and g.random()<drop*(.4+1.2*(z-z0)/(z1-z0)): continue
                l=cut[i+1]-cut[i]-.006; c=a+d*(cut[i]+cut[i+1])/2+nx*.018; P.add((c[0],c[1],z),(l,skin,row*1.10),yaw,-.10)
def frame(T,a,b,h,g,out=.03,dep=.10,w=.09,bars=(1,1)):
    "window or door trim round hole h on wall a-b"
    a,b=np.array(a,float),np.array(b,float); W=np.linalg.norm(b-a); d=(b-a)/W; yaw=math.atan2(d[1],d[0]); nx=np.array((d[1],-d[0]))*out; q=lambda s:a+d*s+nx; s0,s1,z0,z1=h; m=(s0+s1)/2; zm=(z0+z1)/2; c=q(s0); T.add((c[0],c[1],zm),(w,dep,z1-z0+w),yaw); c=q(s1); T.add((c[0],c[1],zm),(w,dep,z1-z0+w),yaw); c=q(m)
    for z,e in((z0,.12),(z1,.06)): T.add((c[0],c[1],z),(s1-s0+w+e,dep*1.25,w),yaw)
    for i in range(1,bars[0]+1): c=q(s0+(s1-s0)*i/(bars[0]+1)); T.add((c[0],c[1],zm),(.035,.04,z1-z0),yaw)
    c=q(m); [T.add((c[0],c[1],z0+(z1-z0)*i/(bars[1]+1)),(s1-s0,.04,.035),yaw) for i in range(1,bars[1]+1)]
def tarm(name='tar',c=(.045,.043,.042)): M,L,q=base(name,c,.85); P=co(M); a=noi(M,P,.8,9); f=noi(M,P,30,5); L.new(mix(M,f,mix(M,a,tuple(x*.5 for x in c),tuple(x*1.9 for x in c)),(.13,.115,.095)),q.inputs['Base Color']); bump(M,q,[(f,.6,.006)]); return M
def house(at,w,l,h,rise,yaw=0.,floors=1,burn=0.,paint=(.50,.45,.35),door=None,big=False,seed=0,name='house',lamp=True,lit=()):
    "timber building, gable end toward -y, centre of the front at `at`. burn 0..1: boards gone, frame showing"
    g=np.random.default_rng(seed); W,T,R,D=Pile(),Pile(),Pile(),Pile(); gz=lambda s:h+rise*(1-abs(s-w/2)/(w/2)); fh=h/floors; A,B,C,E_=(-w/2,0),(w/2,0),(w/2,l),(-w/2,l); hs=[]; dr=burn*.34
    if big: hs=[(w*.12,w*.88,0,h*.86)]
    else:
        dw=1.5 if floors>1 else 1.05; hs=[(w/2-dw/2,w/2+dw/2,.0,2.25)]
        for f in range(floors): hs+=[(x-.5,x+.5,f*fh+1.0,f*fh+2.25) for x in np.linspace(1.35,w-1.35,max(2,int(w/2.6))) if f or abs(x-w/2)>1.5]
    wallrow(W,A,B,.25,h+rise,hs,top=gz,drop=dr,g=g); [frame(T,A,B,q,g,bars=(0,0) if q[2]<.1 else (1,2)) for q in hs]
    n=int(l/2.7); ws=[(y-.5,y+.5,f*fh+1.0,f*fh+2.25) for f in range(floors) for y in np.linspace(1.6,l-1.6,n)] if not big else [(y-.8,y+.8,h*.55,h*.8) for y in np.linspace(2.5,l-2.5,int(l/4))]
    for a,b in((B,C),(E_,A)): wallrow(W,a,b,.25,h,ws,drop=dr,g=g); [frame(T,a,b,q,g,bars=(1,2)) for q in ws]
    wallrow(W,C,E_,.25,h+rise,top=gz,row=.4,drop=dr*.6,g=g)
    for a,b in((A,B),(B,C),(C,E_),(E_,A)):                    # studs and corner posts
        a,b=np.array(a),np.array(b); Q=np.linalg.norm(b-a); k=int(Q/.62); d=(b-a)/Q; nn=np.array((-d[1],d[0]))*.06; yw=math.atan2(d[1],d[0]); front=a[1]==0 and b[1]==0
        for i in range(k+1):
            s=Q*i/k; zt=gz(s) if abs(d[0])>.5 else h
            if any(q[0]-.02<s<q[1]+.02 and q[2]<.1 for q in hs) and front: continue
            c=a+d*s+nn; T.add((c[0],c[1],zt/2),(.055,.09,zt),yw)
        c=(a+b)/2+nn; [T.add((c[0],c[1],z),(Q,.09,.07),yw) for z in ([.3]+[f*fh for f in range(1,floors+1)]) if not(big and front and z<h*.9)]; T.add((a[0],a[1],h/2),(.16,.16,h+.1),0)
        T.add((c[0],c[1],.12),(Q+.1,.2,.26),yw)
    sl=math.hypot(w/2+.45,rise*(w/2+.45)/(w/2)); an=math.atan2(rise,w/2)
    for sx in(-1,1):
        for y in np.arange(-.45,l+.5,.72): xc=sx*(w/4+.225); R.add((0,0,-99),(.01,.01,.01)); _rf=(xc,y,h+rise/2-rise*.225/(w/2)); D.b.append((*_rf,sl,.06,.15,0,0,sx*an))
    J=[x for x in D.b]; at=np.array(at,float); Rz=rotz(np.full(1,yaw))[0]
    def slab(bs,m,nm):
        if not bs: return
        a=np.array(bs,float); c,s=np.cos(a[:,8]),np.sin(a[:,8]); o=0*c; Ry=np.stack([np.stack([c,o,s],-1),np.stack([o,o+1,o],-1),np.stack([-s,o,c],-1)],-2); many(nm,*CUBE,a[:,:3]@Rz.T+at,Rz[None]@Ry,a[:,3:6],m,sm=False)
    K=[]
    for sx in(-1,1):                                        # roof felt in strips, some burnt through
        for y in np.arange(-.45,l+.4,.9):
            for i in range(4):
                if burn and g.random()<burn*.62: continue
                t=(i+.5)/4; K.append((sx*(w/2+.45)*t,y+.45,h+rise-(rise/(w/2))*(w/2+.45)*t+.10+.004*i,sl/4+.03,.93,.03,0,0,sx*an))
    pm=pine(name+'_w',burn=burn,paint=paint,zh=h); tm=pine(name+'_t',(.46,.34,.21),burn*1.15,zh=h); W.make(name,pm,at,yaw); T.make(name+'_t',tm,at,yaw); slab(J,tm,name+'_r'); slab(K,tarm(name+'_tar'),name+'_roof')
    w2=lambda x,y,z:tuple(Rz@np.array((x,y,z))+at)
    if big and not burn:                                    # sliding doors half shut
        P2=Pile(); [P2.add((-w*.38+k*.24,-.14,h*.43),(.225,.05,h*.85),0) for k in range(int(w*.28/.24))]; [P2.add((w*.10+k*.24,-.14,h*.43),(.225,.05,h*.85),0) for k in range(int(w*.28/.24))]; P2.make(name+'_d',pm,at,yaw)
    if not burn:
        gl=bpy.data.materials.get('pane') or base('pane',(.02,.025,.03),.08,Specular_IOR_Level=.8)[0]; wm=bpy.data.materials.get('panelit') or mat('panelit',(1,.62,.28),.5,e=2.6)
        for i,q in enumerate(hs[1:] if not big else []): box(w2((q[0]+q[1])/2-w/2,.03,(q[2]+q[3])/2),(q[1]-q[0],.01,q[3]-q[2]),wm if i in lit else gl,0,(0,0,yaw))
        for sx in(-1,1): [box(w2(sx*(w/2-.03),(q[0]+q[1])/2 if sx>0 else l-(q[0]+q[1])/2,(q[2]+q[3])/2),(.01,q[1]-q[0],q[3]-q[2]),gl,0,(0,0,yaw)) for q in ws]
        if not big: box(w2(0,.05,1.12),(hs[0][1]-hs[0][0],.05,2.2),pine(name+'_door',(.30,.21,.12)),0,(0,0,yaw))
        if lamp: b=w2(0,-.55,2.85 if not big else h*.95); rod(w2(0,0,b[2]+.18),(b[0],b[1],b[2]+.16),.015,iron); lathe([(.03,.14),(.05,.12),(.19,.02),(.20,0)],iron,b,24); ball((b[0],b[1],b[2]+.02),.045,bpy.data.materials.get('lampw') or mat('lampw',(1,.72,.42),.5,e=30)); spot(b,(b[0],b[1]-.4,0),260 if not big else 700,120,(1,.70,.42),.8,.04)
def tower(at=(3.4,30,0),burn=0.,H_=7.4):
    "timber control tower, 12 m to the roof; stairs up the front, glass room on top"
    x0,y0,_=at; g=np.random.default_rng(3); T,W,R=Pile(),Pile(),Pile(); b=1.9; t=1.75; tm=pine('tw_t',(.42,.31,.19),burn*.9,zh=12); pm=pine('tw_w',burn=burn*1.05,paint=(.52,.47,.37),zh=12)
    for sx in(-1,1):
        for sy in(-1,1): T.add((sx*b,sy*b,H_/2),(.24,.24,H_)); T.add((sx*b,sy*b,.12),(.6,.6,.24))
    legs=[((-b,-b),(b,-b)),((b,-b),(b,b)),((b,b),(-b,b)),((-b,b),(-b,-b))]; br=[]
    for (ax,ay),(bx,by) in legs:
        for k in range(3):
            z0,z1=.4+k*2.3,.4+(k+1)*2.3; yw=math.atan2(by-ay,bx-ax); T.add(((ax+bx)/2,(ay+by)/2,z1),(2*b,.09,.2),yw)
            for q,r in(((ax,ay,z0),(bx,by,z1)),((bx,by,z0),(ax,ay,z1))): br.append((q,r))
    for q,r in br: o=rod(Vector(q)+Vector(at),Vector(r)+Vector(at),.07,tm); 
    [T.add((0,-2.7+.2*i,H_+.02),(5.6,.19,.07)) for i in range(28)]                                                      # deck
    for sx,sy,yw in((0,-2.7,0),(0,2.7,0),(-2.75,0,1.5708),(2.75,0,1.5708)): [T.add((sx,sy,H_+z),(5.5,.05,.09),yw) for z in(.5,1.0)]; [T.add((sx+(u if yw==0 else 0),sy+(u if yw else 0),H_+.5),(.08,.08,1.05),0) for u in np.linspace(-2.7,2.7,6)]
    z=H_+.05; q=1.9
    for a,c in(((-q,-q),(q,-q)),((q,-q),(q,q)),((q,q),(-q,q)),((-q,q),(-q,-q))):
        hl=[(.12+i*1.2,.12+i*1.2+1.12,z+1.0,z+2.25) for i in range(3)]; wallrow(W,a,c,z,z+2.7,[(.05,3.75,z+1.0,z+2.25)],.18,drop=burn*.12,g=g); [frame(T,a,c,h,g,.0,.08,.07,(0,1)) for h in hl]
        if not burn: m=(np.array(a)+np.array(c))/2; box((x0+m[0]*.97,y0+m[1]*.97,z+1.62),(3.7 if a[1]==c[1] else .012,.012 if a[1]==c[1] else 3.7,1.25),bpy.data.materials['pane'] if 'pane' in bpy.data.materials else base('pane',(.02,.025,.03),.08)[0],0)
    if not burn: ball((x0,y0,z+2.45),.09,mat('lamptw',(1,.7,.4),.5,e=25)); 
    R.add((0,0,z+2.80),(4.6,4.6,.12)); [R.add((0,0,z+2.9+.16*i),(4.2-.95*i,4.2-.95*i,.16)) for i in range(4)] if burn<.9 else None
    for f in range(3):                                                                                                    # stairs
        s=1 if f%2==0 else -1; z0=f*2.47; [T.add((s*(-1.5+3.0*i/10),-2.45-.0,z0+.12+2.35*i/10),(.30,.75,.045)) for i in range(11)]
        for y in(-2.83,-2.07): rod((x0-s*1.6,y0+y,z0+.05),(x0+s*1.6,y0+y,z0+2.5),.05,tm); rod((x0-s*1.6,y0+y,z0+.95),(x0+s*1.6,y0+y,z0+3.4),.025,tm)
        T.add((s*1.9,-2.45,z0+2.45),(.8,.8,.06))
    T.make('tower_t',tm,at); W.make('tower_w',pm,at); R.make('tower_r',tarm('tw_tar'),at); rod((x0,y0,z+3.2),(x0,y0,z+6.0),.03,iron)
def pole(x,y,h=7.2,m=None): m=m or bpy.data.materials.get('polem') or wood_('polem',(.13,.09,.06),'obj',2,.4,.85); rod((x,y,-.3),(x+random.uniform(-.1,.1),y,h),.13,m,.09); box((x,y-.12,h-.45),(1.7,.09,.11),m,.004); [lathe([(.012,0),(.03,.02),(.022,.05),(.034,.07),(.01,.10)],bpy.data.materials.get('glassi') or mat('glassi',(.10,.20,.18),.12),(x+u,y-.12,h-.39),16,0) for u in(-.75,-.35,.35,.75)]
def windsock(l,yaw=.5,h=5.5):
    M,L,q=base('sock',(.62,.60,.54),.85); u=N_(M,'ShaderNodeAttribute',attribute_name='band').outputs['Fac']; L.new(mix(M,u,(.62,.59,.52),(.085,.09,.10)),q.inputs['Base Color']); T=N_(M,'ShaderNodeBsdfTranslucent'); T.inputs[0].default_value=(.5,.45,.36,1); x=N_(M,'ShaderNodeMixShader'); x.inputs[0].default_value=.3; L.new(q.outputs[0],x.inputs[1]); L.new(T.outputs[0],x.inputs[2]); L.new(x.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); s=np.linspace(0,1,80)[:,None]; a=(np.arange(40)/40*6.283)[None]; r=(.34-.17*s)*(1+.13*np.sin(a*3+s*9)*s+.07*np.sin(s*34+a)*s); X=2.2*s-.12*s*s; Z=-1.0*s**1.8+.07*np.sin(s*8)*s; V=np.stack([X+0*a,r*np.cos(a),r*np.sin(a)+Z],-1); Rz=rotz(np.full(1,yaw))[0]; npm('sock',V.reshape(-1,3)@Rz.T+np.array(l)+np.array((0,0,h)),wrapF(80,40),M,{'band':np.repeat(((s[:,0]*5).astype(int)%2),40)}); rod(l,(l[0],l[1],h+.5),.05,iron,.035)
# ================= airfield =================
def desert_h(x,y): x,y=np.asarray(x,float),np.asarray(y,float); d=.34*(fbm(x*.09,y*.09,0,4,3)-.5)+.07*(fbm(x*.8,y*.8,0,4,6)-.5)+.022*(fbm(x*5,y*5,0,3,2)-.5); tr=np.exp(-((np.abs(np.abs(x-.10*np.sin(y*.12))-.78))/.14)**2); return d*(.35+.65*smooth(1.6,4,np.abs(x)))-.055*tr*(.7+.5*vn(x*3,y*7))+.012*tr*np.sin(y*48+np.sign(x)*x*9)
def sandm():
    M,L,q=base('sand',(.30,.215,.135),.92,Specular_IOR_Level=.25); P=co(M); a=noi(M,P,.22,9,.65); f=noi(M,P,16,8,.7); b=noi(M,P,2.6,8); c=mix(M,thr(M,a,.35,.65),(.215,.150,.092),(.36,.27,.175)); c=mix(M,thr(M,b,.50,.70,.6),c,(.15,.105,.068)); c=mix(M,thr(M,f,.60,.70,.55),c,(.09,.065,.045)); sx=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,sx.inputs[0]); X_=ma(M,'SUBTRACT',sx.outputs[0],ma(M,'MULTIPLY',ma(M,'SINE',ma(M,'MULTIPLY',sx.outputs[1],.12)),.10)); e=ma(M,'ABSOLUTE',ma(M,'SUBTRACT',ma(M,'ABSOLUTE',X_),.78)); tk=ma(M,'MULTIPLY',thr(M,e,.07,.17,0,1),thr(M,b,.30,.55)); tr=ma(M,'SINE',ma(M,'ADD',ma(M,'MULTIPLY',sx.outputs[1],62.),ma(M,'MULTIPLY',e,55.))); c=mix(M,ma(M,'MULTIPLY',tk,thr(M,tr,.3,.7,.85,.35)),c,(.075,.052,.034)); L.new(c,q.inputs['Base Color']); bump(M,q,[(f,.8,.012),(b,.5,.05),(ma(M,'MULTIPLY',tk,tr),.4,.02)]); return M
def scrub(n=420,seed=6,y1=70,skip=()):
    g=np.random.default_rng(seed); k=150; a=g.random(k)*6.283; e=g.uniform(.15,1.35,k); L_=g.uniform(.25,.62,k); d=np.stack([np.cos(a)*np.cos(e),np.sin(a)*np.cos(e),np.sin(e)],-1); sd=np.stack([-np.sin(a),np.cos(a),0*a],-1)*.006; b=g.normal(0,.05,(k,3))*[1,1,0]; mid=b+d*L_[:,None]*.55+g.normal(0,.03,(k,3)); tip=mid+d*L_[:,None]*.45+g.normal(0,.05,(k,3)); V=[np.stack([b-sd,b+sd,mid+sd*.8,mid-sd*.8],1),np.stack([mid-sd*.8,mid+sd*.8,tip+sd*.4,tip-sd*.4],1)]; lf=[]
    for _ in range(5): c=mid+(tip-mid)*g.random((k,1))+g.normal(0,.03,(k,3)); u=g.normal(0,.012,(k,3)); w=g.normal(0,.012,(k,3)); lf.append(np.stack([c-u,c+w,c+u,c-w],1))
    V=np.concatenate(V+lf).reshape(-1,3); F=np.arange(len(V)).reshape(-1,4); x=g.uniform(-34,34,n); y=-5+(y1+5)*g.random(n)**1.4; ok=(np.abs(x)>2.4)&~np.array([any(abs(p-a)<b and c<q<d for a,b,c,d in skip) for p,q in zip(x,y)]); x,y=x[ok],y[ok]; s=g.uniform(.45,1.25,len(x)); M,L,q=base('scrub',(.075,.080,.042),.8); t=N_(M,'ShaderNodeAttribute',attribute_name='tone').outputs['Fac']; L.new(mix(M,t,(.050,.056,.030),(.155,.125,.070)),q.inputs['Base Color']); many('scrub',V,F,np.stack([x,y,desert_h(x,y)],-1),rotz(g.random(len(x))*6.283),np.stack([s,s,s*g.uniform(.6,1,len(x))],-1),M,sm=False)
def pebbles(n,x0,x1,y0,y1,m,seed=2,lo=.004,hi=.034): g=np.random.default_rng(seed); V,F=ell(8,5); V=V*(1+.35*(vn(V[:,0]*2+5,V[:,1]*2,V[:,2]*2,4)-.5))[:,None]; x,y=g.uniform(x0,x1,n),y0+(y1-y0)*g.random(n)**1.8; r=lo*(hi/lo)**(g.random(n)**2.2); return many('pebbles',V,F,np.stack([x,y,desert_h(x,y)+r*.25],-1),rotr(n),np.stack([r,r*g.uniform(.6,1,n),r*g.uniform(.45,.8,n)],-1),m)
def ridge(y,h,c,seed,x=900,z0=-3,lift=0): u=np.linspace(-x,x,500); t=h*(.25+1.1*fbm(u*.006+seed,0*u,0,6,seed))+lift; V=np.stack([np.r_[u,u],np.full(1000,y),np.r_[0*u+z0,t]],-1); M=bpy.data.materials.new('ridge'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); e=q.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*c,1); q.links.new(e.outputs[0],q.nodes.new('ShaderNodeOutputMaterial').inputs[0]); return npm('ridge',V,np.stack([np.arange(499),np.arange(1,500),np.arange(501,1000),np.arange(500,999)],-1),M,sm=False)
def linkpanel(w,h,m,step=.058,r=.0016):
    "one chain-link panel, woven from zigzag wires, standing on x"
    n=int(w/step); k=int(h/(step/2)); V,F=[],[]; j=np.arange(k+1); z=np.minimum(j*step/2,h)
    for i in range(n+1):
        x=i*step+(j%2)*step*.5; x=np.clip(x-0*x,0,w); y=.0022*np.where(j%2,1,-1); c=np.stack([x,y,z],-1); o=len(V)*0+sum(len(q) for q in V); a=np.arange(4)*1.5708+.785; ring=c[:,None]+np.stack([np.cos(a)*r*1.3,np.sin(a)*r,np.zeros(4)],-1)[None]; V.append(ring.reshape(-1,3)); F.append(wrapF(k+1,4)+o)
        x=i*step-(j%2)*step*.5; x=np.clip(x,0,w); c=np.stack([x,-y,z],-1); o=sum(len(q) for q in V); V.append((c[:,None]+np.stack([np.cos(a)*r*1.3,np.sin(a)*r,np.zeros(4)],-1)[None]).reshape(-1,3)); F.append(wrapF(k+1,4)+o)
    return npm('links',np.concatenate(V),np.concatenate(F),m)
def gate(y=6.,lamp=True,batsign=True):
    "locked double gate across the road at y, 6 m wide. Outside = smaller y. Clear ground 3 m on both sides."
    zi=worn_('zinc',(.34,.35,.35),(.10,.075,.05),(.20,.075,.03),.42,5,'pos',.85,.0,.66,.5,.25,.001); bk=worn_('padbrass',(.45,.30,.11),(.05,.035,.02),(.12,.06,.03),.35,40,'pos',1,.003,.66,.3,.3,.0004); wd=wood_('post',(.20,.14,.085),'obj',2,.7,.85); P=linkpanel(2.9,2.15,zi); X=linkpanel(3.0,2.2,zi); X.location=(0,0,-90)
    for s in(-1,1):
        x0=s*.035; x1=s*2.98; [rod((x,y,.12),(x,y,2.32),.024,zi) for x in(x0,x1)]; [rod((x0,y,z),(x1,y,z),.022,zi) for z in(.14,1.22,2.30)]; rod((x0,y+.012,.14),(x1,y+.012,1.22),.012,zi); q=P if s>0 else P.copy(); q.location=(.06 if s>0 else -2.96,y,.15)
        if s<0: S.collection.objects.link(q)
        box((s*3.18,y,1.75),(.22,.22,3.9),wd,.01); [rod((s*3.07,y,z),(s*2.98,y,z),.016,zi) for z in(.5,1.9)]
        for k in range(6): c=X.copy(); c.location=(s*3.3 if s>0 else -6.3-3*k,y,.05); c.location.x=3.3+3*k if s>0 else -6.3-3*k; S.collection.objects.link(c); rod((s*(6.3+3*k),y,-.2),(s*(6.3+3*k),y,2.65),.035,zi); rod((s*(3.3+3*k),y,2.25),(s*(6.3+3*k),y,2.25),.02,zi)
        for z in(2.40,2.53,2.66): wire((s*3.2,y,z),(s*21,y,z),zi,.02,.0016,0) if 'wire' in globals() else tube([(s*3.2,y,z),(s*12,y,z-.03),(s*21,y,z)],(.0018,)*3,zi,5,8)
    box((0,y,3.42),(6.9,.12,.24),wd,.008); sg=worn_('signp',(.60,.57,.48),(.12,.08,.05),(.14,.06,.03),.55,3,'pos',0,.006,.64,.6,.2,.001); box((0,y-.09,2.97),(2.3,.025,.50),sg,.003); text('RESTRICTED AREA',(0,y-.105,3.06),.185,ink,(1.5708,0,0)); text('NO ADMITTANCE',(0,y-.105,2.85),.115,ink,(1.5708,0,0)); [rod((x,y-.08,3.2),(x,y-.08,3.32),.006,zi) for x in(-1,1)]
    # chain and padlock
    a=np.linspace(0,6.283,15)
    def link(c,yaw,tilt): R=Matrix.Translation(c)@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(tilt,4,'Y'); tube([tuple(R@Vector((.024*math.cos(q),0,.015*math.sin(q)))) for q in a],[.0042]*15,zi,6,2,'link')
    for z in(1.12,1.17): 
        for i in range(12): t=i/11; th=-2.6+5.2*t; link((.074*math.sin(th),y-.066*math.cos(th),z+.02*math.sin(t*5)),th,1.57*(i%2)*0+.0) if i%2 else link((.074*math.sin(th),y-.066*math.cos(th),z+.02*math.sin(t*5)),th,.2)
    for i in range(4): link((.012*(i%2),y-.078,1.105-i*.034),1.57*(i%2),1.5708)
    lk=box((.0,y-.085,.925),(.062,.030,.058),bk,.006); tube([(-.02,y-.085,.95),(-.02,y-.085,.985),(0,y-.085,1.003),(.02,y-.085,.985),(.02,y-.085,.95)],(.0055,)*5,zi,8,5); ball((0,y-.1005,.918),.006,ink,(1,.3,1.6))
    if lamp:
        rl=mat('warn',(1,.004,.004),.3,e=14); b=(3.18,y-.17,2.45); lathe([(.0,.17),(.03,.165),(.05,.13),(.055,.03),(.05,0)],rl,b,24,0); lathe([(.065,0),(.075,-.03),(.03,-.06)],zi,b,24); [tube([(b[0]+.062*math.cos(q),b[1]+.062*math.sin(q),b[2]),(b[0]+.064*math.cos(q),b[1]+.064*math.sin(q),b[2]+.13),(b[0],b[1],b[2]+.19)],(.003,)*3,zi,6,5) for q in np.arange(6)*1.047]; point((b[0],b[1]-.12,b[2]+.08),14,(1,.02,.01),.05)
    if batsign: rod((-1.1,y-.105,2.715),(1.1,y-.105,2.715),.006,zi); put(bat(eye=.5,seed=1,fur=.5),(-.42,y-.105,2.712),.1,1.15)
def jeepbits(cam,mirror=True,yaw=0.):
    "bonnet edge, windscreen frame and wing mirror just under the lens"
    od=worn_('olive',(.075,.080,.040),(.10,.075,.045),(.16,.10,.06),.50,5,'obj',0,.004,.62,.5,.25,.001); bl=worn_('blackst',(.02,.02,.02),(.10,.08,.05),(.15,.08,.04),.5,12,'obj',.3,.002,.62,.3); c=Vector(cam)
    box(c+Vector((.10,1.05,-.70)),(1.15,1.1,.10),od,.03,(-.04,0,0)); [ball(c+Vector((x,.62+.2*i,-.648+.0)),.008,od,(1,1,.4)) for x in(-.40,.60) for i in range(5)]; box(c+Vector((.10,1.0,-.645)),(.02,1.0,.02),od,.004); box(c+Vector((.44,.95,-.632)),(.05,.17,.03),bl,.008); tube([c+Vector((.44,.84,-.60)),c+Vector((.44,.95,-.575)),c+Vector((.44,1.06,-.60))],(.008,)*3,bl,8,6)
    if mirror:
        l=c+Vector((-.185,.62,-.185)); ms=mat('mirror',(.62,.65,.66),.03,1.); mn=ms.node_tree; ms.node_tree.links.new(thr(ms,noi(ms,co(ms,'obj'),34,8,.7),.40,.70,.62,.10),mn.nodes['Principled BSDF'].inputs['Roughness']); D=Matrix.Translation(l)@Matrix.Rotation(-.60,4,'Z')@Matrix.Rotation(.30,4,'X')@Matrix.Rotation(1.5708,4,'X'); q=lathe([(.0,.0),(.070,.0)],ms,(0,0,0),48,0); q.matrix_basis=D@Matrix.Translation((0,0,.004)); q=lathe([(.070,.006),(.076,.004),(.077,-.004),(.066,-.020),(.035,-.032),(.0,-.035)],od,(0,0,0),48,.0015); q.matrix_basis=D; b=l+Vector((-.012,.032,0)); tube([b,b+Vector((-.03,.03,-.03)),b+Vector((-.05,.05,-.20)),b+Vector((-.03,.10,-.47))],(.010,.009,.009,.011),bl,10,8); ball(b,.016,bl)
BLD=[('barracks_a',(-9.2,20,0),8.4,19,5.3,2.3,.0,2,False),('barracks_b',(-10.2,47,0),8.4,19,5.3,2.3,.0,2,False),('office',(11.0,21,0),7.4,11,3.1,1.7,-.05,1,False),('hangar_a',(17.5,46,0),20,24,7.6,3.6,-.10,1,True),('hangar_b',(19.0,84,0),20,24,7.6,3.6,-.10,1,True)]
def airfield(burning=False,which=('barracks_a','tower','hangar_a','barracks_b','hangar_b'),fence=False,jeep=True,cam=(-.5,3.2,1.62),day=False,smoke_=True,ruin=False,engines=False):
    """wooden airfield on the desert, road up the middle. Units m. Standing room: the whole road x -2.2..2.2, y 1..60, and x -4..9, y 8..18.
    burning=True sets the named buildings alight; fence=True adds the locked gate at y=6 (gate()); day=True for the film-crew shots. Flames, smoke and embers run off the frame number."""
    sd=sandm(); grid(-60,60,-9,150,520,1100,desert_h,sd,'desert',2.0); pebbles(9000,-9,9,-3.5,26,sd); far=mat('farsand',(.13,.095,.065),.95); box((0,560,-.5),(1700,900,.1),far,0)
    if day: sky((.62,.58,.50),(.16,.28,.52),(.5,-.6,.7),(1,.95,.85),.6,120,.9,.35); sun((.62,-.55,.72),4.6,(1,.92,.78),.6); ridge(480,30,(.36,.36,.40),3); ridge(330,13,(.33,.27,.21),8)
    else:
        sky((.150,.115,.100),(.012,.024,.055),(-.55,1,.015),(.36,.21,.12),.8,9,1.7 if not burning else .55,.55); k=1.5 if not burning else .5; ridge(480,40,(.036*k,.040*k,.060*k),3); ridge(330,17,(.018*k,.019*k,.027*k),8); sun((-.62,.80,.24),1.5 if not burning else .15,(1,.62,.38),6); area((8,-16,17),(0,18,0),9500 if not burning else 1500,10,(.42,.55,1))
    lights={'barracks_a':(1,),'office':(0,),'barracks_b':()}
    if ruin: ruins()
    if engines: [engine((x,1.35+.25*(k%2),0),0) for k,x in enumerate((-2.25,0.,2.25))]
    for i,(n,at,w,l,h,r,yw,fl,big) in enumerate(BLD):
        if ruin: continue
        on=burning and n in which; house(at,w,l,h,r,yw,fl,.80 if on else 0.,(.50,.45,.34) if not big else (.44,.41,.33),big=big,seed=i+3,name=n,lamp=not burning,lit=lights.get(n,()) if not burning else ())
        if on:
            f=Vector((at[0]+math.sin(-yw)*l*.5,at[1]+l*.5,0)); flames((f.x,f.y,.2),(w*1.10,l*1.06,(h+r)*1.75),3.6 if not big else 2.6,.55 if not big else .36,.22,i,yw); firelight((f.x,at[1]+1.6,h*.5),5200*(2.6 if big else 1)); firelight((f.x,at[1]-2.2,h+r*.6),9000*(2.4 if big else 1),1.6); firelight((f.x*.8,f.y,h+r+3),12000,2.5); embers((f.x,at[1]+3,h),(w,l*.5,17),240,.38,i); smoke_ and smoke((f.x,f.y,h*.8),(38,18,46),(.42,.04),.42,.17,i,.13)
    on=burning and 'tower' in which; None if ruin else tower(burn=.72 if on else 0.)
    if on: flames((3.4,30,7.1),(6.4,6.4,9.5),7.5,.62,.25,9,0,4.2,.30); flames((3.4,30,.3),(4.6,4.6,8),4.,.8,.2,11,0,4.,.42); firelight((3.4,27.2,9.0),9000,1.2); firelight((3.4,30,13.5),7000,1.6); firelight((3.4,26.6,3.0),1500,.8); embers((3.4,30,9),(5,5,16),420,.38,31); smoke_ and smoke((3.4,30,14),(26,14,36),(.42,.03),.40,.2,17,.12)
    P=[(-4.6,3+i*17) for i in range(6)]; [pole(*p) for p in P]; wm=mat('wirem',(.02,.02,.022),.5)
    for a,b in zip(P[:-1],P[1:]):
        for u in(-.75,-.35,.35,.75): A,B=Vector((a[0]+u,a[1]-.12,6.9)),Vector((b[0]+u,b[1]-.12,6.9)); tube([A,A.lerp(B,.25)-Vector((0,0,.40)),A.lerp(B,.5)-Vector((0,0,.55)),A.lerp(B,.75)-Vector((0,0,.40)),B],(.007,)*5,wm,5,5)
    windsock((7.2,15.5,0),.35); scrub(520,skip=[(b[1][0],b[2]/2+.6,b[1][1]-.5,b[1][1]+b[3]+1) for b in BLD]+[(3.4,3.2,26,34)]); wd=bpy.data.materials.get('polem')
    for i,(x,y,z,a) in enumerate(((5.1,12.2,0,.2),(5.75,12.5,0,-.3),(5.35,12.35,.46,.5),(-5.9,15.2,0,.1))): box((x,y,z+.23+float(desert_h(x,y))),(.62,.46,.44),pine('crate%d'%i,(.33,.24,.14)),.006,(0,0,a)); [box((x,y,z+.23+float(desert_h(x,y))+d),(.64,.48,.05),bpy.data.materials['crate%d'%i],.004,(0,0,a)) for d in(-.17,.17)]
    if fence: gate()
    if jeep: jeepbits(cam)
    if burning: box((0,28,5),(70,62,11),volm('airdust',.0028,None,(1,.9,.8)),0)
    elif not day: box((0,30,3),(70,66,6.6),volm('airdust',.004,None,(1,.92,.85)),0)
    S.cycles.volume_bounces=0; setattr(S.cycles,'volume_biased',True) if hasattr(S.cycles,'volume_biased') else None; S.cycles.volume_step_rate=2.; S.cycles.volume_max_steps=256
# ================= after the fire, fire engines, ice tray =================
def ruins():
    "what is left: black posts, one chimney, thin smoke. Same ground as the barracks and the tower."
    g=np.random.default_rng(9); m=pine('ruinw',(.10,.075,.05),1.05,zh=4); P=Pile()
    for cx,y0,w,l in((-5.2,12,6.5,16),(4.6,17,7,14),(-6,36,8,18)):
        for x in np.arange(-w/2,w/2+.1,1.05):
            for y in np.arange(0,l,1.5):
                if abs(x)>w/2-.6 or g.random()<.22: h=g.uniform(.4,3.4)*(g.random()<.8)+.25; P.add((cx+x+g.normal(0,.08),y0+y,h/2),(.14,.14,h),g.normal(0,.2),g.normal(0,.06))
        for _ in range(46): P.add((cx+g.uniform(-w/2,w/2),y0+g.uniform(0,l),g.uniform(.06,.3)),(g.uniform(1,3.4),.12,.10),g.uniform(0,3.1),g.normal(0,.12))
        npm('ash',(lambda X,Y:np.stack([X,Y,desert_h(X,Y)+.02+.10*fbm(X*1.3,Y*1.3,0,3,7)],-1).reshape(-1,3))(*np.meshgrid(np.linspace(cx-w/2-.6,cx+w/2+.6,60),np.linspace(y0-.6,y0+l+.6,90))),gridF(90,60),worn_('ashm%d'%int(y0),(.035,.032,.030),(.10,.095,.09),(.16,.15,.14),.95,1.5,'pos',0,0,.6,.4,.6,.01))
    P.make('ruin',m); bk=worn_('chim',(.13,.058,.038),(.015,.013,.012),(.20,.13,.10),.9,3); C=Pile(); [C.add((2.9+((k%2)-.5)*.02+sx*.27,19,.06+k*.115),(.26,.80,.105),0) for k in range(44) for sx in(-1,1) if k<41 or g.random()<.5]; C.make('chimney',bk)
    [smoke((x,y,.3),(12,7,20),(.38,.02),.32,.42,k,.10,.20) for k,(x,y) in enumerate(((-4.6,15),(4.4,21)))]; embers((-4.6,14,.2),(5,5,.5),60,0,3,(.006,.018)); embers((4.4,20,.2),(5,5,.5),60,0,6,(.006,.018)); firelight((-4.6,14.5,.6),420,.5); firelight((4.4,20,.6),420,.5)
def engine(l,yaw=0.,lights=True):
    "1940s open fire engine, nose toward +y, 2 m wide, nose 2.6 m in front of l"
    rd=getmat('engred',lambda:worn_('engred',(.42,.006,.008),(.05,.012,.010),(.10,.05,.03),.26,4,'obj',0,.004,.70,.35,.12,.001)); cr=getmat('engchrome',lambda:mat('engchrome',(.62,.60,.56),.16,1.)); bk=getmat('engblk',lambda:mat('engblk',(.012,.012,.012),.6)); hl=getmat('headl',lambda:mat('headl',(1,.86,.62),.3,e=24)); br=getmat('engbrass',lambda:worn_('engbrass',(.60,.40,.14),(.05,.035,.02),(.12,.06,.03),.22,9,'obj',1,.002,.70)); o=[]
    o+=[box((0,1.75,1.02),(.86,1.55,.62),rd,.09),box((0,1.75,1.36),(.70,1.50,.12),rd,.05),box((0,.70,1.05),(1.60,.75,.72),rd,.05),box((0,-1.3,1.05),(1.80,3.3,.85),rd,.04),box((0,.2,.52),(.95,5.0,.16),bk,.02),box((0,2.62,.50),(1.95,.10,.17),cr,.03),box((0,2.53,1.02),(.70,.05,.66),cr,.04)]
    o+=[box((x,2.565,1.02),(.022,.03,.58),bk,.004) for x in np.linspace(-.28,.28,9)]; o+=[box((0,.98,1.72),(1.45,.03,.52),getmat('pane2',lambda:mat('pane2',(.02,.03,.035),.05)),.01,(.2,0,0))]
    for sx in(-1,1):
        o+=[tube([(sx*.80,1.85+.56*math.cos(t),.44+.52*math.sin(t)) for t in np.linspace(-.1,3.0,12)],[.13]*12,rd,14,3,'fender'),box((sx*.82,.35,.50),(.34,1.7,.05),bk,.01),ball((sx*.55,2.46,1.10),.145,cr,(1,.9,1)),rod((sx*.72,.98,1.40),(sx*.72,.90,2.0),.018,cr)]; q=lathe([(0,.02),(.11,.01),(.125,.0)],hl if lights else cr,(0,0,0),32,0); q.matrix_basis=Matrix.Translation((sx*.55,2.585,1.10))@Matrix.Rotation(-1.5708,4,'X'); o.append(q)
        for y in(1.85,-1.7): q=lathe([(0,.07),(.10,.07),(.20,.03),(.24,.09),(.36,.105),(.42,.08),(.43,0),(.42,-.08),(.36,-.10)],bk,(0,0,0),40,0); q.matrix_basis=Matrix.Translation((sx*.80,y,.43))@Matrix.Rotation(sx*1.5708,4,'Y'); o.append(q)
        o+=[rod((sx*(.98+0*z),-2.9,1.55+z),(sx*.98,.9,1.55+z),.030,getmat('ladw',lambda:wood_('ladw',(.40,.27,.13)))) for z in(0,.34)]+[rod((sx*.98,y,1.55),(sx*.98,y,1.89),.016,bpy.data.materials['ladw']) for y in np.arange(-2.7,.9,.32)]
    q=lathe([(.0,.20),(.03,.20),(.055,.17),(.065,.09),(.10,.02),(.105,0),(.098,0)],br,(0,0,0),40,.003); q.matrix_basis=Matrix.Translation((.0,2.20,1.50)); o+=[q,rod((0,2.2,1.42),(0,2.2,1.5),.02,cr),tube([(-.13,2.2,1.42),(-.13,2.2,1.72),(0,2.2,1.78),(.13,2.2,1.72),(.13,2.2,1.42)],(.012,)*5,cr,8,5)]; bpy.context.view_layer.update(); M4=Matrix.Translation(l)@Matrix.Rotation(yaw,4,'Z')
    for q in o: q.matrix_basis=M4@q.matrix_basis
    if lights: [spot(M4@Vector((sx*.55,2.68,1.10)),M4@Vector((sx*.5,9,.55)),320,46,(1,.84,.60),.7,.09) for sx in(-1,1)]
def getmat(n,f): return bpy.data.materials.get(n) or f()
def icetray(empty=()):
    "metal ice tray, 2 x 6, one sleeping bat in each square; empty = square numbers left free. Table top z=0, tray middle (0,0)."
    al=worn_('traym',(.42,.44,.45),(.16,.17,.18),(.60,.62,.63),.34,22,'pos',1,.0008,.60,.5,.25,.0004); sn=mat('frostp',(.78,.85,.92),.75); tb=worn_('coldt',(.075,.082,.088),(.03,.03,.03),(.17,.18,.19),.42,9,'pos',.6,0,.62,.5,.2,.0006); box((0,0,-.02),(2,2,.04),tb,0); W,D,h=.058,.118,.036; x0=-3*W; g=np.random.default_rng(3)
    box((0,0,.004),(6*W+.02,2*D+.02,.006),al,.002); [box((x0+i*W,0,h/2+.004),(.0018,2*D,h-.004),al,.0004) for i in range(1,6)]; box((0,0,h/2+.004),(6*W,.0018,h-.004),al,.0004)
    [box((0,sy*(D+.006),h/2+.004),(6*W+.024,.0025,h+.008),al,.001,(sy*-.12,0,0)) for sy in(-1,1)]; [box((sx*(3*W+.006),0,h/2+.004),(.0025,2*D+.02,h+.008),al,.001,(0,sx*.12,0)) for sx in(-1,1)]; tube([(3*W-.01,0,h+.008),(3*W+.02,0,h+.020),(3*W+.075,0,h+.022),(3*W+.095,0,h+.012)],(.006,.007,.008,.006),al,12,6)
    K=[bat(eye=0.,seed=k,head=a,fur=.5) for k,a in((1,.5),(2,-.45),(3,.15))]
    for i in range(12):
        c,row=i%6,i//6; x=x0+(c+.5)*W; y=(row-.5)*D
        if i in empty: continue
        put(K[g.integers(3)],(x+g.normal(0,.0015),y+.050,.026),g.normal(0,.05),.94,-1.5708)
    V,F=ell(6,4); n=5200; x,y=g.uniform(-3*W-.03,3*W+.03,n),g.uniform(-D-.03,D+.03,n); z=np.where((np.abs(x)<3*W)&(np.abs(y)<D),.008,.0005); r=.00018+.0010*g.random(n)**3; many('icegrit',V,F,np.stack([x,y,z],-1),rotr(n),r,sn); n=4200; k=g.integers(0,7,n); many('icerim',V,F,np.stack([x0+k*W+g.normal(0,.0011,n),g.uniform(-D,D,n),h+.0018-np.abs(g.normal(0,.004,n))],-1),rotr(n),.0002+.0007*g.random(n)**2,sn)
    world((.02,.03,.045),.5); area((-.45,.35,.55),(0,0,0),7,.22,(.66,.82,1)); spot((.5,-.45,.55),(0,0,.02),14,40,(1,.86,.70),.8,.05); box((0,0,.10),(.9,.7,.19),volm('coldsteam',.9,(9,(1,1,.6),.50,.72),(.9,.95,1)),0); S.cycles.volume_bounces=0
# ================= cameras: name -> (set, camera args for shoot) =================
def studio(**k):
    world((.02,.024,.03),.5); put(bat(**k),(0,0,1)); rod((-.3,0,1.0),(.3,0,1.0),.0045,wood_('stick',(.12,.08,.05))); spot((-.35,-.5,1.15),(0,0,.95),44,30,(1,.90,.78),.7,.03); spot((.3,.35,1.05),(0,0,.95),5,40,(.6,.75,1),.8,.05)
VIEWS={
 'bat':(lambda:studio(eye=.6,capsule=False),((.0,-.36,.945),(0,0,.945),70,.34,11)),
 'bat_side':(lambda:studio(eye=1.,capsule=False),((.22,-.27,.93),(0,0,.945),70,.34,11)),
 'bat_face':(lambda:studio(eye=.7,yawn=.8),((.03,-.20,.905),(0,-.003,.915),90,.185,11)),
 'bat_fly':(lambda:studio(eye=1.,pose=.35),((.0,-.6,.945),(0,0,.955),60,.6,8)),
 'beam_bat':(beam,((.015,-.36,2.525),(.004,0,2.535),62,.335,5.6)),
 'beam':(beam,((.30,-.62,2.36),(-.03,.30,2.47),36,.72,4)),
 'dusk':(airfield,((-.5,3.2,1.62),(.9,20,3.5),27,14,5.6)),
 'burning':(lambda:airfield(True),((-.5,3.2,1.62),(.9,20,4.6),27,14,5.6)),
 'gate':(lambda:airfield(True,('barracks_a','tower'),True,False),((.55,1.9,1.35),(-.1,8,2.05),27,4.2,4)),
 'gate_in':(lambda:airfield(True,('barracks_a','tower'),True,False,smoke_=False,engines=True),((.22,10.7,1.62),(0,6,1.82),27,4.7,4)),
 'gate_engines':(lambda:airfield(True,('barracks_a','tower'),True,False,engines=True),((-2.6,4.9,1.5),(.9,5.2,1.18),24,2.8,5.6)),
 'ruin':(lambda:airfield(fence=True,jeep=False,ruin=True),((-.30,4.95,2.02),(-.05,9,2.12),25,3,8)),
 'bat_wake':(lambda:beam(6,True,dict(eye=1.)),((-.155,-.075,2.512),(.012,-.010,2.503),58,.150,5)),
 'icetray':(icetray,((.03,-.33,.42),(0,-.005,.01),44,.51,8)),
 'day':(lambda:airfield(day=True,jeep=False),((-.3,-2.4,1.62),(.6,20,3.2),27,14,8)),
 'cave':(cave,((0,-2.,2.72),(0,3.,3.12),26,2.2,4)),
 'cave_near':(cave,((.0,-2.,2.80),(-.05,-.75,3.36),52,1.5,8)),
}
def view(name): f,c=VIEWS[name]; f(); shoot('v12_'+name,*c,6)
if __name__=='__main__': view(os.environ.get('SC','bat'))
