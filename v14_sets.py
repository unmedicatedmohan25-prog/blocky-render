import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','slides')]
from worn import *
from v12_sets import *
# Empty sets, video 14 (the listening eagle). Metres, z up, cameras look toward +y. The carving is our own design, 0.6 m across.
# ================= the carving =================
def carving(N=900,R=.30):
    "one relief cut from a single board: returns heights (m), dark-in-the-grooves mask, inside mask"
    a=np.linspace(-1,1,N); X,Y=np.meshgrid(a,a); r=np.hypot(X,Y); th=np.arctan2(Y,X); g=np.random.default_rng(12); st=2/(N-1)
    Hh=.022+.030*smooth(.12,.84,r)+.007*np.abs(np.sin(th*30))**.6*smooth(.30,.55,r)
    def win(cx,cy,q):
        i0,i1=[int(np.clip((v+1)/st,0,N-1)) for v in(cx-q,cx+q)]; j0,j1=[int(np.clip((v+1)/st,0,N-1)) for v in(cy-q,cy+q)]; return np.s_[j0:j1+1,i0:i1+1]
    def feather(cx,cy,an,L_,w,base,lift=.02,dome=.020,barbs=1,bend=0.):
        "one carved feather from its root"
        W=win(cx,cy,L_*1.08+w); c,s=math.cos(an),math.sin(an); x,y=X[W]-cx,Y[W]-cy; u=(x*c+y*s)/L_; v=-x*s+y*c-bend*L_*u*u; e=np.clip(u,0,1); wd=w*np.clip(e*5+.45,0,1)**.6*np.sqrt(np.clip(1-(np.clip(e-.62,0,1)/.38)**2.4,0,1)); t=v/(wd+1e-6); ok=(u>-.02)&(u<1)&(np.abs(t)<1); h=base+lift*e+dome*(1-t*t)**.7+.007*np.exp(-(v/(w*.10))**2)
        if barbs: h=h-.0045*np.abs(np.sin((e*L_*1.0-np.abs(v)*.9)*150))**2*(np.abs(t)<.95)-.012*(np.abs(((e*3.1+g.random())%1)-.5)<.03)*(np.abs(t)>.45)*(g.random()<.55)
        Hh[W]=np.where(ok,np.maximum(Hh[W],h),Hh[W])
    def bump_(cx,cy,rx,ry,h,an=0.,p=.6,add=0.):
        W=win(cx,cy,max(rx,ry)*1.1); c,s=math.cos(an),math.sin(an); x,y=X[W]-cx,Y[W]-cy; q=((x*c+y*s)/rx)**2+((-x*s+y*c)/ry)**2; Hh[W]=np.where(q<1,np.maximum(Hh[W],add+h*np.clip(1-q,0,1)**p),Hh[W])
    # tail fan
    for i in [0,8,1,7,2,6,3,5,4]: k=(i-4)/4; feather(k*.055,-.20,math.radians(-90+k*36),.50-.05*abs(k),.066,.050+.020*(1-abs(k)),.012)
    for i in range(7): k=(i-3)/3; feather(k*.06,-.18,math.radians(-90+k*32),.20,.052,.085,.02)
    # wings, raised; the arm runs from the shoulder to the wrist and on to the tip
    for s in(-1,1):
        arm=spl([(.13,.20,0),(.27,.40,0),(.45,.545,0),(.60,.565,0)],20); arm=[(p.x,p.y) for p in arm]
        def row(n,L0,L1,w,base,a0,a1,off,lift=.022):
            for i in range(n):
                f=i/(n-1); p=arm[int(f*(len(arm)-1))]; an=math.radians(a0+(a1-a0)*f**1.25)+g.normal(0,.018); L_=(L0+(L1-L0)*f)*g.uniform(.96,1.03); x=p[0]+off*math.cos(an); y=p[1]+off*math.sin(an); feather(s*x,y,an if s>0 else math.pi-an,L_,w,base+.004*(i%2),lift,.017,1,(-.10 if s>0 else .10)*f)
        row(15,.44,.40,.047,.050,-98,18,.03); row(14,.29,.26,.043,.082,-98,14,.02); row(14,.18,.17,.037,.112,-98,10,.01); row(15,.10,.10,.030,.138,-96,4,.0,.012)
        for p,q in zip(arm[::4],arm[4::4]): bump_(s*(p[0]+q[0])/2,(p[1]+q[1])/2,.060,.034,.168,s*math.atan2(q[1]-p[1],q[0]-p[0]),.45)
    # legs, feathered to the knee, and what the talons hold
    for s in(-1,1): 
        stm=[(s*.17,-.40),(s*.32,-.37),(s*.47,-.28),(s*.60,-.13)]
        if s<0:
            c=spl([(*q,0) for q in stm],14)
            for q in c: bump_(q.x,q.y,.016,.016,.078)
            for i in range(3,len(c),3):
                q=c[i]; d=c[i]-c[i-1]; an=math.atan2(d.y,d.x)
                for k in(-1,1): feather(q.x,q.y,an+k*.75,.125,.030,.060,.018,.020,0,-k*.18)
            feather(c[-1].x,c[-1].y,2.0,.12,.028,.066,.018,.02,0)
        else:
            for i in range(7):
                k=(i-3)/3; x0,y0=.10,-.42+k*.012; an=math.radians(30+k*13); L_=.54-.05*abs(k)
                for t in np.linspace(0,1,90): bump_(x0+L_*t*math.cos(an),y0+L_*t*math.sin(an),.0095,.0095,.082-.010*abs(k))
                feather(x0+L_*math.cos(an)*1.0,y0+L_*math.sin(an),an,.065,.021,.078,.0,.022,0)
                for q in(-1,1): feather(x0+.03*math.cos(an),y0+.03*math.sin(an),an+math.pi+q*.35,.06,.013,.075,.0,.012,0)
    for s in(-1,1):
        for i in range(5):
            for k in range(3): feather(s*(.10+.012*i)+(k-1)*.033,-.16-.032*i,math.radians(-90+s*10),.085,.023,.13-.007*i,.010,.012)
        bump_(s*.165,-.385,.026,.060,.128,s*.3)
        for k in range(4): an=math.radians(-150+k*40) if s<0 else math.radians(-30-k*40); [bump_(s*.172+t*math.cos(an)*.062,-.418+t*math.sin(an)*.040,.0165*(1-.45*t),.0165*(1-.45*t),.140-.045*t*t) for t in np.linspace(0,1,12)]
    # body, neck
    bump_(0,.04,.185,.31,.135,0,.5)
    for j in range(13):
        for i in range(9):
            x=(i-4+(j%2)*.5)*.042; y=.34-.040*j; q=(x/.18)**2+((y-.04)/.33)**2
            if q<1: feather(x,y,math.radians(-90+x*120),.070,.024,.055+.100*math.sqrt(1-q),.012,.010)
    # shield on the breast
    x,y=X,Y-.03; hw=.118*np.sqrt(np.clip(1-(np.clip(-(y+.02),0,1)/.17)**2.2,0,1)); sh=(np.abs(x)<hw)&(y<.105)&(y>-.19); ed=np.minimum(np.minimum(hw-np.abs(x),.105-y),y+.19); z=.186-.30*x*x; z=np.where(y>.045,z+.0*x,z-.010*(np.sin(x*math.pi/.0169)>0)); z=np.where(np.abs(y-.045)<.006,.176-.3*x*x,z); z=np.where(ed<.012,.200-.3*x*x,z); Hh=np.where(sh,np.maximum(Hh,z),Hh)
    # head in profile, looking left
    for i in range(9):
        k=(i-4)/4; feather(k*.055,.42,math.radians(-90+k*30),.17,.028,.150-.02*abs(k),.006,.012)
    bump_(0,.47,.100,.088,.205,0,.42); bump_(-.045,.455,.085,.066,.200,0,.45)
    for i in range(16): an=math.radians(-75+i*11); feather(.012+.055*math.cos(an),.462+.045*math.sin(an),an-.5 if an<.6 else an-.9,.062,.017,.178,.004,.010)
    for t in np.linspace(0,1,40): q=t; bump_(-.095-.105*q,.462-.004*q-.062*q**3.2,.030*(1-.62*q),.033*(1-.72*q),.208-.045*q,0,.4)
    for t in np.linspace(0,1,24): bump_(-.090-.062*t,.427-.010*t,.018*(1-.5*t),.012*(1-.5*t),.176-.03*t,0,.4)
    W=win(-.052,.486,.05); q=np.hypot(X[W]+.052,(Y[W]-.486)*1.15); Hh[W]=Hh[W]-.028*smooth(.031,.024,q); Hh[W]=np.maximum(Hh[W],np.where(q<.020,.186+.026*np.sqrt(np.clip(1-(q/.020)**2,0,1)),0)); Hh[W]=Hh[W]-.02*(np.hypot(X[W]+.055,(Y[W]-.486))<.0062)
    [bump_(-.052+.052*(t-.5)*2,.515+.012*(t-.3),.017,.009,.222,-.15,.4) for t in np.linspace(0,1,14)]
    W=win(-.112,.470,.02); Hh[W]-=.020*np.exp(-((X[W]+.112)/.007)**2-((Y[W]-.470)/.0045)**2)
    # an arc of nine stars
    for i in range(9):
        an=math.radians(90+(i-4)*13.5); cx,cy=.755*math.cos(an),.755*math.sin(an); W=win(cx,cy,.05); x,y=X[W]-cx,Y[W]-cy; q=np.hypot(x,y); f=(np.arctan2(x,y)+an*0)%(2*math.pi/5); f=np.minimum(f,2*math.pi/5-f); e=.040*math.sin(.314)/np.sin(math.pi-.314-f)*1.0; Hh[W]=np.where(q<e*1.0,np.maximum(Hh[W],.085+.022*(1-q/e)),Hh[W])
    # turned rim: bead, hollow, rope
    rim=.075+.050*np.sqrt(np.clip(1-((r-.925)/.045)**2,0,1)); rope=.018*np.abs(np.sin(th*52+(r-.925)*38))**.7; Hh=np.where(np.abs(r-.925)<.045,np.maximum(rim-.018+rope,.06),Hh); Hh=np.where((r>.970),.078+.03*np.sqrt(np.clip(1-((r-.970)/.031)**2,0,1)),Hh); Hh=np.where(np.abs(r-.868)<.012,.072+.012*np.sqrt(np.clip(1-((r-.868)/.012)**2,0,1)),Hh)
    # the knife: shallow facets everywhere, softened edges, handling
    Hh=Hh+.0045*(vn(X*46,Y*46,0,3)-.5)+.003*(fbm(X*120,Y*120,0,2,5)-.5)
    def blur(A,k):
        for ax in(0,1): c=np.cumsum(np.pad(A,[(k+1,k) if i==ax else (0,0) for i in(0,1)],'edge'),ax); A=(np.take(c,range(2*k+1,c.shape[ax]),ax)-np.take(c,range(0,c.shape[ax]-2*k-1),ax))/(2*k+1)
        return A
    Hh=blur(Hh,1); cav=np.clip(.5+(Hh-blur(blur(Hh,max(2,N//130)),max(2,N//130)))*26,0,1); return X*R,Y*R,Hh*R,cav,r<=1.0
def walnut(name='walnut',c=(.185,.085,.036),wax=1.,sc=1.):
    "polished, waxed, seventy years of hands: dark in the cuts, honey on the high edges"
    M,L,q=base(name,c,.36,Specular_IOR_Level=.5,Coat_Weight=.35*wax,Coat_Roughness=.22); P=co(M,'obj'); g1=noi(M,P,9*sc,9,.62,(9,1,1),.9); g2=noi(M,P,30*sc,6,.65,(16,1.2,2),.3); a=noi(M,P,5*sc,7); f=noi(M,P,90*sc,4); k=N_(M,'ShaderNodeAttribute',attribute_name='cav').outputs['Fac']; col=mix(M,thr(M,g1,.32,.68),tuple(x*.55 for x in c),tuple(x*1.45 for x in c)); col=mix(M,thr(M,g2,.56,.66,.75),col,tuple(x*.30 for x in c)); col=mix(M,thr(M,a,.4,.7,.5),col,tuple(x*.6 for x in c)); col=mix(M,thr(M,k,.12,.50,0,.93),col,(.012,.005,.003)); col=mix(M,thr(M,k,.60,.95,.75),col,(.40,.215,.095)); L.new(col,q.inputs['Base Color']); L.new(mix(M,thr(M,k,.2,.7),(.70,.70,.70),mix(M,f,(.24,.24,.24),(.46,.46,.46))),q.inputs['Roughness']); bump(M,q,[(g2,.25,.0005),(f,.2,.0003)]); return M
def rawwood(name='raww',c=(.36,.215,.115)):
    "inside: never polished, gouge marks in rows"
    M,L,q=base(name,c,.86,Specular_IOR_Level=.25); P=co(M,'obj'); g1=noi(M,P,8,9,.62,(9,1,1),.9); g2=noi(M,P,34,6,.7,(14,1,1),.2); a=noi(M,P,14,6); col=mix(M,g1,tuple(x*.55 for x in c),tuple(x*1.25 for x in c)); col=mix(M,thr(M,g2,.55,.68,.7),col,tuple(x*.32 for x in c)); k=N_(M,'ShaderNodeAttribute',attribute_name='cav').outputs['Fac']; col=mix(M,k,col,tuple(x*.35 for x in c)); col=mix(M,thr(M,a,.55,.75,.5),col,(.10,.055,.03)); L.new(col,q.inputs['Base Color']); bump(M,q,[(g2,.5,.0008),(a,.3,.001)]); return M
def seal(at=(0,0,0),yaw=0.,open_=0.,N=900,device=True,tilt=0.):
    """the carved eagle, hanging: `at` = middle of its back against the wall, face to -y, 0.6 m wide, 10 cm deep.
    open_ 0..1 swings the carved front out on its left hinge and shows the hollow with the small device. Returns the front's hinge empty (rotate z to animate)."""
    R=.30; up=Matrix.Rotation(1.5708,4,'X'); D=.036; root=bpy.data.objects.new('seal',None); S.collection.objects.link(root); root.location=at; root.rotation_euler=(tilt,0,yaw); hin=bpy.data.objects.new('hinge',None); S.collection.objects.link(hin); hin.parent=root; hin.location=(-R,-D,0); hin.rotation_euler=(0,0,-open_*2.05); w=bpy.data.materials.get('walnut') or walnut(); rw=bpy.data.materials.get('raww') or rawwood(); br=bpy.data.materials.get('hbrass') or worn_('hbrass',(.50,.32,.12),(.05,.035,.02),(.10,.05,.02),.32,60,'obj',1,.0008,.66,.4,.3,.0003)
    def kid(o,par,m=Matrix.Identity(4)): bpy.context.view_layer.update(); b=o.matrix_basis.copy(); o.parent=par; o.matrix_parent_inverse=Matrix.Identity(4); o.matrix_basis=m@b; return o
    F0=Matrix.Translation((R,0,0)); X,Y,Z,cav,ok=carving(N,R); k=ok[:-1,:-1]&ok[1:,:-1]&ok[:-1,1:]&ok[1:,1:]; o=npm('eagle',np.stack([X,-Z-.004,Y],-1).reshape(-1,3),gridF(N,N)[k.ravel()],w,{'cav':cav.ravel()}); kid(o,hin,F0)
    q=lathe([(.300,.026),(.3030,.022),(.3030,.004),(.2985,.0)],w,(0,0,0),220,0,'edge'); q.data.attributes.new('cav','FLOAT','POINT').data.foreach_set('value',np.full(len(q.data.vertices),.55,np.float32)); q.matrix_basis=up; kid(q,hin,F0)
    # inner face of the front: dished with a gouge
    n=260; a=np.linspace(-1,1,n); x,y=np.meshgrid(a,a); r=np.hypot(x,y); ro=np.arange(0); d=.011*smooth(.80,.62,r)+.0016*np.abs(np.sin(x*62+1.5*vn(x*5,y*9)))*smooth(.8,.7,r); k=(r<1); k=k[:-1,:-1]&k[1:,:-1]&k[:-1,1:]&k[1:,1:]; o=npm('eagle_in',np.stack([x*.3,-d,y*.3],-1).reshape(-1,3),gridF(n,n)[k.ravel()],rw,{'cav':(smooth(.83,.80,r)*smooth(.60,.66,r)).ravel()}); kid(o,hin,F0)
    # back board with its pocket
    prof=[(.0,-.030),(.054,-.030),(.056,-.028),(.0565,-.002),(.058,0),(.120,.0),(.200,.0),(.296,.0),(.3010,-.004),(.3010,-.032),(.297,-.036),(.0,-.036)]; q=lathe([(p,z) for p,z in prof],rw,(0,0,0),160,0,'back'); q.data.attributes.new('cav','FLOAT','POINT').data.foreach_set('value',np.repeat([.4,.9,.9,.5,.0,0,0,0,0,.3,.3,.3],160).astype(np.float32)); q.matrix_basis=Matrix.Translation((0,-D,0))@up; kid(q,root)
    for z in(-.13,.13): q=box((-.302,-D,z),(.012,.010,.050),br,.002); kid(q,root); q=rod((-.306,-D-.002,z-.025),(-.306,-D-.002,z+.025),.004,br); kid(q,root)
    if device and open_>0:
        ow=bpy.data.materials.get('slot') or mat('slot',(.03,.016,.009),.95); q=box((0,-D+.0,.143),(.013,.0016,.182),ow,0); kid(q,root); z=device_(root,(0,-D+.010,0),kid)
    q=tube([(-.10,.004,.22),(0,.002,.31),(.10,.004,.22)],(.0012,)*3,br,6,8); kid(q,root); return hin
def silver(name='silver'):
    M,L,q=base(name,(.62,.61,.58),.22,Metallic=1.); P=co(M,'obj'); a=noi(M,P,60,8,.7); s=noi(M,P,240,5,.6,(1,1,14)); f=noi(M,P,900,4); L.new(mix(M,thr(M,a,.45,.70,.8),mix(M,s,(.45,.44,.42),(.74,.73,.70)),(.16,.125,.085)),q.inputs['Base Color']); L.new(mix(M,s,(.16,.16,.16),(.40,.40,.40)),q.inputs['Roughness']); bump(M,q,[(s,.25,.00003),(f,.2,.00002)]); return M
def device_(root,l,kid=None,s=1.):
    "museum-famous little can: thin silver skin over a hollow drum, one hair-thin rod. A picture, nothing inside is shown"
    sv=bpy.data.materials.get('silver') or silver(); up=Matrix.Translation(l)@Matrix.Rotation(1.5708,4,'X')@Matrix.Scale(s,4); out=[]
    q=lathe([(.0,-.014),(.0225,-.014),(.0235,-.013),(.0235,-.004),(.0228,-.0035),(.0228,-.0025),(.0240,-.002),(.0240,.0018),(.0234,.0024),(.0205,.0024),(.0198,.0010)],sv,(0,0,0),120,0,'drum'); q.matrix_basis=up; out.append(q)
    n=96; m=60; u=np.arange(n)/n*6.283; rr=np.linspace(0,.0199,m); V=np.stack([np.outer(rr,np.cos(u)),np.outer(rr,np.sin(u)),np.outer(.00102+.00011*np.cos(rr*2600)*np.exp(-rr*70),1+0*u)+.00005*np.sin(np.outer(rr*400,1+0*u)+3*u)],-1); q=npm('skin',V.reshape(-1,3),wrapF(m,n),sv); q.matrix_basis=up; out.append(q)
    for a in np.arange(8)*.785+.2: q=lathe([(0,.0038),(.0008,.0037),(.0011,.0030),(.0011,.0022)],sv,(0,0,0),14,0,'rivet'); q.matrix_basis=up@Matrix.Translation((.0221*math.cos(a),.0221*math.sin(a),0)); out.append(q)
    L=Vector(l); q=rod(L+Vector((0,.007*s,.0235*s)),L+Vector((0,.007*s,.0315*s)),.0032*s,mat('ptfe',(.60,.56,.47),.5)); out.append(q); q=rod(L+Vector((0,.007*s,.03*s)),L+Vector((0,-.012*s,.225*s)),.0011*s,sv); out.append(q)
    if kid: [kid(o,root) for o in out]
    return out
# ================= study =================
def getm(n,f): return bpy.data.materials.get(n) or f()
def paperwall(name='wallp',c=(.050,.085,.066),c2=(.105,.145,.105)):
    "silk paper with a woven leaf pattern, faded, stained near the seams"
    M,L,q=base(name,c,.62); P=co(M); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); u=ma(M,'MULTIPLY',ma(M,'ADD',s.outputs[0],s.outputs[1]),21.); w=ma(M,'MULTIPLY',s.outputs[2],14.); cu,cw=ma(M,'COSINE',u),ma(M,'COSINE',w); su=ma(M,'SINE',u); f=ma(M,'ADD',ma(M,'MULTIPLY',cu,cw),ma(M,'MULTIPLY',ma(M,'COSINE',ma(M,'ADD',ma(M,'MULTIPLY',u,3.),ma(M,'MULTIPLY',su,1.4))),ma(M,'MULTIPLY',ma(M,'COSINE',ma(M,'MULTIPLY',w,3.)),.55))); k=thr(M,ma(M,'MULTIPLY_ADD',f,.5,.5),.56,.62); a=noi(M,P,1.3,9,.65); th=noi(M,P,90,3,.6,(1,1,.05)); n=noi(M,P,7,8); c_=mix(M,k,c,c2); c_=mix(M,thr(M,a,.42,.72,.55),c_,(.055,.050,.032)); c_=mix(M,thr(M,n,.62,.70,.35),c_,(.13,.13,.09)); L.new(c_,q.inputs['Base Color']); L.new(mix(M,k,(.72,.72,.72),(.40,.40,.40)),q.inputs['Roughness']); bump(M,q,[(th,.25,.0006),(k,.25,.0006)]); return M
def books(x0,x1,y,z,h=.26,face=-1,seed=0,axis='x',gap=.04):
    g=random.Random(seed); C=[(.10,.035,.022),(.030,.045,.032),(.035,.038,.060),(.13,.085,.045),(.055,.030,.020),(.16,.13,.09),(.025,.022,.020)]; ms=[getm('bk%d'%i,lambda i=i:leather('bk%d'%i,C[i],(.22,.15,.09),.5,2)) for i in range(7)]; gd=getm('gilt',lambda:mat('gilt',(.50,.33,.12),.35,1.)); pg=getm('pagee',lambda:mat('pagee',(.42,.36,.25),.9,noise=30)); x=x0
    while x<x1-.03:
        w=g.uniform(.022,.055); H_=h*g.uniform(.72,1.); d=g.uniform(.14,.19)
        if g.random()<gap: x+=g.uniform(.03,.10); continue
        m=g.choice(ms); lean=g.uniform(-.02,.02) if g.random()<.9 else .16; j=g.uniform(-.012,.012); L_=lambda u,v,k:(x+w/2+u,y+face*v+j,z+k) if axis=='x' else (y+face*v+j,x+w/2+u,z+k); box(L_(0,0,H_/2),(w,d,H_) if axis=='x' else (d,w,H_),m,.004,(0,lean,0) if axis=='x' else (-lean,0,0)); [box(L_(0,d/2+.0006,H_*q),(w*.92,.001,.004) if axis=='x' else (.001,w*.92,.004),gd,0) for q in g.choice([(.18,.22,.80),(.15,.85),(.75,.80,.25)])]; x+=w+.002
def desklamp(l,on=True,yaw=0.):
    br=getm('hbrass',lambda:worn_('hbrass',(.50,.32,.12),(.05,.035,.02),(.10,.05,.02),.32,60,'obj',1,.0008,.66,.4,.3,.0003)); l=Vector(l); lathe([(0,.0),(.095,.0),(.098,.010),(.085,.020),(.030,.030),(.014,.050),(.011,.14),(.017,.16),(.010,.18),(.009,.33),(.0,.335)],br,l,48,0); M,L,q=base('greeng',(.015,.115,.050),.10,Coat_Weight=1.); T=N_(M,'ShaderNodeBsdfTranslucent'); T.inputs[0].default_value=(.10,.55,.20,1); x=N_(M,'ShaderNodeMixShader'); x.inputs[0].default_value=.40; L.new(q.outputs[0],x.inputs[1]); L.new(T.outputs[0],x.inputs[2]); L.new(x.outputs[0],M.node_tree.nodes['Material Output'].inputs['Surface']); a=np.linspace(-1.35,1.35,26); s=np.linspace(-1,1,30); A,S_=np.meshgrid(a,s); R_=.075*np.clip(1-np.abs(S_)**7,.0,1)**.4+.002; V=np.stack([S_*.135,R_*np.sin(A)*1.05-.02,R_*np.cos(A)*.95+.325],-1).reshape(-1,3); Rz=rotz(np.full(1,yaw))[0]; o=npm('shade',V@Rz.T+np.array(l),gridF(30,26),M); o.modifiers.new('s','SOLIDIFY').thickness=.003; ball(l+Vector((0,-.02,.408)),.010,br)
    if on: e=ball(l+Vector((0,-.02,.345)),.020,getm('bulbw',lambda:mat('bulbw',(1,.70,.38),.4,e=40)),(2.6,1,1)); e.visible_shadow=False; spot(l+Vector((0,-.02,.35)),l+Vector((0,-.05,0)),26,150,(1,.68,.38),.6,.03); point(l+Vector((0,-.02,.43)),1.6,(.75,1,.60),.04)
def phone(l,yaw=0.):
    bk=getm('bakel',lambda:leather('bakel',(.012,.011,.011),(.05,.04,.03),.16,1.5)); cr=getm('chromeb',lambda:mat('chromeb',(.55,.55,.55),.18,1.)); M4=Matrix.Translation(l)@Matrix.Rotation(yaw,4,'Z'); out=[lathe([(.0,.075),(.045,.075),(.060,.060),(.085,.022),(.098,.012),(.100,.0)],bk,(0,0,0),4*12,0)]; out[0].scale=(1,.85,1); q=lathe([(0,.0),(.036,.0),(.038,.004),(.030,.007),(.0,.008)],cr,(0,0,0),40,0); q.matrix_basis=Matrix.Translation((0,-.062,.046))@Matrix.Rotation(.95,4,'X'); out.append(q)
    for a in np.arange(10)*.55-.9: b=ball((.027*math.cos(a),.027*math.sin(a),.007),.0048,ink); b.matrix_basis=q.matrix_basis@Matrix.Translation((.027*math.cos(a),.027*math.sin(a),.007)); out.append(b)
    out+=[rod((x,0,.07),(x,0,.095),.008,cr) for x in(-.04,.04)]; out.append(tube([(-.105,0,.095),(-.085,0,.118),(0,0,.126),(.085,0,.118),(.105,0,.095)],(.014,.0135,.012,.0135,.014),bk,16,8)); out+=[lathe([(.0,.02),(.018,.018),(.028,.0),(.026,-.012),(0,-.012)],bk,(x,0,.088),32,0) for x in(-.107,.107)]; bpy.context.view_layer.update()
    for o in out: o.matrix_basis=M4@o.matrix_basis
def typewriter(l,yaw=0.):
    bk=getm('bakel',lambda:leather('bakel',(.012,.011,.011),(.05,.04,.03),.16,1.5)); cr=getm('chromeb',lambda:mat('chromeb',(.55,.55,.55),.18,1.)); M4=Matrix.Translation(l)@Matrix.Rotation(yaw,4,'Z'); o=[box((0,.03,.055),(.30,.26,.11),bk,.02),box((0,.07,.12),(.26,.16,.05),bk,.02),rod((-.17,.09,.165),(.17,.09,.165),.019,bk),ball((-.18,.09,.165),.017,bk,(.6,1,1)),ball((.18,.09,.165),.017,bk,(.6,1,1)),rod((-.165,.06,.18),(-.215,.03,.20),.003,cr)]
    for r in range(4):
        for i in range(10): x=-.122+i*.0265+r*.006; q=(x,-.125+r*.027,.045+r*.016); o+=[lathe([(.0,.004),(.0085,.0035),(.0095,.0),(.0085,-.002)],bk,q,16,0),rod(q,(x*.8,q[1]+.05,q[2]-.012),.0015,cr)]
    o.append(rod((-.07,-.150,.04),(.07,-.150,.04),.007,bk)); pp=grid(-.105,.105,0,.20,6,20,lambda x,y:.0*x+0*y,bpy.data.materials['paper'],'typed'); a=np.zeros(len(pp.data.vertices)*3,np.float32); pp.data.vertices.foreach_get('co',a); a=a.reshape(-1,3); t=a[:,1].copy(); a[:,2]=.175+t*.97; a[:,1]=.108+.05*(t/.2)**2; pp.data.vertices.foreach_set('co',a.ravel()); o.append(pp); o+=[box((-.01-.01*(k%3),.1065+.05*((.02+k*.014)/.2)**2,.195+k*.0136),(.15-.02*(k%3),.0006,.003),ink,0) for k in range(9)]; bpy.context.view_layer.update()
    for q in o: q.matrix_basis=M4@q.matrix_basis
def curtain(x,y0,y1,z0,z1,m,seed=0,folds=9,amp=.05,name='curtain'):
    "heavy cloth hanging in the plane x, open edge irregular; returns the object (move its verts or add a wave to let it breathe)"
    u=np.linspace(0,1,160)[None]; v=np.linspace(0,1,70)[:,None]; ph=u*folds*6.283+.9*np.sin(u*9+seed)+.35*np.sin(v*3+u*7); d=amp*(np.sin(ph)+.28*np.sin(ph*2.1+v*2))*(.55+.45*(1-v)); Y=y0+(y1-y0)*(u+.012*np.sin(v*7+u*20))*(1); return npm(name,np.stack([x+d+0*v,Y+0*v+.012*np.cos(ph),z0+(z1-z0)*v+0*u+.012*np.sin(ph)*(1-v)],-1).reshape(-1,3),gridF(70,160),m)
def chair(l,yaw,m,wd):
    M4=Matrix.Translation(l)@Matrix.Rotation(yaw,4,'Z'); n=40; u=np.linspace(-1,1,n); X,Z=np.meshgrid(u,u); but=0*X
    for i in range(-2,3):
        for j in range(-2,3): bx,bz=(i+(j%2)*.5)*.40,j*.40; but+=np.exp(-((X-bx)**2+(Z-bz)**2)/.006)
    sd=np.minimum(np.abs(((X/.40+Z/.80)%1)-.5),np.abs(((X/.40-Z/.80)%1)-.5)); puff=.045*np.clip(1-X**6,0,1)**.5*np.clip(1-Z**6,0,1)**.5+.0-.028*np.clip(but,0,1); V=np.stack([X*.30*(1+.06*Z),.02-puff-.05*X**2*-1*0-.07*(np.abs(X)**3),.80+Z*.38+.05*np.cos(X*1.57)*(Z>0)*Z],-1).reshape(-1,3); o=[npm('chairback',V,gridF(n,n),m),box((0,.055,.80),(.58,.07,.78),m,.03),box((0,-.27,.45),(.58,.56,.14),m,.05)]
    for s in(-1,1): o+=[tube([(s*.31,.03,.72),(s*.335,-.18,.70),(s*.335,-.42,.68),(s*.325,-.49,.62),(s*.31,-.46,.50)],(.035,.042,.045,.040,.030),m,16,8),*[rod((s*.25,y,.0),(s*.27,y,.40),.020,wd,.028) for y in(.0,-.48)]]
    o+=[ball((s*.295,.012,.46+i*.045),.006,getm('hbrass',lambda:mat('hbrass',(.5,.32,.12),.3,1.))) for s in(-1,1) for i in range(16)]; bpy.context.view_layer.update()
    for q in o: q.matrix_basis=M4@q.matrix_basis
def snowfall(x0,x1,y0,y1,z0,z1,n,seed=1,r=(.004,.009)): g=np.random.default_rng(seed); V,F=ell(6,4); q=g.uniform(*r,n); m=getm('flake',lambda:mat('flake',(.80,.84,.90),.8)); o=many('snowfall',V,F,np.stack([g.uniform(x0,x1,n),g.uniform(y0,y1,n),g.uniform(z0,z1,n)],-1),rotr(n),np.stack([q,q,q*1.2],-1),m); return o
def beamline(a,b,e=9.,r=.0035):
    "the radio beam drawn as light, thin and red; also stains whatever it lands on"
    m=getm('beamm',lambda:mat('beamm',(1,.004,.006),.5,e=e)); o=rod(a,b,r,m); o.name='beam'; o.visible_shadow=False; a,b=Vector(a),Vector(b); H_=volbase('halo'); M,L,v=H_; v.inputs['Emission Color'].default_value=(1,.006,.008,1); P=co(M,'obj'); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); q=ma(M,'SQRT',ma(M,'ADD',ma(M,'POWER',s.outputs[0],2.),ma(M,'POWER',s.outputs[1],2.))); d=noi(M,co(M),5,5,.6); L.new(ma(M,'MULTIPLY',ma(M,'POWER',ma(M,'MAXIMUM',ma(M,'SUBTRACT',1.,ma(M,'DIVIDE',q,.045)),0.),2.),ma(M,'MULTIPLY',thr(M,d,.3,.7,1,.25),2.2)),v.inputs['Emission Strength']); rod(a,b,.045,M); point(b+(a-b).normalized()*.10,1.1,(1,.01,.012),.015); return o
def study(night=False,beam_=False,open_=0.,eagle=True,N=760):
    """ambassador's study. Room x -2.7..2.7, y -3..2.6, 3.1 high. The eagle hangs at (0,2.6,2.02) behind the desk (desk top z=.78, y .95..1.75).
    Standing spots: behind the desk (0,2.05) seated or standing; in front (-1..1, 0); at the wall under the eagle (.75,2.2); in the dark by the curtain (-2.2,1.95); door (-1.9,2.5) stands open an inch. night=True puts the lamp out."""
    wp=paperwall(); wd=getm('panel',lambda:walnut('panel',(.115,.055,.026),.7,.35)); wh=worn_('plaster',(.40,.37,.31),(.13,.11,.08),(.20,.17,.13),.75,2.2,'pos',0,.0,.70,.3,.3,.002); X0,Y0,Z0=2.7,2.6,3.1
    # floor, rug
    fl=wood_('parq',(.17,.095,.048),'obj',1,1.3,.34); rng_=random.Random(5); o=[box((0,0,-50-i),(.105,.62,.03),fl,.0015) for i in range(4)]
    for i in range(26):
        for j in range(10): q=rng_.choice(o); cp(q,(-2.62+i*.21+(.0),-2.85+j*.62+(i%2)*.31,-.015),(0,0,0))
    box((0,0,-.05),(5.6,6.2,.05),ink,0)
    M,L,q=base('rug',(.10,.028,.022),.96,Sheen_Weight=.3); P=co(M); f=noi(M,P,160,4); a=noi(M,P,1.4,8); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); w=ma(M,'MULTIPLY',ma(M,'COSINE',ma(M,'MULTIPLY',s.outputs[0],26.)),ma(M,'COSINE',ma(M,'MULTIPLY',s.outputs[1],26.))); c=mix(M,thr(M,w,.35,.42),(.060,.040,.030),(.17,.125,.080)); ex=ma(M,'MAXIMUM',ma(M,'DIVIDE',ma(M,'ABSOLUTE',s.outputs[0]),1.55),ma(M,'DIVIDE',ma(M,'ABSOLUTE',ma(M,'SUBTRACT',s.outputs[1],.55)),1.95)); c=mix(M,ma(M,'MULTIPLY',thr(M,ex,.84,.85),thr(M,ex,.93,.94,0,1)),c,(.030,.038,.046)); c=mix(M,f,mix(M,.6,c,(.01,.008,.006)),c); L.new(mix(M,thr(M,a,.45,.7,.5),c,(.05,.036,.026)),q.inputs['Base Color']); bump(M,q,[(f,.9,.004)]); g_=grid(-1.55,1.55,-1.4,2.5,120,150,lambda x,y:.012+.004*(vn(x*3,y*3)-.5),M,'rug'); g_.modifiers.new('s','SOLIDIFY').thickness=.010
    # walls: paper above, panels below; window hole on the left, fireplace on the right
    wy,wz0,wz1,wh2=.95,.95,2.55,.62; box((0,Y0+.05,Z0/2),(5.6,.1,Z0),wp,0); box((X0+.05,-.2,Z0/2),(.1,5.8,Z0),wp,0); box((0,-3.05,Z0/2),(5.6,.1,Z0),wp,0)
    for (y0,y1,z0,z1) in((-3,wy-wh2,0,Z0),(wy+wh2,Y0,0,Z0),(wy-wh2,wy+wh2,0,wz0),(wy-wh2,wy+wh2,wz1,Z0)): box((-X0-.12,(y0+y1)/2,(z0+z1)/2),(.24,y1-y0,z1-z0),wp,0)
    box((0,-.2,Z0+.03),(5.7,6,.06),wh,0)
    def trimx(y,z,d,h,m): box((0,y,z),(5.4,d,h),m,.006)
    def pan(axis,a0,a1,n):
        for i in range(n):
            c=a0+(a1-a0)*(i+.5)/n; w=(a1-a0)/n
            for (u,v,su,sv,t) in((0,.50,w-.16,.56,.012),(0,.50,w-.24,.48,.022)): 
                if axis=='b': box((c+u,Y0-t/2-.012,v),(su,t,sv),wd,.008)
                else: box((axis*(X0-t/2-.012),c+u,v),(t,su,sv),wd,.008)
    for m_ in(1,): box((.45,Y0-.006,.45),(4.4,.012,.90),wd,0); pan('b',-1.22,2.6,6); trimx(Y0-.02,.90,.045,.05,wd); trimx(Y0-.015,.09,.03,.18,wd); trimx(Y0-.012,2.72,.024,.035,wd); trimx(Y0-.05,3.03,.10,.12,wh); trimx(Y0-.03,2.94,.06,.05,wh)
    for sx in(-1,1): box((sx*(X0-.006),-.2,.45),(.012,5.6,.90),wd,0); pan(sx,-2.9,.0 if sx>0 else .30,5); box((sx*(X0-.02),-.2,.90),(.045,5.6,.05),wd,.006); box((sx*(X0-.05),-.2,3.03),(.10,5.6,.12),wh,.01); box((sx*(X0-.012),-.2,2.72),(.024,5.6,.035),wd,.004)
    # door, one inch open
    dk=wd; box((-1.95,Y0-.012,1.08),(1.08,.04,2.20),dk,.01); box((-1.95,Y0-.030,1.05),(.88,.03,2.06),ink,0); d=[box((0,0,0),(.86,.04,2.04),dk,.004)]+[box((sx*.20,-.024,z),(.30,.012,h),dk,.008) for sx in(-1,1) for z,h in((-.55,.66),(.42,1.00))]+[ball((.36,-.06,-.02),.028,getm('hbrass',lambda:worn_('hbrass',(.50,.32,.12),(.05,.035,.02),(.10,.05,.02),.32,60,'obj',1,.0008,.66,.4,.3,.0003)),(1,.8,1))]; bpy.context.view_layer.update(); D=Matrix.Translation((-1.95-.43,Y0-.05,1.05))@Matrix.Rotation(-.07,4,'Z')@Matrix.Translation((.43,0,0))
    for q in d: q.matrix_basis=D@q.matrix_basis
    # window: frames, frost, snow outside, heavy curtains
    fw=worn_('winw',(.42,.40,.35),(.12,.10,.07),(.16,.13,.09),.5,6,'pos',0,.002,.66,.4,.3,.001); gl=bpy.data.materials.new('frost'); gl.use_nodes=True; q=gl.node_tree; q.nodes.clear(); out=q.nodes.new('ShaderNodeOutputMaterial'); tr=q.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.80,.86,.95,1); fr=q.nodes.new('ShaderNodeBsdfTranslucent'); fr.inputs[0].default_value=(.75,.85,1,1); gs=q.nodes.new('ShaderNodeBsdfGlossy'); gs.inputs['Roughness'].default_value=.12; mx=q.nodes.new('ShaderNodeMixShader'); m2=q.nodes.new('ShaderNodeMixShader'); m2.inputs[0].default_value=.08; P=co(gl); s=N_(gl,'ShaderNodeSeparateXYZ'); q.links.new(P,s.inputs[0]); ed=ma(gl,'SUBTRACT',1.35,ma(gl,'MULTIPLY',ma(gl,'SUBTRACT',s.outputs[2],wz0),.9)); q.links.new(thr(gl,ma(gl,'ADD',noi(gl,P,9,9,.7,None,1.4),ma(gl,'MULTIPLY',ed,.18)),.52,.72,.85,.10),mx.inputs[0]); q.links.new(tr.outputs[0],mx.inputs[1]); q.links.new(fr.outputs[0],mx.inputs[2]); q.links.new(mx.outputs[0],m2.inputs[1]); q.links.new(gs.outputs[0],m2.inputs[2]); q.links.new(m2.outputs[0],out.inputs[0]); box((-X0-.10,wy,(wz0+wz1)/2),(.004,2*wh2,wz1-wz0),gl,0).visible_shadow=False
    for y,w in((wy-wh2,.08),(wy,.07),(wy+wh2,.08)): box((-X0-.09,y,(wz0+wz1)/2),(.06,w,wz1-wz0),fw,.006)
    for z,w in((wz0,.08),(wz0+.55,.03),(wz0+1.08,.06),(wz1,.08)): box((-X0-.09,wy,z),(.055,2*wh2,w),fw,.005)
    [box((-X0-.09,wy+sy*wh2/2,(wz0+wz1)/2),(.04,.024,wz1-wz0),fw,.003) for sy in(-1,1)]; box((-X0+.02,wy,wz0-.05),(.26,2*wh2+.2,.045),fw,.01); sn=mat('snowm',(.74,.79,.86),.7); box((-X0-.30,wy,wz0-.01),(.22,2*wh2,.07),sn,.03)
    cu=fabric_('velvet',(.075,.030,.022) if 0 else (.045,.052,.040)); curtain(-X0+.13,wy-wh2-.55,wy-wh2+.16,.03,2.74,cu,1,6); curtain(-X0+.13,wy+wh2-.12,wy+wh2+.62,.03,2.74,cu,4,6,name='curtain_far'); br=getm('hbrass',lambda:0); rod((-X0+.13,wy-1.35,2.77),(-X0+.13,wy+1.40,2.77),.016,br); [ball((-X0+.13,y,2.77),.032,br) for y in(wy-1.36,wy+1.41)]; snowfall(-X0-3,-X0-.35,-.6,2.6,.4,3.4,260)
    # eagle and its nail
    if eagle: hin=seal((0,Y0-.004,2.02),0,open_,N)
    # desk
    dk=getm('deskw',lambda:walnut('deskw',(.125,.058,.026),1.,.5)); box((0,1.35,.765),(1.75,.82,.035),dk,.008); gr=leather('dleather',(.028,.050,.036),(.10,.09,.06),.42,.7); box((0,1.33,.7835),(1.40,.56,.002),gr,0); [box((0,1.33+sy*.287,.7842),(1.41,.004,.0015),br,0) for sy in(-1,1)]; [box((sx*.60,1.35,.38),(.46,.72,.73),dk,.006) for sx in(-1,1)]; box((0,1.02,.46),(.76,.025,.56),dk,.004)
    for sx in(-1,1): [box((sx*.60,.985,z),(.40,.02,h),dk,.006) for z,h in((.60,.17),(.40,.17),(.17,.23))]; [ball((sx*.60,.965,z),.012,br) for z in(.60,.40,.17)]
    desklamp((-.52,1.42,.783),not night,.25); phone((.58,1.42,.783),-.35); pp=bpy.data.materials['paper']; g=random.Random(3)
    for i in range(9): q=box((g.uniform(-.12,.12),1.20+g.uniform(-.05,.06),.7852+i*.0007),(.21,.297,.0005),pp,0,(0,0,g.uniform(-.25,.25)))
    [box((-.07+.01*(k%2),1.30-.017*k,.7917),(.13-.03*(k%3),.0032,.0003),ink,0,(0,0,.0)) for k in range(11)]; tube([(.16,1.12,.794),(.23,1.22,.797)],(.005,.0035),bpy.data.materials['bakel'],10,2); gm=mat('glassc',(1,1,1),.02); gm.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=1; lathe([(.0,.004),(.030,.004),(.036,.11),(.034,.11),(.028,.008),(.0,.008)],gm,(.33,1.52,.784),40,0); lathe([(0,.0),(.055,.0),(.062,.018),(.058,.018),(.050,.005),(0,.005)],bpy.data.materials['bakel'],(.30,1.10,.784),40,0)
    for i,(w,h) in enumerate(((.24,.035),(.21,.028),(.19,.04))): box((-.30,1.60,.784+sum((.035,.028,.04)[:i])+h/2),(w,.16,h),getm('bk%d'%(i+1),lambda i=i:leather('bk%d'%(i+1),((.030,.045,.032),(.035,.038,.060),(.13,.085,.045))[i],(.22,.15,.09),.5,2)),.004,(0,0,.1*i-.1))
    chair((0,2.20,0),0,leather('chairl',(.055,.026,.016),(.20,.12,.07),.34,.7),dk)
    # shelves, clock, map, fireplace, side table
    x0,x1,yb=1.28,2.62,Y0-.17; [box((x,yb,1.20),(.035,.30,2.36),wd,.004) for x in(x0,x1)]; [box(((x0+x1)/2,yb,z),(x1-x0,.30,.03),wd,.004) for z in(.12,.50,.86,1.22,1.58,1.94,2.37)]; box(((x0+x1)/2,yb-.01,2.42),(x1-x0+.12,.36,.06),wd,.012); [books(x0+.03,x1-.03,yb-.02,z+.015,.27,-1,i+2) for i,z in enumerate((.12,.50,.86,1.22,1.58,1.94))]
    cx,cz=.86,2.18; q=lathe([(0,.02),(.125,.02),(.130,.035),(.150,.038),(.160,.022),(.160,.0)],wd,(0,0,0),64,0); q.matrix_basis=Matrix.Translation((cx,Y0,cz))@Matrix.Rotation(1.5708,4,'X'); q=lathe([(0,.0215),(.125,.0215)],mat('dialf',(.55,.50,.39),.6,noise=20),(0,0,0),64,0); q.matrix_basis=Matrix.Translation((cx,Y0,cz))@Matrix.Rotation(1.5708,4,'X')
    for k in range(12): a=k*.5236; box((cx+.108*math.sin(a),Y0-.0225,cz+.108*math.cos(a)),(.005 if k%3 else .009,.001,.018),ink,0,(0,a,0))
    for L_,a,w in((.060,5.05,.007),(.095,1.9,.0045)): box((cx+L_/2*math.sin(a),Y0-.025,cz+L_/2*math.cos(a)),(w,.0015,L_),ink,0,(0,a,0))
    fy,st=.95,worn_('marble',(.30,.29,.27),(.09,.08,.07),(.16,.15,.13),.32,2.4,'pos',0,.003,.68,.6,.2,.001); [box((X0-.13,fy+sy*.66,.58),(.26,.24,1.16),st,.01) for sy in(-1,1)]; box((X0-.13,fy,1.00),(.24,1.10,.32),st,.01); box((X0-.17,fy,1.19),(.38,1.80,.06),st,.012); box((X0-.02,fy,.42),(.06,1.1,.85),mat('soot',(.008,.007,.006),.95),0); box((X0-.30,fy,.02),(.60,1.7,.04),st,.01); [rod((X0-.16,fy-.30+i*.10,.16),(X0-.05,fy-.26+i*.10,.19),.035,getm('logm',lambda:worn_('logm',(.05,.035,.025),chip=(.02,.012,.01),r=.95,sc=9)),.028) for i in range(6)]
    [ball((X0-.13+g.uniform(-.05,.05),fy+g.uniform(-.28,.28),.11),g.uniform(.015,.035),getm('coal',lambda:mat('coal',(1,.10,.012),.8,e=2.2))) for i in range(26)]; point((X0-.22,fy,.26),5 if not night else 1.5,(1,.36,.11),.10); [lathe([(0,0),(.035,0),(.028,.03),(.05,.09),(.03,.16),(.022,.17),(.02,.17),(.0,.03)],mat('vase%d'%i,(.06,.075,.085),.18),(X0-.17,fy+sy*.62,1.22),40,0) for i,sy in enumerate((-1,1))]
    fm=mat('mapp',(.40,.35,.25),.85,noise=3); box((X0-.02,-.95,1.75),(.03,1.25,.95),wd,.01); box((X0-.037,-.95,1.75),(.004,1.13,.83),fm,0); box((-1.95,.05,.70),(.55,.95,.03),dk,.006) if 0 else None
    box((-1.62,.10,.68),(.62,.50,.03),dk,.006); [rod((-1.62+sx*.27,.10+sy*.21,0),(-1.62+sx*.26,.10+sy*.20,.67),.014,dk,.020) for sx in(-1,1) for sy in(-1,1)]; typewriter((-1.62,.12,.695),1.2)
    # light
    world((.010,.014,.022),.4); k=1. if not night else 1.5
    area((-X0-1.6,wy-.1,2.7),(.2,1.4,1.0),170*k,1.0,(.46,.62,1)); spot((-X0-2.2,wy-1.0,3.1),(-.2,1.9,1.3),900*k,34,(.55,.70,1),.5,.12)
    if not night: spot((-1.0,-.45,2.95),(0,2.6,1.98),150,26,(1,.72,.44),.9,.10); spot((.9,-2.3,2.9),(0,1.6,.9),90,60,(1,.76,.50),1,.35)
    else: spot((-1.5,.2,2.6),(0,2.6,2.0),16,30,(.50,.66,1),1,.2)
    if beam_: beamline((-X0-.10,wy-.06,2.16),(-.02,Y0-.075,2.06))
    box((0,-.2,1.55),(5.38,5.55,3.08),volm('roomair',.022),0); S.cycles.volume_bounces=0
def fabric_(name,c):
    M,L,q=base(name,c,.92,Sheen_Weight=.8,Sheen_Roughness=.35); P=co(M,'obj'); a=noi(M,P,3,8); f=noi(M,P,220,4); L.new(mix(M,a,tuple(x*.6 for x in c),tuple(x*1.5 for x in c)),q.inputs['Base Color']); bump(M,q,[(f,.4,.0008)]); return M
# ================= cameras =================
def etest(o=0.): world((.02,.024,.03),.5); seal((0,0,1),0,o); box((0,.03,1),(3,.05,3),mat('w',(.05,.07,.06),.9),0); spot((-1.1,-.9,1.9),(0,0,1),60,40,(1,.80,.58),.8,.05); spot((1.2,-.7,.9),(0,0,1),12,40,(.55,.7,1),.8,.05)
VIEWS={
 'study':(study,((-.25,-2.55,1.50),(.02,2.6,1.52),27,4.3,4)),
 'study_night':(lambda:study(True,True),((.35,-1.6,1.45),(-.25,2.6,1.75),27,4.1,4)),
 'study_open':(lambda:study(False,False,.75),((.45,1.05,2.02),(-.06,2.6,1.99),42,1.6,5.6)),
 'study_window':(study,((1.3,-.9,1.55),(-2.0,2.0,1.45),27,3.4,4)),
 'seal':(etest,((0,-1.05,1.0),(0,0,1.0),45,1.0,8)),
 'seal_open':(lambda:etest(.8),((.12,-1.15,1.08),(-.10,0,1.0),36,1.12,8)),
 'seal_eye':(etest,((-.13,-.30,1.10),(-.02,-.03,1.12),60,.28,8)),
}
def view(name): f,c=VIEWS[name]; f(); shoot('v14_'+name,*c,6)
if __name__=='__main__': view(os.environ.get('SC','seal'))
