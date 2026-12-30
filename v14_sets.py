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
# ================= cameras =================
def etest(o=0.): world((.02,.024,.03),.5); seal((0,0,1),0,o); box((0,.03,1),(3,.05,3),mat('w',(.05,.07,.06),.9),0); spot((-1.1,-.9,1.9),(0,0,1),60,40,(1,.80,.58),.8,.05); spot((1.2,-.7,.9),(0,0,1),12,40,(.55,.7,1),.8,.05)
VIEWS={
 'seal':(etest,((0,-1.05,1.0),(0,0,1.0),45,1.0,8)),
 'seal_open':(lambda:etest(.8),((.12,-1.15,1.08),(-.10,0,1.0),36,1.12,8)),
 'seal_eye':(etest,((-.13,-.30,1.10),(-.02,-.03,1.12),60,.28,8)),
}
def view(name): f,c=VIEWS[name]; f(); shoot('v14_'+name,*c,6)
if __name__=='__main__': view(os.environ.get('SC','seal'))
