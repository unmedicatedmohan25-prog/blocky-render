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
    R=.30; up=Matrix.Rotation(1.5708,4,'X'); D=.036; root=bpy.data.objects.new('seal',None); S.collection.objects.link(root); root.location=at; root.rotation_euler=(tilt,0,yaw); hin=bpy.data.objects.new('hinge',None); S.collection.objects.link(hin); hin.parent=root; hin.location=(-R,-D,0); hin.rotation_euler=(0,0,-open_*2.55); w=bpy.data.materials.get('walnut') or walnut(); rw=bpy.data.materials.get('raww') or rawwood(); br=bpy.data.materials.get('hbrass') or worn_('hbrass',(.50,.32,.12),(.05,.035,.02),(.10,.05,.02),.32,60,'obj',1,.0008,.66,.4,.3,.0003)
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
    L=Vector(l); q=rod(L+Vector((0,.003*s,.0230*s)),L+Vector((0,.003*s,.0300*s)),.0030*s,getm('ptfe',lambda:mat('ptfe',(.60,.56,.47),.5))); out.append(q); q=tube([L+Vector((0,.003*s,.029*s)),L+Vector((0,.000,.040*s)),L+Vector((0,-.0125*s,.058*s)),L+Vector((0,-.0130*s,.075*s)),L+Vector((0,-.0130*s,.228*s))],(.0013*s,)*5,sv,10,8); out.append(q)
    if kid: [kid(o,root) for o in out]
    return out
# ================= study =================
def getm(n,f): return bpy.data.materials.get(n) or f()
def paperwall(name='wallp',c=(.050,.085,.066),c2=(.082,.120,.090)):
    "silk paper with a woven leaf pattern, faded, stained near the seams"
    M,L,q=base(name,c,.62); P=co(M); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); u=ma(M,'MULTIPLY',ma(M,'ADD',s.outputs[0],s.outputs[1]),46.); w=ma(M,'MULTIPLY',s.outputs[2],31.); cu,cw=ma(M,'COSINE',u),ma(M,'COSINE',w); su=ma(M,'SINE',u); f=ma(M,'ADD',ma(M,'MULTIPLY',cu,cw),ma(M,'MULTIPLY',ma(M,'COSINE',ma(M,'ADD',ma(M,'MULTIPLY',u,3.),ma(M,'MULTIPLY',su,1.4))),ma(M,'MULTIPLY',ma(M,'COSINE',ma(M,'MULTIPLY',w,3.)),.55))); k=thr(M,ma(M,'MULTIPLY_ADD',f,.5,.5),.56,.62); a=noi(M,P,1.3,9,.65); th=noi(M,P,90,3,.6,(1,1,.05)); n=noi(M,P,7,8); c_=mix(M,k,c,c2); c_=mix(M,thr(M,a,.42,.72,.55),c_,(.055,.050,.032)); c_=mix(M,thr(M,n,.62,.70,.35),c_,(.13,.13,.09)); L.new(c_,q.inputs['Base Color']); L.new(mix(M,k,(.72,.72,.72),(.40,.40,.40)),q.inputs['Roughness']); bump(M,q,[(th,.25,.0006),(k,.25,.0006)]); return M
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
def beamline(a,b,e=4.5,r=.0021):
    "the radio beam drawn as light, thin and red; also stains whatever it lands on"
    m=getm('beamm',lambda:mat('beamm',(1,.004,.006),.5,e=e)); o=rod(a,b,r,m); o.name='beam'; o.visible_shadow=False; a,b=Vector(a),Vector(b); H_=volbase('halo'); M,L,v=H_; v.inputs['Emission Color'].default_value=(1,.006,.008,1); P=co(M,'obj'); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); q=ma(M,'SQRT',ma(M,'ADD',ma(M,'POWER',s.outputs[0],2.),ma(M,'POWER',s.outputs[1],2.))); d=noi(M,co(M),5,5,.6); L.new(ma(M,'MULTIPLY',ma(M,'POWER',ma(M,'MAXIMUM',ma(M,'SUBTRACT',1.,ma(M,'DIVIDE',q,.045)),0.),2.),ma(M,'MULTIPLY',thr(M,d,.3,.7,1,.25),2.2)),v.inputs['Emission Strength']); rod(a,b,.045,M); point(b+(a-b).normalized()*.10,.34,(1,.01,.012),.015); return o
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
    cu=fabric_('velvet',(.17,.125,.065)); curtain(-X0+.13,wy-wh2-.55,wy-wh2+.16,.03,2.74,cu,1,6); curtain(-X0+.13,wy+wh2-.12,wy+wh2+.62,.03,2.74,cu,4,6,name='curtain_far'); br=getm('hbrass',lambda:0); rod((-X0+.13,wy-1.35,2.77),(-X0+.13,wy+1.40,2.77),.016,br); [ball((-X0+.13,y,2.77),.032,br) for y in(wy-1.36,wy+1.41)]; snowfall(-X0-3,-X0-.35,-.6,2.6,.4,3.4,260)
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
    area((0,-2.6,2.7),(0,1.6,.9),42 if not night else 16,1.6,(.62,.74,1) if night else (1,.80,.60)); area((-X0-1.6,wy-.1,2.7),(.2,1.4,1.0),170*k,1.0,(.46,.62,1)); spot((-X0-2.2,wy-1.0,3.1),(-.2,1.9,1.3),900*k,34,(.55,.70,1),.5,.12)
    if not night: spot((-1.0,-.45,2.95),(0,2.6,1.98),300,30,(1,.72,.44),.9,.10); spot((.9,-2.3,2.9),(0,1.6,.9),210,64,(1,.76,.50),1,.35)
    else: spot((-1.5,.2,2.6),(0,2.6,2.0),60,34,(.50,.66,1),1,.2)
    if beam_: beamline((-X0-.10,wy-.06,2.16),(-.062,Y0-.104,2.157))
    box((0,-.2,1.55),(5.38,5.55,3.08),volm('roomair',.022),0); S.cycles.volume_bounces=0
def fabric_(name,c):
    M,L,q=base(name,c,.92,Sheen_Weight=.8,Sheen_Roughness=.35); P=co(M,'obj'); a=noi(M,P,3,8); f=noi(M,P,220,4); L.new(mix(M,a,tuple(x*.6 for x in c),tuple(x*1.5 for x in c)),q.inputs['Base Color']); bump(M,q,[(f,.4,.0008)]); return M
# ================= the van across the snowy street =================
def frostm(name,z0,k=.9,haze_=.85):
    "cold pane: clear in the middle, ice ferns creeping up from z0"
    M=bpy.data.materials.new(name); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); L=q.links; out=q.nodes.new('ShaderNodeOutputMaterial'); tr=q.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.86,.90,.95,1); fr=q.nodes.new('ShaderNodeBsdfTranslucent'); fr.inputs[0].default_value=(.75,.85,1,1); gs=q.nodes.new('ShaderNodeBsdfGlossy'); gs.inputs['Roughness'].default_value=.10; mx=q.nodes.new('ShaderNodeMixShader'); m2=q.nodes.new('ShaderNodeMixShader'); m2.inputs[0].default_value=.05; P=co(M); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); ed=ma(M,'SUBTRACT',1.35,ma(M,'MULTIPLY',ma(M,'SUBTRACT',s.outputs[2],z0),k)); L.new(thr(M,ma(M,'ADD',noi(M,P,14,9,.7,None,1.4),ma(M,'MULTIPLY',ed,.18)),.54,.74,haze_,.05),mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(fr.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],m2.inputs[1]); L.new(gs.outputs[0],m2.inputs[2]); L.new(m2.outputs[0],out.inputs[0]); return M
def snowm():
    M,L,q=base('snow',(.72,.77,.84),.62,Subsurface_Weight=.15,Subsurface_Scale=.02); P=co(M); a=noi(M,P,1.1,8); f=noi(M,P,55,5); L.new(mix(M,a,(.60,.66,.74),(.78,.82,.87)),q.inputs['Base Color']); bump(M,q,[(f,.5,.004),(a,.4,.05)]); return M
def street_h(x,y): x,y=np.asarray(x,float),np.asarray(y,float); rut=lambda c:np.exp(-((y-c-.06*np.sin(x*.5))/.13)**2); return .10*(fbm(x*.6,y*.6,0,4,3)-.5)+.05*(fbm(x*3,y*3,0,4,6)-.5)-.10*(rut(3.2)+rut(4.6)+.9*rut(5.9)+.9*rut(7.2))+.16*smooth(8.0,8.7,y)+.10*np.exp(-((y-8.0)/.35)**2)*(1+.6*vn(x*2,y*2))
def tree(l,h=7,seed=0):
    g=random.Random(seed); m=getm('bark',lambda:worn_('bark',(.045,.038,.032),chip=(.10,.09,.08),r=.95,sc=9,chips=.6)); sn=bpy.data.materials['snow']
    def br(p,d,L_,r,k):
        q=p+d*L_*.5+Vector((g.uniform(-.06,.06),g.uniform(-.06,.06),.03))*L_; e=q+(d+Vector((g.uniform(-.2,.2),g.uniform(-.2,.2),.08))).normalized()*L_*.5; tube([p,q,e],(r,r*.85,r*.68),m,max(5,int(12-k*2)),3)
        if k>2 and abs(d.z)<.75 and g.random()<.6: tube([p+Vector((0,0,r)),q+Vector((0,0,r*.9)),e+Vector((0,0,r*.7))],(r*.6,r*.75,r*.4),sn,5,3)
        if k<5: [br(e if i else q.lerp(e,.5),(d+Vector((g.uniform(-.9,.9),g.uniform(-.9,.9),g.uniform(-.1,.55)))).normalized(),L_*g.uniform(.58,.78),r*.62,k+1) for i in range(3 if k<3 else 2)]
    br(Vector(l),Vector((.03,0,1)),h*.32,h*.022,0)
def mansion(y=13.4,x0=1.2,lit=(0,1)):
    "ambassador's house: yellow stucco, white trim, snow on every ledge. The study is the lit window at (x0, y, 3.55)."
    st=worn_('stucco',(.36,.27,.13),(.12,.10,.07),(.20,.17,.13),.88,1.1,'pos',0,.0,.66,.55,.4,.01); wt=worn_('whitet',(.50,.48,.43),(.14,.12,.10),(.25,.20,.15),.8,2.0,'pos',0,.006,.66,.5,.3,.004); sn=bpy.data.materials['snow']; gl=base('panen',(.012,.016,.022),.06,Specular_IOR_Level=.8)[0]; xs=[x0+2.6*(i-2) for i in range(6)]; zs=[(1.15,2.55),(2.80+.0,4.45),(5.35,6.45)]; hx,xw=.52,(xs[0]-1.5,xs[-1]+1.5); H_=7.3
    P=Pile(); row=[xw[0]]+sum(([x-hx,x+hx] for x in xs),[])+[xw[1]]
    for i in range(0,len(row),2): P.add(((row[i]+row[i+1])/2,y+.2,H_/2),(row[i+1]-row[i],.4,H_))
    for x in xs:
        z=[0]+sum(([a,b] for a,b in zs),[])+[H_]
        for i in range(0,len(z),2): P.add((x,y+.2,(z[i]+z[i+1])/2),(2*hx,.4,z[i+1]-z[i]))
    P.make('facade',st); T=Pile(); N_s=Pile()
    for i,x in enumerate(xs):
        for j,(a,b) in enumerate(zs):
            for sx in(-1,1): T.add((x+sx*(hx+.07),y-.03,(a+b)/2),(.14,.08,b-a+.1))
            T.add((x,y-.06,b+.12),(2*hx+.42,.16,.18)); T.add((x,y-.08,a-.06),(2*hx+.40,.22,.10)); N_s.add((x,y-.09,a+.015),(2*hx+.36,.20,.06)); N_s.add((x,y-.07,b+.235),(2*hx+.40,.15,.05)); T.add((x,y+.12,(a+b)/2),(.05,.05,b-a)); [T.add((x,y+.12,a+(b-a)*k),(2*hx,.045,.04)) for k in(.33,.67)]
            if not(j==1 and i==2): box((x,y+.16,(a+b)/2),(2*hx,.01,b-a),gl,0)
    for x in np.linspace(*xw,8): T.add((x,y-.05,H_/2),(.34,.14,H_))
    T.add(((xw[0]+xw[1])/2,y-.10,H_),(xw[1]-xw[0]+.5,.5,.30)); T.add(((xw[0]+xw[1])/2,y-.04,4.92),(xw[1]-xw[0],.18,.14)); T.add(((xw[0]+xw[1])/2,y-.06,.35),(xw[1]-xw[0],.2,.7)); N_s.add(((xw[0]+xw[1])/2,y-.14,H_+.19),(xw[1]-xw[0]+.5,.5,.12)); N_s.add(((xw[0]+xw[1])/2,y-.08,5.02),(xw[1]-xw[0],.16,.06)); T.make('trim',wt); s_=N_s.make('ledgesnow',sn); d=s_.modifiers.new('b','BEVEL'); d.width=.022; d.segments=3
    box(((xw[0]+xw[1])/2,y+3.4,8.4),(xw[1]-xw[0]-.4,7,.12),sn,.05,(.42,0,0)); [box((x,y+3.0,9.6),(.8,.7,2.0),worn_('brickc%d'%i,(.13,.065,.045),r=.9),.01) for i,x in enumerate((xw[0]+3,xw[1]-3))]
    # icicles
    g=np.random.default_rng(4); ic=mat('ice',(.75,.85,.95),.08); ic.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.8; [rod((x,y-.32,H_-.14),(x,y-.32,H_-.14-g.uniform(.1,.55)),.022,ic,.002) for x in g.uniform(*xw,60)]
    # the study behind the glass
    wm=mat('roomw',(.30,.22,.13),.8); a,b=zs[1]; box((x0,y+3.4,3.7),(4.2,.05,3.2),wm,0); [box((x0+sx*2.1,y+1.9,3.7),(.05,3.1,3.2),wm,0) for sx in(-1,1)]; box((x0,y+1.9,5.25),(4.2,3.1,.05),wm,0); box((x0,y+1.9,2.1),(4.2,3.1,.05),wm,0); seal((x0+.05,y+3.36,4.02),0,0,260); cu=fabric_('velvet2',(.09,.040,.028))
    for sx in(-1,1): q=curtain(0,-.22,.22,2.72,4.5,cu,sx,4,.04); q.rotation_euler=(0,0,1.5708); q.location=(x0+sx*.42,y+.32,0)
    lathe([(.0,.30),(.05,.30),(.12,.10),(.14,.08)],mat('shadew',(1,.62,.28),.6,e=5),(x0-.24,y+1.5,2.95),24); point((x0-.24,y+1.5,3.35),60,(1,.62,.30),.08); point((x0+.2,y+2.4,4.4),40,(1,.66,.36),.15); spot((x0,y+.9,3.9),(x0-.1,y-4,.2),260,70,(1,.62,.32),.9,.25)
def fence(y=9.4,x0=-7,x1=9,gap=(-1.6,1.0)):
    ir=worn_('irons',(.018,.018,.019),(.06,.05,.04),(.11,.055,.03),.5,8,'pos',.4,.0,.62,.5); sn=bpy.data.materials['snow']; P=Pile(); C=[]
    for x in np.arange(x0,x1,.14):
        if gap[0]<x<gap[1]: continue
        P.add((x,y,1.05),(.022,.022,1.9)); C.append((x,y,2.05))
    for z in(.35,1.75):
        for a,b in((x0,gap[0]),(gap[1],x1)): P.add(((a+b)/2,y,z),(b-a,.05,.035)); 
    P.make('bars',ir); V,F=ell(8,6); C=np.array(C); many('spikes',V,F,C,rotz(np.zeros(len(C))),np.tile((.022,.022,.075),(len(C),1)),ir); pm=worn_('pillar',(.34,.32,.28),r=.9,sc=2)
    for x in(gap[0],gap[1],x0,x1): box((x,y,1.15),(.46,.46,2.3),pm,.02); box((x,y,2.35),(.58,.58,.12),pm,.02); box((x,y,2.47),(.54,.54,.14),sn,.05)
    for i,(xh,sg) in enumerate(((gap[0]+.25,1),(gap[1]-.25,-1))):
        for k in range(8): rod((xh+sg*(.05+k*.125),y,.18),(xh+sg*(.05+k*.125),y,1.9+.25*math.sin(k/7*1.57)),.011,ir)
        [rod((xh,y,z),(xh+sg*.96,y,z),.018,ir) for z in(.25,1.2,1.85)]
def streetlamp(l,h=4.4,on=True):
    ir=getm('irons',lambda:mat('irons',(.02,.02,.02),.5)); x,y,z=l; lathe([(.16,0),(.16,.25),(.09,.35),(.075,.9),(.05,1.0),(.04,h-.5),(.07,h-.45),(.03,h-.35),(.12,h-.2)],ir,l,24,0); lathe([(.12,h-.2),(.20,h+.28)],getm('lampgl',lambda:mat('lampgl',(1,.70,.40),.4,e=4.5)),l,6,0).visible_shadow=False; lathe([(.25,h+.28),(.16,h+.42),(.03,h+.52),(.0,h+.62)],ir,l,6,0); lathe([(.24,h+.30),(.17,h+.47),(.05,h+.57),(0,h+.60)],bpy.data.materials['snow'],l,24,0); on and point((x,y,z+h+.05),420,(1,.66,.36),.12)
def van(m=None):
    "1940s closed van, nose toward +x; inside: floor z=.66, roof 2.3, room for one seated man at (.25,-.75)"
    m=m or worn_('vanp',(.040,.050,.046),(.09,.075,.055),(.13,.07,.04),.48,2.2,'pos',.0,.0,.63,.6,.2,.002); xs=np.r_[np.linspace(-2.3,-2.1,5),np.linspace(-2.0,1.25,70),np.linspace(1.30,1.95,16),np.linspace(2.0,2.95,16)]; n=96; a=np.linspace(0,6.28319,n,endpoint=False)-2.356; yc=-.60
    top=np.interp(xs,(-2.3,-2.22,-2.1,1.25,1.9,2.0,2.7,2.95),(2.18,2.30,2.36,2.36,1.60,1.50,1.40,1.10)); hw=np.interp(xs,(-2.3,-2.15,1.3,2.0,2.7,2.95),(.90,1.0,1.0,.88,.70,.55)); bot=.52; c,s=np.cos(a),np.sin(a); e=.26; sx=np.sign(c)*np.abs(c)**e; sz=np.sign(s)*np.abs(s)**e; V=np.stack([np.repeat(xs[:,None],n,1),yc+hw[:,None]*sx[None],(top[:,None]+bot)/2+(top[:,None]-bot)/2*sz[None]],-1); F=wrapF(len(xs),n); C=V.reshape(-1,3)[F].mean(1); hole=(C[:,1]>.15)&(C[:,0]>-.52)&(C[:,0]<.74)&(C[:,2]>1.38)&(C[:,2]<2.12); o=npm('vanskin',V.reshape(-1,3),F[~hole],m); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.03; d.offset=0
    for k in(0,len(xs)-1): bm=bmesh.new(); bm.faces.new([bm.verts.new(q) for q in V[k]]); M_(bm,m,'cap',.03)
    sn=bpy.data.materials['snow']; X,Y=np.meshgrid(np.linspace(-2.22,1.24,90),np.linspace(-1.50,.30,46)); h=2.345+.075*smooth(0,.16,np.minimum(X+2.26,1.29-X))*smooth(0,.16,np.minimum(Y+1.53,.33-Y))*(.75+.5*fbm(X*2,Y*2,0,3)); npm('roofsnow',np.stack([X,Y,h],-1).reshape(-1,3),gridF(46,90),sn)
    rb=mat('rubber',(.014,.014,.014),.85,noise=30); ir=getm('irons',lambda:mat('irons',(.02,.02,.02),.5))
    for x in(-1.45,2.15):
        for y in(yc-.93,yc+.93): q=lathe([(.0,.05),(.12,.05),(.19,.03),(.21,.06),(.24,.09),(.33,.095),(.365,.07),(.37,.0),(.365,-.07),(.33,-.09)],rb,(0,0,0),48,0); q.matrix_basis=Matrix.Translation((x,y,.37))@Matrix.Rotation(1.5708 if y<yc else -1.5708,4,'X'); tube([(x+.47*math.cos(t),y,.40+.47*math.sin(t)) for t in np.linspace(.0,3.14,12)],[.075]*12,m,12,4,'fender')
    [ball((2.80,yc+sy*.52,1.02),.12,m,(1.1,1,1)) for sy in(-1,1)]; [ball((2.90,yc+sy*.52,1.02),.095,getm('panen',lambda:mat('panen',(.02,.02,.02),.05)),(.4,1,1)) for sy in(-1,1)]; g=getm('panen',lambda:mat('panen',(.02,.02,.02),.05)); box((1.60,yc,1.99),(.012,1.45,.62),g,.01,(0,-.72,0)); box((.98,yc-1.012,1.86),(.52,.02,.50),g,.02); box((2.98,yc,.66),(.05,1.9,.12),ir,.02); [box((-2.315,yc+sy*.35,1.80),(.02,.40,.34),g,.02) for sy in(-1,1)]; box((-2.32,yc,1.4),(.02,.015,1.6),ir,0)
def vanroom():
    "listening gear on a bench under the side window (y=.33). The operator sits at (.25,-.70) facing +y; the dial lamp is the only red."
    yb=.10; wd=wood_('vbench',(.13,.085,.050),'obj',0,1.2,.7); gm=worn_('vgrey',(.105,.115,.105),(.05,.04,.03),(.24,.24,.22),.5,9,'obj',.1,.0015,.62,.4,.25,.0008); bk=getm('bakel',lambda:leather('bakel',(.012,.011,.011),(.05,.04,.03),.16,1.5)); cr=getm('chromeb',lambda:mat('chromeb',(.55,.55,.55),.18,1.)); pp=bpy.data.materials['paper']; g=random.Random(7); pl=wood_('vply',(.16,.11,.065),'obj',0,.8,.8)
    box((-.25,-.60,.64),(3.1,1.9,.05),pl,0); box((.0,yb,1.255),(2.3,.46,.035),wd,.004); [rod((x,-.10,.66),(x,-.10,1.24),.018,gm) for x in(-1.0,1.0)]
    for x in np.arange(-1.9,1.3,.42):
        for y in(.355,-1.555):
            if y>0 and -.60<x<.80: box((x,y-.01,1.02),(.05,.03,.72),gm,.004)
            else: box((x,y-(.01 if y>0 else -.01),1.45),(.05,.03,1.6),gm,.004)
        box((x,-.6,2.31),(.05,1.86,.03),gm,.004)
    for z,h in((1.375,.05),(2.125,.05)): box((.11,.36,z),(1.36,.07,h),gm,.006)
    for x in(-.545,.765): box((x,.36,1.75),(.05,.07,.80),gm,.006)
    box((.11,.375,1.75),(1.27,.004,.74),frostm('vanpane',1.36,5.4),0).visible_shadow=False; box((-1.30,-.6,1.45),(.03,1.86,1.62),pl,.002)
    # receiver
    c=Vector((-.62,.10,1.273)); W,D,H_=.52,.30,.40; box(c+Vector((0,0,H_/2)),(W,D,H_),gm,.010); f=c.y-D/2; pn=worn_('vpanel',(.050,.055,.052),(.03,.025,.02),(.22,.22,.21),.42,14,'obj',.2,.001,.63,.3,.2,.0005); box((c.x,f-.004,c.z+H_/2),(W-.03,.008,H_-.03),pn,.003)
    dl=mat('diall',(1,.012,.008),.35,e=3.2); fr=lambda P,m,x,z,y=-.008: (lambda q:setattr(q,'matrix_basis',Matrix.Translation((c.x+x,f+y,c.z+z))@Matrix.Rotation(1.5708,4,'X')))(lathe(P,m,(0,0,0),48,0)); fr([(0,.004),(.072,.004)],dl,-.10,.265); fr([(.071,.0),(.071,.010),(.083,.012),(.086,.0)],cr,-.10,.265)
    for i in range(25): a=-2.2+4.4*i/24; L_=.012 if i%4 else .020; box((c.x-.10+.058*math.sin(a),f-.0135,c.z+.265+.058*math.cos(a)),(.0022,.001,L_),ink,0,(0,a,0))
    box((c.x-.10+.026*math.sin(.7),f-.0145,c.z+.265+.026*math.cos(.7)),(.003,.001,.062),ink,0,(0,.7,0)); knob=lambda r:[(0,.030),(r*.8,.030),(r*.92,.026),(r*.95,.008),(r*1.25,.004),(r*1.25,0)]; [fr(knob(r),bk,x,z) for r,x,z in((.034,-.10,.105),(.018,.05,.09),(.018,.12,.09),(.018,.19,.09),(.014,-.20,.10))]; [box((c.x+x,f-.040,c.z+z+.010),(.003,.002,r*.9),pp,0) for r,x,z in((.034,-.10,.105),(.018,.05,.09),(.018,.12,.09),(.018,.19,.09))]
    ml=mat('meterl',(1,.72,.40),.5,e=.55)
    for x in(.055,.170): box((c.x+x,f-.010,c.z+.275),(.095,.010,.085),bk,.006); box((c.x+x,f-.0155,c.z+.285),(.078,.001,.050),ml,0); box((c.x+x+.008,f-.0165,c.z+.280),(.0014,.001,.042),ink,0,(0,.35,0)); [box((c.x+x-.030+k*.010,f-.0163,c.z+.302-abs(k-3)*.0012),(.0010,.0008,.007),ink,0) for k in range(7)]
    [box((c.x+x,f-.009,c.z+.20-.0),(.085,.002,.014),pp,0) for x in(.055,.17)]; [fr([(0,.012),(.0035,.012),(.0045,.0),(.009,.0),(.009,-.002)],cr,x,.185) for x in(-.22,-.005)]; [ball((c.x+sx*(W/2-.026),f-.009,c.z+z),.006,cr,(1,.4,1)) for sx in(-1,1) for z in(.026,H_-.026)]; [box((c.x+k*.03-.2,c.y,c.z+H_+.001),(.012,.20,.003),ink,0) for k in range(14)]
    b2=box((-.62,.12,1.273+.40+.085),(.44,.24,.16),gm,.008); [fr([(0,.022),(.013,.022),(.015,0)],bk,x,.485,.022) for x in(-.13,-.05,.03,.11)]
    spot((c.x-.10,f-.05,c.z+.265),(.1,-.9,1.6),3.2,120,(1,.05,.03),.9,.05)
    # headphones on the bench, tea, tape, notebook, covered aerial
    h=Vector((.02,-.02,1.273)); a=np.linspace(0,3.1416,17); tube([h+Vector((.088*math.cos(t),.10*math.sin(t)+.02,.028+.012*math.sin(t))) for t in a],[.0045]*17,cr,8,3); tube([h+Vector((.092*math.cos(t),.108*math.sin(t)+.02,.028+.012*math.sin(t))) for t in np.linspace(.6,2.54,9)],(.008,)*9,leather('hpad',(.050,.028,.018),(.18,.11,.07),.5,3),8,3)
    for sx in(-1,1): q=lathe([(0,.020),(.022,.020),(.034,.012),(.036,.0),(.036,-.012),(.028,-.018),(.012,-.016),(.0,-.013)],bk,(0,0,0),40,0); q.matrix_basis=Matrix.Translation(h+Vector((sx*.088,.012,.038)))@Matrix.Rotation(sx*1.25,4,'Y')
    tube([h+Vector((-.09,-.01,.03)),h+Vector((-.13,-.07,.006)),h+Vector((-.24,-.115,.006)),h+Vector((-.33,-.10,.02)),(c.x+.0-.005,f-.055,c.z+.12),(c.x-.005,f-.022,c.z+.185)],(.0035,)*6,bk,8,8)
    gm2=mat('teag',(1,1,1),.02); gm2.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=1; l=(.36,-.04,1.273); lathe([(0,.006),(.030,.006),(.034,.112),(.032,.112),(.0285,.009),(0,.009)],gm2,l,48,0); t=mat('teaq',(.20,.045,.008),.04); t.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.85; lathe([(0,.0095),(.0283,.0095),(.0308,.082),(0,.082)],t,l,48,0); sv=silver('tsilver'); lathe([(.034,.0),(.0355,.004),(.0345,.02),(.0362,.024),(.0365,.052),(.0378,.056)],sv,l,48,.0012); tube([(l[0]+.036,l[1],l[2]+.050),(l[0]+.066,l[1],l[2]+.048),(l[0]+.066,l[1],l[2]+.016),(l[0]+.036,l[1],l[2]+.012)],(.0035,)*4,sv,8,8); rod((l[0]+.010,l[1]+.01,l[2]+.012),(l[0]-.026,l[1]-.010,l[2]+.165),.0018,sv)
    tm=box((.76,.10,1.273+.06),(.42,.32,.12),gm,.010); [lathe([(.0,.004),(.018,.004),(.020,.016),(.025,.016),(.025,.004),(.086,.004),(.088,.002),(.086,.0)],cr,(.76+sx*.10,.13,1.396),40,0) for sx in(-1,1)]; [lathe([(.026,.005),(.066 if sx<0 else .046,.005),(.066 if sx<0 else .046,.012),(.026,.012)],mat('tape%d'%sx,(.055,.025,.015),.35),(.76+sx*.10,.13,1.396),40,0) for sx in(-1,1)]
    P=[(.60,-.06,1.40),(.57,-.11,1.36),(.58,-.14,1.285),(.53,-.10,1.277),(.50,-.16,1.279),(.55,-.20,1.262),(.56,-.215,1.16),(.52,-.20,1.06),(.57,-.22,.97)]; cc=spl(P,14); V=[]; [V.extend([(q.x-.008,q.y,q.z),(q.x+.008,q.y+.002,q.z)]) for q in cc]; npm('strip',np.array(V),gridF(len(cc),2),pp)
    box((.20,-.055,1.2765),(.15,.21,.006),bk,.001,(0,0,-.12)); box((.20,-.055,1.281),(.14,.20,.003),pp,0,(0,0,-.12)); [box((.195+.0004*k,.02-k*.012,1.2828),(.11-.03*(k%3==2),.0016,.0003),ink,0,(0,0,-.12)) for k in range(11)]; rod((.225,-.115,1.287),(.285,-.02,1.287),.0036,mat('pencil',(.38,.26,.06),.4))
    u=np.arange(120)/120*6.283; v=np.linspace(0,1,60); A,K=np.meshgrid(u,v); r_=np.interp(K,(0,.12,.30,.55,1),(.02,.13,.17,.19,.235))*(1+.10*K**1.5*np.sin(A*9+3*np.sin(A*2)+K*2)+.04*np.sin(A*4+K*7)); cl=fabric_('aerialcloth',(.15,.135,.10)); npm('cover',np.stack([1.02+r_*np.cos(A)*.80,.16+r_*np.sin(A)*.62,2.02-K*.62+.02*np.sin(A*5)*K],-1).reshape(-1,3),wrapF(60,120),cl) if 0 else npm('cover',np.stack([.98+r_*np.cos(A)*.75,.12+r_*np.sin(A)*.75,2.00-K*.60+.02*np.sin(A*5)*K],-1).reshape(-1,3),wrapF(60,120),cl)
    rod((.98,.12,1.40),(.98,.12,1.55),.02,cr); [tube([(c.x+.15+.02*i,c.y+.1,c.z+.40),(c.x+.2,.30,1.95+.03*i),(-.40,.31,2.14+.02*i),(.60,.31,2.16+.015*i),(.96,.18,2.03)],(.005,)*5,bk,8,8) for i in range(3)]
    lathe([(.0,.05),(.02,.05),(.045,.0)],gm,(.16,-.28,2.235),24); ball((.16,-.28,2.222),.020,mat('vbulb',(1,.62,.30),.5,e=18)).visible_shadow=False; area((.55,-1.35,2.15),(-.3,.1,1.40),7,.45,(1,.70,.44)); S.collection.objects[-1].visible_glossy=False; spot((.16,-.28,2.190),(.04,-.03,1.27),62,125,(1,.62,.32),.8,.02); [lathe([(0,.47),(.17,.47),(.18,.45),(.17,.43),(0,.43)],leather('stool',(.05,.028,.018),(.18,.11,.07),.5,.9),(.25,-.78,.66),32,0)]; [rod((.25+.13*math.cos(t),-.78+.13*math.sin(t),.66),(.25+.09*math.cos(t),-.78+.09*math.sin(t),1.09),.012,gm) for t in(.8,2.37,3.94,5.5)]
def street(beam_=False,inside=True):
    """Van parked on a snowed street, house across the road. Van middle (0,-.6), road y 2..8, fence y 9.4, house front y 13.4, study window (1.2,13.4,3.6).
    Standing spots: driver's side of the road (-3..4, y 1.2), gate (-.3, 8.6). Operator: stool at (.25,-.78)."""
    sn=snowm(); grid(-26,26,-14,13.6,620,520,street_h,sn,'snowroad',1.0); van(); mansion(); fence(); streetlamp((-3.4,8.8,.15)); streetlamp((6.6,8.8,.15),4.4); tree((-5.4,11.2,.1),8,3); tree((5.6,10.9,.1),7.5,5); vanroom()
    box((1,30,3),(70,.1,14),mat('nightb',(.012,.016,.026),1),0); sky((.030,.036,.055),(.010,.014,.030),None,s=1.3,cloud=.4); area((-9,-9,16),(1,8,0),2600,9,(.45,.60,1)); snowfall(-7,9,.9,12.8,.1,7,3600,2,(.006,.014)); box((0,6.9,4),(34,12.9,8),volm('snowair',.010),0); S.cycles.volume_bounces=0
    if beam_: beamline((.62,.42,1.90),(1.05,16.4,3.98),7.,.006)
def museum():
    "present day: the replica in a glass case. Visitor stands at y<-.8; the glass is at y=-.32 and mirrors whoever stands there."
    dk=mat('mwall',(.030,.032,.036),.85,noise=2); fl=worn_('mfloor',(.07,.068,.066),r=.22,sc=1.2,edge=0,chips=.72); box((0,0,-.03),(9,9,.06),fl,0); box((0,1.6,2),(9,.1,4),dk,0); wh=worn_('plinth',(.30,.30,.29),(.18,.17,.16),(.22,.21,.20),.5,3,'pos',0,.003,.72,.2,.1,.001); box((0,0,.45),(1.0,.64,.90),wh,.006); box((0,.02,.905),(.94,.58,.012),mat('felt',(.035,.012,.014),.95),0); box((0,.22,1.43),(.92,.03,1.04),mat('backb',(.045,.052,.050),.9),0); seal((0,.20,1.47),0,0,800)
    M=bpy.data.materials.new('case'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); t=q.nodes.new('ShaderNodeBsdfTransparent'); g=q.nodes.new('ShaderNodeBsdfGlossy'); x=q.nodes.new('ShaderNodeMixShader'); sm=noi(M,co(M),7,8,.7,(1,1,2.4),1.5); q.links.new(thr(M,sm,.45,.75,.45,.02),g.inputs['Roughness']); q.links.new(thr(M,sm,.55,.75,.085,.045),x.inputs[0]); q.links.new(t.outputs[0],x.inputs[1]); q.links.new(g.outputs[0],x.inputs[2]); q.links.new(x.outputs[0],o.inputs[0])
    for c,z in(((0,-.30,1.42),(.96,.008,1.04)),((-.476,0,1.42),(.008,.60,1.04)),((.476,0,1.42),(.008,.60,1.04)),((0,0,1.944),(.96,.60,.008))): box(c,z,M,0).visible_shadow=False
    st=mat('casest',(.25,.25,.25),.3,1.); [box((sx*.480,sy*.304,1.42),(.012,.012,1.05),st,.001) for sx in(-1,1) for sy in(-1,1)]; box((.0,-.20,.965),(.36,.004,.10),bpy.data.materials['paper'],.001,(-.75,0,0)); text('THE LISTENING EAGLE',(0,-.2065,.982),.022,ink,(.82,0,0)); text('REPLICA    REDRAWN',(0,-.232,.955),.015,ink,(.82,0,0))
    world((.012,.015,.022),.4); spot((-.5,-.9,3.0),(0,.1,1.45),210,26,(1,.86,.68),.6,.05); spot((1.4,.9,2.8),(0,0,1.3),60,40,(.55,.70,1),1,.1); spot((0,-.9,2.2),(0,-.22,.965),14,14,(1,.88,.72),.7,.05); [spot((x,1.3,3.4),(x,1.55,1.2),40,50,(1,.86,.7),1,.1) for x in(-2,2)]; box((0,-.4,1.9),(8,3.6,3.7),volm('mair',.014),0); S.cycles.volume_bounces=0
# ================= cameras =================
def etest(o=0.,k=1): area((-.07,-.62,.99),(0,0,1.02),.9,.16,(1,.82,.62)); world((.02,.024,.03),.5); seal((0,0,1),0,o); box((0,.03,1),(3,.05,3),mat('w',(.05,.07,.06),.9),0); spot((-1.1*k,-.9,1.9),(0,0,1),75,40,(1,.80,.58),.8,.05); spot((1.2,-.7,.9),(0,0,1),12,40,(.55,.7,1),.8,.05)
VIEWS={
 'van':(street,((.30,-1.36,1.80),(-.29,.3,1.57),24,1.35,6.3)),
 'van_beam':(lambda:street(True),((-.10,-1.05,1.80),(.42,4,2.14),32,9,8)),
 'street':(street,((-4.6,-5.2,1.75),(.6,8,2.55),30,8,5.6)),
 'study':(study,((-.25,-1.95,1.50),(.02,2.6,1.52),27,3.6,4)),
 'eagle_beam':(lambda:study(True,True,N=1000),((-.20,2.08,2.215),(-.018,2.56,2.140),58,.42,8)),
 'museum':(museum,((.10,-1.55,1.50),(.0,0,1.42),38,1.5,3.2)),
 'study_night':(lambda:study(True,True),((.35,-1.6,1.45),(-.25,2.6,1.75),27,4.1,4)),
 'study_open':(lambda:study(False,False,.75),((.45,1.05,2.02),(-.06,2.6,1.99),42,1.6,5.6)),
 'study_window':(study,((1.3,-.9,1.55),(-2.0,2.0,1.45),27,3.4,4)),
 'seal':(etest,((0,-1.05,1.0),(0,0,1.0),45,1.0,8)),
 'seal_open':(lambda:etest(.9,-1),((-.12,-1.75,1.12),(-.22,0,1.02),40,1.72,8)),
 'thing':(lambda:etest(.9,-1),((.05,-.24,1.06),(.0,-.03,1.035),52,.235,8)),
 'seal_eye':(etest,((-.10,-.30,1.15),(-.022,-.04,1.138),62,.268,9)),
}
def view(name): f,c=VIEWS[name]; f(); shoot('v14_'+name,*c,6)
if __name__=='__main__': view(os.environ.get('SC','seal'))
