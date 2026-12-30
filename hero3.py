# the fugitive, v3: real body, cloth-simulated trench coat, trousers, scarf, gloves, boots, strand hair, red file in a real grip
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from people import *
VIEW=os.environ.get('SC','full')
def boots(p,m,sole,top=.33):
    "leather boots: shafts and feet follow the skin, one hard sole per foot"
    g=p.garment('boots',m,['shin.L','shin.R','foot.L','foot.R'],lambda c:c.z<top and c.z>.055,ease=lambda c:.006+.004*fractions(c.z,.05,.3),smooth=16,mass=1,bend=9,thick=.004); g['rigid']=1; return g
def shoes(p,m,sole,h=.022):
    R=p.rest
    for S_ in('L','R'):
        ix=[i for i,d in enumerate(p.dom) if d in('foot.'+S_,'toe.'+S_) and R[i][2]<.105]; bm=bmesh.new(); C=np.mean(R[ix],0)
        for i in ix: q=R[i]; bm.verts.new((C[0]+(q[0]-C[0])*1.10,C[1]+(q[1]-C[1])*1.05,q[2]*1.10+.004))
        bmesh.ops.convex_hull(bm,input=bm.verts[:]); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); o=M_(bm,m,'toecap'); d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=.006; d.use_smooth_shade=True; e=o.modifiers.new('s','SMOOTH'); e.iterations=8; e.factor=.5; k=o.modifiers.new('sc','DISPLACE'); k.strength=.004; k.mid_level=0
        pts=sorted({(round(R[i][0],3),round(R[i][1],3)) for i in ix}); 
        def cr(o_,a,b): return (a[0]-o_[0])*(b[1]-o_[1])-(a[1]-o_[1])*(b[0]-o_[0])
        def half(P):
            H=[]
            for q in P:
                while len(H)>1 and cr(H[-2],H[-1],q)<=0: H.pop()
                H.append(q)
            return H[:-1]
        H=half(pts)+half(pts[::-1]); L_=[Vector((C[0]+(a-C[0])*1.16,C[1]+(b-C[1])*1.07,0)) for a,b in H]; L_=[v for v in spl(L_+[L_[0]],4)][:-1]
        def slab(z0,z1,keep,n):
            bm=bmesh.new(); V=[v for v in L_ if keep(v)]; a=[bm.verts.new((v.x,v.y,z0)) for v in V]; b=[bm.verts.new((v.x,v.y,z1)) for v in V]; k=len(V); [bm.faces.new((a[i],a[(i+1)%k],b[(i+1)%k],b[i])) for i in range(k)]; bm.faces.new(a[::-1]); bm.faces.new(b); q=M_(bm,sole,n,smooth=False); w=q.modifiers.new('b','BEVEL'); w.width=.0025; w.segments=2; return q
        yb=max(v.y for v in L_); s1=slab(-.004,.008,lambda v:True,'sole'); s2=slab(-h,-.004,lambda v:v.y>yb-.075,'heel'); p.pin('foot.'+S_,[o,s1,s2])
def redfile(M4):
    RF=leather('redfile',(.30,.0008,.005),(.22,.08,.055),.5,.6); pg=bpy.data.materials.get('pages') or mat('pages',(.52,.45,.33),.95,noise=30); O=[]
    def put(o): o.matrix_world=M4@o.matrix_world; O.append(o)
    for t in(-1,1): put(box((t*.0135,0,0),(.004,.335,.250),RF,.0015))
    put(box((0,-.004,.002),(.020,.322,.236),pg,.001)); [put(box((random.uniform(-.008,.008),-.17-random.uniform(0,.008),random.uniform(-.004,.004)),(.0007,.03,.225+random.uniform(-.02,.01)),pg,0,(random.uniform(-.02,.02),0,0))) for _ in range(9)]
    sr=mat('string',(.33,.27,.18),.95)
    for q in([(-.0165,.05,-.127),(-.0175,.05,0),(0,.05,.128),(.0175,.05,0),(.0165,.05,-.127)],[(-.0165,-.17,.04),(-.0175,0,.04),(-.0165,.17,.04),(0,.172,.04),(.0165,.17,.04)],[(.0165,.17,.04),(.018,.05,.04),(.0175,-.05,.04),(.0165,-.17,.04),(0,-.172,.04)]): put(tube(q,(.0016,)*5,sr,8,6))
    return O
def fugitive(pose='walk',wind=(-.86,.50,.10),gust=260,file=True,seed=5,hairn=30000):
    p=Person('male','fug',height=1.86); p.scalpdata(); J=p.J
    if pose=='walk':
        p.hips(dz=-.035); p.turn('hips',(0,0,1),7); p.turn('spine',(1,0,0),4); p.turn('chest',(0,0,1),-13); p.turn('chest',(1,0,0),3); p.turn('neck',(1,0,0),8); p.turn('head',(1,0,0),9); p.turn('head',(0,0,1),14)
        p.leg('L',(.075,-.33,.095),None,(.03,-.11,.030)); p.leg('R',(-.085,.36,.165),None,(-.02,-.075,-.075)); p.turn('toe.R',(1,0,0),-38)
        p.reach('L',(.265,-.075,.845),(.62,.42,1.0),(.02,-.10,-1),(-1,.12,0)); p.reach('R',(-.285,.155,.875),(-.55,.75,1.1),(-.02,-.22,-1),(1,.1,0)); p.curl('R',38,35)
    else:
        p.turn('spine',(1,0,0),2); p.turn('neck',(1,0,0),2); p.turn('head',(0,0,1),-12); p.turn('head',(1,0,0),-3); p.leg('L',(.10,-.05,.075)); p.leg('R',(-.12,.06,.075),None,(-.06,-.08,-.03)); p.reach('L',(.27,-.035,.845),(.62,.42,1.0),(.02,-.08,-1),(-1,.12,0)); p.reach('R',(-.275,-.01,.85),(-.6,.6,1.1),(-.02,-.1,-1),(1,.1,0)); p.curl('R',32,30)
    p.curl('L',0,42,each=(62,64,66,68)) if file else p.curl('L',35,30)
    wl=fabric('trench',(.034,.036,.042),mud=.50,wear=1); tr=fabric('trouser',(.022,.022,.025),mud=.30); bt=leather('bootl',(.016,.013,.011),(.10,.065,.04),.32); gl=leather('glovel',(.014,.012,.011),(.075,.05,.035),.36); so=mat('solem',(.012,.011,.010),.7)
    b=boots(p,bt,so)
    t=p.garment('trousers',tr,['hips','thigh.L','thigh.R','shin.L','shin.R'],lambda c:.115<c.z<1.06 and abs(c.x)<.34,ease=lambda c:.012+.012*fractions(c.z,.9,.3),smooth=22,mass=.4,bend=2)
    arm=['clav.L','clav.R','uarm.L','uarm.R','farm.L','farm.R','hand.L','hand.R']; wz=J['hand.L'][0].z
    c=p.garment('coat',wl,['hips','spine','chest','neck']+arm,lambda c:c.z<1.500 and (c.z>1.045 if abs(c.x)<.27 else c.z>wz-.004),ease=lambda c:(.030-.013*fractions(c.z,1.22,1.08)) if abs(c.x)<.17 else .024,smooth=34,cuts=[((0,0,1.055),(0,0,1)),((0,0,1.472),(0,0,1))],hole=lambda c:c.z>1.472 or (abs(c.x)<.27 and c.z<1.055),waist=1.10,hem=.36,flare=.55 if gust else .28,rows=34,slit=.12,mass=.85,bend=5,thick=.006,quality=6)
    c['gap']=.005
    def pins(g,q):
        if g is b: return 1
        if g is t: return 1 if q.z>1.0 else (.5 if q.z<.18 else 0)
        if g is c:
            if q.z>1.455 and abs(q.x)<.14: return 1
            if abs(q.x)<.27 and 1.045<q.z<1.085: return .92
            if abs(q.x)>.36 and q.z<wz+.03: return .35
        return 0
    p.simulate(20,22,pins,wind=((1.5,-1.5,.8),wind,gust))
    if file:
        # lay the file against the real palm, its lower edge resting in the curled fingers; the coat is pressed flat behind it
        V=np.array([v.co for v in p.body.data.vertices]); fi=lambda *k:np.array([any(d.startswith(x) and d.endswith('.L') for x in k) for d in p.dom]); W=np.array(p.M['hand.L']@J['hand.L'][0]); K=np.mean([p.M[b+'1.L']@J[b+'1.L'][0] for b in('index','middle','ring','little')],0); a_=Vector(K-W).normalized(); fw=Vector(np.array(p.M['index1.L']@J['index1.L'][0])-np.array(p.M['little1.L']@J['little1.L'][0])).normalized(); pn=a_.cross(fw).normalized(); tips=V[fi('index3','middle3','ring3','little3')].mean(0); pn=pn if pn.dot(Vector(tips-K))>0 else -pn
        zz=-a_; yy=(-fw+zz*fw.dot(zz)).normalized(); xx=yy.cross(zz); R3=Matrix((xx,yy,zz)).transposed().to_4x4(); hv=V[fi('hand','index1','middle1','ring1','little1')]; near=np.percentile((hv-K)@np.array(pn),97)+.0165; fg=V[fi('index','middle','ring','little')]; dp=(fg-K)@np.array(pn); al=(fg-K)@np.array(a_); un=al[(dp>near-.012)&(dp<near+.012)]; edge=float(np.percentile(un,4)) if len(un)>8 else .06
        c0=Vector(K)+pn*near+zz*(.126-edge)+yy*.01; grip=(R3,c0,pn,yy,zz); print('::grip near %.3f edge %.3f n %d'%(near,edge,len(un)))
        rs=c['o'].data.attributes['rest'].data
        for v in c['o'].data.vertices:
            rq=rs[v.index].vector
            if v.co.z>1.02 or rq.z>1.06 or (abs(rq.x)>.262 and rq.z>wz-.012): continue     # skirt only, never the sleeve
            d_=v.co-c0; u=max(0,abs(d_.dot(yy))-.165); w=max(0,abs(d_.dot(zz))-.125); q_=d_.dot(pn); k=max(0,1-math.hypot(u,w)/.11); k=k*k*(3-2*k); lim_=.026
            if k>0 and -.30<q_<lim_: v.co+=pn*((lim_-q_)*k)
        c['o'].data.update()
    bn_=leather('horn0',(.022,.016,.012),(.10,.075,.05),.3,3); p.finish(skin('fskin',(.30,.17,.12)),gl,hide=['hips','spine','chest','clav.L','clav.R','uarm.L','uarm.R','thigh.L','thigh.R','shin.L','shin.R','foot.L','foot.R','toe.L','toe.R'])
    shoes(p,bt,so)
    # lapels, storm flap, epaulettes, pocket flaps, belt, collar: cut from the finished coat so they follow every fold
    front=-.16
    for s in(1,-1):
        G=[]
        for i in range(26):
            u=i/25; z=1.150+.318*u; inn=.004+.052*max(0,(u-.55)/.45)**1.4; w=.128*min(1,u*1.55)**.85
            if u>.80: w=.128-.62*(u-.80)*.30 if u<.84 else .092+.10*(u-.84)     # notch
            G.append([(s*(inn+(w)*k/12),front+.055*(k/12)**2,z+.020*(k/12)*min(1,u*2)) for k in range(13)])
        p.wrap(c,G,.007 if s>0 else .011,name='lapel',thick=.005,taper=lambda a,b:1+.6*math.sin(b*3.14))
    p.wrap(c,[[((-.150+.300*k/24),.14,1.455-.175*i/16-.030*math.sin(k/24*3.1416)*(i/16)) for k in range(25)] for i in range(17)],.005,name='cape',thick=.005)
    for s in(-1,1):
        p.wrap(c,[[(s*(.105+.095*k/12),-.022+.040*i/5,1.475-.05*(k/12)) for k in range(13)] for i in range(6)],.005,name='epau',thick=.004); o_,_n=p.at(c,(s*.112,-.002,1.475)); p.button(c,(s*.112,-.002,1.475),bn_,.0075)
        S_='L' if s>0 else 'R'; w0,w1=J['farm.'+S_]; ax=(w1-w0).normalized(); e1=ax.orthogonal().normalized(); e2=ax.cross(e1); p.wrap(c,[[w1-ax*(.050-.026*i/3)+(e1*math.cos(a)+e2*math.sin(a))*.055 for a in[k/40*6.28319 for k in range(40)]] for i in range(4)],.004,name='strap',thick=.004,close=True)
    bl_=leather('beltl',(.030,.024,.019),(.12,.08,.05),.45,1.2); p.wrap(c,[[(.20*math.cos(a),.17*math.sin(a),1.046+.044*i/5) for a in[k/120*6.28319 for k in range(120)]] for i in range(6)],.007,bl_,'belt',.004,close=True)
    br=leather('brassb',(.30,.20,.09),(.5,.37,.19),.35,2); br.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=1; bn=leather('horn',(.022,.016,.012),(.10,.075,.05),.3,3)
    co,n=p.at(c,(.035,-.13,1.066)); X=Matrix.Translation(co+n*.016)@n.to_track_quat('Y','Z').to_matrix().to_4x4()
    for l,z in(((-.026,0,0),(.006,.006,.058)),((.026,0,0),(.006,.006,.058)),((0,0,.027),(.058,.006,.006)),((0,0,-.027),(.058,.006,.006)),((0,0,0),(.004,.004,.05))): o=box(l,z,br,.0015); o.matrix_world=X@o.matrix_world; o.parent=p.root
    for s in(-1,1):
        for z in(1.135,1.215): p.button(c,(s*.062,-.13,z),bn,.0125)
        for z in(.97,.86): p.button(c,(s*.055,-.16,z),bn,.0125)
    # upturned collar and wrapped scarf ride on the neck
    bm=bmesh.new(); prev=None; NK=J['neck'][0]
    for k in range(12):
        t_=k/11; r=[]
        for i in range(97):
            q=i/96; a=-1.5708+.42+(6.2832-.84)*q; bk=.5-.5*math.cos(q*6.2832); fl=.020+.040*t_**1.5*(1.3-bk*.80); rad=.066+fl; r.append(bm.verts.new((rad*1.02*math.cos(a)+.003*nz.noise(Vector((q*9,t_*3,0))),NK.y+.004+rad*1.10*math.sin(a)-.012*(1-bk),1.468+(.066+.006*bk)*t_+.018*bk+.005*nz.noise(Vector((q*7,0,2))))))
        if prev: [bm.faces.new((prev[i],prev[i+1],r[i+1],r[i])) for i in range(96)]
        prev=r
    rl=bm.verts.layers.float_vector.new('rest')
    for v in bm.verts: v[rl]=v.co
    cl=M_(bm,wl,'collar'); d=cl.modifiers.new('s','SOLIDIFY'); d.thickness=.0065; u=cl.modifiers.new('u','SUBSURF'); u.render_levels=1; u.levels=0; p.pin('chest',[cl])
    SC_=fabric('scarfm',(.060,.056,.052),'wool'); sc=[]
    for k in range(5):
        P=[]
        for i in range(13): a=i/12*6.2832-1.5708+.5*k; P.append((.066*math.cos(a)*(1+.05*k),NK.y-.016-.011*k+(.066+.005*k+(.016 if math.sin(a)<0 else 0)*abs(math.sin(a)))*math.sin(a),1.456+.0150*k+.005*math.sin(a+k*1.7)))
        o=tube(P,[.018+.004*math.sin(i*1.9+k) for i in range(13)],SC_,n=18,sub=8,name='scarf'); at_=o.data.attributes.new('rest','FLOAT_VECTOR','POINT'); at_.data.foreach_set('vector',np.array([v.co for v in o.data.vertices],dtype=np.float32).ravel()); dm=o.modifiers.new('d','DISPLACE'); tx=bpy.data.textures.new('sc%d'%k,'CLOUDS'); tx.noise_scale=.03; dm.texture=tx; dm.strength=.011; sc.append(o)
    p.pin('neck',sc)
    for e in p.eyes: e.matrix_world=p.M['head']@Matrix.Translation((0,.0018,0))@p.M['head'].inverted()@e.matrix_world
    # thick hair, swept back and to his left, blown by the same wind
    W3=Vector(wind); inv=(p.M['head'].to_3x3().inverted()@W3).normalized() if gust else Vector((0,0,0)); top=p.hz[1]
    def scalp(q):
        if q.z<top-(.120 if q.y<.01 else .150) or (q.y<-.050 and q.z<top-.096): return 0
        f=-(q.y+.045)/.055; lim=top-.074+.018*max(0,1-abs(q.x)/.05)*0+.010*(abs(q.x)/.06)**2*0
        if q.y<-.045 and q.z<lim+.012*max(0,f): return 0
        return 1 if q.z>top-.075 else (.9 if q.y>-.050 else 0)
    def flow(r,q,t):
        front=fractions(-r.y,-.02,.10)
        if r.y<-.062 and nz.noise(Vector((r.x*55,r.y*20,3)))>.12: return Vector((.75,-.42+1.1*t,.25-1.5*t)).normalized()+inv*(.2*t)     # a few loose locks over the brow
        d=Vector((.25*r.x/.07+.95*front,.85,(-.15-.9*t) if q.y>.02 else (.35*(1-t)-.10))); return d.normalized()+inv*(.38*t)
    def ln(r): u=fractions(r.z,top-.085,top-.02); return .055+.115*u+.055*fractions(-r.y,-.02,.08)*u
    def lift(r,t): f=fractions(-r.y,.0,.09)*fractions(r.z,top-.07,top-.03); return (.95*f+.16)*(1-t*1.9) if t<.55 else -.12
    p.hair(scalp,flow,ln,lift,hairm('fhair',(.0065,.0048,.0040),.26),n=hairn,clumps=300,clump=.78,frizz=.022,seed=seed)
    bh=hairm('brow',(.006,.004,.003)); 
    if file:
        R3,c0,pn,yy,zz=grip
        for o in redfile(Matrix.Translation(c0)@R3): o.parent=p.root
    return p
def sets(src,after,skip=None):
    "borrow a finished set (street, archive, wall) from the older scene files"
    s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),src)).read(); return s[s.index(after):]
if __name__=='__main__':
    st={'wall':'stand'}.get(VIEW,'walk'); gu={'archive':420,'rise':500,'wall':0,'proof':900,'phead':900}.get(VIEW,900); G=leather('g0',(.02,.02,.02))
    p=fugitive(st,gust=gu); p.place((0,0,.018),3.14159*0)
    if VIEW in('proof','phead'):
        world((.35,.37,.42),.45); box((0,0,-.05),(8,8,.1),mat('gf',(.12,.12,.12),.8),0); spot((1.8,-2.2,2.6),(0,0,1.1),260,50,(1,.92,.82),.8,.1); spot((-1.7,1.6,2.6),(0,0,1.3),260,50,(.7,.82,1),.8,.1)
        if VIEW=='proof': shoot('H3_proof',(.9,-4.2,1.15),(-.05,0,.95),42)
        else: shoot('H3_phead',(.55,-1.25,1.72),(0,-.05,1.66),52)
    elif VIEW in('full','close','hand','back'):
        mat('pages',(.52,.45,.33),.95,noise=30) if 'pages' not in bpy.data.materials else 0; pg=bpy.data.materials['pages']; s=sets('hero2.py','# ---------- street'); s=s.replace("shoot('H_'+VIEW","shoot('H3_'+VIEW"); exec(compile(s,'street','exec'),globals())
    else:
        N=VIEW; s=sets('heroset.py','def cardm()'); 
        for a,b in(("'10_archive'","'10_archive3'"),("'14_rise2'","'14_rise3'"),("'13_wall'","'13_wall3'")): s=s.replace(a,b)
        if N=='wall': p.place((0,0,.018),0)
        exec(compile(s,'sets','exec'),globals())
