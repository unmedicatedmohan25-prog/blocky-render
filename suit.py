"""suit.py: a reusable 1950s man in a tailored suit (real body, simulated wool jacket, shirt, tie, hair or fedora).

from suit import *                                   # brings kit, worn, people with it
def sitpose(p): p.sit(.46,8); arm(p,'L',(.16,-.42)); arm(p,'R',(-.16,-.42)); look(p,(0,-1.5,1.1))
man=suitman('anna_boss',sitpose,(.03,.03,.035),hat=None,hair_style='side',age=.6,table=.76)
man.place((1,0,0),rz)                                # man faces -y, feet at z 0, +x is HIS left

suitman(name, pose_fn, cloth_colour, hat, hair_style, age, skin_colour, ...)
  pose_fn(p)     poses the rest body (metres of the 1.69 m body; p.sc = final scale, so table height there is table/p.sc)
  hat            None or a felt colour (r,g,b): fedora        hair_style  'side' 'slick' 'recede' 'bald'
  hair_colour    colour, grey = 0..1 share of grey strands    age  0 (30) .. 1 (70): lines, bags, jowls    stubble 0..1
  face           dict(jaw,chin,nose,nosew,cheek,fat,brow,long,lip) each about -1..1; or an int seed for a random face
  bulk           0..1 belly       stripe  pinstripe scale or None      tie, shirt  colours       square  pocket square colour or None
  height         metres           table   world height of a table top the sleeves/hands rest on (None = no table)
  edge           where the table starts in front of him (y in his space, -.24)
  full           True: trousers simulated and shoes built (standing, full figure). False: cheap trousers, no shoes
  hi             True for close-ups: finer cloth grid, more hair, real stubble hairs
helpers for pose_fn: arm() puts a wrist (and elbow) on the table (2 numbers = hand settles on it), settle() rests a hand on any height, look() turns neck+head to a point, headpt() posed head landmark,
  handpt() finished finger/hand position after the sim (for cigarettes, pens): man.handpt('index2','R')
"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from people import *
from mathutils.kdtree import KDTree
from mathutils.geometry import barycentric_transform as bary
import time; T0=time.time()
def sm(v,a,b): t=np.clip((np.asarray(v,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def gb(R,c,r): return np.exp(-(((R-np.array(c))/np.array(r))**2).sum(1))
def gb2(R,c,r): A=R.copy(); A[:,0]=abs(A[:,0]); return gb(A,c,r)
FACES={k:0 for k in('jaw','chin','nose','nosew','cheek','fat','brow','long','lip')}
class Suit(Person):
    # ---------- numbers shared by every layer ----------
    def prep(s,face,age,bulk):
        s.R0=s.rest.copy(); R=s.rest.copy(); f={**FACES,**face}; sg=np.sign(R[:,0]); hd=np.isin(s.dom,['head','neck'])*1.
        z=s.R0[:,2]; low=sm(z,1.555,1.49)*sm(z,1.425,1.455)*hd; front=sm(R[:,1],-.02,-.07)
        R[:,0]*=1+f['jaw']*.075*low
        R[:,2]-=f['long']*.007*sm(z,1.55,1.47)*sm(z,1.42,1.45)*front*hd
        n=gb(s.R0,(0,-.158,1.545),(.020,.026,.028))*hd; R[:,1]-=f['nose']*.008*n; R[:,2]-=max(0,f['nose'])*.004*n; R[:,0]*=1+f['nosew']*.28*gb(s.R0,(0,-.150,1.535),(.028,.028,.016))*hd
        c=gb(s.R0,(0,-.142,1.462),(.026,.022,.016))*hd; R[:,1]-=f['chin']*.007*c; R[:,2]-=f['chin']*.005*c
        R[:,0]+=sg*f['cheek']*.0045*gb2(s.R0,(.060,-.095,1.548),(.022,.03,.016))*hd
        k=gb2(s.R0,(.055,-.095,1.500),(.026,.034,.026))*hd; R[:,0]+=sg*(f['fat']*.007+age*.002)*k; R[:,1]-=f['fat']*.003*k
        b=gb2(s.R0,(.030,-.142,1.590),(.026,.02,.008))*hd; R[:,1]-=(.0025+f['brow']*.0035)*b; R[:,2]-=(.0015+f['brow']*.002)*b+.0035*gb2(s.R0,(.014,-.145,1.589),(.012,.02,.008))*hd
        R[:,1]-=f['lip']*.0022*gb(s.R0,(0,-.158,1.501),(.026,.012,.012))*hd
        # age: fold from nose to mouth, bags, jowls, hollow temples, loose neck
        def fold(P,w):
            P=np.array(P); A=s.R0[:,[0,2]].copy(); A[:,0]=abs(A[:,0]); d=np.full(len(A),9.)
            for a,q in zip(P[:-1],P[1:]): t=np.clip(((A-a)@(q-a))/((q-a)@(q-a)),0,1); d=np.minimum(d,np.linalg.norm(A-a-t[:,None]*(q-a),axis=1))
            return np.exp(-(d/w)**2)*front*hd
        nl=fold([(.019,1.541),(.027,1.525),(.034,1.505),(.036,1.492)],.0042); R[:,1]+=.0034*(.25+age)*nl; pf=fold([(.031,1.532),(.043,1.510)],.0075); R[:,1]-=.0022*(.2+age)*pf
        bg=fold([(.020,1.558),(.032,1.553),(.043,1.558)],.0035); R[:,1]-=.0016*(.2+age)*bg; R[:,1]+=.0016*(.2+age)*fold([(.019,1.551),(.032,1.546),(.044,1.551)],.003)
        R[:,1]+=.0022*(.3+age)*fold([(.0045,1.584),(.0055,1.600)],.0022)
        j=gb2(s.R0,(.046,-.105,1.470),(.018,.026,.014))*hd; R[:,2]-=.005*age*j; R[:,0]+=sg*.003*age*j; R[:,0]-=sg*.003*age*gb2(s.R0,(.072,-.095,1.598),(.02,.022,.018))*hd
        R[:,1]-=.010*(age*.5+max(0,f['fat']))*gb(s.R0,(0,-.095,1.445),(.035,.03,.016))*hd
        R[:,1]-=bulk*.075*gb(s.R0,(0,-.12,1.07),(.15,.10,.13)); R[:,0]+=sg*bulk*.028*gb2(s.R0,(.14,-.02,1.06),(.06,.12,.12))*(z<1.25)*(abs(s.R0[:,0])<.21)
        s.rest=R; me=s.body.data; me.vertices.foreach_set('co',R.astype(np.float32).ravel()); me.update()
        # weights
        s.bn=[g.name for g in s.body.vertex_groups]; W=np.zeros((len(R),len(s.bn)),np.float32)
        for v in me.vertices:
            for g in v.groups: W[v.index,g.group]=g.weight
        # the skull and jaw move as one hard piece (auto weights shear the face and lose the eyes)
        hd_=np.isin(s.dom,['head','neck']); k_=sm(s.R0[:,2]-(1.455+.35*(s.R0[:,1]+.10)),0,.030)*hd_; W=W/np.maximum(W.sum(1,keepdims=True),1e-6); W*=(1-k_)[:,None]; W[:,s.bn.index('head')]+=k_; vg=s.body.vertex_groups
        for i in np.nonzero(k_)[0]:
            for g in range(len(s.bn)):
                if W[i,g]>.0005: vg[g].add([int(i)],float(W[i,g]),'REPLACE')
                elif any(q.group==g for q in me.vertices[int(i)].groups): vg[g].remove([int(i)])
        s.Wb=W/np.maximum(W.sum(1,keepdims=True),1e-6); s.kd=KDTree(len(R)); [s.kd.insert(c,i) for i,c in enumerate(R)]; s.kd.balance(); s.ed=np.array([e.vertices[:] for e in me.edges])
        # smooth body = what tailoring follows
        q=R.copy(); nb=np.bincount(s.ed.ravel(),minlength=len(q))[:,None]
        am=np.array([d[:4] in('farm','hand') for d in s.dom])
        for k in range(34): a=np.zeros_like(q); np.add.at(a,s.ed[:,0],q[s.ed[:,1]]); np.add.at(a,s.ed[:,1],q[s.ed[:,0]]); n_=q*.5+.5*a/nb; q=n_ if k<6 else np.where(am[:,None],q,n_)
        s.SB=q; s.polys=[tuple(p.vertices) for p in me.polygons]; t=bpy.data.meshes.new('t'); t.from_pydata(q.tolist(),[],s.polys); t.update(); s.SN=np.array([v.normal for v in t.vertices]); bpy.data.meshes.remove(t)
        s.skinbv=BVHTree.FromPolygons([Vector(c) for c in R],s.polys)
        # colour masks painted on the skin
        N=np.array([v.normal for v in me.vertices])
        I=lambda n,a:(me.attributes.new(n,'FLOAT','POINT').data.foreach_set('value',np.clip(a,0,1).astype(np.float32)))
        R=s.R0; ax=abs(R[:,0]); y=R[:,1]
        lp=np.exp(-((z-1.5005)/.0072)**4)*np.exp(-(ax/.0265)**6)*(y<-.13)*hd; I('lip',lp)
        bd=np.maximum(sm(z,1.532,1.516)*(ax<.05)*(y<-.09),sm(z,1.555,1.50)*sm(y,-.045,-.06)*(ax>.03)*sm(z+.35*(ax-.05),1.545,1.525))*sm(z,1.428,1.452)*hd*(1-lp); bd=np.maximum(bd,sm(y,-.045,-.062)*(ax>.062)*(z<1.60)*(z>1.50)*hd*.9); I('beard',bd); s.beard=bd
        rd=.9*gb(R,(0,-.16,1.538),(.022,.03,.018))+.55*gb2(R,(.048,-.12,1.538),(.022,.03,.016))+.7*gb2(R,(.09,-.03,1.55),(.02,.03,.035))+.25*gb(R,(0,-.14,1.60),(.05,.03,.02)); kn=np.zeros(len(R)); nl=np.zeros(len(R))
        for S_ in 'LR':
            n=(s.J['index1.'+S_][0]-s.J['hand.'+S_][0]).cross(s.J['little1.'+S_][0]-s.J['hand.'+S_][0]).normalized()*(1 if S_=='R' else -1); D=-np.array(n)
            for g in('index','middle','ring','little','thumb'):
                for j in(1,2,3): kn+=.8*gb(R,s.J[f'{g}{j}.{S_}'][0],(.009,)*3)*(N@D>.1)
                h,t=map(np.array,s.J[f'{g}3.{S_}']); ax_=(t-h)/np.linalg.norm(t-h); u=(R-h)@ax_; L_=np.linalg.norm(t-h); DD=D if g!='thumb' else np.array(s.thumbback(S_)); side=np.cross(ax_,DD); side/=np.linalg.norm(side); w=abs((R-h)@side); nl=np.maximum(nl,(np.array([d.startswith(g+'3') and d.endswith(S_) for d in s.dom]))*(N@DD>.35)*sm(u,L_*.42,L_*.55)*sm(w,.0068,.0050))
        I('red',rd*hd+kn); I('nail',nl)
        I('dark',.8*gb2(R,(.032,-.13,1.562),(.018,.03,.010))*hd+.35*gb2(R,(.03,-.13,1.583),(.02,.03,.006))*hd)
        I('fore',gb(R,(0,-.13,1.616),(.050,.05,.016))*hd); I('scalp',np.array([s.scalpmask(Vector(c)) if h else 0 for c,h in zip(R,hd)]))
        print('::prep %.0f'%(time.time()-T0),flush=True)
    def thumbback(s,S_): a,b=s.J['thumb3.'+S_]; d=(b-a).normalized(); o=(s.J['middle1.'+S_][0]-a); o-=d*o.dot(d); return -o.normalized()
    recede=0; style='side'
    def scalpmask(s,c):
        ax,y,z=abs(c.x),c.y,c.z; r=s.recede
        if y>-.012: d=(z-(1.488+max(0,.0-y)*.6))/.030
        elif y>-.058: d=(z-1.5835)/.010
        elif y>-.080: d=(z-(1.550 if ax>.058 else 1.60))/.010
        else: d=(z-(1.638+r*(.012+.022*math.exp(-((ax-.046)/.018)**2))-.034*fractions(ax,.050,.074)))/.012
        if s.style=='bald': d=min(d,(1.622-z)/.014,(y+.075)/.02)
        return max(0,min(1,d))
    def lbs(s,P,fold={}):
        "posed position of rest points, weights from the nearest skin; fold maps one bone onto another"
        P=np.asarray([tuple(c) for c in P],float); W=np.zeros((len(P),len(s.bn)))
        for i,c in enumerate(P):
            for _,k,d in s.kd.find_n(Vector(c),6): W[i]+=s.Wb[k]/(d+.004)
        for a,b in fold.items(): i,j=s.bn.index(a),s.bn.index(b); W[:,j]+=W[:,i]; W[:,i]=0
        W/=W.sum(1,keepdims=True); M=np.array([np.array(s.M[b]) for b in s.bn]); H=np.c_[P,np.ones(len(P))]; return np.einsum('ij,jkl,il->ik',W,M,H)[:,:3]
    def add(s,name,V,F,m,rest=None,solid=0,sub=1,off=0):
        me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); me.update(); a=me.attributes.new('rest','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.array([tuple(v) for v in (V if rest is None else rest)],np.float32).ravel()); o=bpy.data.objects.new(s.name+'_'+name,me); S.collection.objects.link(o); me.materials.append(m); me.shade_smooth(); o.parent=s.root
        if solid: d=o.modifiers.new('s','SOLIDIFY'); d.thickness=solid; d.offset=off
        if sub: u=o.modifiers.new('u','SUBSURF'); u.levels=0; u.render_levels=sub
        s.parts.append(o); return o
    # ---------- jacket ----------
    def jacket(s,m,vox,mass=.45,bend=1.1):
        q=s.SB; z=q[:,2]; arm_=np.array([d[:4] in('uarm','farm','hand') for d in s.dom]); fa=np.array([d[:4] in('farm','hand') for d in s.dom])
        e=np.where(fa,.020,.021); e=e+.010*sm(z,1.0,.85)*(~arm_); q=q+s.SN*e[:,None]; pad=gb2(s.SB,(.168,-.015,1.43),(.05,.075,.045)); q[:,2]+=.016*pad; q[:,0]+=np.sign(q[:,0])*.009*pad
        q[:,1]-=.004*gb2(s.SB,(.0,-.12,1.24),(.15,.08,.14))*(~arm_)
        s.JS=BVHTree.FromPolygons([Vector(c) for c in q],s.polys)
        me=bpy.data.meshes.new('j'); me.from_pydata(q.tolist(),[],s.polys); o=bpy.data.objects.new(s.name+'_jacket',me); S.collection.objects.link(o); d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=vox; d.use_smooth_shade=True; k=o.modifiers.new('sm','SMOOTH'); k.iterations=12; k.factor=.5; bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data=me
        bm=bmesh.new(); bm.from_mesh(me)
        def cut(p,n,sel): g={f for f in bm.faces if sel(f.calc_center_median())}; E={e for f in g for e in f.edges}; V={v for f in g for v in f.verts}; bmesh.ops.bisect_plane(bm,geom=list(V)+list(E)+list(g),plane_co=p,plane_no=n,dist=.0006)
        def kill(t): bmesh.ops.delete(bm,geom=[f for f in bm.faces if t(f.calc_center_median())],context='FACES')
        kill(lambda c:c.z>1.53 or c.z<.78 and abs(c.x)<.33); wr=s.J['hand.L'][0]; ad=(wr-s.J['farm.L'][0]).normalized()
        for g in(1,-1):
            w=Vector((wr.x*g,wr.y,wr.z)); a=Vector((ad.x*g,ad.y,ad.z)); P=w-a*.014; cut(P,a,lambda c:c.x*g>.30 and c.z<1.05); kill(lambda c:c.x*g>.30 and c.z<1.08 and (c-P).dot(a)>0)
        cut((0,.03,1.470),(0,-.5,1),lambda c:abs(c.x)<.10 and c.z>1.38); kill(lambda c:abs(c.x)<.10 and (c-Vector((0,.03,1.470))).dot(Vector((0,-.5,1)))>0)
        cut((0,0,.828),(0,0,1),lambda c:abs(c.x)<.30 and c.z<.9); kill(lambda c:c.z<.828 and abs(c.x)<.30)
        for g in(1,-1):
            a,b=Vector((0,0,1.115)),Vector((.068*g,0,1.450)); n=(b-a).cross(Vector((0,1,0))); cut(a,n,lambda c:c.y<-.03 and c.z>1.10 and abs(c.x)<.1)
            a,b=Vector((.0,0,1.015)),Vector((.05*g,0,.82)); n=(b-a).cross(Vector((0,1,0))); cut(a,n,lambda c:c.y<-.03 and c.z<1.03 and abs(c.x)<.1)
        kill(lambda c:c.y<-.03 and ((c.z>1.115 and abs(c.x)<.068*(c.z-1.115)/.335) or (c.z<1.015 and abs(c.x)<.05*(1.015-c.z)/.195)))
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        seen=set(); best=[]                                                          # keep the biggest island
        for v in bm.verts:
            if v in seen: continue
            st=[v]; isl=[]; seen.add(v)
            while st:
                x=st.pop(); isl.append(x)
                for e_ in x.link_edges:
                    y=e_.other_vert(x)
                    if y not in seen: seen.add(y); st.append(y)
            if len(isl)>len(best): best=isl
        kp=set(best); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in kp],context='VERTS')
        bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(m); me.shade_smooth(); V=np.array([v.co for v in me.vertices]); at=me.attributes.new('rest','FLOAT_VECTOR','POINT'); at.data.foreach_set('vector',V.astype(np.float32).ravel())
        W=np.zeros((len(V),len(s.bn)))
        for i,c in enumerate(V):
            for _,k,d in s.kd.find_n(Vector(c),8): W[i]+=s.Wb[k]/(d+.01)
        for i,b in enumerate(s.bn):
            t='chest' if b in('neck','head') else 'hips' if b[:4] in('thig','shin','foot','toe.') else 'farm'+b[-2:] if b[-2:] in('.L','.R') and b[:4] not in('clav','uarm','farm') else None
            if t: W[:,s.bn.index(t)]+=W[:,i]; W[:,i]=0
        E=np.array([e.vertices[:] for e in me.edges]); nb=np.bincount(E.ravel(),minlength=len(V))[:,None]
        for k in range(5): a=np.zeros_like(W); np.add.at(a,E[:,0],W[E[:,1]]); np.add.at(a,E[:,1],W[E[:,0]]); W=W*.5+.5*a/nb
        W/=W.sum(1,keepdims=True)
        for b in s.bn: o.vertex_groups.new(name=b)
        for i,j in zip(*np.nonzero(W>.01)): o.vertex_groups[int(j)].add([int(i)],float(W[i,j]),'REPLACE')
        a=o.modifiers.new('a','ARMATURE'); a.object=s.rig; me.calc_loop_triangles(); s.jt=[tuple(t.vertices) for t in me.loop_triangles]; s.jr=[Vector(c) for c in V]; s.jb=BVHTree.FromPolygons(s.jr,s.jt); s.jg=dict(o=o,m=m,mass=mass,bend=bend,shrink=-.030,thick=.0042,tight=None,q=6,gap=.004); s.cl.append(s.jg); print('::jacket',len(V),'%.0f'%(time.time()-T0),flush=True)
    def pinjacket(s,c):
        ax=abs(c.x); wr=s.J['hand.L'][0]
        if ax>.24: d=(Vector((ax,c.y,c.z))-wr).length; return .75*(1-min(1,max(0,d-.045)/.03)) if d<.075 else .025
        v=.05
        if c.y<-.02 and c.z>1.0: v=max(v,.85*math.exp(-(max(0,ax-.075-.05*(c.z-1.1))/.035)**2))
        if c.z>1.40: v=max(v,.9 if ax<.13 else .75*math.exp(-((ax-.13)/.07)**2))
        if abs(c.z-1.07)<.05: v=max(v,.45)
        return v
    # ---------- things that lie on the finished cloth ----------
    def carry(s,p,h):
        "rest point on the jacket -> same place on the simulated jacket, lifted by h, and the normal there"
        l,n,i,d=s.jb.find_nearest(Vector(p)); T=s.jt[i]; q=bary(l,*[s.jr[x] for x in T],*[s.jp[x] for x in T]); w=[1/((s.jr[x]-l).length+1e-4) for x in T]; N=sum((s.jn[x]*t for x,t in zip(T,w)),Vector()).normalized(); return q+N*h,N
    def ray(s,bv,x,z,y0=-.45): r=bv.ray_cast(Vector((x,y0,z)),Vector((0,1,0))); return r[0] if r[0] else bv.find_nearest(Vector((x,-.1,z)))[0]
    def panel(s,name,G,H,m,solid=.004):
        "G[i][j]=(x,z) front view grid, H = height above the jacket; laid on with Person.wrap"
        n,w=len(G)-1,len(G[0])-1; o=s.wrap(s.jg,[[s.ray(s.JS,x,z) for x,z in r] for r in G],1.,m,name,solid,taper=lambda a,b:H[round(a*n)][round(b*w)]); s.parts.append(o); return o
    def lapels(s,m,bm_):
        fx=lambda t:(.001+.067*t,1.115+.335*t)
        for g in(1,-1):
            G=[];H=[]
            for i in range(37):
                t=i/36; T=.80*t; x,z=fx(T); w=.074*min(1,(t/.70))**.62+.010*float(sm(t,.7,1)); fi=math.radians(-14+26*t); r=[];h=[]
                for j in range(12):
                    u=max(-.03,-.09+1.09*j/11); r.append((g*(x+math.cos(fi)*w*u),z+math.sin(fi)*w*u)); v=max(u,0); h.append((.0045+.0085*(1-v)**1.6*(.35+.65*t)+.0012*math.sin(t*9+g)) if j else .000)
                G.append(r); H.append(h)
            s.panel('lapel',G,H,m,.0036)
        # collar: fold line round the neck, leaf lying on the shoulders
        def full(C):
            K=[Vector((x,y if y is not None else s.ray(s.JS,x,z).y-.007,z)) for x,y,z in C]; h=spl(K,9); return h+[Vector((-v.x,v.y,v.z)) for v in h[-2::-1]]
        A=full([(.054,None,1.378),(.064,None,1.425),(.073,-.050,1.466),(.066,.004,1.486),(.036,.036,1.496),(0,.045,1.499)]); B=full([(.106,None,1.396),(.115,None,1.408),(.121,-.032,1.424),(.106,.028,1.440),(.058,.066,1.452),(0,.078,1.456)])
        P=[]; w=11
        for a,b in zip(A,B):
            inn=Vector((-a.x,-.02-a.y,0)).normalized()
            for j in range(w):
                if j<3: P.append(a+inn*.0035*(3-j)/2+Vector((0,0,-.026*(3-j)/3)))
                else: u=(j-3)/(w-4); q=a.lerp(b,u); q.z+=.007*math.sin(math.pi*min(1,u*1.15))**.8 if u<.87 else 0; P.append(q)
        F=[(i*w+j,i*w+j+1,(i+1)*w+j+1,(i+1)*w+j) for i in range(len(A)-1) for j in range(w-1)]; Q=s.lbs(P,{'neck':'chest','head':'chest'}); jb=BVHTree.FromPolygons(s.jp,s.jt)
        for i in range(len(Q)):
            if i%w>4:
                l,n,k,d=jb.find_nearest(Vector(Q[i])); a_=s.jt[k]; N=(s.jn[a_[0]]+s.jn[a_[1]]+s.jn[a_[2]]).normalized(); e=(Vector(Q[i])-l).dot(N); u=(i%w-3)/(w-4); t=.0075-.0035*u
                if e<t or u>.9: Q[i]=np.array(Vector(Q[i])+N*(t-e))
        s.add('jcollar',Q,F,m,P,.0036,1,0)
        # overlap edge, pocket welt, buttons
        s.panel('edge',[[(.016-.010*(j/3),1.118-.10*i/14) for j in range(4)] for i in range(15)],[[.0035,.004,.0045,.002]]*15,m,.003)
        s.panel('welt',[[(.092+.078*j/12,1.262+.020*i/3+.008*j/12) for j in range(13)] for i in range(4)],[[.0035]*13]*4,m,.0025)
        for z in(1.107,1.035): s.btn(s.ray(s.JS,.004,z),bm_)
        for g in(1,-1):
            wr=s.J['hand.L'][0]; ad=(wr-s.J['farm.L'][0]).normalized()
            for k in range(3): p=wr-ad*(.030+.016*k)+Vector((.012,.05,0)); p.x*=g; s.btn(s.jb.find_nearest(p)[0],bm_,.0065,.004)
    def btn(s,P,m,r=.0095,h=.0075):
        a,n=s.carry(P,h); q=n.to_track_quat('Z','Y'); bm=bmesh.new(); prev=None
        for rr,h in((r*.55,.0006),(r*.72,.0005),(r*.86,.0018),(r,.0014),(r,-.001)):
            R=[bm.verts.new((rr*math.cos(k/20*6.2832),rr*math.sin(k/20*6.2832),h)) for k in range(20)]
            if prev: [bm.faces.new((prev[k],R[k],R[(k+1)%20],prev[(k+1)%20])) for k in range(20)]
            else: bm.faces.new(R)
            prev=R
        o=M_(bm,m,s.name+'_btn'); o.parent=s.root; o.matrix_basis=Matrix.Translation(a)@q.to_matrix().to_4x4()
    def square(s,m):
        G=[[(.103+.054*j/10,1.279+(.030*(1-abs((j/10*2)%1-.5)*1.3)*(.8 if j>5 else 1))*i/5+.008*j/10) for j in range(11)] for i in range(6)]; H=[[.0028+.004*math.sin(j*1.9)**2*i/5 for j in range(11)] for i in range(6)]; s.panel('square',G,H,m,.0012)
    def shirt(s,m,tie):
        q=s.SB+s.SN*.0045; bv=BVHTree.FromPolygons([Vector(c) for c in q],s.polys); ok=(q[:,2]>1.02)&(q[:,2]<1.445)&(abs(q[:,0])<.135)&(q[:,1]<.0)
        ix=np.nonzero(ok)[0]; mp={int(k):i for i,k in enumerate(ix)}; F=[tuple(mp[v] for v in p) for p in s.polys if all(v in mp for v in p)]; V=q[ix].copy()
        for i,c in enumerate(V): V[i,1]-=.0022*nz.noise(Vector((c[0]*26+c[2]*14,c[2]*17,1)))+.0014*nz.noise(Vector((c[0]*50-c[2]*30,c[2]*30,5)))
        fd={'head':'neck'}; s.add('shirt',s.lbs(V,fd),F,m,V,0,1)
        n=64; w=9; P=[]; C=Vector((0,-.026,0))                                       # collar: stand + leaf
        for i in range(n+1):
            th=math.radians(5+350*i/n); d=Vector((math.sin(th),-math.cos(th),0)); f=.5+.5*math.cos(th); zb=1.462-.056*f; zt=zb+.036-.004*f; r=0
            for z in(zt,zt-.012,zt-.022): h=s.skinbv.ray_cast(Vector((0,-.026,z)),d); r=max(r,h[3] if h[0] else .055)
            r=min(r,.078)+.0045; dg=min(th,6.28319-th)*57.3; tp=math.exp(-(dg/24)**2); sg=1 if d.x>0 else -1; L=.040+.024*tp
            for j in range(w):
                if j<3: P.append(C+d*(r+.001*(2-j))+Vector((0,0,zb+(zt-zb)*j/2)))
                else: u=(j-2)/(w-3); P.append(C+d*(r+.0055+.012*u)+Vector((sg*.034*tp*u,0,zt+.0025*math.sin(min(1,u*3)*math.pi)-L*u)))
        for i,p in enumerate(P):
            if i%w>4:
                l,N,_,dd=bv.find_nearest(p); e=(p-l).dot(N)
                if e<.0055: P[i]=p+N*(.0055-e)
        F=[(i*w+j,i*w+j+1,(i+1)*w+j+1,(i+1)*w+j) for i in range(n) for j in range(w-1)]; s.add('collar',s.lbs(P,fd),F,m,P,.0016,1,0)
        P=[];rw=26                                                                   # tie: blade and knot
        for i in range(rw):
            t=i/(rw-1); z=1.392-.34*t; hw=.0105+.0225*t**.75
            for j in range(9): u=j/4-1; P.append(s.ray(bv,u*hw,z)+Vector((0,-(.0065+.0035*(1-u*u)-.0035*math.exp(-(u/.35)**2)*math.exp(-t*7)+.001*math.sin(t*11)),0)))
        F=[(i*9+j,i*9+j+1,(i+1)*9+j+1,(i+1)*9+j) for i in range(rw-1) for j in range(8)]; s.add('tie',s.lbs(P,fd),F,tie,P,.002,1,0)
        P=[];K=[(1.4215,.0125,.006),(1.420,.0175,.0095),(1.412,.0185,.0125),(1.400,.0155,.0125),(1.390,.0118,.0105),(1.384,.0100,.0075)]; y=s.ray(bv,0,1.402).y-.010
        for z,a,b in K:
            for k in range(20): th=k/20*6.28319; P.append(Vector((a*math.cos(th)*(1+.05*math.sin(z*900)),y-(1.402-z)*.25-b*math.sin(th),z+.002*math.cos(th))))
        F=[(i*20+j,i*20+(j+1)%20,(i+1)*20+(j+1)%20,(i+1)*20+j) for i in range(len(K)-1) for j in range(20)]+[tuple(range(20)),tuple(range(100,120))]; s.add('knot',s.lbs(P,fd),F,tie,P,0,1)
        for S_ in 'LR':
            wr=s.J['hand.'+S_][0]; el=s.J['farm.'+S_][0]; d=(wr-el).normalized(); T=s.rest-np.array(wr); t=T@np.array(d); K=s.rest[(abs(t+.018)<.012)&(np.linalg.norm(T,axis=1)<.07)]; c0=Vector(K.mean(0)); c0-=d*(c0-wr).dot(d)
            u=Vector((1,0,0)); u=(u-d*u.dot(d)).normalized(); v=d.cross(u); E=K-np.array(c0); au,av=[1.41*float((E@np.array(x)).std())+.0050 for x in(u,v)]; P=[]
            for i in range(8):
                for k in range(30): th=k/30*6.28319; P.append(c0+d*(-.060+.068*i/7)+(u*math.cos(th)*au+v*math.sin(th)*av)*(1+.03*math.sin(th*3+1)+.05*(1-i/7)))
            F=[(i*30+j,i*30+(j+1)%30,(i+1)*30+(j+1)%30,(i+1)*30+j) for i in range(7) for j in range(30)]; M4=np.array(s.M['farm.'+S_]); Q=np.array([tuple(c) for c in P])@M4[:3,:3].T+M4[:3,3]; s.add('cuff',Q,F,m,P,.0018,1,0)
    def trousers(s,m,full):
        TR=['hips','thigh.L','thigh.R','shin.L','shin.R','spine']; g=s.garment('trousers',m,TR,lambda c:.055<c.z<1.10,cuts=[((0,0,.082),(0,0,1))],hole=lambda c:c.z<.082,ease=lambda c:.010+.030*fractions(c.z,.60,.12)+.012*fractions(c.z,.9,.6),smooth=22,mass=.4,bend=2.0,thick=.003); s.tr=None
        if not full: s.cl.remove(g); s.tr=g
    def shoes(s,m,sole):
        from mathutils.geometry import convex_hull_2d
        for S_ in 'LR':
            ix=np.array([d in('foot.'+S_,'toe.'+S_) or (d=='shin.'+S_ and c[2]<.11) for d,c in zip(s.dom,s.R0)]); bm=bmesh.new(); V=[bm.verts.new(p) for p in s.R0[ix]]; bmesh.ops.convex_hull(bm,input=V); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); me=bpy.data.meshes.new('sh'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('sh',me); S.collection.objects.link(o); d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=.005; k=o.modifiers.new('sm','SMOOTH'); k.iterations=10; bpy.context.view_layer.update(); e=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); V=np.array([v.co for v in e.vertices]); F=[tuple(p.vertices) for p in e.polygons]; c=V.mean(0); V[:,:2]=c[:2]+(V[:,:2]-c[:2])*1.05; V[:,2]=np.maximum(V[:,2],.016); M4=np.array(s.M['foot.'+S_]); pose=lambda P:np.array([tuple(c) for c in P])@M4[:3,:3].T+M4[:3,3]; s.add('shoe',pose(V),F,m,V,0,1)
            H=convex_hull_2d([Vector(v[:2]) for v in V]); h=[Vector(V[i][:2]) for i in H]; cc=sum(h,Vector((0,0)))/len(h); h=[cc+(p-cc)*1.035 for p in h]; n=len(h); P=[(p.x,p.y,z) for z in(.0,.017) for p in h]; s.add('sole',pose(P),[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],sole,P,0,0)
    # ---------- hair ----------
    def headhair(s,col,grey,n,hat,seed,r=.00011):
        part=.034; pk=s.style
        def ln(c): z=c.z; return (.011+.012*fractions(z,1.56,1.62)+(.040 if pk!='slick' else .055)*fractions(z,1.612,1.655))*(1 if pk!='bald' else .8)
        def flow(rt,q,t):
            top=fractions(rt.z,1.606,1.640); a=Vector((0,.45,-.9)); g_=2.6*max(0,abs(q.x)-.045)/.03+.8*t
            if pk in('slick','recede'): b=Vector((rt.x*3,1,.15-.9*t))
            elif rt.x>part: b=Vector((.45,.8,-.35-g_))
            else: b=Vector((-.80,.70,.05-g_))
            return a.lerp(b,top)
        def lift(rt,t): top=fractions(rt.z,1.612,1.65); return (.05+(.26+.35*fractions(-rt.y,.03,.10))*top*(1-t*1.25))*(.35 if pk in('slick','recede') else 1)
        mk=(lambda c:s.scalpmask(c)*(1 if not hat or c.z<1.628 else 0))
        for f,c,sd in((1-grey,col,seed),(grey,(.42,.41,.40),seed+1)):
            if f>.02: s.hair(mk,flow,ln,lift,hairm(s.name+'_h%d'%sd,c,.24),n=int(n*f),clumps=int(260*f)+20,clump=.62,frizz=.05,np_=9,r=(r,r*.45),seed=sd,keepout=.0022)
        by=lambda c:1. if (.013<abs(c.x)<.055 and c.y<-.10 and abs(c.z-(1.5870+.17*(abs(c.x)-.013)-.75*max(0,abs(c.x)-.040)))<(.0042-.05*max(0,abs(c.x)-.03))) else 0
        s.hair(by,lambda rt,q,t:((1 if rt.x>0 else -1)*(.5+18*abs(rt.x)),0,.75-26*max(0,abs(rt.x)-.018)),lambda c:.0095,lambda c,t:.30-.2*t,hairm(s.name+'_brow',tuple(x*(1-grey)+.25*grey for x in col),.35),n=1100,clumps=130,clump=.35,frizz=.12,np_=6,r=(.00010,.00004),seed=seed+3,keepout=.0006)
        s.hair(lambda c:1. if (.017<abs(c.x)<.046 and c.y<-.10 and abs(c.z-(1.5795-9*(abs(c.x)-.032)**2))<.0020) else 0,lambda rt,q,t:((1 if rt.x>0 else -1)*.25,-1,-.25+.9*t),lambda c:.0060,lambda c,t:.6,hairm(s.name+'_lash',(.006,.004,.003),.4),n=170,clumps=60,clump=.3,frizz=.1,np_=5,r=(.00007,.00002),seed=seed+4,keepout=.0003)
    def stub(s,n,col,seed):
        def bd(c): k=s.kd.find(c)[1]; return float(s.beard[k]) if s.beard[k]>.3 else 0
        s.hair(bd,lambda rt,q,t:(0,-.2,-1),lambda c:.0018,lambda c,t:.55,hairm(s.name+'_stub',col,.4),n=n,clumps=30,clump=0,frizz=.3,np_=3,r=(.00005,.00003),seed=seed+7,keepout=.0001)
    def handpt(s,bone,S_,which=1): s.up(); return s.root.matrix_world@(s.M[f'{bone}.{S_}']@s.J[f'{bone}.{S_}'][which])
def faceskin(name,c,age,stubble,hair_c,oily=.5):
    M,L,b=base(name,c,.46,Subsurface_Weight=.18,Subsurface_Scale=.010); b.inputs['Subsurface Radius'].default_value=(1,.35,.18); P=rco(M); b.inputs['Specular IOR Level'].default_value=.42
    at=lambda n:N_(M,'ShaderNodeAttribute',attribute_name=n).outputs['Fac']
    def ns(s,d=6): n=N_(M,'ShaderNodeTexNoise',Scale=s,Detail=d); L.new(P,n.inputs['Vector']); return n.outputs['Fac']
    def mul(a,f):
        n=N_(M,'ShaderNodeMath',operation='MULTIPLY',use_clamp=True); L.new(a,n.inputs[0])
        if isinstance(f,(int,float)): n.inputs[1].default_value=f
        else: L.new(f,n.inputs[1])
        return n.outputs[0]
    k=ramp(M,.33,.68,(c[0]*.80,c[1]*.68,c[2]*.64),(min(1,c[0]*1.10),c[1]*1.06,c[2]*1.02)); L.new(ns(26,7),k.inputs[0]); col=k.outputs[0]
    k2=ramp(M,.64,.71,(0,0,0),(.35+.3*age,)*3); L.new(ns(120,3),k2.inputs[0]); col=mix(M,k2.outputs[0],col,(c[0]*.55,c[1]*.38,c[2]*.30))
    col=mix(M,mul(at('red'),.55),col,(c[0]*.95,c[1]*.52,c[2]*.48)); col=mix(M,mul(at('dark'),.45+.3*age),col,(c[0]*.50,c[1]*.38,c[2]*.42)); col=mix(M,mul(at('lip'),.80),col,(c[0]*.66,c[1]*.40,c[2]*.42)); col=mix(M,mul(at('nail'),.8),col,(min(1,c[0]*1.15),c[1]*.95,c[2]*.92))
    d=ramp(M,.42,.60,(.25,)*3,(1,)*3); L.new(ns(520,2),d.inputs[0]); col=mix(M,mul(mul(at('beard'),d.outputs[0]),.25+.6*stubble),col,tuple(.25*x+.45*h+.012 for x,h in zip(c,hair_c))); col=mix(M,mul(at('scalp'),.72),col,tuple(.10*x+.6*h for x,h in zip(c,hair_c))); L.new(col,b.inputs['Base Color'])
    v=N_(M,'ShaderNodeTexVoronoi',Scale=850); L.new(P,v.inputs['Vector']); u=N_(M,'ShaderNodeBump',Strength=.28,Distance=.0004); L.new(v.outputs['Distance'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.22+.25*age,Distance=.0014); L.new(ns(90,8),u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal'])
    w=N_(M,'ShaderNodeTexWave',Scale=33,Distortion=1.6,Detail=2); w.inputs['Detail Scale'].default_value=1.2; w.bands_direction='Z'; L.new(P,w.inputs['Vector']); r=ramp(M,.0,.22,(1,1,1),(0,0,0)); L.new(w.outputs['Fac'],r.inputs[0]); u3=N_(M,'ShaderNodeBump',Strength=.12+.5*age,Distance=.0022,invert=True); L.new(mul(r.outputs[0],at('fore')),u3.inputs['Height']); L.new(u2.outputs[0],u3.inputs['Normal']); L.new(u3.outputs[0],b.inputs['Normal'])
    q=ramp(M,.35,.65,(.50-.14*oily,)*3,(.66-.08*oily,)*3); L.new(ns(45),q.inputs[0]); rr=mix(M,mul(at('nail'),1.),q.outputs[0],(.26,.26,.26)); rr=mix(M,mul(at('lip'),.7),rr,(.36,)*3); L.new(rr,b.inputs['Roughness']); return M
def eyem(name,iris=(.10,.07,.045)):
    M,L,b=base(name,(.5,.45,.4),.06); b.inputs['Coat Weight'].default_value=.6; b.inputs['Coat Roughness'].default_value=.02; g=N_(M,'ShaderNodeTexCoord'); sp=N_(M,'ShaderNodeSeparateXYZ'); L.new(g.outputs['Generated'],sp.inputs[0]); cb=N_(M,'ShaderNodeCombineXYZ'); L.new(sp.outputs[0],cb.inputs[0]); L.new(sp.outputs[2],cb.inputs[2]); d=N_(M,'ShaderNodeVectorMath',operation='DISTANCE'); L.new(cb.outputs[0],d.inputs[0]); d.inputs[1].default_value=(.5,0,.5); k=ramp(M,.085,.30,(.002,)*3,(.46,.38,.33)); e=k.color_ramp.elements
    for p,c in((.105,iris),(.215,tuple(x*.55 for x in iris)),(.245,(.40,.35,.31))): e.new(p).color=(*c,1)
    L.new(d.outputs['Value'],k.inputs[0]); L.new(k.outputs[0],b.inputs['Base Color']); return M
def felt(name,c):
    M,L,b=base(name,c,.93,Sheen_Weight=.5,Sheen_Roughness=.4); P=rco(M); n=N_(M,'ShaderNodeTexNoise',Scale=14,Detail=9); L.new(P,n.inputs['Vector']); k=ramp(M,.32,.72,tuple(x*.55 for x in c),tuple(x*1.4 for x in c)); L.new(n.outputs[0],k.inputs[0]); L.new(k.outputs[0],b.inputs['Base Color']); f=N_(M,'ShaderNodeTexNoise',Scale=420,Detail=3); L.new(P,f.inputs['Vector']); u=N_(M,'ShaderNodeBump',Strength=.35,Distance=.0008); L.new(f.outputs[0],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
# ---------- posing helpers ----------
def arm(p,S_,wrist,hand=None,palm=(0,0,-1),pole=None):
    "wrist (x,y) or (x,y,z) in his space; without z the forearm rests on the table; the elbow swings out until it clears the top"
    tz=(p.table or .76)/p.sc; g=1 if S_=='L' else -1; w=Vector((wrist[0],wrist[1],wrist[2] if len(wrist)>2 else tz+.034)); p.up(); sh=p.pb['uarm.'+S_].head.copy(); hand=hand or (-.25*g,-1,-.05)
    if pole is None:
        for a in range(0,115,6):
            r=math.radians(a); pole=tuple(sh+Vector((g*math.sin(r),.25,-math.cos(r)))); e=p.limb('uarm.'+S_,'farm.'+S_,w,pole)
            if e.y>p.edge-.03 or e.z>tz+.052: break
    p.arms[S_]=[S_,w,hand,palm,pole,pole]; p.reach(S_,tuple(w),pole,hand,palm)
    if len(wrist)<3: p.rest_arms.add(S_)
def settle(p,S_,top=None,squash=.0025,it=3):
    "after posing and curling: lift or lower the whole arm until the underside of the hand rests on `top` (his space)"
    a=p.arms[S_]; top=(p.table/p.sc) if top is None else top; ix=np.array([d.endswith('.'+S_) and d[:4] in('hand','thum','inde','midd','ring','litt') for d in p.dom])
    for k in range(it):
        p.up(); M=np.array([np.array(p.pb[b].matrix@p.pb[b].bone.matrix_local.inverted()) for b in p.bn]); H=np.c_[p.rest[ix],np.ones(ix.sum())]; z=np.einsum('ij,jl,il->i',p.Wb[ix],M[:,2,:],H); e=top-squash-float(np.sort(z)[8]); a[1]=a[1]+Vector((0,0,e))
        if abs(e)<.0008: break
        arm(p,S_,tuple(a[1]),a[2],a[3],a[4])
def layflat(p,S_,top=None,squash=.0025):
    "tilt the hand until heel of the palm and fingertips both touch: the pitch with the lowest wrist wins"
    best=None; h=Vector(p.arms[S_][2]); pw=p.arms[S_][5]
    for t in(-.05,.08,.20,.32,.44):
        w=p.arms[S_][1]; arm(p,S_,tuple(w),(h.x,h.y,t),p.arms[S_][3],pw); settle(p,S_,top,squash,2); z=p.arms[S_][1].z
        if best is None or z<best[0]-.0004: best=(z,t,p.arms[S_][1].copy())
    arm(p,S_,tuple(best[2]),(h.x,h.y,best[1]),p.arms[S_][3],pw); settle(p,S_,top,squash,2)
def look(p,to,k=1.):
    "turn neck and head toward a point in his space"
    p.up(); M=p.pb['head'].matrix@p.pb['head'].bone.matrix_local.inverted(); f=(M.to_3x3()@Vector((0,-1,-.05))).normalized(); e=M@Vector((0,-.13,1.573)); q=f.rotation_difference((Vector(to)-e).normalized())
    if q.angle>math.radians(62): q=Quaternion(q.axis,math.radians(62))
    I=Quaternion(); p.rot('neck',I.slerp(q,.40*k)); p.rot('head',I.slerp(q,.60*k))
def headpt(p,c): p.up(); return p.pb['head'].matrix@p.pb['head'].bone.matrix_local.inverted()@Vector(c)
# ---------- the man ----------
def suitman(name,pose_fn,cloth_colour=(.030,.030,.035),hat=None,hair_style='side',age=.5,skin_colour=(.50,.315,.225),hair_colour=(.018,.011,.007),grey=.15,stubble=.4,face=None,bulk=.1,stripe=None,tie=(.045,.012,.012),shirt=(.60,.57,.51),square=(.62,.60,.56),height=1.77,table=None,edge=-.24,full=False,hi=False,seed=1,frames=(20,14),vox=None,hat_tilt=.10,hat_dy=0,button=(.012,.009,.007)):
    RR=np.random.default_rng(seed*77+5)
    if isinstance(face,int): RR=np.random.default_rng(face); face=None
    face=face or {k:float(np.clip(RR.normal()*.55,-1,1)) for k in FACES}
    p=Suit('male',name,height); p.sc=p.scale; p.table=table; p.edge=edge; p.parts=[]; p.arms={}; p.rest_arms=set(); p.style=hair_style; p.recede={'recede':1.,'bald':1.3,'slick':.45}.get(hair_style,.15+.3*age); p.prep(face,age,bulk); p.scalpdata(); am_=[m for m in p.body.modifiers if m.type=='ARMATURE'][0]; am_.show_viewport=False; pose_fn(p)
    if table: [layflat(p,S_) for S_ in sorted(p.rest_arms)]
    am_.show_viewport=True; wl=fabric(name+'_wool',cloth_colour,wear=.28,stripe=stripe); sh=fabric(name+'_shirt',shirt,'cotton',wear=.12); ti=fabric(name+'_tie',tie,'cotton',wear=.5,rough=.55)
    p.jacket(wl,vox or (.0095 if hi else .0118)); p.trousers(wl,full); p.simulate(*frames,pins=lambda g,c:p.pinjacket(c) if g is p.jg else (1 if c.z>1.03 else .05)); print('::sim',name,'%.0f'%(time.time()-T0),flush=True)
    o=p.jg['o']; tz=(table/p.sc) if table else None
    def rest_(ob,e=.0015):
        if tz is None: return
        for v in ob.data.vertices:
            if v.co.y<edge and tz-.07<v.co.z<tz+e: v.co.z=tz+e
        ob.data.update()
    rest_(o,.0045); rest_(p.body); o.data.update(); p.jp=[v.co.copy() for v in o.data.vertices]; p.jn=[v.normal.copy() for v in o.data.vertices]
    for S_ in 'LR':      # skin under the sleeve goes; anything past the cuff stays (some hand skin is weighted to the forearm bone)
        w_=np.array(p.J['hand.'+S_][0]); a_=w_-np.array(p.J['farm.'+S_][0]); a_/=np.linalg.norm(a_); k=(p.dom=='farm.'+S_); t_=(p.rest-w_)@a_; p.dom[k&(t_<-.055)]='uarm.'+S_; p.dom[k&(t_>=-.055)]='hand.'+S_
    p.dom[(p.dom=='chest')&(p.rest[:,2]<1.34)]='spine'
    p.finish(faceskin(name+'_skin',skin_colour,age,stubble,hair_colour),None,('spine','hips','thigh.L','thigh.R','shin.L','shin.R','foot.L','foot.R','toe.L','toe.R','uarm.L','uarm.R')); u=p.body.modifiers.new('u','SUBSURF'); u.levels=0; u.render_levels=1
    em=eyem(name+'_eye',((.11,.065,.035),(.07,.09,.10),(.06,.045,.03),(.09,.09,.06))[seed%4])
    for e in p.eyes: e.data.materials.clear(); e.data.materials.append(em)
    p.lapels(wl,mat(name+'_btn',button,.28)); p.shirt(sh,ti)
    if square: p.square(fabric(name+'_sq',square,'cotton',wear=.05))
    if p.tr: g=p.tr['o']; V=[tuple(v.co) for v in g.data.vertices]; F=[tuple(q.vertices) for q in g.data.polygons]; bpy.data.objects.remove(g); p.add('trouser',p.lbs(V),F,wl,V,0,1)
    if full: p.shoes(leather(name+'_shoe',(.016,.009,.006),r=.22),mat(name+'_sole',(.008,.006,.005),.6))
    for q in p.parts:
        if 'cuff' in q.name: rest_(q,.003)
    if hat: hm=felt(name+'_felt',hat); p.pin('head',fedora(hm,mat(name+'_band',tuple(x*.25 for x in hat),.45),c=(0,-.040+hat_dy,1.634),tilt=hat_tilt))
    p.headhair(hair_colour,grey,30000 if hi else 15000,hat,seed*10,.00007 if hi else .00011)
    if hi and stubble>.1: p.stub(int(9000*stubble),tuple(x*(1-grey)+.3*grey for x in hair_colour),seed*10)
    print('::done',name,'%.0f'%(time.time()-T0),flush=True); return p
