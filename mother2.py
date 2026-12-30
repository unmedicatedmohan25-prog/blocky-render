# the mother: real woman, simulated wool coat, strand hair, holding a cotton baby dress up to a closed ward door
# SC=bake solves body + cloth once and writes lib/mother.blend; SC=door / side / hand light and shoot it. SC=wb... are fast clay checks.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import people; people.LIB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'lib','woman.blend')
from people import *
N=os.environ.get('SC','door'); HERE=os.path.dirname(os.path.abspath(__file__)); LIBO=HERE+('/raw' if os.environ.get('CI') else '/lib'); os.makedirs(HERE+'/raw',exist_ok=True)
import time; T0=time.time()
def say(*a): print('::',*a,round(time.time()-T0,1))
class Woman(Person):
    "Person with the re-rigged body from mrig.py: separate high-detail head and hands that follow the same bones"
    def __init__(s,name='woman'):
        super().__init__('female',name); s.hi={k:s.o[k] for k in('hands','head')}
        for o in s.hi.values():
            me=o.data; me.shade_smooth(); a=me.attributes.new('rest','FLOAT_VECTOR','POINT'); c=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',c); a.data.foreach_set('vector',c)
    def simulate(s,*a,**k):
        s._post=[]; pb=s.rig; hi=dict(s.hi)
        # freeze the detailed parts from the same final pose the base class freezes the body in
        keep=[(n,o) for n,o in hi.items()]; T={b.name:b.matrix_basis.copy() for b in s.pb}; s.up(); dg=bpy.context.evaluated_depsgraph_get(); out={}
        for n,o in keep:
            me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); q=bpy.data.objects.new(s.name+'_'+n,me); S.collection.objects.link(q); q.matrix_world=o.matrix_world; q.parent=s.root; out[n]=q; bpy.data.objects.remove(o)
        s.H={b.name:(b.head.copy(),b.tail.copy()) for b in s.pb}; s.hi=out; return super().simulate(*a,**k)
def pose(p):
    p.hips(dz=.036,dx=-.022); p.turn('hips',(0,1,0),-3.0); p.turn('spine',(0,1,0),2.5); p.turn('spine',(1,0,0),4); p.turn('chest',(1,0,0),6); p.turn('chest',(0,1,0),2); p.turn('chest',(0,0,1),6)
    p.leg('R',(-.080,.036,.126),(-.12,-1,.45),(-.022,-.105,-.088)); p.leg('L',(.120,-.030,.126),(.16,-1,.42),(.045,-.100,-.088))
    for S_,g in(('R',-1),('L',1)): p.aim('toe.'+S_,p.pb['toe.'+S_].head+Vector((g*.012,-.055,-.004)))
    p.turn('neck',(1,0,0),14); p.turn('head',(1,0,0),17); p.turn('head',(0,1,0),-5); p.turn('head',(0,0,1),8)
    p.turn('clav.L',(0,1,0),-7); p.turn('clav.R',(0,1,0),4)
    p.reach('L',(.225,-.455,1.385),(.50,.05,.60),(-.10,-1,.04),(-1,-.12,.0)); p.curl('L',thumb=62,each=(80,86,90,94))
    p.reach('R',(-.075,-.185,1.175),(-.62,.10,.80),(.62,.02,.75),(.10,1,.12)); p.curl('R',each=(14,17,20,26),thumb=18)
def clay(name,c,d,sc,w=600,h=900,col='MATERIAL'):
    q=bpy.data.cameras.new('c'); q.type='ORTHO'; q.ortho_scale=sc; o=bpy.data.objects.new('c',q); d=Vector(d).normalized(); o.location=Vector(c)+d*4; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); S.camera=o
    r=S.render; r.engine='BLENDER_WORKBENCH'
    if os.environ.get('CI'): r.engine='CYCLES'; S.cycles.samples=12; S.cycles.use_denoising=True; world((.8,.85,.9),.35); spot(o.location+Vector((2,1,3)),c,1600,40); name='wb_'+name
    r.resolution_x=w; r.resolution_y=h; r.resolution_percentage=100; S.display.shading.color_type=col; S.display.shading.show_cavity=True; S.display.shading.light='STUDIO'; r.filepath=os.path.join(HERE,'raw' if os.environ.get('CI') else 'look_mother/wb',name+'.png'); bpy.ops.render.render(write_still=True)
if N=='wbpose':
    p=Woman('mum'); pose(p); p.up(); H_=np.isin(p.dom,[d for d in set(p.dom) if d=='head' or any(k in d for k in('hand','index','middle','ring','little','thumb'))])
    say('posed'); c=(0,-.05,.85); p.body.hide_render=False
    clay('a',c,(.75,1,.1),1.8); clay('b',c,(1,0,0),1.8); clay('c',c,(0,-1,0),1.8); h=p.pb['middle1.L'].head; clay('d',h,(1,.6,.3),.24,900,900); clay('e',h,(-1,-.2,.2),.24,900,900); clay('f',p.pb['hand.R'].tail,(-.3,-1,.2),.3,900,900)

# ---------- bakes (run once, then every shot only loads the result) ----------
def freeze(o,name=None):
    "object -> plain mesh as it looks at the current frame"
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); q=bpy.data.objects.new(name or o.name+'_f',me); S.collection.objects.link(q); q.matrix_world=o.matrix_world.copy(); return q
def skirt(p,o,z0,hem,rows=54,flare=1.2,back=1,folds=11,deep=.11):
    "grow a full skirt from the clean seam at height z0 of a garment (ignores the sleeves), folds already started"
    bm=bmesh.new(); bm.from_mesh(o.data); dl=bm.verts.layers.deform.active; rl=bm.verts.layers.float_vector['rest']; gi=p.body.vertex_groups['hips'].index
    ring=list({v for e in bm.edges if e.is_boundary for v in e.verts if abs(v.co.x)<.2 and abs(v.co.z-z0)<.035}); C=sum((v.co for v in ring),Vector())/len(ring); ring.sort(key=lambda v:math.atan2(v.co.x-C.x,-(v.co.y-C.y))); n=len(ring); A=[math.atan2(v.co.x-C.x,-(v.co.y-C.y)) for v in ring]; P=[v.co.copy() for v in ring]; prev=ring; rg=random.Random(3); ph=[rg.uniform(0,6.28) for _ in range(3)]; nf=[]
    for j in range(1,rows+1):
        t=j/rows; cur=[]
        for a,q in zip(A,P):
            r=Vector((q.x-C.x,q.y-C.y,0)); f=1+flare*t**.72*(1+(back-1)*max(0,-math.cos(a)))*(1+deep*math.sin(a*folds+ph[0]+.5*math.sin(3*a+ph[1]))+.5*deep*math.sin(a*(folds+6)+ph[2])); w=Vector((C.x+r.x*f,C.y+r.y*f*(1+.12*t),q.z*(1-t)+hem*t)); v=bm.verts.new(w); v[dl][gi]=1.; v[rl]=w; cur.append(v)
        nf+=[bm.faces.new((prev[i],prev[(i+1)%n],cur[(i+1)%n],cur[i])) for i in range(n)]; prev=cur
    bm.normal_update()
    if sum(f.normal.dot(f.calc_center_median()-C) for f in nf)<0: bmesh.ops.reverse_faces(bm,faces=nf)
    bm.normal_update(); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); print('::waist ring',n)
def bakecoat():
    p=Woman('mum'); p.scalpdata(); pose(p); wl=mat('coatwool',(.2,.16,.12),.9); TR=['hips','spine','chest','neck','thigh.L','thigh.R']+[b+s for b in('clav','uarm','farm') for s in('.L','.R')]
    def keep(c): return c.z<1.408 and c.z>.80 and not(abs(c.x)>.27 and c.z<.880)
    def ease(c):
        a=abs(c.x)
        if a>.215: return .015+.009*min(1,max(0,(1.25-c.z)/.35))          # sleeve widens to the cuff
        return .012+.012*min(1,max(0,(c.z-1.07)/.10))
    j=p.garment('coat',wl,TR,keep,ease=ease,smooth=30,cuts=[((0,0,1.055),(0,0,1))],hole=lambda c:c.z<1.055 and abs(c.x)<.185,mass=.62,bend=3.2,shrink=-.035,thick=.004,quality=6)
    skirt(p,j['o'],1.055,.330,rows=54,flare=1.22,back=1.15); say('coat',len(j['o'].data.vertices))
    def pins(g,c):
        if c.z>1.375 and abs(c.x)<.10: return 1
        if abs(c.z-1.058)<.024 and abs(c.x)<.22: return .85
        if abs(c.x)>.27 and c.z<.905: return .35
        if c.z>1.31 and abs(c.x)<.17: return .10
        return 0
    p.simulate(24,24,pins=pins); say('sim'); import json
    H=dict(H={k:[list(a),list(b)] for k,(a,b) in p.H.items()},M={k:[list(r) for r in m] for k,m in p.M.items()}); keepo={p.body,j['o'],p.hi['hands'],p.hi['head'],*p.eyes}; names=dict(body=p.body.name,coat=j['o'].name,hands=p.hi['hands'].name,head=p.hi['head'].name,eyeL=p.eyes[0].name,eyeR=p.eyes[1].name)
    for k,n in names.items(): o=bpy.data.objects[n]; o.parent=None; o.name='mo_'+k; o.data.materials.clear()
    p.body['info']=json.dumps(H); os.makedirs(HERE+'/raw',exist_ok=True); bpy.data.libraries.write(LIBO+'/mother_coat.blend',keepo,compress=True); say('saved'); return p
if N=='bakecoat':
    bakecoat(); c=(0,-.05,.85); clay('a',c,(.75,1,.1),1.8); clay('b',c,(1,0,0),1.8); clay('c',c,(0,-1,0),1.8); clay('d',c,(-.3,1,0),1.8); clay('e',(.05,0,1.2),(.6,1,.3),.7,700,900)
# ---------- the baby dress: two joined panels of cotton with real gathers, hung on a small wooden hanger and simulated ----------
def shz(x): x=abs(x); return -.030*(x/.095)**1.35                              # line of the hanger shoulders
def hangerbar(m): return tube([(x,0,shz(x)-.0062+(.0022 if abs(x)>.09 else 0)) for x in(-.098,-.085,-.055,-.025,0,.025,.055,.085,.098)],(.0035,.0060,.0064,.0068,.0074,.0068,.0064,.0060,.0035),m,n=16,sub=6,name='hanger')
def hookwire(m,top=.112,r=.0145):
    "steel hook: straight neck that the hand closes round, then the curl"
    P=[(0,0,-.004),(0,0,.03),(0,0,.06),(0,0,top-.012)]+[(r-r*math.cos(a),0,top+r*math.sin(a)) for a in[i/9*3.9 for i in range(1,10)]]; return tube(P,[.0014]*len(P),m,n=10,sub=5,name='hook')
NK=.034
def neckz(x,front): return -(.033 if front else .013)*math.sqrt(max(0,1-(x/NK)**2))
def dressmesh(m):
    nk=NK
    WT=-.150; HEM=-.405; NU=132
    def hw(z):
        if z>-.075: return .098
        if z>WT: return .098+(.108-.098)*(-.075-z)/(-.075-WT)*1
        t=(WT-z)/(WT-HEM); return .108+.062*t**.85
    zs=[-.075*(i/14) for i in range(15)]+[-.075+(WT+.075)*(i/14) for i in range(1,15)]+[WT+(HEM-WT)*(i/48) for i in range(1,49)]; bm=bmesh.new(); rl=bm.verts.layers.float_vector.new('rest'); F=[];B=[]; rg=np.random.default_rng(5); ph=np.cumsum(rg.uniform(.7,1.3,400)); 
    def fold(x,z,s):
        if z>WT+.012: return .0007*math.sin(x*420+s)*max(0,1-(z-WT)/.05)
        t=min(1,(WT+.012-z)/.05); k=x/hw(z)*13; i=int(k+200); f=math.sin((ph[i]+(ph[i+1]-ph[i])*(k+200-i))*3.0+s*1.7); return f*(.0040*t+.0075*max(0,(WT-z)/(WT-HEM)))
    for z in zs:
        rf=[];rb=[]
        for i in range(NU+1):
            u=-1+2*i/NU; x=u*hw(z); d=(.030+.018*max(0,(WT-z)/(WT-HEM)))*max(0,1-u*u)**.5; zz=z+shz(x)*max(0,1+z/.075)*1.0+(.0035 if z>-.075 else 0)
            for s,r in((-1,rf),(1,rb)):
                zz=z+shz(x)*max(0,1+z/.075)+(.0035 if z>-.075 else 0)+(neckz(x,s<0)*(1+z/.055) if z>-.055 else 0); y=s*d*(min(1,.04+(-z)/.045))+fold(x,z,s)*(1-u**8); v=bm.verts.new((x,y if abs(u)<1 else 0,zz)); r.append(v); v[rl]=(x+(0 if s<0 else .7),y,z)
        F.append(rf);B.append(rb)
    # sleeves: small puffs growing from the arm hole
    SL=[]
    for sd in(-1,1):
        e=0 if sd<0 else NU
        for P,s in((F,-1),(B,1)):
            rows=[[P[j][e] for j in range(0,15)]]
            for c in range(1,17):
                t=c/16; col=[]
                for j in range(15):
                    a=P[j][e].co; w=j/14; pf=.020*math.sin(min(1,t*1.12)*math.pi)**.8*math.sin(math.pi*w)**.7+.0025*math.sin(j*2.4+s)*math.sin(math.pi*w); y=s*pf+s*.010*math.sin(math.pi*w)
                    v=bm.verts.new((a.x+sd*(.058*t*(1-.25*w)),y,a.z-.034*t+(.016*math.sin(math.pi*t)*(1-w)))); v[rl]=(a.x+sd*.058*t+(0 if s<0 else .7),.3,a.z); col.append(v)
                rows.append(col)
            SL.append(rows)
    for R in(F,B):
        for j in range(len(zs)-1):
            for i in range(NU):
                bm.faces.new((R[j][i],R[j][i+1],R[j+1][i+1],R[j+1][i]))
    for rows in SL:
        for c in range(len(rows)-1):
            for j in range(14): bm.faces.new((rows[c][j],rows[c+1][j],rows[c+1][j+1],rows[c][j+1]))
    # sew shoulders, side seams below the arm hole, sleeve top and bottom
    mp={}
    for i in range(NU+1):
        if abs(F[0][i].co.x)>=nk-.002: mp[B[0][i]]=F[0][i]
    for j in range(len(zs)):
        for e in(0,NU):
            if j>=14 or j==0: mp[B[j][e]]=F[j][e]
    for k in(0,2):
        for c in range(1,17):
            for j in(0,14): mp[SL[k+1][c][j]]=SL[k][c][j]
    bmesh.ops.weld_verts(bm,targetmap=mp); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); return M_(bm,m,'dress')
def bakedress():
    wd=mat('w',(.4,.25,.12)); h=hangerbar(wd); hk=hookwire(wd); d=dressmesh(mat('cot',(.8,.8,.78))); say('dress',len(d.data.vertices)); d.data.update()
    collide(h,.0015); h.collision.cloth_friction=40; vg=d.vertex_groups.new(name='pin')
    for v in d.data.vertices:
        c=v.co
        if c.z>shz(c.x)-.004 and .032<abs(c.x)<.094 and abs(c.y)<.004: vg.add([v.index],1,'REPLACE')
        if abs(c.z+.150)<.0035: vg.add([v.index],.30,'REPLACE')
    c=d.modifiers.new('cl','CLOTH'); q=c.settings; q.quality=8; q.mass=.12; q.tension_stiffness=q.compression_stiffness=18; q.shear_stiffness=6; q.bending_stiffness=.10; q.tension_damping=q.compression_damping=6; q.air_damping=2; q.vertex_group_mass='pin'; q.pin_stiffness=1; k=c.collision_settings; k.distance_min=.0015; k.use_self_collision=True; k.self_distance_min=.0014; k.collision_quality=2; c.point_cache.frame_start=1; c.point_cache.frame_end=40; S.frame_start=1; S.frame_end=40; S.gravity=(0,0,-9.81)
    # a breath of air so front and back are not mirror images
    bpy.ops.object.effector_add(type='WIND',location=(.3,-1,-.2)); f=bpy.context.object; f.rotation_euler=Vector((-.25,1,.05)).to_track_quat('Z','Y').to_euler(); f.field.strength=1.2; f.field.noise=1
    for i in range(1,41): S.frame_set(i)
    q=freeze(d,'md_dress'); bpy.data.objects.remove(d); q.data.materials.clear(); say('dress sim'); bpy.data.libraries.write(LIBO+'/mother_dress.blend',{q},compress=True); say('saved')
if N=='bakedress': bakedress(); c=(0,0,-.17); clay('a',c,(0,-1,0),.56,900,900); clay('b',c,(.7,-1,.2),.56,900,900); clay('c',c,(1,.1,0),.56,900,900)
# ---------- strand hair: waves drawn back over the ears into a loose low bun ----------
def curves(name,P,m,r0=.00007,r1=.00003):
    "P (n,k,3) -> hair curves"
    P=np.asarray(P,np.float32); n,k=P.shape[:2]; hc=bpy.data.hair_curves.new(name); hc.add_curves([k]*n); hc.attributes['position'].data.foreach_set('vector',P.ravel()); a=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); a.data.foreach_set('value',np.tile(np.linspace(r0,r1,k),n).astype(np.float32)); o=bpy.data.objects.new(name,hc); S.collection.objects.link(o); hc.materials.append(m); return o
def smo(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def unit(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
HL=np.array([(-.125,1.640),(-.112,1.612),(-.098,1.600),(-.080,1.580),(-.064,1.556),(-.045,1.549),(-.026,1.538),(-.015,1.492),(0,1.462),(.02,1.452),(.06,1.450)])
HC=np.array((0,-.045,1.55)); BUN=np.array((0,.052,1.492)); BAX=unit(np.array((0,.90,-.44)))
def scalpmask(c): return smo(0,.010,c[:,2]-np.interp(c[:,1],HL[:,0],HL[:,1]))*(1-smo(.0735,.0755,np.abs(c[:,0]))*(c[:,2]<1.56))
def womanhair(head,Mh,m,n=52000,seed=4):
    rg=np.random.default_rng(seed); me=head.data; me.calc_loop_triangles(); R=np.empty(len(me.vertices)*3,'f'); me.attributes['rest'].data.foreach_get('vector',R); R=R.reshape(-1,3).astype(float); T=np.empty(len(me.loop_triangles)*3,'i'); me.loop_triangles.foreach_get('vertices',T); T=T.reshape(-1,3)
    # smooth skull radius seen from the middle of the head
    bv=BVHTree.FromPolygons([Vector(x) for x in R],[tuple(int(i) for i in t) for t in T]); NT,NP=60,120; G=np.zeros((NT,NP))
    for i in range(NT):
        for j in range(NP):
            th=(i+.5)/NT*math.pi; ph=j/NP*2*math.pi; d=Vector((math.sin(th)*math.cos(ph),math.sin(th)*math.sin(ph),math.cos(th))); h=bv.ray_cast(Vector(HC)+d*.30,-d); G[i,j]=(h[0]-Vector(HC)).length if h[0] else .09
    G=np.minimum(G,.112)
    for _ in range(5): G=(G+np.roll(G,1,1)+np.roll(G,-1,1)+np.vstack([G[:1],G[:-1]])+np.vstack([G[1:],G[-1:]]))/5
    def rad(d):
        th=np.arccos(np.clip(d[...,2],-1,1))/math.pi*NT-.5; ph=(np.arctan2(d[...,1],d[...,0])%(2*math.pi))/(2*math.pi)*NP; i=np.clip(np.floor(th).astype(int),0,NT-2); j=np.floor(ph).astype(int)%NP; a=np.clip(th-i,0,1); b=ph-np.floor(ph); k=(j+1)%NP; return (G[i,j]*(1-b)+G[i,k]*b)*(1-a)+(G[i+1,j]*(1-b)+G[i+1,k]*b)*a
    ctr=R[T].mean(1); ar=np.linalg.norm(np.cross(R[T[:,1]]-R[T[:,0]],R[T[:,2]]-R[T[:,0]]),axis=1)/2; w=ar*scalpmask(ctr); w/=w.sum(); ix=rg.choice(len(T),n,p=w); u,v=rg.random((2,n)); f=u+v>1; u[f],v[f]=1-u[f],1-v[f]; ro=R[T[ix,0]]+(R[T[ix,1]]-R[T[ix,0]])*u[:,None]+(R[T[ix,2]]-R[T[ix,0]])*v[:,None]
    K=22; t=np.linspace(0,1,K)[None,:]; NC=420; cc=ro[rg.choice(n,NC,replace=False)]; cid=np.empty(n,int)
    for a in range(0,n,4000): cid[a:a+4000]=((ro[a:a+4000,None]-cc[None])**2).sum(-1).argmin(1)
    ph=rg.uniform(-2.2,2.2,NC); lv=rg.uniform(.72,1.25,NC); ls=rg.normal(size=NC)
    def lay(root,cid,vol=1,fr=.0012,ext=0):
        N=len(root); a=unit(root-HC); bd=unit(BUN-HC+0*a); an=np.arccos(np.clip((a*bd).sum(-1),-.995,.995))[:,None]; s=np.sin(an); D=(np.sin((1-t)*an)/s)[...,None]*a[:,None]+(np.sin(t*an)/s)[...,None]*bd[:,None]; D=unit(D); arc=(1-t)*an*.092; side=unit(np.cross(D,bd[:,None]))
        r0=np.linalg.norm(root-HC,axis=1)[:,None]; r=rad(D); r=r0*(1-smo(0,.18,t))+r*smo(0,.18,t); top=smo(.055,.09,root[:,2]-HC[2]+.035)[:,None]
        wv=2*math.pi*arc/.040+ph[cid][:,None]+2.2*D[...,0]*1.0; amp=smo(.04,.20,t)*(1-smo(.80,.97,t)); lift=.0012+(.0050+.0085*top)*vol*lv[cid][:,None]*np.sin(np.clip(t*1.05,0,1)*math.pi)**.6+.0011*amp*np.sin(wv)+ext*amp*rg.uniform(.2,1,(N,1)); lift+=np.linspace(0,1,N)[:,None]*0+rg.uniform(0,.0045,(N,1))*amp
        P=HC+D*(r+lift)[...,None]+side*((.0017*np.cos(wv)+.0020*ls[cid][:,None])*amp)[...,None]
        j=rg.normal(size=(N,5,3))*fr; q=np.linspace(0,4,K); i=np.minimum(q.astype(int),3); f=(q-i)[None,:,None]; P+=(j[:,i]*(1-f)+j[:,i+1]*f)*t[...,None]
        return P
    P=lay(ro,cid)
    cm=np.zeros((NC,K,3)); np.add.at(cm,cid,P); cm/=np.maximum(np.bincount(cid,minlength=NC),1)[:,None,None]; g=(.55*smo(.05,.7,t))[...,None]; P+=(cm[cid]-P)*g*rg.uniform(.5,1,(n,1,1)); out=[(P,.000062,.000040)]
    k=rg.choice(n,900,replace=False); F=lay(ro[k],cid[k],1.05,.0075,.009); out.append((F[:,:],.000040,.000020))
    # bun: a twisted coil with a smaller coil tucked in its middle
    e1=np.array((1.,0,0)); e2=np.cross(BAX,e1); K2=30; q=np.linspace(0,1,K2)[None,:]
    def coil(N,Ra,ra,off,turn,tw,gr,sd):
        g2=np.random.default_rng(sd); th=g2.uniform(0,6.283,(N,1))+q*turn; fi=g2.uniform(0,6.283,(N,1))+q*tw; gv=.5+.5*np.cos(gr*(fi-1.25*th)); rh=ra*np.sqrt(g2.uniform(.35,1,(N,1)))*(.80+.24*gv**.6)*(1+.10*np.sin(2*th+sd)); rr=Ra*(1+.07*np.sin(3*th+1.3*sd)); X=(rr+rh*np.cos(fi)); Z=rh*np.sin(fi)*.86+off; j=g2.normal(size=(N,1,3))*.0006+np.sin(q*9+g2.uniform(0,6.28,(N,1)))[...,None]*g2.normal(size=(N,1,3))*.0006; return BUN+BAX*.004+(X*np.cos(th))[...,None]*e1+(X*np.sin(th)*.90)[...,None]*e2+Z[...,None]*BAX+j
    out+=[(coil(26000,.0235,.0165,.010,1.9,2.6,3,1),.000060,.000045),(coil(9000,.0085,.0115,.019,2.6,2.2,2,2),.000060,.000045)]
    l=coil(260,.024,.0205,.011,1.0,1.8,3,3); l+=(np.sin(q*5+np.arange(260)[:,None])*.0025)[...,None]*BAX; out.append((l,.000040,.00002))
    # loose ends: nape wisps, one soft tendril in front of each ear; they hang to the real floor, not along the neck
    dn=np.linalg.inv(Mh[:3,:3])@np.array((0,0,-1.)); bk=np.linalg.inv(Mh[:3,:3])@np.array((0,1.,0))
    def hang(root,ln,curl,fr,sd,outw):
        g3=np.random.default_rng(sd); N=len(root); K3=22; s=np.linspace(0,1,K3)[None,:]; L_=(ln*g3.uniform(.7,1.1,N))[:,None]; o=unit(outw); a=g3.normal(0,.35,(N,1)); x=(L_*s)[...,None]*dn+(.012*np.sin(s*2.2))[...,None]*o[:,None]; c1=unit(np.cross(dn,o)); w=s*8+a+.6*sd; x=x+(curl*s**.8*np.cos(w))[...,None]*c1[:,None]+(curl*s**.8*np.sin(w)+0*L_)[...,None]*o[:,None]; return root[:,None]+x+g3.normal(size=(N,1,3))*fr*s[...,None]
    side=np.abs(ro[:,0])>.055; tm=np.nonzero(side&(ro[:,1]<-.066)&(ro[:,1]>-.088)&(ro[:,2]<1.592))[0]; np_=np.nonzero((ro[:,2]<1.478)&(ro[:,1]>-.012))[0]
    for sd in(1,-1):
        c=tm[np.sign(ro[tm,0])==sd][:150]
        if len(c): out.append((hang(ro[c],.105,.0055,.0035,2+sd,np.tile(np.array((sd*1.,-.25,0)),(len(c),1))),.00005,.00002))
    if len(np_)>150: c=rg.choice(np_,170,replace=False); out.append((hang(ro[c],.040,.0035,.010,7,unit(ro[c]-HC)*np.array((1,1,.2))),.000045,.00002))
    A=Mh[:3,:3].T; res=[curves('hair%d'%i,P@A+Mh[:3,3],m,a,b) for i,(P,a,b) in enumerate(out)]
    u=ball((0,0,0),1,mat('hairfill',(.012,.007,.004),.7)); u.matrix_world=Matrix(Mh.tolist())@Matrix.Translation(BUN+BAX*.010)@Vector(BAX).to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((.034,.031,.017,1)); return res
# ---------- the finished woman ----------
class Solved(Woman):
    "loads the solved bake; garment details go on with wrap()"
    def __init__(s,coatm=None):
        import json
        with bpy.data.libraries.load(HERE+'/lib/mother_coat.blend') as (a,t): t.objects=[n for n in a.objects if n.startswith('mo_')]
        s.o={}; s.root=bpy.data.objects.new('mother_root',None); S.collection.objects.link(s.root); s.name='mother'
        for o in t.objects: S.collection.objects.link(o); s.o[o.name.split('.')[0][3:]]=o; o.parent=s.root; o.data.shade_smooth()
        I=json.loads(s.o['body']['info']); s.H={k:(Vector(a),Vector(b)) for k,(a,b) in I['H'].items()}; s.M={k:Matrix(m) for k,m in I['M'].items()}; s.scale=1; s.body=s.o['body']; s.cl=[]; me=s.body.data; dz=Vector((0,0,.0072-min(v.co.z for v in me.vertices))); T=Matrix.Translation(dz); [o.data.transform(T) for o in s.o.values()]; s.H={k:(a+dz,b+dz) for k,(a,b) in s.H.items()}; s.M={k:T@m for k,m in s.M.items()}
        s.dress()
    def dress(s):
        c=(.098,.080,.068); wl=fabric('coatwool',c,'wool',0,.45); wl2=fabric('coatbelt',tuple(x*.62 for x in c),'wool',0,.5); co=s.o['coat']; co.data.materials.clear(); co.data.materials.append(wl); g=dict(o=co,m=wl,thick=.004); s.coat=g
        th=mat('thread',(.055,.042,.034),.8)
        # collar: wide, turned down, rolled away from the neck
        def cg(k):
            r=.052+.082*k; return [(math.sin(a)*r*1.06,.004-math.cos(a)*r*(.96+.10*k),1.408-.30*max(0,r-.060)) for a in[-2.90+5.80*i/90+math.pi for i in range(91)]]
        s.wrap(g,[cg(k/9) for k in range(10)],off=.012,m=wl,name='collar',thick=.0045,taper=lambda u,v:.55+1.1*math.sin(math.pi*min(1,u*1.15))**.8*(1-.45*u))
        s.wrap(g,[[(.128*math.sin(a),.0-.105*math.cos(a),z) for a in[i/110*6.28319 for i in range(110)]] for z in(1.036,1.044,1.052,1.060,1.068,1.076)],off=.0045,m=wl2,name='belt',thick=.0035,close=True)
        for z in(1.0395,1.0725): s.wrap(g,[[(.128*math.sin(a),-.105*math.cos(a),z+d) for a in[i/110*6.28319 for i in range(110)]] for d in(0,.0011)],off=.0084,m=th,name='bst',thick=.0004,close=True,edge=.0001)
        for S_,sg in(('L',1),('R',-1)):
            a=Vector((sg*.250,.029,1.057)); b=Vector((sg*.343,-.026,.866)); d=(b-a).normalized(); u=d.orthogonal().normalized(); v=d.cross(u); s.wrap(g,[[a+(b-a)*f+(u*math.cos(t)+v*math.sin(t))*.045 for t in[i/48*6.28319 for i in range(48)]] for f in(.70,.75,.80,.85,.90,.925)],off=.0045,m=wl,name='cuff'+S_,thick=.0045,close=True)
        for x0,x1,z0,z1 in((0,0,1.085,1.375),(.085,.055,1.085,1.33),(-.085,-.055,1.085,1.33)): s.wrap(g,[[(x0+(x1-x0)*(1-i/40)+d,.12,z0+(z1-z0)*i/40) for i in range(41)] for d in(0,.0022)],off=.0002,m=wl2,name='seam',thick=.0011,edge=.0003)
        d=co.modifiers.new('s','SOLIDIFY'); d.thickness=.0042; d.offset=1; u=co.modifiers.new('u','SUBSURF'); u.levels=0; u.render_levels=1
        # skin
        sk=skin('msk',(.50,.315,.235),.35); hd=skin('mhead',(.50,.315,.235),.30); s.scalp(hd); s.o['hands'].data.materials.clear(); s.o['hands'].data.materials.append(sk); s.o['head'].data.materials.clear(); s.o['head'].data.materials.append(hd); st=s.stocking(); bm=bmesh.new(); me=s.body.data; bm.from_mesh(me); rl=bm.verts.layers.float_vector['rest']
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not(v[rl].z<.72 and abs(v[rl].x)<.26) and not(1.33<v[rl].z<1.415 and abs(v[rl].x)<.13)],context='VERTS'); me.materials.clear(); me.materials.append(st); me.materials.append(sk)
        for f in bm.faces: f.material_index=int(f.verts[0][rl].z>1)
        bm.to_mesh(me); bm.free()
        ey=mat('meye',(.45,.42,.39),.15); [(s.o[k].data.materials.clear(),s.o[k].data.materials.append(ey)) for k in('eyeL','eyeR')]
        s.lids(); s.shoes(); s.seams(); s.ring(); womanhair(s.o['head'],np.array(s.M['head']),hairm('mhair',(.034,.017,.010),.34),n=int(os.environ.get('HAIR','52000')))
    def scalp(s,M):
        "roots shade the skin under the hair"
        me=s.o['head'].data; R=np.empty(len(me.vertices)*3,'f'); me.attributes['rest'].data.foreach_get('vector',R); R=R.reshape(-1,3); a=me.attributes.new('sc','FLOAT','POINT'); a.data.foreach_set('value',(scalpmask(R)*.92).astype('f')); L=M.node_tree.links; b=M.node_tree.nodes['Principled BSDF']; old=b.inputs['Base Color'].links[0].from_socket; q=N_(M,'ShaderNodeAttribute',attribute_name='sc'); L.new(mix(M,q.outputs['Fac'],old,(.020,.011,.007)),b.inputs['Base Color'])
    def lids(s):
        "lowered eyes: upper lids close round the eyeball; lashes on their rim"
        me=s.o['head'].data; Mh=s.M['head']; R=[Vector(a.vector) for a in me.attributes['rest'].data]; hm=hairm('lash',(.010,.006,.004)); L=[]; rg=np.random.default_rng(2)
        for sg in(1,-1):
            c=Vector((sg*.0329,-.1220,1.5344))
            for v,r in zip(me.vertices,R):
                q=r-c; l=q.length
                if l<.024 and q.y<.004:
                    el=math.degrees(math.atan2(q.z,-q.y)); w=float(smo(-2,8,el)*(1-smo(30,75,el))*(1-smo(.0165,.024,l))*(1-smo(.013,.021,abs(q.x))))
                    if w>0: v.co=Mh@(c+Matrix.Rotation(math.radians(24*w),3,'X')@q)
            n=150; az=np.linspace(-1,1,n)+rg.normal(0,.01,n)
            for x in az:
                e=math.radians(-8-9*x*x); p0=Vector((math.sin(x*.92)*.0142,-math.cos(x*.92)*math.cos(e)*.0142,math.sin(e)*.0142)); d=Vector((sg*0+x*.55,-1,-.30)).normalized(); ln=.0075*(1-.35*abs(x))*rg.uniform(.8,1.1); L.append([Mh@(c+p0+d*ln*t+Vector((0,0,1))*ln*.55*t*t) for t in np.linspace(0,1,8)])
        curves('lashes',np.array([[tuple(p) for p in q] for q in L]),hm,.00006,.00001)
        B=[]
        for sg in(1,-1):
            bv=BVHTree.FromPolygons(R,[tuple(p.vertices) for p in me.polygons if 1.53<R[p.vertices[0]].z<1.58 and R[p.vertices[0]].y<-.05])
            for i in range(420):
                t=rg.random(); x=.014+.040*t; z=1.5555+.0065*math.sin(min(1,t*1.25)*2.0)-.004*t**3+rg.normal(0,.0016*(1-.6*t)); h=bv.ray_cast(Vector((sg*x,-.25,z)),Vector((0,1,0)))
                if h[0]: d=Vector((sg*(.55+t*.5),.35*t,.45-.75*t)).normalized(); B.append([Mh@(h[0]+h[1]*(.0003+.0011*u)+d*.0075*u) for u in np.linspace(0,1,6)])
        if B: curves('brows',np.array([[tuple(p) for p in q] for q in B]),hm,.00005,.00001)
    def stocking(s):
        M,L,b=base('stocking',(.27,.165,.115),.42,Sheen_Weight=.3,Sheen_Roughness=.3); lw=N_(M,'ShaderNodeLayerWeight',Blend=.35); L.new(mix(M,lw.outputs['Facing'],(.30,.185,.130),(.085,.050,.036)),b.inputs['Base Color']); w=N_(M,'ShaderNodeTexWave',Scale=700,Distortion=.5); w.bands_direction='Z'; L.new(rco(M),w.inputs['Vector']); u=N_(M,'ShaderNodeBump',Strength=.08,Distance=.0003); L.new(w.outputs['Fac'],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
    def seams(s):
        me=s.body.data; bv=BVHTree.FromPolygons([v.co for v in me.vertices],[tuple(p.vertices) for p in me.polygons]); m=mat('stseam',(.022,.012,.009),.6)
        for S_ in('L','R'):
            a,b=s.H['thigh.'+S_][1],s.H['shin.'+S_][1]; f=s.H['foot.'+S_][1]-s.H['foot.'+S_][0]; bk=Vector((-f.x,-f.y,0)).normalized(); P=[]
            for i in range(22):
                c=a.lerp(b,i/21*1.0)+Vector((0,0,.05*(1-i/21)-.012*i/21)); h=bv.ray_cast(c+bk*.2,-bk)
                if h[0]: P.append(h[0]+bk*.0002+Vector((.0008*math.sin(i*1.7),0,0)))
            tube(P,[.00085]*len(P),m,n=8,sub=4,name='seam')
    def ring(s,at=.50):
        a,b=s.H['ring1.L']; d=(b-a).normalized(); c=a.lerp(b,at); hv=[v.co for v in s.o['hands'].data.vertices if abs((v.co-c).dot(d))<.0025 and (v.co-c).length<.0135]; c2=sum(hv,Vector())/len(hv); r=sum((v-c2).length for v in hv)/len(hv); print('::ring',len(hv),round(r,4)); go=mat('gold',(.83,.56,.24),.22,1); bpy.ops.mesh.primitive_torus_add(location=c2,major_radius=r+.0004,minor_radius=.0011,major_segments=64,minor_segments=14); o=bpy.context.object; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); o.scale=(1,1,1.5); fin(o,go,True)
    def fist(s,S_='L'):
        "middle of the closed hand and the axis a held rod runs along"
        P=[sum((s.H[f'{g}1.{S_}'][0],s.H[f'{g}1.{S_}'][1],s.H[f'{g}2.{S_}'][1],s.H[f'{g}3.{S_}'][1]),Vector())/4 for g in('index','middle','ring','little')]; return sum(P,Vector())/4,(P[0]-P[3]).normalized(),P
    def shoes(s):
        m=leather('pump',(.030,.017,.012),(.13,.085,.055),.24,.8); so=mat('psole',(.05,.032,.02),.7,noise=30); me=s.body.data; V=np.array([v.co for v in me.vertices]); R=np.empty(len(V)*3,'f'); me.attributes['rest'].data.foreach_get('vector',R); R=R.reshape(-1,3)
        for S_,sg in(('L',1),('R',-1)):
            k=(R[:,2]<.105)&(R[:,0]*sg>0); P=V[k]; an=np.array(s.H['shin.'+S_][1]); to=np.array(s.H['toe.'+S_][1]); d=to-an; d[2]=0; d=d/np.linalg.norm(d); l=np.array((-d[1],d[0],0)); q=P-an; x=q@d; y=q@l; z=P[:,2]; x0,x1=x.min(),x.max(); L=x1-x0; bm=bmesh.new(); prev=None; NS=58; NA=44; zf=float(z.min()); print('::shoe',S_,'len',round(L,3),'lowest',round(zf,4))
            def prof(x_):
                h=(np.abs(x-x_)<.0055); a,b,c=y[h],z[h],x[h]; lo=b.min(); f=(x_-x0)/L; top=lo+(.062-.030*fractions(f,0,.35)+.004); g=b<top; return a[g],b[g]
            rows=[]
            for i in range(NS):
                f=i/(NS-1); xs=x0+L*(.012+.976*f); a,b=prof(xs); c0=np.array(((a.max()+a.min())/2,(b.max()+b.min())/2)); ring=[]; o=.0032
                for j in range(NA+1):
                    # support function of the slice = its convex outline, toes merge into one toe box
                    ring.append((c0,a,b))
                rows.append((f,xs,c0,a,b))
            def outline(c0,a,b,n=160):
                th=np.linspace(0,2*math.pi,n,endpoint=False); dv=np.stack([np.sin(th),np.cos(th)],1); h=(np.stack([a,b],1)@dv.T).max(0)+.0030; dh=(np.roll(h,-1)-np.roll(h,1))/(2*2*math.pi/n); return np.stack([h*dv[:,0]+dh*dv[:,1],h*dv[:,1]-dh*dv[:,0]],1)   # envelope
            O_=[outline(c0,a,b) for f,xs,c0,a,b in rows]; cen=[o.mean(0) for o in O_]
            # smooth lengthways, then round the ends
            for _ in range(3): O_=[O_[0]]+[(O_[i-1]+O_[i]*2+O_[i+1])/4 for i in range(1,NS-1)]+[O_[-1]]
            G=[]; 
            for i,(f,xs,*_) in enumerate(rows):
                o=O_[i]; c=o.mean(0); 
                th0=0 if f>.80 else math.radians(98)*min(1,((.80-f)/.42))**.42 if f>.30 else math.radians(98-46*fractions(.30-f,0,.28)); n=len(o); row=[]
                for j in range(NA+1):
                    t=th0+(2*math.pi-2*th0)*j/NA; kf=t/(2*math.pi)*n; i0=int(kf)%n; w=kf-int(kf); p=o[i0]*(1-w)+o[(i0+1)%n]*w; row.append(an+d*(xs)+l*p[0]+np.array((0,0,p[1]-an[2])))
                G.append(row)
            def cap(row,ex,sc): c=np.mean(row,0); return [c+(p-c)*sc+d*ex for p in row]
            back=[cap(G[0],-.0022,.90),cap(G[0],-.0040,.62)]; fr=[cap(G[-1],.004,.86),cap(G[-1],.0075,.58),cap(G[-1],.0092,.18)]; G=back[::-1]+G+fr
            for row in G:
                r=[bm.verts.new(p) for p in row]
                if prev: [bm.faces.new((prev[j],prev[j+1],r[j+1],r[j])) for j in range(NA)]
                prev=r
            u=M_(bm,m,'pump'+S_); q_=u.modifiers.new('s','SOLIDIFY'); q_.thickness=.0018; q_.offset=0; w=u.modifiers.new('u','SUBSURF'); w.render_levels=1; w.levels=0; mn=[min(p[2] for p in row) for row in G]
            # thin sole and a stacked heel
            bm=bmesh.new(); pv=None
            for i in range(3,len(G)-1):
                row=np.array(G[i]); c=row.mean(0); lat=(row-c)@l; lo=row[:,2].min(); hw=min(np.abs(lat[row[:,2]<lo+.012]).max()+.0012,.05); c0=c.copy(); r=[bm.verts.new(tuple(c0*np.array((1,1,0))+l*k*hw+np.array((0,0,max(0,lo-e))))) for k,e in((-1,-.0030),(1,-.0030),(1,.0035),(-1,.0035))]
                if pv: [bm.faces.new((pv[j],pv[(j+1)%4],r[(j+1)%4],r[j])) for j in range(4)]
                else: bm.faces.new(r)
                pv=r
            bm.faces.new(pv); e=M_(bm,so,'sole'+S_,0,False); hz=min(mn[2:14]); b=e.modifiers.new('b','BEVEL'); b.width=.0008; ct=np.mean([np.mean(G[i],0) for i in range(3,15)],0); bm=bmesh.new(); pv=None
            for t in np.linspace(0,1,9):
                zz=(hz+.004)*(1-t); sc=1-.42*t**.6; r=[]
                for a in np.linspace(0,6.28319,28,endpoint=False): r.append(bm.verts.new(tuple(np.array((ct[0],ct[1],zz))+d*(max(-.026,math.cos(a)*.026*1.1 if math.cos(a)<0 else .018*math.cos(a))*sc-.004*(1-t))+l*math.sin(a)*.0245*sc)))
                if pv: [bm.faces.new((pv[j],pv[(j+1)%28],r[(j+1)%28],r[j])) for j in range(28)]
                pv=r
            bm.faces.new(pv); M_(bm,m,'heel'+S_)

# ---------- the ward corridor ----------
def nodeN(M,P,s,d=8,dist=0): n=N_(M,'ShaderNodeTexNoise',Scale=s,Detail=d,Distortion=dist); M.node_tree.links.new(P,n.inputs['Vector']); return n.outputs['Fac']
def math_(M,op,a,b=None,c=None):
    n=N_(M,'ShaderNodeMath',operation=op)
    for i,v in enumerate((a,b,c)):
        if v is None: continue
        if isinstance(v,(int,float)): n.inputs[i].default_value=v
        else: M.node_tree.links.new(v,n.inputs[i])
    return n.outputs[0]
def peel(name,c,under=(.33,.30,.25),amount=.5,gloss=.5,sc=1,drip=1):
    "old oil paint that has blistered off the plaster: real step at the edge, water streaks, grime"
    M,L,b=base(name,c,gloss); P=N_(M,'ShaderNodeNewGeometry').outputs['Position']; n=nodeN(M,P,1.7*sc,9,.4); n2=nodeN(M,P,9*sc,8); f=math_(M,'MULTIPLY_ADD',n2,.32,math_(M,'MULTIPLY',n,.84)); k=ramp(M,amount+.115,amount+.125,(0,0,0),(1,1,1)); L.new(f,k.inputs[0]); m=k.outputs[0]
    mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9,9,.55); L.new(P,mp.inputs['Vector']); st=ramp(M,.45,.80,(1,1,1),(.45,.40,.34)); L.new(nodeN(M,mp.outputs[0],1,6),st.inputs[0]); g=ramp(M,.30,.75,tuple(x*.72 for x in c),tuple(min(1,x*1.12) for x in c)); L.new(nodeN(M,P,4),g.inputs[0]); pl=ramp(M,.3,.7,tuple(x*.55 for x in under),under); L.new(nodeN(M,P,26),pl.inputs[0]); rim=ramp(M,amount+.088,amount+.116,(1,1,1),(.45,.40,.34)); L.new(f,rim.inputs[0])
    col=mix(M,1.,g.outputs[0],st.outputs[0],'MULTIPLY'); col=mix(M,1.,col,rim.outputs[0],'MULTIPLY'); col=mix(M,m,col,pl.outputs[0]); s_=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s_.inputs[0]); d=ramp(M,.0,.42,(.30,.27,.23),(1,1,1)); L.new(s_.outputs[2],d.inputs[0]); col=mix(M,1.,col,d.outputs[0],'MULTIPLY'); L.new(col,b.inputs['Base Color']); r=ramp(M,0,1,(gloss,)*3,(.93,)*3); L.new(m,r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness'])
    h=math_(M,'MULTIPLY_ADD',m,-1.,math_(M,'MULTIPLY',nodeN(M,P,38),.22)); u=N_(M,'ShaderNodeBump',Strength=.9,Distance=.0035); L.new(h,u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
def wetfloor():
    "worn two-tone lino tiles, scuffed dull, with a mopped wet film that mirrors the window"
    M,L,b=base('wetfloor',(.1,.1,.1),.4); P=N_(M,'ShaderNodeNewGeometry').outputs['Position']; ck=N_(M,'ShaderNodeTexChecker',Scale=1/.305); mp=N_(M,'ShaderNodeMapping'); mp.inputs['Location'].default_value=(.07,.11,.5); L.new(P,mp.inputs['Vector']); L.new(mp.outputs[0],ck.inputs['Vector']); ck.inputs['Color1'].default_value=(.120,.116,.104,1); ck.inputs['Color2'].default_value=(.034,.037,.037,1)
    g=ramp(M,.3,.72,(.42,.40,.37),(1.0,1.0,1.0)); L.new(nodeN(M,P,3.2,9,.6),g.inputs[0]); col=mix(M,1.,ck.outputs[0],g.outputs[0],'MULTIPLY'); sm=N_(M,'ShaderNodeMapping'); sm.inputs['Scale'].default_value=(2,38,1); sm.inputs['Rotation'].default_value=(0,0,.5); L.new(P,sm.inputs['Vector']); sc=ramp(M,.70,.76,(0,0,0),(.55,)*3); L.new(nodeN(M,sm.outputs[0],1.2,4),sc.inputs[0]); col=mix(M,sc.outputs[0],col,(.018,.018,.018))
    br=N_(M,'ShaderNodeTexBrick'); br.offset=0; [setattr(br.inputs[k],'default_value',v) for k,v in(('Scale',1/.305),('Mortar Size',.010),('Brick Width',1.),('Row Height',1.),('Mortar Smooth',.2))]; L.new(mp.outputs[0],br.inputs['Vector']); col=mix(M,br.outputs['Fac'],col,(.012,.012,.012)); L.new(col,b.inputs['Base Color'])
    w=ramp(M,.38,.50,(.34,)*3,(.07,)*3); L.new(nodeN(M,P,1.35,6,.3),w.inputs[0]); L.new(w.outputs[0],b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value=.6; u=N_(M,'ShaderNodeBump',Strength=.5,Distance=.0016); L.new(math_(M,'MULTIPLY_ADD',br.outputs['Fac'],-1.,math_(M,'MULTIPLY',nodeN(M,P,7,3),.7)),u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
def redglass():
    "frosted wired glass, lit from the other side, hotter low down where the lamp stands"
    M,L,b=base('redglass',(.10,.004,.005),.16); o=N_(M,'ShaderNodeTexCoord').outputs['Generated']; P=N_(M,'ShaderNodeNewGeometry').outputs['Position']; d=N_(M,'ShaderNodeVectorMath',operation='DISTANCE'); L.new(o,d.inputs[0]); d.inputs[1].default_value=(.58,.5,.36); k=ramp(M,.05,.78,(1.,.030,.018),(.10,.0010,.0012)); L.new(d.outputs['Value'],k.inputs[0]); n=nodeN(M,P,70,3); q=ramp(M,.3,.7,(.62,)*3,(1.1,)*3); L.new(n,q.inputs[0]); col=mix(M,1.,k.outputs[0],q.outputs[0],'MULTIPLY')
    dr=ramp(M,.52,.74,(1,1,1),(.38,)*3); mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(14,1,1.6); L.new(P,mp.inputs['Vector']); L.new(nodeN(M,mp.outputs[0],1.5,7),dr.inputs[0]); col=mix(M,1.,col,dr.outputs[0],'MULTIPLY'); wv=[]
    for r in(.785,-.785):
        m=N_(M,'ShaderNodeMapping'); m.inputs['Rotation'].default_value=(0,r,0); L.new(P,m.inputs['Vector']); w=N_(M,'ShaderNodeTexWave',Scale=13,Distortion=0); w.bands_direction='X'; L.new(m.outputs[0],w.inputs['Vector']); wk=ramp(M,.955,.985,(1,1,1),(.12,)*3); L.new(w.outputs['Fac'],wk.inputs[0]); col=mix(M,1.,col,wk.outputs[0],'MULTIPLY')
    L.new(col,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1.25; u=N_(M,'ShaderNodeBump',Strength=.25,Distance=.002); L.new(n,u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
def ward(X=-.42,Y=-1.30):
    "corridor along x, the ward door at (X,Y)"
    rg=random.Random(7); up=peel('pt_up',(.36,.34,.285),amount=.52,gloss=.62); lo=peel('pt_lo',(.115,.150,.135),(.30,.275,.23),.545,.30); tr=peel('pt_tr',(.055,.070,.064),(.22,.15,.09),.60,.35,3); dm=peel('pt_dr',(.185,.215,.195),(.20,.125,.070),.575,.34,2.2); fr_=peel('pt_fr',(.13,.155,.14),(.20,.125,.07),.56,.36,3); st=mat('st',(.33,.32,.30),.33,.85,noise=14); dk=mat('dk',(.010,.010,.011),.7)
    for a,b in((-9,X-.60),(X+.60,6)): w=b-a; c=(a+b)/2; box((c,Y-.10,.60),(w,.20,1.20),lo,0); box((c,Y-.105,2.4),(w,.20,2.4),up,0); box((c,Y+.006,1.21),(w,.030,.055),tr,.006); box((c,Y+.006,.075),(w,.026,.15),tr,.006)
    box((X,Y-.105,2.95),(1.22,.20,1.3),up,0); box((0,0,-.05),(30,16,.1),wetfloor(),0)
    for sx in(-1,1): box((X+sx*.555,Y-.02,1.10),(.10,.16,2.24),fr_,.008)
    box((X,Y-.02,2.26),(1.21,.16,.11),fr_,.008); D=Y-.045
    # panelled door built from rails and stiles round the glass and a sunk lower panel
    for sx in(-1,1): box((X+sx*.435,D,1.10),(.13,.045,2.19),dm,.004)
    for z,h in((.17,.32),(.98,.17),(2.125,.15)): box((X,D,z),(.76,.045,h),dm,.004)
    box((X,D-.008,.61),(.76,.02,.60),dm,.003); box((X,D-.004,1.56),(.76,.012,.99),redglass(),0)
    for a,b in(((-.37,.905),(.37,.905)),((-.37,.33),(.37,.33))): rod((X+a[0],D+.022,a[1]),(X+b[0],D+.022,b[1]),.007,fr_)
    for sx in(-1,1): rod((X+sx*.37,D+.020,1.07),(X+sx*.37,D+.020,2.05),.008,fr_); rod((X+sx*.375,D+.022,.33),(X+sx*.375,D+.022,.905),.007,fr_)
    for z in(1.07,2.05): rod((X-.37,D+.020,z),(X+.37,D+.020,z),.008,fr_)
    box((X,D+.0245,.135),(.94,.0025,.20),st,.001); box((X-.435,D+.025,1.13),(.075,.003,.30),st,.001); rod((X-.435,D+.028,.99),(X-.435,D+.062,.99),.011,st); rod((X-.435,D+.060,.99),(X-.335,D+.060,.985),.0095,st); [ball((X+a,D+.0265,z),.0045,st) for a in(-.45,-.15,.15,.45) for z in(.05,.22)]
    box((X,D+.0,.004),(.98,.03,.006),mat('gapl',(1,.02,.015),.5,e=3.),0)
    pl=mat('plate2',(.50,.47,.38),.45,noise=9); box((X,Y+.064,2.262),(.36,.006,.082),pl,.002); text('WARD 3',(X,Y+.069,2.262),.060,ink,(1.5708,0,math.pi),'arialbd.ttf'); [ball((X+a,Y+.068,2.262),.004,st) for a in(-.165,.165)]
    # corridor furniture: pipes, notice, wall lamp off, bench and a trolley further down
    for dx,r in((.98,.030),(1.07,.017)): rod((X+dx,Y+.055,0),(X+dx,Y+.055,4),r,fr_); [box((X+dx,Y+.03,z),(r*2.6,.06,.03),st,.003) for z in(.45,1.75)]
    box((X-1.05,Y+.012,1.62),(.30,.012,.40),pl,.002); [box((X-1.05+rg.uniform(-.01,.01),Y+.0195,1.74-i*.036),(.22-.10*(i==0)-rg.uniform(0,.05),.0012,.007 if i else .016),ink,0) for i in range(8)]
    bw=peel('bw',(.10,.062,.036),(.16,.12,.08),.60,.38,4); bx=X-1.9
    for i in range(3): box((bx,Y+.16+i*.10,.44),(1.25,.085,.028),bw,.005)
    for sx in(-.55,.55): box((bx+sx,Y+.26,.21),(.05,.30,.42),bw,.005)
    for i in range(26):
        x=rg.uniform(-2.4,1.0); y=rg.uniform(Y+.03,Y+.16)if i<18 else rg.uniform(-1,.8); s=rg.uniform(.006,.020); bm=bmesh.new(); vs=[bm.verts.new((s*math.cos(a)*rg.uniform(.5,1),s*math.sin(a)*rg.uniform(.5,1),.0015+.35*s*math.cos(a)**2*rg.random())) for a in[k*1.047 for k in range(6)]]; bm.faces.new(vs); o=M_(bm,lo if i%2 else up,'flake',.0008,False); o.location=(x,y,.001); o.rotation_euler=(0,0,rg.uniform(0,6))
def hangdress(p,yaw=0.):
    "the solved dress, trimmed, hung from the closed left hand"
    c,ax,P=p.fist(); print('::fist',[round(x,3) for x in c],[round(x,2) for x in ax]); root=bpy.data.objects.new('dress_root',None); S.collection.objects.link(root)
    M,L,b=base('cotton',(.72,.70,.645),.86,Sheen_Weight=.15,Subsurface_Weight=.12,Subsurface_Scale=.004); R_=rco(M); g=ramp(M,.32,.62,(.60,.55,.46),(.76,.745,.69)); L.new(nodeN(M,R_,13,7),g.inputs[0]); L.new(g.outputs[0],b.inputs['Base Color']); us=None
    for d_ in('X','Z'): w=N_(M,'ShaderNodeTexWave',Scale=430,Distortion=.8); w.bands_direction=d_; w.inputs['Detail Scale'].default_value=3; L.new(R_,w.inputs['Vector']); u=N_(M,'ShaderNodeBump',Strength=.30,Distance=.00035); L.new(w.outputs['Fac'],u.inputs['Height']); (L.new(us,u.inputs['Normal']) if us else None); us=u.outputs[0]
    u=N_(M,'ShaderNodeBump',Strength=.35,Distance=.0016); L.new(nodeN(M,R_,55,5),u.inputs['Height']); L.new(us,u.inputs['Normal']); L.new(u.outputs[0],b.inputs['Normal']); tl=N_(M,'ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(.72,.66,.58,1); ms=N_(M,'ShaderNodeMixShader'); ms.inputs[0].default_value=.22; out=[n for n in M.node_tree.nodes if n.type=='OUTPUT_MATERIAL'][0]; L.new(b.outputs[0],ms.inputs[1]); L.new(tl.outputs[0],ms.inputs[2]); L.new(ms.outputs[0],out.inputs[0])
    with bpy.data.libraries.load(HERE+'/lib/mother_dress.blend') as (a,t): t.objects=['md_dress']
    d=t.objects[0]; S.collection.objects.link(d); d.data.materials.clear(); d.data.materials.append(M); d.data.shade_smooth(); wd=leather('hwood',(.17,.090,.042),(.30,.19,.11),.36,2); it=[d,hangerbar(wd),hookwire(mat('hsteel',(.55,.54,.52),.28,1,noise=60),top=.098)]
    st=object.__new__(Person); st.root=root; gg=dict(o=d,m=M,thick=.0007); rib=fabric('ribbon',(.60,.56,.47),'cotton',0,.6,.42); th=mat('cthread',(.52,.49,.42),.7)
    for off in(0,.7):
        s_=-1 if off==0 else 1; fr=off==0
        X=[-.106+.212*i/90 for i in range(91)]; it.append(st.wrap(gg,[[(x+off,s_*.03*math.sqrt(1-(x/.108)**2),z) for x in X] for z in(-.142,-.146,-.150,-.154,-.158)],off=.0016,m=rib,name='sash',thick=.0008,edge=.0002))
        def cp(x,k):
            a=x/NK; t=math.asin(max(-1,min(1,a))); dp=.033 if fr else .013; q=1+k*.024/.030; return ((NK*q)*math.sin(t)+off,s_*.02,-(dp+k*.024)*math.cos(t)-.0005)
        for sg in(-1,1): it.append(st.wrap(gg,[[cp(sg*NK*math.sin(math.radians(3+3*(k/6)**2*1.5+(86-3-3*(k/6)**2)*j/26)),k/6*(1-.35*max(0,1-j/4)**2)) for j in range(27)] for k in range(7)],off=.0018,m=M,name='col',thick=.0010,edge=.0003))
        for z in(-.352,-.366): it.append(st.wrap(gg,[[(x+off,s_*.04,z+dz) for x in[-.158+.316*i/150 for i in range(151)]] for dz in(0,.0022)],off=.0008,m=M,name='tuck',thick=.0008,edge=.0002))
        it.append(st.wrap(gg,[[(x+off,s_*.04,-.390-.013*k/5-(.0035*abs(math.sin(i/300*math.pi*36)) if k==5 else 0)) for i,x in enumerate([-.166+.332*i/300 for i in range(301)])] for k in range(6)],off=.0014,m=M,name='lace',thick=.0006,edge=.0002))
    for z in(-.052,-.078,-.104,-.130): c_,n_=st.at(gg,(0,-.03,z)); o=ball(c_+n_*.0022,.0042,mat('pearl',(.62,.60,.55),.15)); o.scale=(1,.5,1); it.append(o)
    # piping round every open edge so no raw mesh border shows
    bm=bmesh.new(); bm.from_mesh(d.data); left={e for e in bm.edges if e.is_boundary}
    while left:
        e=left.pop(); a,b_=e.verts; ch=[a.co.copy(),b_.co.copy()]; cur=b_
        while True:
            nx=[q for q in cur.link_edges if q in left]
            if not nx: break
            left.discard(nx[0]); cur=nx[0].other_vert(cur); ch.append(cur.co.copy())
        if 12<len(ch)<200: it.append(tube(ch[::2]+([ch[-1]] if len(ch)%2==0 else []),[.0010]*len(ch[::2]+([ch[-1]] if len(ch)%2==0 else [])),M,n=6,sub=2,name='pipe'))
    bm.free()
    for o in it: o.parent=root
    u=d.modifiers.new('u','SUBSURF'); u.levels=0; u.render_levels=1; root.location=c-Vector((0,0,.052)); root.rotation_euler=(0,0,yaw); return root
if N in('door','side','hand') or N.startswith('q'):
    N=N.lstrip('q'); world((.45,.55,.75),.020); p=Solved(); say('woman'); ward(); hangdress(p,math.pi-.62); say('built'); c,_,_=p.fist()
    k={'door':((2.05,-.95,2.75),175),'side':((.95,-1.12,2.45),125),'hand':((1.7,-1.1,2.3),42)}[N]; area(k[0],(.05,-.16,1.08),k[1],.75,(1,.90,.78)); spot((-2.5,-.75,2.6),(-.05,0,1.15),{'door':230,'side':120,'hand':90}[N],38,(.62,.78,1),.8,.12); area((1.6,3.2,2.6),(0,0,1.0),42,2.2,(.70,.80,1)); spot((-3.4,.6,3.0),(-3.0,-1.3,.6),70,75,(1,.86,.66),1,.2)
    point((-.42,-1.14,1.45),2.2,(1,.03,.02),.28); point((-.42,-1.17,.05),.8,(1,.03,.02),.05)
    for o in S.objects:
        if o.type=='LIGHT': o.visible_camera=False; o.visible_glossy=o.data.color[1]>.1
    if N=='door': shoot('06_dress3',(1.62,2.62,1.02),(.02,-.30,.84),41,3.0,3.2,6)
    if N=='side': shoot('15_dress3',(1.72,.72,1.38),(.05,-.37,1.12),41,1.9,2.8,6)
    if N=='hand': shoot('15b_hand',c+Vector((-.13,-.40,.07)),c+Vector((.0,0,-.035)),58,.43,5.6,6)
    say('shot')
