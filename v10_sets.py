# empty sets, video 10. Each set is a function (geometry + lights, nothing rendered); env SC=<view> renders one still. Units metres, +z up.
# Shared helpers at the top are also used by v11_sets. STAND at the bottom lists where people can stand.
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','slides')]
from worn import *
from v06_sets import *
import v02_sets as A2
from v02_sets import aged,glass,drape,cush,hat,ashtray,dust,paperm,planks,image,grid
WARM=(1,.80,.56); COOL=(.50,.66,1.); PI=math.pi; HALF=PI/2
# ============ shared helpers ============
class G:
    "with G(loc,rot): everything built inside is in local coordinates of one empty"
    def __init__(s,loc=(0,0,0),rot=(0,0,0),sc=1): s.a=(loc,rot,sc)
    def __enter__(s): s.B=set(bpy.data.objects); s.e=bpy.data.objects.new('grp',None); S.collection.objects.link(s.e); s.B.add(s.e); return s.e
    def __exit__(s,*x):
        if x[0]: return False
        for o in bpy.data.objects:
            if o not in s.B and not o.parent: o.parent=s.e
        s.e.location,s.e.rotation_euler,c=s.a; s.e.scale=(c,)*3
@once
def mt(name,c,r=.6,m=0,e=0): return mat(name,c,r,m,e)
FONT=dict(serif=('times.ttf','Serif-Regular'),serifb=('timesbd.ttf','Serif-Bold'),ital=('timesi.ttf','Serif-Italic'),mono=('cour.ttf','Mono-Regular'),monob=('courbd.ttf','Mono-Bold'),sans=('arial.ttf','Sans-Regular'),sansb=('arialbd.ttf','Sans-Bold'))
def txt(s,l,size,m,rot=(0,0,0),font='mono',al='LEFT',ex=.00012):
    w,x=FONT[font]; p='C:/Windows/Fonts/'+w; p=p if os.path.exists(p) else '/usr/share/fonts/truetype/liberation/Liberation'+x+'.ttf'
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.align_x=al; c.align_y='CENTER'; c.extrude=ex; c.font=bpy.data.fonts.load(p,check_existing=True); c.materials.append(m); o=bpy.data.objects.new('t',c); o.location=l; o.rotation_euler=rot; S.collection.objects.link(o); return o
def inkm(): return mt('inkd',(.018,.018,.026),.7)
def redink(): return mt('redink',(.55,.004,.008),.6)
def scrawl(l,w,h,m,seed=0,r=.00028,rot=0,words=2):
    "pen writing nobody can read: looping line, w long, h high, flat on +z"
    R=random.Random(seed); n=max(10,int(w/h*7)); P=[]; gaps={int(n*k/words) for k in range(1,words)}; O=[]; c,s=math.cos(rot),math.sin(rot)
    def out():
        if len(P)>2:
            cu=bpy.data.curves.new('scrawl','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=1; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(P)-1)
            for b,q in zip(sp.bezier_points,P): b.co=q; b.handle_left_type=b.handle_right_type='AUTO'
            cu.materials.append(m); o=bpy.data.objects.new('scrawl',cu); S.collection.objects.link(o); O.append(o)
    for i in range(n):
        if i in gaps: out(); P=[]; continue
        t=i/n; x=t*w+R.uniform(-.1,.1)*h; tall=1 if (i%7==0 or R.random()<.10) else .45; y=(tall if i%2 else R.uniform(-.05,.08)-(.4 if R.random()<.08 else 0))*h; x+=y*.35; P.append((l[0]+x*c-y*s,l[1]+x*s+y*c,l[2]))
    out(); return O
def cardm(name='card',c=(.50,.44,.32)): return aged(name,c,tuple(x*.62 for x in c),(.8,.95),0,5)
def leaf(w,h,m,curl=.004,seed=0,l=(0,0,0),rz=0,th=.0003,cor=.10):
    "one sheet of paper flat on +z, corners lifting"
    def f(u,v):
        x,y=(u-.5)*w,(v-.5)*h; e=max(0,abs(u-.5)*2-(1-cor))/cor*max(0,abs(v-.5)*2-(1-cor*w/h))/(cor*w/h); return V((x,y,.0004+curl*e*(1+nz.noise(V((round(u)*3+seed,round(v)*5,1))))*.7+.0005*abs(nz.noise(V((x*22+seed,y*22,0))))))
    o=sheet(f,28,36,m,name='leaf'); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=th; d.offset=-1; o.location=l; o.rotation_euler=(0,0,rz); return o
def pile(l,w,h,n,m,rz=0,seed=0,j=.006,t=.0011):
    r=random.Random(seed); o=boxes([((r.uniform(-j,j),r.uniform(-j,j),t*(k+.5)),(w,h,t*.7),(0,0,r.uniform(-j,j)*4)) for k in range(n)],m,0,'pile'); o.location=l; o.rotation_euler=(0,0,rz); return o
CUBE=np.array([(x,y,z) for x in(-.5,.5) for y in(-.5,.5) for z in(-.5,.5)]); CUBEF=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def domeT(n=8): 
    P=[(math.cos(a)*r,math.sin(a)*r,z) for r,z in((1,0),(.8,.45),(.35,.75)) for a in[k/n*2*PI for k in range(n)]]+[(0,0,.8)]; F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(2) for i in range(n)]+[(2*n+i,2*n+(i+1)%n,3*n) for i in range(n)]; return np.array(P),F
def eul(E):
    E=np.asarray(E,float); c,s=np.cos(E),np.sin(E); o,l=0*c[:,0],0*c[:,0]+1
    X=np.stack([np.stack([l,o,o],-1),np.stack([o,c[:,0],-s[:,0]],-1),np.stack([o,s[:,0],c[:,0]],-1)],-2); Y=np.stack([np.stack([c[:,1],o,s[:,1]],-1),np.stack([o,l,o],-1),np.stack([-s[:,1],o,c[:,1]],-1)],-2); Z=np.stack([np.stack([c[:,2],-s[:,2],o],-1),np.stack([s[:,2],c[:,2],o],-1),np.stack([o,o,l],-1)],-2); return Z@Y@X
def scat(name,T,F,P,m,sc=1,rot=None,sm=False):
    "many copies of a small shape in one mesh"
    P=np.asarray(P,float); n=len(P); sc=np.array([sc]) if isinstance(sc,tuple) else sc; sc=np.broadcast_to(np.asarray(sc,float).reshape((-1,1) if np.ndim(sc)==1 else (-1,3) if np.ndim(sc)==2 else (1,1)),(n,3)); Q=T[None]*sc[:,None]
    if rot is not None: Q=np.einsum('nij,nkj->nki',eul(rot),Q)
    Q=(Q+P[:,None]).reshape(-1,3); k=len(T); me=bpy.data.meshes.new(name); me.from_pydata(Q.tolist(),[],[tuple(i*k+j for j in f) for i in range(n) for f in F]); me.materials.append(m); o=bpy.data.objects.new(name,me); S.collection.objects.link(o)
    if sm: me.shade_smooth()
    return o
def ru(lo,hi,n,g=np.random.default_rng(8)): return g.uniform(lo,hi,(n,len(lo)))
def rain(n,lo,hi,ln=.22,w=.0011,e=.55,sl=.10): P=ru(lo,hi,n); scat('rain',CUBE,CUBEF,P,mt('rainm',(.62,.70,.80),.4,0,e),(w,w,ln),np.tile((0,sl,0),(n,1)))
def drops(n,w,h,sz=(.0012,.0045),y=0,seed=1):
    "water beads on a pane in local xz, on the -y side"
    r=np.random.default_rng(seed); T,F=domeT(10); s=sz[0]+(sz[1]-sz[0])*r.random(n)**3; P=np.stack([r.uniform(-w/2,w/2,n),np.full(n,y),r.uniform(-h/2,h/2,n)],-1); return scat('drops',T,F,P,glass('dew',(.95,.97,.97),0,1.33),np.stack([s,s*r.uniform(1,1.9,n),s*.5],-1),np.tile((HALF,0,0),(n,1)),True)
@once
def wallm(name,top=(.34,.32,.26),bot=(.075,.115,.095),z=1.25,k=1.,wear=.575):
    "institution wall: limewash above, gloss paint below, a dark line between, damp and chips"
    M,L,b=base(name,top,.8); p=co(M); n=noi(M,p,1.1*k,12,.7); f=noi(M,p,19*k,8,.7); d=noi(M,p,1.6*k,9,.62,(3.5,3.5,.26)); zz=zpos(M); lo=mth(M,'LESS_THAN',zz,z); ln=mth(M,'LESS_THAN',mth(M,'ABSOLUTE',mth(M,'SUBTRACT',zz,z),0),.014)
    q=mth(M,'ADD',mth(M,'MULTIPLY',n,.78),mth(M,'MULTIPLY',f,.22)); fl=rmp(M,q,wear,wear+.012); col=mix(M,lo,top,bot); col=mix(M,ln,col,(.022,.024,.022)); col=mix(M,rmp(M,n,.36,.62),col,mix(M,1.,col,(.58,.56,.52),'MULTIPLY')); col=mix(M,rmp(M,d,.50,.72,(0,0,0),(.75,.75,.75)),col,mix(M,1.,col,(.32,.27,.20),'MULTIPLY')); col=mix(M,fl,col,(.20,.18,.145)); L.new(col,b.inputs['Base Color'])
    L.new(mix(M,fl,mix(M,lo,(.82,.82,.82),mix(M,rmp(M,f,.35,.65),(.22,.22,.22),(.48,.48,.48))),(.9,.9,.9)),b.inputs['Roughness']); bmp(M,b,[(f,.30,.005),(n,.3,.02),(fl,-.7,.003)]); return M
@once
def brickw(name,a=(.20,.095,.062),c=(.075,.042,.034),ax=0,wet=0.):
    "brick wall as a surface; ax = the axis it runs along"
    M,L,b=base(name,a,.85); p=co(M); s=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,s.inputs[0]); cb=N_(M,'ShaderNodeCombineXYZ'); L.new(s.outputs[ax],cb.inputs[0]); L.new(s.outputs[2],cb.inputs[1]); w=N_(M,'ShaderNodeTexBrick',Scale=1.,Bias=0.,**{'Mortar Size':.006,'Mortar Smooth':.25,'Brick Width':.225,'Row Height':.075}); w.inputs['Color1'].default_value=(*a,1); w.inputs['Color2'].default_value=(*c,1); w.inputs['Mortar'].default_value=(.15,.14,.12,1); L.new(cb.outputs[0],w.inputs['Vector'])
    n=noi(M,p,1.3,10,.7); f=noi(M,p,60,7,.7); d=noi(M,p,1.5,9,.6,(3,3,.25)); col=mix(M,rmp(M,f,.38,.62),mix(M,1.,w.outputs['Color'],(.45,.42,.40),'MULTIPLY'),w.outputs['Color']); col=mix(M,rmp(M,n,.42,.68,(0,0,0),(.8,.8,.8)),col,mix(M,1.,col,(.30,.28,.26),'MULTIPLY')); col=mix(M,rmp(M,d,.56,.72,(0,0,0),(.6,.6,.6)),col,(.20,.19,.17)); L.new(col,b.inputs['Base Color']); L.new(rmp(M,d,.40,.60,(.86-.55*wet,)*3,(.86,)*3),b.inputs['Roughness']); bmp(M,b,[(w.outputs['Fac'],-.9,.006),(f,.5,.003)]); return M
@once
def wetm(name,c=(.10,.10,.098),pud=.52,k=1.,slab=0.,rough=.42):
    "ground: grit, stains and standing water. slab = paving size, 0 = none"
    M,L,b=base(name,c,.6); p=co(M); n=noi(M,p,.55*k,7,.58); f=noi(M,p,8*k,9,.7); g=noi(M,p,75*k,6,.7); w=rmp(M,n,pud-.012,pud+.03); col=mix(M,rmp(M,f,.34,.66),tuple(x*.45 for x in c),tuple(x*1.35 for x in c)); col=mix(M,rmp(M,g,.60,.70,(0,0,0),(.6,.6,.6)),col,tuple(x*2.1 for x in c)); H_=mix(M,.5,g,f)
    if slab:
        t=N_(M,'ShaderNodeTexBrick',Scale=1.,**{'Mortar Size':.010*min(1,slab*1.4),'Mortar Smooth':.4,'Brick Width':slab*1.5,'Row Height':slab}); t.inputs['Color1'].default_value=(.75,.75,.75,1); t.inputs['Color2'].default_value=(1.2,1.2,1.2,1); t.inputs['Mortar'].default_value=(.16,.15,.13,1); L.new(p,t.inputs['Vector']); col=mix(M,1.,col,t.outputs['Color'],'MULTIPLY'); fc=t.outputs['Fac']
    col=mix(M,w,col,mix(M,1.,col,(.32,.33,.35),'MULTIPLY')); L.new(col,b.inputs['Base Color']); L.new(mix(M,w,mix(M,rmp(M,f,.35,.65),(rough*.75,)*3,(min(1,rough*1.6),)*3),(.035,.035,.035)),b.inputs['Roughness']); dry=mix(M,w,H_,(.5,.5,.5)); u=[(dry,.75,.010/k)]
    if slab: u.append((mix(M,w,fc,(0,0,0)),-.8,.010))
    bmp(M,b,u); return M
@once
def netm(name,c=(.62,.60,.54),a=.55):
    M,L,b=base(name,c,.9); q=M.node_tree; o=q.nodes['Material Output']; t=N_(M,'ShaderNodeBsdfTranslucent'); t.inputs[0].default_value=(*c,1); m=N_(M,'ShaderNodeMixShader'); m.inputs[0].default_value=.55; L.new(b.outputs[0],m.inputs[1]); L.new(t.outputs[0],m.inputs[2]); tr=N_(M,'ShaderNodeBsdfTransparent'); x=N_(M,'ShaderNodeMixShader'); p=co(M); v=N_(M,'ShaderNodeTexVoronoi',Scale=26.); L.new(p,v.inputs['Vector']); L.new(rmp(M,v.outputs['Distance'],.30,.42,(a,a,a),(min(1,a*1.6),)*3),x.inputs[0]); L.new(tr.outputs[0],x.inputs[1]); L.new(m.outputs[0],x.inputs[2]); L.new(x.outputs[0],o.inputs[0]); return M
def imgm(name,A,e=0,r=.8):
    M,L,b=base(name,(.5,.5,.5),r); t=N_(M,'ShaderNodeTexImage'); t.image=image(name,A); t.extension='EXTEND'; L.new(N_(M,'ShaderNodeUVMap').outputs[0],t.inputs[0])
    if e: b.inputs['Base Color'].default_value=(.01,.01,.01,1); L.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=e
    else: n=noi(M,co(M),9,9,.7); L.new(mix(M,rmp(M,n,.42,.72,(0,0,0),(.8,.8,.8)),t.outputs[0],mix(M,1.,t.outputs[0],(.55,.47,.36),'MULTIPLY')),b.inputs['Base Color'])
    return M
def imgplane(w,h,m,bulge=0): return grid(16,16,lambda u,v:((u-.5)*w,-bulge*(1-(2*u-1)**2)*(1-(2*v-1)**2),(v-.5)*h),m,'img',uv=lambda u,v:(u,v))
def strip(l,to,e,a,b,c=(1,1,1)):
    d=bpy.data.lights.new('st','AREA'); d.shape='RECTANGLE'; d.energy=e; d.size=a; d.size_y=b; d.color=c; o=bpy.data.objects.new('st',d); o.location=l; o.rotation_euler=(V(to)-V(l)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False; return o
def brassm(): return metalm('brassw',(.36,.235,.085),.28,.30,.95,0,5)
def steelm(): return metalm('steelw',(.30,.30,.29),.30,.34,.9,0,4)
def deskm(): return aged('deskw',(.115,.062,.033),(.030,.018,.011),(.26,.60),0,1.2,grain=(3,38,38))
# ----- props -----
def tag(l=(0,0,0),rot=(0,0,0),sc=1,seed=2,m=None,string=None):
    "red luggage label .11 x .055 hanging from its eyelet at l, face to -y; string = end point in local space"
    with G(l,rot,sc) as e:
        bm=bmesh.new(); P=[(-.0275,-.115),(.0275,-.115),(.0275,-.016),(.014,-.002),(-.014,-.002),(-.0275,-.016)]; bm.faces.new([bm.verts.new((x,.004*math.sin((z+.06)*30),z)) for x,z in P]); o=M_(bm,m or aged('redtag',(.52,.006,.010),(.22,.003,.005),(.55,.85),0,14),'tag',.0008,False); lathe([(.0035,-.001),(.0065,-.0012),(.0070,0),(.0065,.0012),(.0035,.001)],brassm(),20,Matrix.Translation((0,-.001,-.014))@Matrix.Rotation(HALF,4,'X'))
        with G((-.021,-.0052,-.066),(HALF,0,0)): [scrawl((0,-.020*k,0),.040-.008*k,.0085,mt('tagink',(.03,.004,.004),.8),seed+k,.0004) for k in range(3)]
        q=V(string or (0,.02,.09)); tube([(0,-.004,-.014),(.004,-.004,.012),(q.x*.5+.012,q.y*.5,q.z*.55),q],(.0011,)*4,mt('twine',(.36,.29,.19),.95),8,8); tube([(0,.002,-.014),(-.006,.004,.012),(q.x*.5-.010,q.y*.5,q.z*.5),q],(.0011,)*4,mt('twine',(.36,.29,.19),.95),8,8)
    return e
def suitcase(l,rz=0,c=(.17,.095,.050),w=.44,h=.28,d=.145,tg=True,seed=0,rx=0,strap=False):
    "small fibre suitcase standing on its long edge, front to -y"
    with G(l,(rx,0,rz)) as e:
        m=leather('case%d'%int(c[0]*999),c,(.33,.22,.13),.55,.55); k=leather('casec',(.060,.032,.018),(.24,.15,.09),.45,.8); b=brassm(); o=box((0,0,h/2),(w,d,h),m,.018); o.modifiers['b'].segments=4; boxes([((0,-d/2+.0465,h/2),(w+.002,.004,h+.002)),],k,.001)
        boxes([((sx*(w/2-.022),sy*(d/2-.020),sz),(.050,.046,.050)) for sx in(-1,1) for sy in(-1,1) for sz in(.0235,h-.0235)],k,.010); boxes([((s*w*.28,-d/2+.028,h+.002),(.036,.040,.006)) for s in(-1,1)]+[((s*w*.28,-d/2-.001,h-.012),(.022,.006,.026)) for s in(-1,1)],b,.002)
        tube([(-.052,-.02,h+.003),(-.046,-.02,h+.026),(0,-.02,h+.034),(.046,-.02,h+.026),(.052,-.02,h+.003)],(.0055,.0075,.0085,.0075,.0055),k,12,8); r=random.Random(seed)
        if strap: boxes([((s*w*.30,0,h/2),(.030,d+.008,h+.008)) for s in(-1,1)],k,.003)
        if tg: tag((.052,-d/2-.012,h-.004),(.0,.10+r.uniform(-.1,.1),r.uniform(-.2,.2)),1,seed+2,string=(-.004,.050,.030))
    return e
def shoes(l,rz=0,L=.17,m=None,gap=.085,skew=.15):
    "small worn lace-up shoes, toes to -y"
    m=m or leather('shoel',(.032,.019,.012),(.17,.11,.07),.40,1.6); sl=mt('sole',(.014,.012,.010),.8); W=L*.36
    def hw(t): return W/2*(.80+.10*math.sin(t*5))*min(1,(max(0,t)/.10+.02)**.5)*min(1,((1-t)/.16+.01)**.5)*(1.0+.22*max(0,(t-.5))*math.sin(max(0,t-.5)*6))
    def hh(t): return L*(.34 if t<.36 else .34-(.34-.205)*A2._sm((t-.36)/.34))*(1 if t<.8 else 1-.35*((t-.8)/.2)**2)
    for s in(-1,1):
        with G((l[0]+s*gap/2*math.cos(rz),l[1]+s*gap/2*math.sin(rz),l[2]),(0,0,rz+s*skew*(.6 if s>0 else 1))):
            def f(u,v):
                t=v; a=PI*u; op=.62 if t<.42 else .62+.38*A2._sm((t-.42)/.10); q=(u-.5)*2; q=q; x=hw(t)*(abs(math.cos(a))**.55)*(1 if u<.5 else -1); z=.010+hh(t)*(math.sin(a)**.62)
                if t<.44 and .22<u<.78: k=min((u-.22),(.78-u))/.28; z=.010+hh(t)*(math.sin(PI*.22)**.62)-L*.10*min(1,k*4); x*=1-.12*min(1,k*4)
                p=V((x,L/2-t*L,z)); return p+.0016*nz.noise_vector(p*70+V((s,0,0)))
            sheet(f,48,48,m,name='upper'); n=40; bm=bmesh.new(); R0=[(hw(t)*1.10+.001,L/2-t*L) for t in np.linspace(.0,1,n)]; ring=R0+[(-x,y) for x,y in R0[::-1]]; A=[bm.verts.new((x,y,0)) for x,y in ring]; B=[bm.verts.new((x,y,.012)) for x,y in ring]; bm.faces.new(A); bm.faces.new(B); q=len(ring); [bm.faces.new((A[i],A[(i+1)%q],B[(i+1)%q],B[i])) for i in range(q)]; M_(bm,sl,'sole',0,False)
            for k in range(4): y=-L*(.02+.055*k); t=.5-y/L; tube([(-W*.20,y,hh(t)*.86+.010),(0,y-.003,hh(t)+.0125),(W*.20,y,hh(t)*.86+.010)],(.0013,)*3,mt('lace',(.05,.04,.03),.9),6,5)
@once
def knit(name,c):
    M,L,b=base(name,c,.9,Sheen_Weight=.4); p=co(M,True); w=N_(M,'ShaderNodeTexWave',Scale=62.,Distortion=1.0); w.bands_direction='X'; L.new(p,w.inputs['Vector']); q=N_(M,'ShaderNodeTexWave',Scale=95.,Distortion=2.); q.bands_direction='Y'; L.new(p,q.inputs['Vector']); h=mix(M,.5,w.outputs['Fac'],q.outputs['Fac']); f=noi(M,p,160,5); col=mix(M,h,tuple(x*.30 for x in c),c); L.new(mix(M,rmp(M,f,.60,.70,(0,0,0),(.4,.4,.4)),col,tuple(min(1,x*1.6+.02) for x in c)),b.inputs['Base Color']); bmp(M,b,[(h,.9,.0022),(f,.5,.001)]); return M
def mitten(l,rot=(0,0,0),sc=1,string=True):
    "a small child's red mitten, .12 long, lying flat, fingers to +y"
    with G(l,rot,sc) as e:
        m=knit('redknit',(.56,.008,.014)); q=[ball((0,.030,.012),1,m,(.031,.046,.0125)),ball((0,.0,.011),1,m,(.027,.034,.011)),ball((.032,.004,.010),1,m,(.0115,.026,.009),(0,0,-.60)),ball((.022,-.010,.010),1,m,(.014,.018,.009),(0,0,-.5))]; fuse(q,m,.0030,5,'mitten'); T=[]
        def f(u,v): a=u*2*PI; r=1+.045*math.sin(a*17); return V((math.cos(a)*.0265*r,-.060+.036*v,.0105+math.sin(a)*.0115*r*(1+.1*math.sin(v*3))))
        sheet(f,140,10,m,True,'cuff').modifiers.new('s','SOLIDIFY').thickness=.0025
        if string: tube([(-.02,-.056,.008),(-.045,-.075,.003),(-.06,-.045,.003),(-.09,-.06,.003),(-.12,-.052,.003)],(.0014,)*5,m,8,10)
    return e
def coath(l,h,m,rz=0,w=.36,seed=0,btn=None):
    "coat hanging from a hook; l = the hook point, back against +y"
    with G(l,(0,0,rz)) as e:
        def f(u,v):
            a=u*2*PI; s=A2._sm(v/.16); W=(.035+(w/2-.035)*s)*(1+.10*v)*(1+.05*nz.noise(V((v*3,seed,1)))); D=(.028+.050*s)*(1+.35*v); k=1+.13*math.sin(a*5+seed+v*1.5)*v+.07*math.sin(a*9+seed*2)*v; return V((math.cos(a)*W*k,math.sin(a)*D*k-.055,-v*h-.02*abs(math.cos(a))*s+.010*math.sin(a*4)*v))
        sheet(f,110,60,m,True,'coat').modifiers.new('s','SOLIDIFY').thickness=.005
        for s in(-1,1): tube([(s*w*.36,-.055,-.075),(s*w*.52,-.065,-.20),(s*w*.55,-.075,-h*.42),(s*w*.53,-.085,-h*.66)],(.040,.046,.042,.040),m,20,8,'sleeve',True)
        tube([(-.055,-.050,-.030),(-.035,-.092,-.050),(0,-.105,-.075),(.035,-.092,-.050),(.055,-.050,-.030)],(.012,.017,.012,.017,.012),m,12,8); tube([(0,-.03,-.03),(.006,-.012,.012),(0,.0,.012)],(.0022,)*3,m,8,5)
        boxes([((.004,-.108-.018*k,-.13-k*h*.17),(.002,.002,.002)) for k in range(1)],m,0); [ball((.012,-.098-.026*k/h*.4-.016*k,-.15-k*h*.17),1,btn or mt('btnd',(.02,.016,.014),.3),(.009,.004,.009)) for k in range(4)]
    return e
def chair(l,rz=0,m=None):
    m=m or aged('chairw',(.105,.058,.032),(.030,.018,.012),(.26,.6),0,1.6,grain=(30,30,3))
    with G(l,(0,0,rz)) as e:
        cush((0,0,.445),(.41,.40,.030),m,.40,lump=.003); [rod((sx*.165,-.16,.44),(sx*.185,-.185,0),.017,m,.013) for sx in(-1,1)]; [tube([(sx*.185,.215,0),(sx*.170,.175,.44),(sx*.168,.195,.70),(sx*.160,.245,.92)],(.014,.018,.016,.012),m,14,8) for sx in(-1,1)]
        [rod((sx*.176,-.17,.20),(sx*.178,.19,.20),.009,m) for sx in(-1,1)]; rod((-.176,.01,.20),(.176,.01,.20),.009,m); [tube([(-.165,y,z),(0,y+.022,z+.004),(.165,y,z)],(.022,.026,.022),m,12,8) for y,z in((.235,.88),)]; [rod((x,.178,.455),(x*1.1,.238+.012*(1-abs(x)*6),.87),.007,m) for x in(-.10,-.05,0,.05,.10)]
    return e
def cupsau(l,rz=0,full=.75,st=True):
    c=aged('china',(.52,.50,.44),(.33,.27,.18),(.08,.28),0,8,bump=.05)
    with G(l,(0,0,rz)) as e:
        lathe([(0,.004),(.030,.004),(.032,0),(.036,0),(.062,.010),(.070,.015),(.071,.017),(.062,.0135),(.036,.006),(0,.006)],c,56); lathe([(0,.008),(.019,.008),(.021,.006),(.023,.007),(.022,.012),(.034,.030),(.041,.055),(.0435,.066),(.0425,.0665),(.039,.055),(.032,.031),(.018,.015),(0,.014)],c,56); lathe([(.0433,.0615),(.0440,.0625),(.0436,.0645)],mt('cupline',(.05,.07,.13),.2),56); tube([(.038,0,.056),(.056,0,.058),(.061,0,.042),(.050,0,.028),(.034,0,.030)],(.0032,.0036,.0036,.0034,.0032),c,10,8)
        if full: z=.015+.045*full; r=float(np.interp(z,(.015,.031,.055,.066),(.018,.032,.039,.0425))); lathe([(0,z),(r*.97,z),(r,z+.0008)],mt('tea2',(.055,.022,.007),.05),40)
        if st: tube([(-.060,-.030,.018),(-.02,-.048,.017),(.035,-.052,.018)],(.0032,.0016,.0018),steelm(),8,6); ball((-.066,-.027,.0175),1,steelm(),(.013,.008,.0025),(0,0,-.4))
    return e
def wclock(l,rz=0,R=.15,t=(10,41),red_min=False,body=None,nums=True,glasson=True):
    "round wall clock, face to -y; t=(hour,minute). returns dict hour/min hands (rotate about local y)"
    with G(l,(0,0,rz)) as e:
        b=body or aged('clockb',(.05,.028,.016),(.02,.012,.008),(.2,.5),0,3); lathe([(0,0),(R*1.16,0),(R*1.18,.010),(R*1.15,.030),(R*1.06,.046),(R*1.00,.044),(R*.99,.022)],b,72,Matrix.Rotation(HALF,4,'X')); lathe([(R*.99,.046),(R*1.015,.050),(R*1.04,.046)],brassm(),72,Matrix.Rotation(HALF,4,'X')); fm=aged('cface',(.50,.47,.38),(.26,.20,.12),(.45,.7),0,9); lathe([(0,.018),(R,.018)],fm,72,Matrix.Rotation(HALF,4,'X')); k=mt('cblk',(.012,.012,.013),.5); I=[]
        for i in range(60): a=i*PI/30; q=i%5==0; r=R*(.91 if q else .93); I.append(((math.sin(a)*r,-.0186,math.cos(a)*r),(.0045 if q else .0016)*1. and ((R*.028 if q else R*.010),.0008,R*(.10 if q else .055)),(0,a,0)))
        boxes(I,k,0)
        if nums: [txt(str(i or 12),(math.sin(i*PI/6)*R*.74,-.0188,math.cos(i*PI/6)*R*.74),R*.20,k,(HALF,0,0),'serifb','CENTER',.0003) for i in range(12)]
        def hand(a,ln,w,y,m): 
            bm=bmesh.new(); bm.faces.new([bm.verts.new((x,0,z)) for x,z in((-w,-ln*.18),(w,-ln*.18),(w*.8,ln*.75),(0,ln),(-w*.8,ln*.75))]); o=M_(bm,m,'hand',.0014,False); o.location=(0,y,0); o.rotation_euler=(0,a,0); return o
        D=dict(hour=hand((t[0]%12+t[1]/60)*PI/6,R*.55,R*.042,-.022,k),min=hand(t[1]*PI/30,R*.86,R*.028,-.0255,mt('redhand',(.60,.004,.008),.4,0,.25) if red_min else k)); lathe([(0,.030),(R*.04,.029),(R*.05,.020)],brassm(),24,Matrix.Rotation(HALF,4,'X'))
        if glasson: g=lathe([(0,.054),(R*.6,.052),(R*.99,.045)],glass('cglass',(.97,.98,.97),.01,1.45,.95),48,Matrix.Rotation(HALF,4,'X'))
    return D
def dlamp(l,rz=0,e=30,h=.40,on=True,sz=95,col=WARM,shade=(.030,.055,.042)):
    "bent brass desk lamp; the shade hangs over local -y .20"
    with G(l,(0,0,rz)) as g:
        b=brassm(); lathe([(0,0),(.082,0),(.085,.008),(.070,.020),(.020,.028),(.012,.045),(0,.045)],b,48); tube([(0,0,.03),(0,.02,h*.45),(0,.015,h*.85),(0,-.05,h*1.04),(0,-.14,h*1.02),(0,-.185,h*.95)],(.0065,)*6,b,12,10); X=Matrix.Translation((0,-.20,h*.80))@Matrix.Rotation(-.18,4,'X'); sm=aged('lshade',shade,tuple(x*.4 for x in shade),(.14,.4),0,3); o=lathe([(.018,.095),(.030,.088),(.060,.055),(.098,.004),(.101,0)],sm,64,X); o.modifiers.new('s','SOLIDIFY').thickness=.0018; lathe([(0,.105),(.016,.103),(.020,.088)],b,24,X)
        w=lathe([(0,-.004),(.016,.0),(.024,.018),(.018,.040),(.012,.055)],glow('lbulb',(1,.74,.42),14 if on else .05),24,X); w.visible_shadow=False
        if on: q=V((0,-.20,h*.80+.02)); spot(q,q+V((0,-.03,-1)),e,sz+45,col,.55,.03); point(q+V((0,-.004,-.035)),e*.05,col,.03)
        cable([(0,.07,.010),(.03,.16,.005),(-.02,.30,.005),(.05,.5,.005)],mt('cab2',(.02,.018,.015),.7),.003,8)
    return g
def coins(P,l=(0,0,0),m=None,R=.0145,t=.0021,name='coins'):
    "P = [(x,y,z,tiltx,tilty)]"
    n=28; T=[]; 
    for r,z in((0,0),(R*.94,0),(R,.0003),(R,t-.0003),(R*.94,t),(R*.88,t),(R*.86,t*.80),(0,t*.80)): T+=[(r*math.cos(a),r*math.sin(a),z) for a in[k/n*2*PI for k in range(n)]]
    F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(7) for i in range(n)]; P=np.asarray(P,float); rg=np.random.default_rng(5); q=np.stack([P[:,3],P[:,4],rg.uniform(0,6.28,len(P))],-1); o=scat(name,np.array(T),F,P[:,:3]+np.asarray(l),m or coinm(),rg.choice((.84,1.,1.12),len(P)),q,True); sharp(o,.5); return o
@once
def coinm_(name):
    M,L,b=base(name,(.42,.40,.36),.35,Metallic=.95); p=co(M); r=rnd(M); n=noi(M,p,60,8,.7); v=noi(M,p,420,4); c=mix(M,mth(M,'GREATER_THAN',r,.45),(.30,.155,.070),(.44,.43,.40)); L.new(mix(M,rmp(M,n,.42,.64),mix(M,1.,c,(.30,.26,.22),'MULTIPLY'),c),b.inputs['Base Color']); L.new(rmp(M,n,.3,.7,(.55,.55,.55),(.25,.25,.25)),b.inputs['Roughness']); bmp(M,b,[(v,.45,.0004)]); return M
def coinm(): return coinm_('coin')
def typewriter(l,rz=0,sheet_=True):
    with G(l,(0,0,rz)) as e:
        k=aged('tyw',(.014,.015,.015),(.05,.045,.038),(.16,.45),.2,4,chip=(.16,.14,.12)); s=steelm(); bx=mt('keyt',(.52,.49,.40),.35); box((0,.02,.035),(.36,.34,.06),k,.018); boxes([((0,.10,.115),(.34,.17,.12)),((0,.005,.110),(.29,.05,.10),(-.6,0,0))],k,.022); I=[];J=[];K=[]
        for r in range(4):
            for i in range(11-(r==3)*1): x=-.135+i*.027+(r%2)*.011; y=-.135+r*.031; z=.082+r*.0135; I.append((x,y,z)); J.append(((x,y+.012,z-.022),(.0022,.030,.018),(.5,0,0)))
        n=18; T=[(math.cos(a)*q,math.sin(a)*q,z) for q,z in((.0095,-.002),(.0105,0),(.0098,.0026),(.0,.0018)) for a in[u/n*2*PI for u in range(n)]]; scat('keys',np.array(T),[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(3) for i in range(n)],I,bx,1,np.tile((.12,0,0),(len(I),1)),True); boxes(J,s,0); boxes([((0,-.165,.070),(.17,.014,.008))],k,.003); R_2=random.Random(3); [txt(R_2.choice('QWERTYUIOPASDFGHJKLZXCVBNM'),(x,y,z+.0030),.0095,inkm(),(.12,0,0),'sansb','CENTER') for x,y,z in I]
        rod((-.215,.13,.205),(.215,.13,.205),.021,mt('platen',(.018,.018,.019),.55)); [rod((q*.215,.13,.205),(q*.245,.13,.205),.019,k) for q in(-1,1)]; boxes([((0,.165,.180),(.42,.030,.030)),((0,.112,.232),(.38,.004,.006))],s,.004); tube([(-.215,.10,.21),(-.25,.05,.215),(-.262,-.01,.212)],(.004,.004,.005),s,10,6); lathe([(.012,0),(.040,0),(.040,.012),(.012,.012)],k,36,(-.085,.085,.178)); lathe([(.012,0),(.040,0),(.040,.012),(.012,.012)],k,36,(.085,.085,.178))
        boxes([((0+.0036*(i-14),.075+abs(i-14)*.0010,.165),(.0016,.050,.006),(.55,0,(i-14)*-.045)) for i in range(29)],s,0)
        if sheet_: pm=paperm(); o=sheet(lambda u,v:V(((u-.5)*.21,.13+.022*math.cos(2.4-v*2.4)*(1 if v<.45 else 1)+(.10*max(0,v-.45)**1.3),.205+.024*math.sin(2.4-v*2.4)*(v<.45)+max(0,v-.45)*.34+.020*(v>=.45))),10,40,pm,name='tpaper'); o.modifiers.new('s','SOLIDIFY').thickness=.0004
    return e
def drawer(l,w,d,h,out,m,pull=True,rz=0):
    "drawer whose closed front is at l (centre), slid out towards -y by `out`"
    with G(l,(0,0,rz)) as e:
        t=.014; boxes([((0,-out,0),(w,.022,h)),((0,-out+d/2,-h/2+.012),(w-.03,d,.008))]+[((s*(w/2-.02),-out+d/2,-.004),(t,d,h-.024)) for s in(-1,1)]+[((0,-out+d,-.004),(w-.03,t,h-.024))],m,.003)
        if pull: b=brassm(); lathe([(0,0),(.012,0),(.012,.003),(0,.004)],b,24,Matrix.Translation((-.045,-out-.011,.006))@Matrix.Rotation(HALF,4,'X')); lathe([(0,0),(.012,0),(.012,.003),(0,.004)],b,24,Matrix.Translation((.045,-out-.011,.006))@Matrix.Rotation(HALF,4,'X')); tube([(-.045,-out-.012,.006),(-.043,-out-.030,-.004),(0,-out-.036,-.014),(.043,-out-.030,-.004),(.045,-out-.012,.006)],(.0035,.0042,.005,.0042,.0035),b,12,8)
    return e
def folder(w=.24,h=.33,t=.02,m=None,seed=0):
    r=random.Random(seed); m=m or cardm('manila',(.33,.245,.135)); p=paperm(); return [boxes([((0,0,.0012),(w,h,.0016)),((0,0,t),(w,h,.0016),(0,r.uniform(-.02,.02),0))],m,.0006),boxes([((r.uniform(-.004,.004),r.uniform(-.005,.005),.0025+(t-.004)*(k+.5)/7),(w-.012,h-.014,(t-.004)/9),(0,0,r.uniform(-.02,.02))) for k in range(7)],p,0)]
def string4(w,h,t,m,r=.0011): return [tube([(-w/2-.001,0,t/2),(-w/2+.004,0,t+.001),(0,.002,t+.0015),(w/2-.004,0,t+.001),(w/2+.001,0,t/2),(w/2-.004,0,-.0002)],(r,)*6,m,8,6),tube([(0,-h/2-.001,t/2),(0,-h/2+.004,t+.001),(.002,0,t+.003),(0,h/2-.004,t+.001),(0,h/2+.001,t/2),(0,h/2-.004,-.0002)],(r,)*6,m,8,6),tube([(0,0,t+.003),(-.020,.012,t+.006),(-.030,-.004,t+.004),(-.006,-.004,t+.005),(.010,.004,t+.005),(.030,.016,t+.006),(.034,-.004,t+.004),(.006,-.003,t+.005),(-.012,-.030,t+.002)],(r,)*9,m,8,8)]
def shell(x0,x1,y0,y1,z1,wm,fm,cm=None,open_=(),t=.12):
    "plain room box from slabs. open_ = names of sides to leave out: x0 x1 y0 y1 top"
    W=[]
    if 'x0' not in open_: W.append(((x0-t/2,(y0+y1)/2,z1/2),(t,y1-y0+2*t,z1)))
    if 'x1' not in open_: W.append(((x1+t/2,(y0+y1)/2,z1/2),(t,y1-y0+2*t,z1)))
    if 'y0' not in open_: W.append((((x0+x1)/2,y0-t/2,z1/2),(x1-x0,t,z1)))
    if 'y1' not in open_: W.append((((x0+x1)/2,y1+t/2,z1/2),(x1-x0,t,z1)))
    if W: boxes(W,wm,0,'walls')
    if fm: box(((x0+x1)/2,(y0+y1)/2,-.05),(x1-x0+.2,y1-y0+.2,.1),fm,0)
    if 'top' not in open_: box(((x0+x1)/2,(y0+y1)/2,z1+.05),(x1-x0+.2,y1-y0+.2,.1),cm or aged('ceil',(.27,.26,.22),(.11,.09,.065),(.7,.9),0,.8,chip=(.10,.085,.065)),0)
def holewall(x0,x1,z1,ox,oz,m,y=0,t=.22):
    "wall in xz at y with one opening ox=(a,b), oz=(c,d)"
    return boxes([(((x0+ox[0])/2,y,z1/2),(ox[0]-x0,t,z1)),(((x1+ox[1])/2,y,z1/2),(x1-ox[1],t,z1)),(((ox[0]+ox[1])/2,y,oz[0]/2),(ox[1]-ox[0],t,oz[0])),(((ox[0]+ox[1])/2,y,(z1+oz[1])/2),(ox[1]-ox[0],t,z1-oz[1]))],m,0,'holewall')
def sash(cx,z0,w,h,m,y=0,nx=2,nz_=4,gl=True,bar=.022):
    "window frame and glazing bars in the xz plane"
    boxes([((cx+s*(w/2-.025),y,z0+h/2),(.05,.07,h)) for s in(-1,1)]+[((cx,y,z0+q),(w,.07,.055)) for q in(.0275,h-.0275)]+[((cx,y,z0+h/2),(w,.06,.045))]+[((cx-w/2+w*i/nx,y,z0+h/2),(bar,.035,h)) for i in range(1,nx)]+[((cx,y,z0+h*j/nz_),(w,.035,bar)) for j in range(1,nz_)],m,.004,'sash')
    if gl: box((cx,y,z0+h/2),(w-.02,.003,h-.02),glass('wpane',(.90,.94,.93),.0,1.02,.9),0)
def paintw(name='paintw',c=(.36,.345,.30)): return aged(name,c,tuple(x*.42 for x in c),(.30,.65),0,1.6,streak=.5,chip=(.11,.075,.045))
# ============ 1. the dock (shot 1) ============
def hy(x,z): return 4.3+.0035*max(0,x-5)**2*(1.25-z/20)+.05*math.sin(x*.21)
def dock(case='one',light=True):
    """wet quay (z 0, y -13..3) under a black ship's side that rises 19 m. child stands at (0,-.55), back to a camera at y -5. gangway climbs from (-4.4,1.6) to a door in the hull at z 5.2.
    case: 'one' = one small suitcase, 'row' = seven waiting at the gangway"""
    hm=metalm('hull',(.020,.021,.023),.36,.36,0,0,.55); zs=[]; [zs.extend((k*1.55-2.6,k*1.55-2.6+1.549)) for k in range(14)]
    vs=[];fs=[]; xs=np.linspace(-30,34,160); nx=len(xs)
    for j,z in enumerate(zs): vs+=[(x,hy(x,z)+(.035 if j%2 else 0)+.012*nz.noise(V((x*.5,z*.5,0))),z) for x in xs]
    for j in range(len(zs)-1): fs+=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for i in range(nx-1)]
    me=bpy.data.meshes.new('hull'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('hull',me); S.collection.objects.link(o); me.materials.append(hm); me.shade_smooth(); me.set_sharp_from_angle(angle=.5)
    P=[]; T,F=domeT(8)
    for k in range(14):
        for dz in(.05,.13): z=k*1.55-2.6+dz; P+=[(x,hy(x,z)-.002+.035*(dz/1.55),z) for x in np.arange(-13,15,.115 if k<7 else .23)]
        for x0 in np.arange(-13+(k%2)*2.1,15,4.2): P+=[(x0+q,hy(x0,k*1.55-2.6+z)+.0,k*1.55-2.6+z) for q in(-.05,.05) for z in np.arange(.2,1.5,.115)]
    scat('rivets',T,F,P,hm,.021,np.tile((HALF,0,0),(len(P),1)),True)
    for k in range(13): boxes([((x0,hy(x0,k*1.55-1.8)-.004,k*1.55-1.83),(.012,.03,1.52)) for x0 in np.arange(-13+(k%2)*2.1,15,4.2)],mt('seamk',(.004,.004,.004),.9),0)
    br=metalm('portring',(.055,.05,.04),.5,.5,.6,0,2); lit=glow('portlit',(1,.70,.36),5); dk=mt('portdk',(.008,.010,.013),.05); r=random.Random(5)
    ring=proto(lathe([(.17,0),(.19,-.05),(.25,-.05),(.27,0)],br,28,(0,0,-90))); 
    for z in(7.6,10.9,14.1):
        for i in range(-6,8): x=i*1.75+(.6 if z==10.9 else 0); y=hy(x,z)-.03; pinst(ring,(x,y,z),(-HALF,0,0)); lathe([(0,0),(.18,0)],lit if r.random()<.22 else dk,24,Matrix.Translation((x,y-.004,z))@Matrix.Rotation(HALF,4,'X'))
    for x,z in((3.6,12.7),(-3.1,9.4),(1.2,16)): box((x,hy(x,z)-.05,z),(.5,.14,.10),hm,.02); sheet(lambda u,v,x=x,z=z:V((x+(u-.5)*(.34+.25*v+.05*math.sin(v*40)),hy(x,z)-.012,z-.05-v*4.2)),4,30,streakm(),name='streak')
    zt=19.05; boxes([((x,hy(x,zt)-.02,zt+.03),(.62,.20,.16)) for x in np.arange(-13,15,.6)],hm,.01); w=metalm('whitep',(.36,.36,.34),.42,.4,0,0,1.2); [rod((x,hy(x,zt)+.15,zt),(x,hy(x,zt)+.15,zt+1.1),.022,w) for x in np.arange(-12,14,1.5)]; [cable([(x,hy(x,zt)+.15,zt+h) for x in np.arange(-13,14.1,3)],w,.014) for h in(.4,.75,1.1)]
    # a lifeboat under its davits, high up
    with G((5.2,hy(5,19)+.1,20.6),(0,0,.02)): sheet(lambda u,v:V(((v-.5)*6.4,math.cos(u*PI)*1.0*(1-abs(2*v-1)**2.6),-math.sin(u*PI)*.95*(1-abs(2*v-1)**3))),20,40,w,name='boat'); [tube([(s*2.4,1.4,-1.6),(s*2.4,1.2,1.0),(s*2.4,.3,1.7),(s*2.4,-.1,1.3)],(.07,.07,.06,.05),w,12,8) for s in(-1,1)]
    # quay
    g=wetm('setts',(.115,.110,.100),.515,1.,.17,.36); box((0,-5.6,-.25),(60,15.6,.5),g,0); st=rockm('cope',(.24,.22,.19),2.2); [box((x*1.42+.71,2.72,-.22),(1.405,.86,.52),st,.025) for x in range(-14,14)]; rl=metalm('railm',(.10,.095,.09),.5,.28,.85,0,1.2); boxes([((0,y+q,-.002),(60,.030,.018)) for y in(-1.75,-3.2) for q in(-.045,.045)]+[((0,y,-.004),(60,.06,.012)) for y in(-1.75,-3.2)],rl,.002)
    box((0,3.5,-2.4),(60,1.4,.1),seam('dockw',6,.06),0)
    bl=metalm('boll',(.035,.034,.032),.55,.45,.3,0,1.4); rp=ropem()
    for x in(2.75,-7.5): lathe([(.30,0),(.30,.05),(.17,.10),(.150,.16),(.145,.42),(.20,.50),(.235,.56),(.22,.63),(.12,.67),(0,.68)],bl,48,(x,1.75,0)); [tube([(x+.19*math.cos(a+k*.8),1.75+.19*math.sin(a+k*.8),.17+.052*k+.052*(a/6.283)) for a in np.linspace(0,6.283,13)],(.026,)*13,rp,10,4) for k in range(3)]
    tube([(2.9,1.9,.33),(3.6,2.7,.9),(5.2,3.7,4.0),(7.6,hy(7.6,9)-.1,9.4)],(.028,)*4,rp,10,20)
    tube([(3.1+.34*math.cos(a)*(1-a*.012),-.15+.30*math.sin(a)*(1-a*.012),.03+.0025*a) for a in np.linspace(0,25,70)]+[(3.6,.9,.03),(2.95,1.6,.12)],(.026,)*72,rp,10,3)
    # gangway along the hull
    if 1:
        a,b=V((-4.4,1.15,.12)),V((-10.6,3.6,5.2)); D=b-a; n=26; wd=plankm('gwood',(.20,.145,.095),1,.4); [boxes([(tuple(a+D*(k/n)),(.30,1.0,.035),(0,0,math.atan2(D.y,D.x)))],wd,.004) for k in range(n)]; U_=V((-D.y,D.x,0)).normalized()*.52
        for s in(-1,1): tube([a+U_*s+V((0,0,-.08)),(a+b)/2+U_*s+V((0,0,-.08)),b+U_*s+V((0,0,-.08))],(.07,)*3,w,8,3); [rod(a+D*(k/9)+U_*s,a+D*(k/9)+U_*s+V((0,0,1.0)),.018,w) for k in range(10)]; [cable([a+D*(k/9)+U_*s+V((0,0,h-(.05 if k%2 else 0)*0)) for k in range(10)],rp,.012,8,4) for h in(.55,.98)]
        x=-10.9; box((x,hy(x,6)-.02,6.2),(1.5,.10,2.3),glow('shipdoor',(1,.72,.42),1.6),0); 
    # crates and a lamp standard, goods shed far left
    w2=plankm('cratew',(.20,.145,.090),0,.35); crate((4.6,-1.2,0),(1.0,.8,.8),w2,.3); crate((4.75,-1.15,.82),(.8,.7,.6),w2,.1); crate((5.6,-2.3,0),(.9,.8,.7),w2,-.4)
    r=random.Random(3); C=[(.155,.090,.050),(.075,.050,.035),(.105,.085,.060),(.060,.045,.050)]
    if case=='one': suitcase((-.36,-.62,0),.16,C[0],.42,.27)
    else: [suitcase((-4.0+k*.50+r.uniform(-.05,.05),-.35+.16*k+r.uniform(-.06,.06),0),r.uniform(-.3,.35)+.2,C[k%4],r.uniform(.38,.46),r.uniform(.24,.30),.14,True,k,strap=k%3==1) for k in range(7)]
    # litter: wet label scraps, a dropped ticket
    pm=paperm(); [leaf(.06,.10,pm,.006,k,(r.uniform(-1.6,1.8),r.uniform(-3,.6),.004),r.uniform(0,3)) for k in range(6)]
    gulls([(3.0,1.0,9.5,.5,.5),(1.4,.5,12.5,-.6,.45),(-2.2,-.5,11.0,.2,.5)])
    if light:
        world((.060,.085,.125),.55); spot((-9.5,-9,11),(2,4.6,7.5),9000,62,(1,.84,.62),.9,.25); spot((-5.2,-5.2,6.4),(-.3,-.4,0),1500,52,(1,.84,.62),.8,.12); area((6,-3,13),(0,2,2),900,6,COOL); spot((4.5,2.2,2.6),(-.3,-.7,.2),130,50,COOL,.9,.15); rain(1500,(-6,-4,0),(6,3.5,11),.20,.0016,.35); fog(.010,(0,-3,10),(58,15,20)); S.cycles.volume_bounces=0
@once
def streakm_(name):
    M,L,b=base(name,(.13,.055,.022),.9); tr=N_(M,'ShaderNodeBsdfTransparent'); m=N_(M,'ShaderNodeMixShader'); o=M.node_tree.nodes['Material Output']; p=co(M); L.new(rmp(M,noi(M,p,2.2,8,.65,(4,4,.22)),.44,.66,(0,0,0),(.62,.62,.62)),m.inputs[0]); L.new(tr.outputs[0],m.inputs[1]); L.new(b.outputs[0],m.inputs[2]); L.new(m.outputs[0],o.inputs[0]); return M
def streakm(): return streakm_('streakm')
@once
def ropem_(name):
    M,L,b=base(name,(.27,.205,.125),.95); p=co(M); w=N_(M,'ShaderNodeTexWave',Scale=9.,Distortion=1.5); w.bands_direction='DIAGONAL'; L.new(p,w.inputs['Vector']); n=noi(M,p,14,8,.7); L.new(mix(M,w.outputs['Fac'],mix(M,n,(.05,.036,.022),(.14,.10,.06)),mix(M,n,(.16,.12,.07),(.36,.28,.175))),b.inputs['Base Color']); bmp(M,b,[(w.outputs['Fac'],.9,.008),(n,.4,.003)]); return M
def ropem(): return ropem_('rope')
def gulls(L):
    m=mt('gull',(.42,.42,.42),.8)
    for x,y,z,a,s in L:
        with G((x,y,z),(.1,.25,a),s): ball((0,0,0),1,m,(.07,.22,.07)); sheet(lambda u,v:V(((u-.5)*1.25,(v-.5)*(.17-.22*abs(u-.5))+.12*abs(u-.5),.16*math.sin(abs(u-.5)*PI*1.25)-.30*(abs(u-.5))**2)),24,4,m,name='wing')
# ============ 2. the stamp (shot 2) ============
def stampm(name='stampred',c=(.56,.004,.010),wear=.60): 
    return stencilm(name,c,wear)
def stampmark(s,l,rz,size,w,h,m=None):
    "wet red stamp mark on +z: frame + word"
    m=m or stampm()
    with G(l,(0,0,rz)): txt(s,(0,-size*.02,0),size,m,(0,0,0),'sansb','CENTER',.0001); t=size*.085; boxes([((0,q*h/2,0),(w,t,.0002)) for q in(-1,1)]+[((q*w/2,0,0),(t,h+t,.0002)) for q in(-1,1)]+[((0,q*(h/2-t*1.8),0),(w-t*3,t*.35,.0002)) for q in(-1,1)],m,0)
def rstamp(l,rot=(0,0,0),w=.092,h=.034):
    "wooden rubber stamp, rubber face down at l"
    with G(l,rot) as e: wd=aged('stampw',(.17,.085,.040),(.05,.028,.015),(.18,.45),0,5,grain=(60,60,6)); box((0,0,.003),(w,h,.006),aged('rubr',(.36,.006,.012),(.10,.004,.006),(.4,.8),0,20),.001); box((0,0,.014),(w+.006,h+.005,.017),wd,.003); lathe([(0,.022),(.012,.022),(.009,.034),(.0085,.050),(.0135,.066),(.0175,.080),(.0165,.092),(.009,.100),(0,.102)],wd,40)
    return e
def regcard(l,rz=0,seed=0,stamp=True,photo=False):
    "admission card .20 x .13"
    with G(l,(0,0,rz)) as e:
        leaf(.205,.135,cardm('regc',(.52,.46,.33)),.005,seed,th=.0006); k=inkm(); z=.0010; txt('CHILD  RECORD',(-.092,.054,z),.0098,k,font='serifb'); txt('REDRAWN',(.092,.056,z),.0042,k,font='sans',al='RIGHT'); g=mt('ruled',(.16,.17,.19),.9)
        for j,t in enumerate(('Name','Born','Ship','Mother','Father')): y=.036-.0185*j; txt(t,(-.092,y,z),.0066,k,font='serif'); boxes([((.022,y-.005,z-.0003),(.140,.00035,.0002))],g,0); scrawl((-.044,y-.003,z),.045+.02*((j*7+seed)%4),.0078,mt('bluek',(.020,.026,.075),.6),seed*9+j,.00034)
        if stamp: stampmark('ORPHAN',(.012,-.020,z+.0004),.13,.034,.158,.043)
    return e
def stampdesk(light=True,lift=.0):
    "office desk, top at z .76. card under the stamp at (0,0). a hand comes in from +x -y with the stamp (group 'stamp'). returns the stamp"
    m=deskm(); box((0,.10,.735),(1.5,.90,.05),m,.008); box((-.05,.02,.7612),(.72,.50,.003),leather('blot',(.020,.040,.030),(.06,.09,.07),.6,.6),.001); z=.763; cards=pile((-.215,.075,z),.205,.135,34,cardm('regc'),.06,2,.004,.0012); regcard((-.215,.075,z+.041),.06,3,False); regcard((0,0,z),-.035,1); pile((.19,.17,z),.205,.135,16,cardm('regc'),-.12,4,.007,.0012); regcard((.19,.17,z+.019),-.12,5)
    with G((.185,-.055,z),(0,0,.22)): tm=metalm('padtin',(.05,.055,.06),.5,.35,.6,0,6); box((0,0,.005),(.115,.080,.010),tm,.003); box((0,0,.0108),(.100,.066,.003),aged('padred',(.30,.003,.008),(.11,.002,.004),(.25,.75),0,30),.001); box((0,.060,.040),(.115,.008,.080),tm,.003,(-.35,0,0))
    e=rstamp((.055,-.125,z),(0,0,.5)); 
    with G((-.20,-.105,z),(0,0,.35)): rod((0,-.075,.006),(0,.05,.006),.0042,aged('penh',(.03,.02,.02),r=(.2,.4),sc=8)); rod((0,.05,.006),(0,.062,.006),.0046,brassm()); tube([(0,.062,.006),(0,.078,.0045),(0,.092,.001)],(.0034,.0028,.0003),steelm(),10,6)
    lathe([(0,0),(.026,0),(.028,.004),(.028,.034),(.014,.042),(.014,.050),(.017,.052),(.012,.054),(.010,.030),(0,.028)],glass('inkg',(.10,.12,.16),.02),32,(-.30,-.03,z)); r=random.Random(2); [tube([(0,0,0),(.022,0,0),(.026,.004,0),(.022,.008,0),(.004,.008,0),(.001,.005,0),(.004,.002,0),(.018,.002,0)],(.0005,)*8,steelm(),6,4).__setattr__('matrix_world',Matrix.Translation((r.uniform(.08,.27),r.uniform(-.17,-.10),z+.001))@Matrix.Rotation(r.uniform(0,6),4,'Z')) for _ in range(5)]
    [ball((r.uniform(-.05,.13),r.uniform(-.13,-.06),z+.0002),1,stampm('stampred2',(.45,.004,.008),.66),(s,s*.8,.0002)) for s in(.0022,.0014,.003,.001)]
    box((0,1.6,1.4),(5,.1,2.8),wallm('stw',(.30,.275,.20),(.07,.085,.065),1.2),0)
    if light: world((.03,.04,.06),.35); spot((-.42,.42,1.42),(.03,-.02,.76),62,62,WARM,.7,.035); area((.7,-.4,1.5),(0,0,.76),5,.4,COOL); area((0,-.9,1.7),(0,0,.76),4,.6,(1,.9,.78))
    return e
# ============ 3. her window (shots 3 and 19) ============
def kettle(l,rz=0):
    m=aged('kett',(.30,.30,.28),(.09,.075,.055),(.16,.5),.85,5,bump=.2)
    with G(l,(0,0,rz)) as e: lathe([(0,0),(.090,0),(.098,.010),(.100,.040),(.088,.085),(.060,.115),(.045,.122),(.044,.128),(.018,.134),(.008,.140),(.014,.152),(0,.158)],m,56); tube([(.085,0,.050),(.120,0,.070),(.140,0,.105),(.156,0,.120)],(.022,.016,.011,.009),m,16,8); tube([(-.070,0,.112),(-.075,0,.180),(0,0,.215),(.075,0,.180),(.070,0,.112)],(.004,.006,.010,.006,.004),mt('bakel',(.012,.011,.010),.35),12,8)
    return e
def parlour(late=False,wet=True,light=True):
    """a mother's kitchen. window wall y -.11...11, room y .11..3.3, x -1.75..1.75. window x -.55...55, z .92..2.12. street side is y<0 (camera there for shots 3 and 19).
    stand her at (.10,.55) facing the glass, him at (-.42,.75). late=True: grey daylight, clock stopped, one chair empty with a cardigan, a card, kettle"""
    wp=aged('wpaper',(.28,.245,.165),(.13,.10,.06),(.75,.95),0,.9,streak=.6,chip=(.20,.18,.145)); bk=brickw('brickh',(.20,.105,.072),(.085,.050,.040),0,.8 if wet else .2)
    holewall(-3.2,3.2,3.6,(-.58,.58),(.90,2.16),bk,-.06,.11); holewall(-1.8,1.8,2.6,(-.58,.58),(.90,2.16),wp,.055,.11); shell(-1.75,1.75,.11,3.3,2.55,wp,None,open_=('y0',)); fl=aged('lino',(.075,.060,.042),(.025,.020,.015),(.18,.5),0,1.2); box((0,1.7,-.02),(3.6,3.4,.04),fl,0)
    pw=paintw(); sash(0,.915,1.14,1.23,pw,-.02,2,2); st=rockm('sill',(.27,.25,.215),3.); box((0,-.17,.875),(1.40,.24,.075),st,.012); box((0,-.10,2.28),(1.50,.13,.24),st,.012); box((0,.17,.905),(1.24,.24,.028),pw,.006)
    # street side: gutter pipe, step, wall lamp, pavement
    dp=metalm('dpipe',(.035,.045,.040),.5,.4,0,0,2); rod((.98,-.17,0),(.98,-.17,3.6),.042,dp); [rod((.98,-.17,z),(.98,-.17,z+.07),.052,dp) for z in(.4,1.75,3.0)]; box((0,-1.6,-.06),(7,3.1,.1),wetm('pave',(.12,.115,.105),.50,1.1,.42),0)
    # curtains and net
    for s in(-1,1):
        d=drape(.40,1.42,wool('curt',(.075,.060,.040),False) if 'curt' not in bpy.data.materials else bpy.data.materials['curt'],5,.026,.45,'curtain',3+s); d.location=(s*.60,.20,.84); d.scale=(-s,1,1)
    rod((-.86,.21,2.28),(.86,.21,2.28),.011,brassm()); nt=drape(1.06,.50,netm('net'),11,.012,0,'net',2); nt.location=(0,.085,1.66); rod((-.55,.085,2.165),(.55,.085,2.165),.004,brassm())
    mitten((-.215,.165,.919),(0,0,-.75)); 
    # table with two cups under the window's inner side
    tw=aged('tabw',(.125,.070,.038),(.035,.020,.012),(.2,.5),0,1.2,grain=(3,38,38)); box((.12,1.08,.735),(1.05,.72,.030),tw,.006); boxes([((.12+sx*.46,1.08+sy*.30,.36),(.055,.055,.72)) for sx in(-1,1) for sy in(-1,1)]+[((.12,1.08+sy*.30,.675),(.90,.022,.09)) for sy in(-1,1)],tw,.004)
    lace=netm('lace',(.55,.52,.44),.88); sheet(lambda u,v:V((.12+(u-.5)*.62,1.08+(v-.5)*.50,.7525+.002*nz.noise(V((u*9,v*9,2)))-.0*(u))),40,30,lace,name='lace').modifiers.new('s','SOLIDIFY').thickness=.0008
    cupsau((-.06,1.0,.754),.5,.75); cupsau((.34,1.12,.754),2.4,0 if late else .75); chair((-.52,1.18,0),-HALF+.15); chair((.80,1.30,0),HALF-.35)
    tn=aged('btin',(.13,.12,.085),(.05,.035,.02),(.2,.5),.4,6,chip=(.10,.06,.035)); lathe([(0,0),(.075,0),(.076,.002),(.076,.085),(.079,.086),(.079,.108),(.074,.112),(0,.113)],tn,56,(.28,.90,.753))
    # back wall: range with kettle, shelf, clock, small coat hook
    en=aged('rangee',(.40,.385,.33),(.12,.09,.055),(.12,.4),0,1.6,chip=(.018,.016,.015)); bl=metalm('rblk',(.02,.02,.02),.35,.5,.2,0,4); box((-1.05,2.98,.44),(.62,.56,.82),en,.02); box((-1.05,2.98,.865),(.64,.58,.03),bl,.006); boxes([((-1.05,2.69,.42),(.46,.02,.50))],en,.012); rod((-1.25,2.655,.62),(-.85,2.655,.62),.009,steelm()); [lathe([(0,0),(.022,0),(.018,.024),(0,.025)],bl,20,Matrix.Translation((-1.27+.11*k,2.70,.765))@Matrix.Rotation(HALF,4,'X')) for k in range(5)]; kettle((-1.02,2.93,.905),-.5)
    wclock((.12,3.29,1.93),0,.135,(4,10) if late else (8,52)); box((-1.05,3.22,1.50),(.95,.16,.022),tw,.004); [lathe([(0,0),(.045,0),(.046,.10+.02*(k%2)),(.038,.115+.02*(k%2)),(0,.12+.02*(k%2))],aged('can%d'%k,((.12,.14,.12),(.20,.17,.10),(.10,.09,.075))[k%3],r=(.2,.5),sc=6),32,(-1.40+.14*k,3.21,1.512)) for k in range(5)]
    hk=brassm(); 
    with G((.98,3.285,1.42)): box((0,0,0),(.52,.02,.07),tw,.004); [tube([(x,-.012,.01),(x,-.045,.0),(x,-.055,.025),(x,-.050,.045)],(.005,)*4,hk,10,6) for x in(-.18,0,.18)]
    coath((.80,3.265,1.45),.82,wool('hercoat',(.040,.042,.050),False),0,.42,2); 
    # the child's coat hook, low, empty
    with G((1.735,1.55,.98),(0,0,-HALF)): box((0,0,0),(.16,.018,.06),tw,.004); tube([(0,-.012,.01),(0,-.045,.0),(0,-.055,.025),(0,-.050,.045)],(.005,)*4,hk,10,6)
    if late:
        cd=wool('cardi',(.085,.075,.062),False); sheet(lambda u,v:V((.80+.13+(.10+.015*math.sin(v*9))*math.cos(u*PI)*(1),1.30-.02+(v-.5)*.44*(1+.0*u),.945-.40*(1-math.sin(u*PI))**1.0*(.9+.12*math.sin(v*7))+.008*nz.noise(V((u*7,v*9,1)))) ),40,50,cd,name='cardigan').modifiers.new('s','SOLIDIFY').thickness=.006
        with G((.10,1.22,.7535),(0,0,-.2)): cm=cardm('condol',(.56,.54,.48)); [box((0,.004+s*.018,.072),(.11,.0009,.145),cm,0,(s*-.20,0,0)) for s in(-1,1)]; scrawl2=G((0,-.0315,.082),(HALF+.20,0,0)); scrawl2.__enter__(); [scrawl((-.034,.022-.020*k,0),.066-.012*k,.009,inkm(),k+3,.0004) for k in range(3)]; scrawl2.__exit__(None)
        for o in[q for q in bpy.data.objects if q.name.startswith('net')]: pass
    if light and not late:
        bulb((.12,1.15,1.92),2.55,30,True,.17); world((.030,.045,.075),.5); area((.1,1.6,2.3),(0,1.2,.7),12,.6,WARM); spot((-3.0,-4.4,4.2),(0,-.1,1.2),420,50,COOL,.9,.25); spot((1.6,-1.0,2.7),(.3,-.1,1.3),36,70,(1,.72,.42),.9,.12)
    elif light:
        world((.30,.36,.42),.55); area((0,-1.6,3.2),(0,.6,.9),170,1.6,(.78,.88,1)); area((-.9,.6,2.2),(.2,1.3,.7),7,.5,(.85,.92,1)); area((1.0,2.6,2.3),(-.6,2.9,1.2),16,.5,(1,.90,.78))
    if wet: rain(900,(-1.4,-1.9,0),(1.4,-.25,3.2),.15,.0011,.30); drops(260,1.05,1.12,(.0010,.0042),0).location=(0,-.0235,1.53); 
# ============ 4 and 5. the ship's rail and the empty dock ============
def deck(light=True,flag=True,rainy=False):
    """promenade deck: teak at z 0, y -4..0, rail along x at y 0, sea far below, an empty quay beyond at y 16. children stand at y -.45 behind the rail, x -1.6..1.6 (keep x 0 free for the flag)"""
    wd=plankm('teak',(.23,.165,.105),0,.45,1); boxes([((r_*3.0-9+((k%2)*1.4),-.06-k*.105,-.02),(2.99,.098,.04)) for k in range(38) for r_ in range(7)],wd,.002); boxes([((0,-.112-k*.105,-.008),(20,.007,.006)) for k in range(38)],mt('pitch',(.01,.009,.008),.6),0)
    w=metalm('whited',(.50,.50,.47),.34,.38,0,0,2.4); tr=plankm('railw',(.21,.115,.060),0,.12); box((0,.04,.04),(20,.10,.13),w,.01)
    for x in np.arange(-9,9.1,1.5): tube([(x,.04,0),(x,.04,.6),(x,.03,1.02)],(.021,)*3,w,14,3); [ball((x,.04,z),.031,w) for z in(.36,.68)]; lathe([(0,0),(.05,0),(.05,.014),(.022,.02)],w,24,(x,.04,.10))
    [rod((-9,.04,z),(9,.04,z),.0115,w) for z in(.36,.68)]; o=box((0,.03,1.045),(20,.115,.048),tr,.018); o.modifiers['b'].segments=4
    rp=ropem(); P=[(-.72+.0*k,.04+.045*math.cos(k*.9),1.045+.045*math.sin(k*.9)) for k in range(1)]; [tube([(.71+.017*j+.004*math.cos(a),.03+.072*math.cos(a)*1.0,1.045+.040*math.sin(a)*1.0) for a in np.linspace(0,6.283,17)],(.0095,)*17,rp,8,3) for j in range(5)]; tube([(.72,.10,1.03),(.70,.13,.80),(.74,.12,.52),(.71,.10,.30)],(.0095,)*4,rp,8,8)
    # paper streamers and one red flag
    g=np.random.default_rng(3)
    for k in range(9):
        x=g.uniform(-2.6,2.6); m=aged('stream%d'%(k%3),((.48,.45,.36),(.20,.30,.38),(.46,.40,.20))[k%3],r=(.8,.95)); l=g.uniform(.5,1.5); q=g.uniform(0,6); 
        def f(u,v,x=x,l=l,q=q): return V((x+.10*math.sin(v*4+q)*v+.02*math.sin(v*22+q),.10+.06*v+.05*math.sin(v*7+q)*v+.008*math.cos(u*PI),1.055-v*l+(u-.5)*.018*math.cos(v*20+q)))
        sheet(lambda u,v,f=f:f(u,v)+V(((u-.5)*.014,0,0)),3,70,m,name='streamer')
    for a,b,c in((-3.2,-.2,.10),(-.2,3.2,-.05)):
        P=[(a+(b-a)*t,-.02,2.42-.26*4*t*(1-t)) for t in np.linspace(0,1,13)]; cable(P,rp,.004,6,4); 
        for i in range(12): x,y,z=P[i]; m=aged('bunt%d'%(i%3),((.42,.40,.33),(.12,.18,.26),(.40,.34,.16))[i%3],r=(.8,.95)); sheet(lambda u,v,x=x,y=y,z=z,i=i:V((x+.04+(u-.5)*.19*(1-v),y+.03*math.sin(v*3+i+u*2),z-.02-v*.24)),6,8,m,name='bunt')
    [rod((x,.04,1.0),(x,-.02,2.46),.018,w) for x in(-3.2,-.2+0,3.2)] if 0 else [rod((x,.04,1.0),(x,.0,2.46),.018,w) for x in(-3.2,3.2)]
    if flag:
        with G((.10,.035,1.066),(-.18,.16,.1)): rod((0,0,0),(0,0,.32),.0026,plankm('stick',(.30,.22,.13),2,.1)); fm=aged('flagp',(.60,.006,.012),(.34,.004,.008),(.7,.9),0,8); sheet(lambda u,v:V((.004+u*.17,.016*math.sin(u*7+v*1.5)*u,.195+v*.115-.022*u*u)),30,14,fm,name='flag')
    with G((-1.05,-.015,.62),(0,0,0)): lb=aged('lring',(.46,.44,.38),(.20,.15,.09),(.5,.8),0,4,chip=(.24,.19,.12)); 
    n=48; vs=[]
    tube([(-1.05+.27*math.cos(a),-.045,.62+.27*math.sin(a)) for a in np.linspace(0,6.283,29)],(.052,)*29,lb,16,3); [tube([(-1.05+.27*math.cos(b)+.056*math.cos(c)*math.cos(b),-.045+.056*math.sin(c),.62+.27*math.sin(b)+.056*math.cos(c)*math.sin(b)) for c in np.linspace(0,6.283,13)],(.007,)*13,rp,8,3) for b0 in(.785,2.356,3.927,5.498) for b in(b0-.06,b0,b0+.06)]
    # small shoes left by the scupper, puddles
    # below: harbour water, empty quay, sheds, far town
    box((0,60,-13.2),(400,130,.2),seam('hw',5,.09),0); q=wetm('quay2',(.17,.165,.155),.50,.32,1.1,.5); box((0,28,-11.6),(160,22,1.2),q,0); box((0,17.1,-11.3),(160,.7,.9),rockm('cope2',(.26,.245,.21),1.2),.05); bl=metalm('boll2',(.03,.03,.03),.5,.5,.2,0,1); [lathe([(.35,0),(.2,.1),(.2,.5),(.32,.65),(0,.75)],bl,20,(x,18.0,-11)) for x in range(-24,25,6)]; rl=mt('railq',(.09,.085,.08),.35,.8); boxes([((0,y,-10.985),(160,.09,.04)) for y in(20.2,21.65)],rl,0)
    sh=brickw('shedb',(.17,.090,.065),(.08,.05,.04),0); tn=metalm('sroof',(.15,.155,.155),.5,.6,0,0,.5); dk=mt('sdark',(.015,.016,.018),.8)
    for k in range(4): x=-33+k*22; box((x,41,-7.4),(21,14,7.2),sh,0); [sheet(lambda u,v,x=x,s=s:V((x-10.8+21.6*u,41+s*7.4*(1-v),-3.8+3.0*v)),2,2,tn,name='roof') for s in(-1,1)]; boxes([((x+d,33.95,-9.0),(4.0,.12,4.0)) for d in(-6,0,6)],dk,0); boxes([((x+d,33.9,-5.4),(2.4,.1,1.0)) for d in(-6,0,6)],dk,0)
    [lamppost2((x,24,-11)) for x in(-18,-4,10,24)]; crane((16,25,-11)); w2=plankm('cratew',(.20,.145,.090),0,.35); crate((-6.5,23,-11),(1.4,1.2,1.1),w2,.4); crate((-5,23.6,-11),(1.2,1.1,1.0),w2,.1)
    g=np.random.default_rng(4); H_=[((x,140+g.uniform(-9,30),-11+h/2),(g.uniform(6,13),8,h)) for x in np.arange(-120,120,7) for h in[g.uniform(7,17)]]; boxes(H_,mt('town',(.115,.125,.135),.95),0); [rod((x,150,-8),(x,150,g.uniform(16,30)),1.1,mt('town',(.115,.125,.135),.95),.8) for x in(-52,-18,31,66)]
    if light: 
        w=sky((.46,.47,.47),(.20,.24,.29),(.50,.50,.49),1.0,0,2.0); sun((.55,.62,-.38),2.1,(1,.90,.76),3); fog(.0035,(0,75,2),(300,140,34),(.9,.95,1)); area((0,-2.8,2.9),(0,0,1.0),40,1.6,(.9,.95,1)); box((0,-2.6,3.0),(20,5.2,.1),w_ceil(),0)
def w_ceil(): return metalm('deckhead',(.30,.30,.28),.4,.5,0,0,1.2)
def lamppost2(l): m=mt('lpk',(.03,.032,.032),.5,.5); rod(l,(l[0],l[1],l[2]+6),.09,m,.05); rod((l[0],l[1],l[2]+6),(l[0]+.9,l[1],l[2]+6.3),.04,m); ball((l[0]+.9,l[1],l[2]+6.2),.2,m,(1,1,.5))
def crane(l):
    m=mt('cranek',(.045,.048,.05),.6,.3); x,y,z=l; a=V((x,y,z)); [rod(a+V((sx*2,sy*2,0)),a+V((sx*.9,sy*.9,8)),.16,m) for sx in(-1,1) for sy in(-1,1)]; box(a+V((0,0,9)),(3,3,2.4),m,.05); b=a+V((0,0,10)); t=a+V((-9,-4,21))
    for s in(-1,1): rod(b+V((0,s*.6,0)),t+V((0,s*.15,0)),.10,m)
    for k in range(12): p,q=b.lerp(t,k/12),b.lerp(t,(k+1)/12); s=1 if k%2 else -1; f=1-k/12; rod(p+V((0,s*.6*f,0)),q+V((0,-s*.6*f,0)),.045,m)
    rod(t,t+V((0,0,-9)),.03,m); rod(b+V((1,0,2.2)),t,.03,m); box(t+V((0,0,-9)),(.3,.3,.6),m,.03)
# ============ 6 and 7. the children's home: front door and hall of coats ============
def pdoor(w,h,m,seed=0,knob=True):
    "four-panel door leaf in local xz, hinge at x 0, front -y"
    boxes([((w/2,0,h/2),(w,.045,h))],m,.004); I=[]
    for z,hh in((h*.24,h*.30),(h*.70,h*.46)):
        for x in(w*.28,w*.72): fw=w*.32; I+=[((x,-.026,z+s*hh/2),(fw+.03,.016,.030)) for s in(-1,1)]+[((x+s*fw/2,-.026,z),(.030,.016,hh)) for s in(-1,1)]+[((x,-.026,z),(fw-.09,.014,hh-.09))]
    boxes(I,m,.006)
    if knob: b=brassm(); lathe([(0,.062),(.022,.060),(.032,.046),(.028,.030),(.012,.022),(.011,.006),(.030,.004),(.031,0)],b,32,Matrix.Translation((w-.075,-.023,h*.47))@Matrix.Rotation(HALF,4,'X')); box((w-.075,-.0245,h*.42),(.04,.004,.10),b,.002); ball((w-.075,-.028,h*.412),1,mt('hole',(0,0,0),1),(.005,.002,.011))
def bellpull(l):
    "brass pull with a chain running up to a bell on a bracket. grip at l"
    b=brassm(); x,y,z=l; lathe([(0,0),(.055,0),(.058,.006),(.040,.014),(.018,.016),(.016,.022)],b,40,Matrix.Translation((x,y+.05,z+.12))@Matrix.Rotation(HALF,4,'X')); rod((x,y+.03,z+.12),(x,y,z+.115),.006,b); rod((x,y,z+.12),(x,y,z+.03),.004,b); lathe([(0,-.045),(.012,-.043),(.020,-.030),(.017,-.012),(.010,.0),(.012,.012),(.006,.030),(0,.031)],b,32,(x,y,z))
    bk=metalm('bbr',(.03,.03,.028),.5,.5,.4,0,4); tube([(x,y+.05,z+1.08),(x,y-.02,z+1.13),(x,y-.13,z+1.12),(x,y-.17,z+1.05)],(.009,)*4,bk,10,8); lathe([(0,.085),(.014,.083),(.030,.070),(.040,.040),(.052,.010),(.066,0),(.062,-.001),(.046,.012),(.034,.045)],b,48,(x,y-.17,z+.955)); ball((x,y-.17,z+.952),.012,bk)
    for k in range(34): t=k/33; p=V((x,y,z+.12)).lerp(V((x,y-.14,z+1.02)),t); tor(p,(.0075,.0045),.0014,b,(HALF,0,HALF*(k%2)))
def tor(l,R,r,m,rot): 
    bpy.ops.mesh.primitive_torus_add(major_radius=R[0],minor_radius=r,major_segments=14,minor_segments=6,location=l,rotation=rot); o=bpy.context.object; o.scale=(1,1.35,1); o.data.materials.append(m); o.data.shade_smooth(); return o
HOOKS=[]
def homedoor(ajar=0.,light=True,wet=True):
    """front of a children's home. steps rise from y -2.1 to the threshold (y -.9..0, z .54). door leaf x -.52...52, hinge on -x, opens inwards by `ajar` rad. hall behind: y .2..6.4, x -1.3..1.3, coats along the +x wall, the bare hook is HOOKS[-1].
    mother and boy: (-.05,-.55,.54). bell pull at (.93,-.16,1.72)"""
    bk=brickw('brickv',(.165,.070,.050),(.070,.036,.030),0,.7 if wet else 0); z0=.54; holewall(-4,4,6.5,(-.78,.78),(z0,3.32),bk,.11,.22); st=rockm('step',(.27,.255,.22),2.4); 
    for k in range(3): box((0,-1.12-.32*(2-k)/2*1.0+(-.0),z0-.18*(3-k)+.09),(2.5-.0*k+.34*(2-k),1.8+.64*(2-k)*.5+.0,.18),st,.014)
    box((0,-4.2,-.06),(12,6,.1),wetm('path10',(.12,.115,.105),.50,1.,.40),0); box((0,.10,z0-.02),(1.56,.5,.05),st,.01)
    T=paintw('porchw',(.40,.385,.33)); boxes([((s*.70,-.03,z0+1.39),(.16,.20,2.78)) for s in(-1,1)]+[((0,-.03,3.27),(1.56,.20,.12)),((0,-.03,2.76),(1.26,.18,.09)),((0,-.20,3.46),(2.0,.46,.13)),((0,-.17,3.36),(1.86,.36,.08))]+[((s*.82,-.12,3.18),(.12,.22,.36)) for s in(-1,1)],T,.012); boxes([((x,-.03,3.0),(.022,.05,.42)) for x in(-.2,.2)],T,.003); box((0,-.02,3.0),(1.22,.006,.42),glass('fan',(.80,.78,.62),.12),0)
    dm=aged('hdoor',(.022,.042,.034),(.010,.018,.014),(.10,.34),0,1.3,streak=.4,chip=(.13,.10,.065))
    with G((-.62,.03,z0+.02),(0,0,ajar)): pdoor(1.24,2.18,dm); b=brassm(); box((.62,-.026,1.02),(.27,.008,.055),b,.004); box((.62,-.029,1.02),(.21,.006,.026),mt('hole',(0,0,0),1),.001); lathe([(.030,0),(.040,.006),(.050,0),(.040,-.006),(.030,0)],b,40,Matrix.Translation((.62,-.055,1.42))@Matrix.Rotation(HALF-.25,4,'X')); lathe([(0,0),(.026,0),(.022,.018),(0,.022)],b,32,Matrix.Translation((.62,-.024,1.47))@Matrix.Rotation(HALF,4,'X')); boxes([((.62,-.028,.12),(1.16,.006,.20))],b,.002)
    bellpull((1.02,-.12,1.62)); lathe([(0,0),(.115,0),(.13,.012)],b,40,Matrix.Translation((0,0,-9)))
    # railings and a boot scraper, ivy up one side
    ir=metalm('irn',(.018,.019,.019),.4,.38,.3,0,3)
    for s in(-1,1):
        for k in range(7): y=-.35-k*.30; zb=z0 if y>-1.05 else z0-.18*min(3,int((-y-1.05)/.32)+1); x=s*1.30; rod((x,y,zb),(x,y,zb+.92),.009,ir); lathe([(0,.075),(.004,.05),(.015,.02),(.010,.004),(.010,0)],ir,14,(x,y,zb+.92))
        tube([(s*1.30,-.10,z0+.80),(s*1.30,-1.05,z0+.80),(s*1.30,-1.75,z0+.42),(s*1.30,-2.25,.55)],(.013,)*4,ir,10,6)
    lf=aged('ivy',(.035,.060,.022),(.012,.022,.010),(.25,.55),0,20); g=np.random.default_rng(6); n=1500; q=g.random(n); x=-1.05-1.9*g.random(n)**1.4; z=q*5.6; ok=nz_mask(x,z,g); T_=np.array([(0,0,0),(.5,.12,.35),(.32,.06,.9),(0,.16,1.15),(-.32,.06,.9),(-.5,.12,.35)]); scat('ivy',T_,[(0,1,2,3),(0,3,4,5)],np.stack([x,np.full(n,-.03)-g.random(n)*.08,z],-1)[ok],lf,g.uniform(.04,.095,n)[ok],np.stack([g.uniform(-2.9,-2.1,n),g.uniform(-.5,.5,n),g.uniform(-.7,.7,n)],-1)[ok])
    # porch lantern, over the door
    box((0,-.50,3.14),(.012,.6,.012),ir,.002); box((0,-.62,2.90),(.17,.17,.02),ir,.004); box((0,-.62,3.12),(.20,.20,.03),ir,.012); [rod((sx*.078,-.62+sy*.078,2.90),(sx*.092,-.62+sy*.092,3.11),.006,ir) for sx in(-1,1) for sy in(-1,1)]; w=ball((0,-.62,3.00),.030,glow('porchb',(1,.72,.42),22)); w.visible_shadow=False
    # left on the step: paper bag, small case, one red coat button
    pb=leather('bagp',(.25,.18,.105),(.36,.27,.17),.9,.5); 
    with G((.62,-1.00,z0),(0,0,.35)): sheet(lambda u,v:V(((abs(math.cos(u*2*PI))**.35)*math.copysign(1,math.cos(u*2*PI))*.095*(1-.10*v)+.009*nz.noise(V((u*9,v*7,1))),(abs(math.sin(u*2*PI))**.35)*math.copysign(1,math.sin(u*2*PI))*.055*(1-.55*max(0,v-.6)*2.2)+.010*nz.noise(V((u*8,v*8,5))),v*.26+.006*nz.noise(V((u*14,v*3,9))))),90,40,pb,True,'bag')
    suitcase((-.72,-.86,z0),-.25,(.155,.090,.050),.42,.27,seed=4,tg=False); redbutton((.16,-1.04,z0+.001),(.0,.0,.4))
    # hall
    wm=wallm('hallw',(.36,.33,.25),(.055,.095,.080),z0+1.22); 
    with G((0,.22,z0)): shell(-1.3,1.3,0,6.4,3.1,wm,None,open_=('y0',)); chk(-1.3,1.3,0,6.4,.305)
    I=[]; wk=deskm(); box((1.275,3.0,z0+1.42),(.03,5.2,.11),wk,.006); ot=[wool('kc%d'%k,c,False) for k,c in enumerate(((.045,.048,.060),(.075,.058,.040),(.040,.055,.045),(.060,.060,.062)))]; HOOKS.clear(); b=brassm(); r=random.Random(3)
    for k in range(11):
        y=.72+k*.42; p=(1.205,y,z0+1.44); tube([(1.26,y,z0+1.42),(1.215,y,z0+1.405),(1.195,y,z0+1.43),(1.20,y,z0+1.455)],(.0055,)*4,b,10,6); lathe([(0,0),(.022,0),(.024,.003),(0,.004)],mt('disc10',(.40,.37,.30),.6),28,Matrix.Translation((1.2598,y,z0+1.505))@Matrix.Rotation(-HALF,4,'Y')); bare=k==4
        txt(str(k+3),(1.2548,y,z0+1.505),.028 if not bare else .034,redink() if bare else inkm(),(HALF,0,-HALF),'serifb','CENTER',.0004); HOOKS.append((p,bare))
        if not bare: coath((1.215,y,z0+1.43),.68+r.uniform(-.06,.08),ot[r.randrange(4)],-HALF+r.uniform(-.08,.08),.31,k); shoes((1.12,y,z0),-HALF,.17+r.uniform(-.01,.02))
    HOOKS.sort(key=lambda q:q[1]); box((1.12,3.0,z0+.40),(.30,5.2,.03),wk,.004) if 0 else None
    ra=metalm('radi',(.22,.22,.19),.4,.45,0,0,3); radiator((-1.18,2.6,z0),HALF,ra)
    [bulb((0,y,z0+2.35),z0+3.05,e,True,.16) for y,e in((1.4,70),(4.9,55))]; box((0,6.55,z0+1.1),(.95,.05,2.15),dm,.004)
    if light:
        world((.045,.06,.09),.5); point((0,-.62,2.86),46,WARM,.05); spot((-3.8,-5.6,4.6),(0,-.3,1.2),900,46,COOL,.9,.3); spot((2.2,-3.2,2.0),(.1,-.4,1.2),70,60,(1,.80,.58),1,.3); area((0,-4,.9),(0,0,1.2),18,1.4,(.6,.74,1)); rain(1000,(-3,-4.5,0),(3,-.9,5),.17,.0012,.32) if wet else None; point((-.9,2.4,z0+2.2),16,WARM,.15)
def nz_mask(x,z,g): return np.array([nz.noise(V((a*1.3,b*1.0,0)))+.25-(abs(a)-1.05)*-.05>g.uniform(-.1,.35) and (abs(a)>1.15 or b>3.6) for a,b in zip(x,z)])
def redbutton(l,rot=(0,0,0),R=.0125):
    with G(l,rot): m=mt('redbtn',(.55,.006,.012),.25); lathe([(0,.0022),(R*.55,.0022),(R*.70,.0040),(R*.95,.0040),(R,.0022),(R*.9,0),(0,0)],m,36); [ball((sx*.0026,sy*.0026,.0022),1,mt('hole',(0,0,0),1),(.0011,.0011,.0006)) for sx in(-1,1) for sy in(-1,1)]; tube([(-.002,-.002,.002),(.012,.006,.001),(.022,-.004,.0008),(.030,.006,.0008)],(.0004,)*4,mt('thr',(.03,.03,.04),.9),6,8)
def chk(x0,x1,y0,y1,s,a=(.20,.185,.145),b=(.030,.034,.032),z=0):
    A=[];B=[]; r=random.Random(9)
    for i in range(int((x1-x0)/s)+1):
        for j in range(int((y1-y0)/s)+1): (A if (i+j)%2 else B).append(((x0+s*(i+.5),y0+s*(j+.5),z-.01+r.uniform(-.0006,.0006)),(s-.0025,s-.0025,.02)))
    boxes(A,aged('chka',a,tuple(x*.4 for x in a),(.10,.42),0,1.2,isl=.15),.0012); boxes(B,aged('chkb',b,(.05,.045,.036),(.08,.40),0,1.2,isl=.2),.0012); box(((x0+x1)/2,(y0+y1)/2,z-.03),(x1-x0+s,y1-y0+s,.03),mt('grouts',(.03,.028,.024),.9),0)
def radiator(l,rz,m,n=11,h=.72):
    "old cast-iron radiator along local x, back to +y"
    with G(l,(0,0,rz)):
        for k in range(n): x=(k-(n-1)/2)*.062; [tube([(x,y,.09),(x,y,h*.5),(x,y,h)],(.021,.019,.021),m,12,4) for y in(-.055,0,.055)]; [box((x,0,z),(.050,.17,.075),m,.022) for z in(.10,h)]
        rod((-n*.031-.09,0,.10),(-n*.031-.09,0,-.0),.013,m); rod((-n*.031-.09,0,.10),(-n*.031,0,.10),.013,m); lathe([(0,0),(.03,0),(.034,.02),(.02,.03),(0,.032)],mt('bakel',(.012,.011,.010),.35),20,(-n*.031-.09,0,.115))
# ============ 8. bench, tall window, a shadow ============
def scap(l,rz=0,m=None,rot=None):
    "boy's wool cap, .24 wide, peak to -y"
    m=m or wool('capw',(.050,.050,.058),False)
    with G(l,rot or (0,0,rz)) as e:
        def f(u,v): a=u*2*PI; k=1+.012*math.cos(a*8)*(1 if v<.9 else 0); r=.105*math.sin(min(1,v*1.10)*HALF)**.62*k if v<.92 else .105*(1-(v-.92)*.9); z=.070*math.cos(min(1,v*1.02)*HALF)**.8 if v<.92 else -.002-(v-.92)*.06; return V((r*math.cos(a),r*1.12*math.sin(a),z+.030+.004*nz.noise(V((math.cos(a)*2,math.sin(a)*2,v*3)))))
        sheet(f,96,40,m,True,'cap').modifiers.new('s','SOLIDIFY').thickness=.003; ball((0,0,.101),1,m,(.009,.009,.005)); sheet(lambda u,v:V(((.098+.0*v)*math.sin((u-.5)*2.3)*(1+.12*v),-.100*math.cos((u-.5)*2.3)-.012-.052*v*math.cos((u-.5)*2.6),.026-.016*v-.006*(u-.5)**2*4)),30,8,m,name='peak').modifiers.new('s','SOLIDIFY').thickness=.0035
    return e
def robed(l,rz=0,bend=16):
    "real figure in a long robe that only throws a shadow (camera cannot see it)"
    from people import Person; p=Person('male','priest'); p.turn('head',(1,0,0),bend); p.turn('chest',(1,0,0),bend*.35); p.reach('L',(.05,-.24,1.02)); p.reach('R',(-.05,-.24,1.00)); m=mt('robe',(.02,.02,.02),.9); O=[p.body]
    def f(u,v): a=u*2*PI; w=.075+.150*A2._sm(v/.10)+.03*v+.10*v*v; d=.070+.075*A2._sm(v/.12)+.06*v+.08*v*v; k=1+.10*math.sin(a*9+v*2)*v; return V((math.cos(a)*w*k,-.015-.05*(1-v)*bend/16+math.sin(a)*d*k,1.47-1.45*v))
    O.append(sheet(f,120,60,m,True,'robe')); [O.append(tube([(s*.20,-.02,1.40),(s*.27,.0,1.17),(s*.17,-.17,1.03),(s*.06,-.25,1.02)],(.075,.090,.110,.125),m,20,8)) for s in(-1,1)]
    e=bpy.data.objects.new('robed',None); S.collection.objects.link(e)
    p.root.parent=e; p.rig.parent=e if not p.rig.parent else p.rig.parent
    for o in O:
        if o is not p.body and not o.parent: o.parent=e
    if p.body.parent is None: p.body.parent=e
    for k in('eyeL','eyeR'): p.o[k].hide_render=True
    for o in O: o.visible_camera=False; o.visible_glossy=False; o.visible_transmission=False
    e.location=l; e.rotation_euler=(0,0,rz); return e
def bench(shadow=True,light=True):
    """corridor of a home: tall window on the left wall (x -1.7, y -1.6..-.5), bench on the end wall (y 2.05), radiator to its right. low sun comes through the window and draws it on the end wall; a robed figure in the hall throws a shadow into that patch.
    boy sits at (-.02,1.80), seat height .45. shadow figure root = object 'robed'"""
    wm=wallm('corrw',(.40,.375,.29),(.075,.120,.100),1.28); box((-.2,2.11,1.9),(3.4,.12,3.8),wm,0); box((1.56,-1,1.9),(.12,6.4,3.8),wm,0); W0,W1=-2.45,-.55; boxes([((-1.76,(W1+2.1)/2,1.9),(.12,2.1-W1,3.8)),((-1.76,(W0-4)/2,1.9),(.12,W0+4,3.8)),((-1.76,(W0+W1)/2,.55),(.12,W1-W0,1.1)),((-1.76,(W0+W1)/2,3.72),(.12,W1-W0,.18))],wm,0); planks(-1.75,1.55,-4,2.08,0,aged('corrfl',(.125,.075,.040),(.035,.022,.013),(.16,.5),0,1,isl=.30,grain=(34,2.2,34),bump=.3),.115); box((-.1,-1,3.86),(3.6,6.4,.1),aged('ceil',(.27,.26,.22),(.11,.09,.065),(.7,.9),0,.8),0)
    pw=paintw(); 
    with G((-1.74,(W0+W1)/2,0),(0,0,-HALF)): sash(0,1.10,W1-W0,2.53,pw,0,3,6,True,.024); box((0,-.09,1.085),(W1-W0+.14,.17,.035),pw,.008)
    rp=glass('redpane',(.80,.010,.012),.02,1.02,1.0)
    # one red pane (second row from the top, far column)
    dy=(W1-W0)/3; box((-1.733,W1-dy/2-.0,1.10+2.53*3.5/6),(.006,dy-.03,2.53/6-.03),rp,0)
    skb=aged('skirt',(.030,.050,.042),(.012,.02,.016),(.2,.5),0,2); boxes([((-.1,2.04,.10),(3.3,.025,.20)),((1.49,-1,.10),(.025,6.2,.20))],skb,.004)
    bw=aged('benchw',(.150,.085,.045),(.040,.024,.014),(.18,.5),0,1.2,isl=.2,grain=(3,38,38)); boxes([((-.12,1.60+.085*k,.45),(1.55,.078,.028)) for k in range(4)]+[((-.12,1.985,z),(1.55,.022,.095)) for z in(.66,.82)],bw,.004); [boxes([((x,1.62,.22),(.05,.05,.44)),((x,1.96,.44),(.05,.05,.88)),((x,1.78,.40),(.04,.36,.06)),((x,1.78,.12),(.035,.34,.035))],bw,.004) for x in(-.80,.56)]
    radiator((1.12,1.90,0),0,metalm('radi',(.22,.22,.19),.4,.45,0,0,3),9,.70); scap((.33,1.72,.466),.35); shoes((-.02,1.50,.0),.08,.18) if 0 else None
    suitcase((-.98+.0,1.72,0),.12,(.075,.050,.035),.40,.27,seed=6,tg=False) if 0 else None
    # picture rail, a hymn board without numbers would be too much: a plain crucifix-free wall, a bell and a notice
    lathe([(0,.0),(.085,0),(.080,.030),(.050,.052),(0,.058)],brassm(),48,Matrix.Translation((1.18,2.05,2.35))@Matrix.Rotation(HALF,4,'X')); 
    with G((1.02,2.046,1.62),(HALF,0,.0)): leaf(.21,.29,paperm(),.010,3); [boxes([((-.0+.004*(k%3),.10-.017*k,.0012),(.15-.02*(k%4),.0022,.0002))],inkm(),0) for k in range(12)]
    if shadow: robed((-.66,.10,0),PI-.55,18)
    if light:
        world((.050,.062,.085),.55); L_=V((-4.55,-6.5,1.95)); T_=V((-1.70,(W0+W1)/2,2.25)); spot(L_,T_,15000,34,(1,.88,.68),.25,.055); area((.9,-2.4,3.0),(0,1.9,1.0),20,1.3,COOL); fog(.020,(-.1,-1,1.9),(3.2,6.0,3.7)); dust(170,(-1.2,-.9,.6),(.6,1.6,2.7),.8)
# ============ 9. the poster and the field behind it ============
def posterimg(w=480,h=680):
    y,x=np.mgrid[0:h,0:w]/h; ar=w/h; A=np.empty((h,w,3)); t=np.clip((y-.42)/.55,0,1)[...,None]; A[:]=(1-t)*np.array((.72,.56,.26))+t*np.array((.16,.34,.46)); cx,cy=ar*.66,.66; d=np.hypot(x-cx,y-cy); a=np.arctan2(y-cy,x-cx); ray=(np.sin(a*12)>.15)&(d>.115)&(d<.42)&(y>.40); A[ray]=A[ray]*.55+np.array((.80,.62,.28))*.45; A[d<.092]=(.56,.012,.012)
    def hill(f,c):
        m=y<f; A[m]=np.array(c)
    hill(.44+.030*np.sin(x*9+1),(.16,.25,.17)); hill(.40+.025*np.sin(x*7+2.6),(.40,.40,.13)); m=y<.36+.02*np.sin(x*5); s=np.sin((x-ar*.45)/(.40-y+.02)*9)>0; A[m&s]=(.62,.44,.12); A[m&~s]=(.46,.31,.085)
    def rect(x0,x1,y0,y1,c): A[(x>x0)&(x<x1)&(y>y0)&(y<y1)]=c
    rect(.10,.26,.36,.44,(.66,.62,.50)); r=(y>.44)&(y<.50)&(np.abs(x-.18)<(.50-y)*1.9); A[r]=(.20,.22,.21); rect(.155,.185,.36,.415,(.12,.10,.08)); rect(.21,.24,.39,.42,(.16,.22,.26)); A[(np.hypot(x-.33,y-.45)<.055)]=(.10,.19,.10); rect(.325,.335,.36,.42,(.14,.09,.05)); rect(0,ar,.0,.20,(.60,.54,.40)); rect(0,ar,.196,.204,(.10,.11,.10)); rect(0,ar,.86,1,(.10,.20,.22)); b=(x<.018)|(x>ar-.018)|(y<.018)|(y>1-.018); A[b]=(.60,.54,.40)
    g=np.random.default_rng(1); return np.clip(A*(1+.05*g.normal(size=(h,w,1))),0,1)
def poster(l,rz=0,W=1.0):
    "sunny emigration poster .  W wide, faces -y. sun is the red thing"
    H_=W*680/480
    with G(l,(0,0,rz)) as e:
        m=imgm('posterart',posterimg(),0,.62)
        def f(u,v):
            x,z=(u-.5)*W,(v-.5)*H_; k=max(0,(u-.72)/.28+(v-.80)/.20-1.0); q=max(0,.10-v)/.10*max(0,(.18-u)/.18); return (x-.10*k*W-.0,-.0035-.0035*abs(nz.noise(V((x*5,z*5,1))))-.16*k*W*(1-.3*k)-.03*q,z-.10*k*W)
        o=grid(60,80,f,m,'poster',uv=lambda u,v:(u,v)); k=mt('pcream',(.62,.56,.42),.8); d=mt('pdark',(.05,.055,.055),.8)
        o.modifiers.new('s','SOLIDIFY').thickness=.0004
        for s,z,q,c,fn in(('AUSTRALIA',.425,.125,k,'serifb'),('A SUNNY FUTURE',-.355,.080,d,'serifb'),('FOR YOUR CHILD',-.425,.066,d,'serifb'),('REDRAWN',-.4765,.016,d,'sans')): t=txt(s,(0-(.05 if z>0 else 0)*W,-.0105*W,z*H_),q*W,c,(HALF,0,0),fn,'CENTER',.0003); t.scale.x=.92
        nl=steelm(); [lathe([(0,.004),(.006,.003),(.007,0)],nl,16,Matrix.Translation((x*W,-.004,z*H_))@Matrix.Rotation(HALF,4,'X')) for x,z in((-.47,.475),(-.47,-.475),(.47,-.475),(.47,.20),(-.47,0))]
    return e
def ohm(x,y): return .10*nz.noise(V((x*.22,y*.22,3)))+.045*nz.noise(V((x*.9,y*.9,1)))+.016*nz.noise(V((x*3.4,y*3.4,2)))+.006*nz.noise(V((x*11,y*11,4)))
def spade(l,rz=0,lean=.0,h=.92,sc=1):
    "digging spade, blade tip in the ground at l"
    with G(l,(lean,0,rz),sc) as e:
        s=metalm('spm',(.12,.115,.105),.55,.42,.8,0,5); w=plankm('spw',(.22,.155,.095),2,.5); sheet(lambda u,v:V(((u-.5)*.17*(1-.10*(1-v)),.012*(1-(2*u-1)**2),-.06+v*.27)),14,14,s,name='blade').modifiers.new('s','SOLIDIFY').thickness=.0025; rod((0,.006,.18),(0,.006,.34),.017,s); rod((0,.006,.30),(0,.006,h-.08),.0145,w); tube([(0,.006,h-.09),(-.045,.006,h-.02),(-.050,.006,h)],(.010,)*3,w,10,5); tube([(0,.006,h-.09),(.045,.006,h-.02),(.050,.006,h)],(.010,)*3,w,10,5); rod((-.058,.006,h),(.058,.006,h),.012,w)
    return e
def pail(l,rot=(0,0,0),sc=1):
    with G(l,rot,sc) as e: m=metalm('pailz',(.20,.205,.20),.45,.42,.75,0,5); lathe([(0,.012),(.095,.012),(.098,0),(.102,0),(.140,.245),(.146,.250),(.146,.257),(.136,.257),(.098,.020),(0,.020)],m,48); tube([(-.143,0,.235),(-.150,.05,.14),(-.09,.13,.06),(.09,.13,.06),(.150,.05,.14),(.143,0,.235)],(.003,)*6,m,8,8)
    return e
def outback(light=True):
    """dry paddock. poster on two posts at (-.62,0) facing -y; the truth is behind it (y 3..40). children's digging line at y 4.2..7, x .3..3: five small spades stand in half-dug ground. put distant coated silhouettes at y 16..24, x 1..6"""
    so=rockm('soil',(.235,.150,.085),1.5,False)
    def tr(x,y): d=abs(y-5.2-.22*math.sin(x*1.4)); q=1 if .2<x<4.2 else 0; return (-.26*max(0,1-(d/.42)**2)+.24*math.exp(-((d-.72)/.26)**2)*(1+.6*nz.noise(V((x*4,y*4,0)))))*q
    def f(u,v): y=-2.2+80*v**2.6; x=(u-.5)*(5.5+1.5*y+6); return V((x,y,ohm(x,y)+tr(x,y)))
    sheet(f,330,420,so,name='soil'); H=lambda x,y:ohm(x,y)+tr(x,y)
    pebbles(so,520,lambda r:(lambda x,y:(x,y,H(x,y)-.008))(r.uniform(-1,4.6),r.uniform(-1.5,8.5)),(.010,.075),7)
    pw=plankm('fence',(.24,.20,.155),2,.62); pw0=plankm('fence0',(.24,.20,.155),0,.62); [box((x,.06,.93),(.085,.075,2.15),pw,.006) for x in(-1.10,-.14)]; boxes([((-.62,.02,.62+.135*k),(1.16,.022,.128),(0,random.Random(k).uniform(-.006,.006),0)) for k in range(11)],pw0,.003); poster((-.62,.005,1.33),0,.94)
    wr=metalm('wire',(.16,.15,.13),.7,.5,.6,0,8); r=random.Random(4)
    for k in range(9):
        x=2.0+k*1.0; y=3.0+k*3.1; z=H(x,y); 
    PO=[(-3.4+k*2.6,9.3+.12*k) for k in range(9)]; [rod((x,y,H(x,y)-.2),(x+r.uniform(-.06,.06),y,H(x,y)+1.12),.050,pw,.042) for x,y in PO]
    for h in(.35,.68,1.0): [cable([(PO[k][0],PO[k][1]-.05,H(*PO[k])+h),((PO[k][0]+PO[k+1][0])/2,PO[k][1]-.05,H(*PO[k])+h-.045),(PO[k+1][0],PO[k+1][1]-.05,H(*PO[k+1])+h)],wr,.0035,5,6) for k in range(8)]
    for k,(x,y) in enumerate(((.72,4.72),(1.35,5.05),(2.05,4.80),(2.75,5.2),(3.45,4.9))): spade((x,y,H(x,y)-.02),r.uniform(-.7,.7),r.uniform(-.24,.16),.80+r.uniform(-.04,.05))
    pail((1.02,3.72,H(1.02,3.72)),(.03,.05,.5)); pail((2.45,4.05,H(2.45,4.05)+.10),(1.45,0,.6)); shoes((.52,3.35,H(.52,3.35)),.5,.18); shoes((1.95,3.55,H(1.95,3.55)+.0),-.3,.165)
    hs=wool('jackc',(.075,.070,.060),False); 
    with G((-.14,.10,2.03),(0,0,.0)): pass
    # shed, water tank, dead trees, far range
    tn=metalm('shedt',(.19,.185,.17),.62,.55,.1,0,.8); xs=(5.2,24.0); 
    with G((5.0,24,H(5,24)),(0,0,-.30)): sheet(lambda u,v:V(((u-.5)*7,0+.03*math.sin(u*7*PI*2*4.2),v*2.6)),420,2,tn,name='tin'); sheet(lambda u,v:V(((u-.5)*7.6,-.5+4.4*v+.0,2.45+1.0*math.sin(v*PI)+.03*math.sin(u*7.6*PI*2*4.2))),420,8,tn,name='tinr'); box((-1.3,-.06,1.0),(1.1,.06,2.0),mt('sdark',(.015,.016,.018),.8),0); sheet(lambda u,v:V((-3.5+.03*math.sin(v*4*PI*8),v*3.8,2.6*u)),2,200,tn,name='tin2')
    with G((1.6,29,H(1.6,29))): [rod((sx*.9,sy*.9,0),(sx*.8,sy*.8,2.6),.07,pw) for sx in(-1,1) for sy in(-1,1)]; lathe([(0,2.6),(1.25,2.6),(1.25,4.4),(0,4.75)],tn,48)
    [deadtree((x,y,H(x,y)-.1),s,k) for k,(x,y,s) in enumerate(((-3.2,19,1.0),(10.5,34,1.3),(.1,44,1.2)))]
    gm=aged('drygrass',(.34,.27,.13),(.16,.12,.06),(.7,.95),0,3); g=np.random.default_rng(2); n=1500; y=1.2+30*g.random(n)**1.8; x=(g.random(n)-.45)*(4+1.1*y); c=np.array([(a,b,H(a,b)) for a,b in zip(x,y) if not(.1<a<4.3 and 4.2<b<6.3)]); T_=np.array([(-.02,0,0),(.02,0,0),(.05,.05,1)]); P=np.repeat(c,9,0); P[:,:2]+=g.normal(0,.05,(len(P),2)); scat('grass',T_,[(0,1,2)],P,gm,g.uniform(.05,.20,len(P)),np.stack([g.uniform(-.5,.5,len(P)),g.uniform(-.5,.5,len(P)),g.uniform(0,6.28,len(P))],-1))
    if light:
        sky((.62,.47,.29),(.24,.28,.31),(.60,.50,.36),.75,0,1.6); sun((-.62,.50,-.30),4.2,(1,.76,.48),1.2); fog(.012,(0,30,4),(120,75,9.5),(1,.86,.66),.6); area((-.8,-2.6,1.8),(-.6,0,1.3),42,1.2,(1,.93,.82))
def deadtree(l,s,seed):
    r=random.Random(seed); m=aged('bark',(.16,.135,.105),(.05,.04,.03),(.8,.95),0,3)
    def br(p,d,R,L,n):
        q=p+d*L*.5+V((r.uniform(-.1,.1),r.uniform(-.1,.1),0))*L; e=p+d*L+V((r.uniform(-.12,.12),r.uniform(-.12,.12),.05))*L; tube([p,q,e],(R,R*.82,R*.62),m,8,4)
        if n: [br(e,(d+V((r.uniform(-.9,.9),r.uniform(-.9,.9),r.uniform(-.1,.5)))).normalized(),R*.58,L*r.uniform(.55,.80),n-1) for _ in range(3 if n>1 else 2)]
    br(V(l),V((.05,0,1)),.20*s,2.2*s,4)
# ============ 10. the telegram ============
def telegramp(l,rz=0,stampit=True):
    with G(l,(0,0,rz)) as e:
        leaf(.21,.145,cardm('telp',(.50,.415,.25)),.007,2,th=.0003); z=.0011; k=inkm(); txt('TELEGRAM',(0,.054,z),.0165,k,font='serifb',al='CENTER'); txt('REDRAWN',(.098,.0655,z),.0040,k,font='sans',al='RIGHT'); boxes([((0,.0435,z),(.194,.0006,.0002)),((0,.0415,z),(.194,.0003,.0002))],k,0)
        sp=mt('tstrip',(.60,.56,.45),.85); r=random.Random(3)
        for j,s in enumerate(('PLEASE SEND MY DAUGHTER','HOME STOP  I CAN KEEP HER','NOW STOP  HER MOTHER')): a=r.uniform(-.012,.012); y=.024-.0205*j; n=len(s); w=n*.0068+.008; box((-.094+w/2,y,z),(w,.0125,.0003),sp,0,(0,0,a)); txt(s,(-.094+.004,y-(w/2-.004)*math.sin(a),z+.0004),.0112,k,(0,0,a),'monob')
        if stampit:
            m=stampm('telst',(.56,.004,.010),.57)
            with G((.058,-.043,z+.0009),(0,0,.24)): n=48; ann(.0265,.0282,m); ann(.0175,.0184,m); txt('TOO LATE',(0,0,0),.0074,m,(0,0,0),'sansb','CENTER',.0001); [txt(c,(math.sin(a)*.0221,math.cos(a)*.0221,0),.0052,m,(0,0,-a),'sansb','CENTER',.0001) for i,c in enumerate('CASE CLOSED') for a in[(i-5)*.235]]
    return e
def ann(a,b,m,n=64):
    me=bpy.data.meshes.new('ann'); me.from_pydata([(r*math.cos(t),r*math.sin(t),0) for r in(a,b) for t in[k/n*2*PI for k in range(n)]],[],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]); me.materials.append(m); o=bpy.data.objects.new('ann',me); S.collection.objects.link(o); return o
def telegram(open_=.20,light=True):
    """office desk at night, top z .76, front edge y -.40. telegram lies at (-.02,-.17); the drawer (centre x -.02, z .672) is open by `open_`. clerk sits at y -.85 (chair not built)"""
    m=deskm(); box((0,.12,.742),(1.7,1.04,.036),m,.010); boxes([((-.56,.12,.36),(.44,.96,.72)),((.56,.12,.36),(.44,.96,.72)),((0,.60,.45),(.70,.03,.55)),((0,-.372,.60),(.68,.02,.03))],m,.006); drawer((-.02,-.390,.674),.62,.42,.098,open_,m); [drawer((x,-.372,z),.40,.1,.20,0,m) for x in(-.56,.56) for z in(.60,.37,.14)]
    # what is already in the drawer: other telegrams, unanswered
    with G((-.02,-.39-open_+.18,.640)): [telegramp((r_*.12-.06,.02*k-.03,.006+.004*k),.2*(r_-.5)+.12*k,False) for k in range(3) for r_ in(0,1)]
    box((0,-.10,.7612),(.70,.50,.003),leather('blot',(.020,.040,.030),(.06,.09,.07),.6,.6),.001); telegramp((-.02,-.185,.763),.05); typewriter((.26,.30,.760),-.18); dlamp((-.42,.28,.760),.85,34,.42); q=ashtray(); q.location=(.36,-.13,.7615); pile((-.60,.02,.760),.22,.30,40,paperm(),.12,3,.010,.0011); 
    with G((-.60,.02,.806),(0,0,.12)): [scrawl((-.09,.11-.022*k,0),.17-.03*(k%3),.009,inkm(),k,.0003) for k in range(9)]
    with G((-.10,.40,.760),(0,0,-.12)): cb=deskm(); box((0,.03,.085),(.20,.09,.17),cb,.012); box((0,.03,.008),(.24,.12,.016),cb,.005); wclock((0,-.014,.095),0,.062,(11,48),False,brassm())
    shell(-2.1,2.1,-2.6,1.5,2.7,wallm('officew',(.30,.275,.20),(.07,.085,.065),1.15),aged('lino',(.075,.060,.042),(.025,.020,.015),(.18,.5),0,1.2)); cabinet((1.15,1.20,0)); cabinet((1.66,1.20,0)); fr=paintw(); 
    with G((-.55,1.49,0)): boxes([((0,0,1.75),(1.0,.05,1.25))],fr,.01); box((0,-.03,1.75),(.86,.004,1.10),mt('nightg',(.012,.018,.030),.08),0); blinds(0,-.05,2.30,.92,14)
    if light: world((.02,.028,.045),.5); area((-1.3,-1.5,2.3),(0,0,.8),12,.8,COOL); spot((1.7,-1.0,2.2),(.1,.3,.8),40,55,COOL,.9,.15); point((-.35,.05,1.25),2.5,WARM,.1)
def cabinet(l,rz=0,n=4,m=None):
    "steel filing cabinet .46 x .62 x 1.32, front -y"
    m=m or metalm('cabm',(.075,.095,.080),.30,.36,.1,0,2.4)
    with G(l,(0,0,rz)) as e:
        h=.33; box((0,0,n*h/2+.01),(.46,.62,n*h+.02),m,.006); boxes([((0,-.314,h*(k+.5)+.01),(.43,.014,h-.018)) for k in range(n)],m,.004); b=brassm(); lb=paperm()
        for k in range(n): z=h*(k+.5)+.01; tube([(-.045,-.322,z-.03),(-.043,-.345,z-.034),(.043,-.345,z-.034),(.045,-.322,z-.03)],(.005,)*4,b,8,5); box((0,-.3225,z+.055),(.09,.004,.045),b,.001); box((0,-.3247,z+.055),(.074,.0012,.031),lb,0); scrawl3((-.028,-.3256,z+.050),.05,.010,k)
    return e
def scrawl3(l,w,h,seed,m=None):
    with G(l,(HALF,0,0)): scrawl((0,0,0),w,h,m or inkm(),seed,.0004)
def blinds(x,y,ztop,w,n,m=None,tilt=.55,s=.05):
    m=m or metalm('slat',(.30,.29,.25),.25,.4,0,0,4); r=random.Random(3); boxes([((x,y,ztop-.03-k*s),(w,.045,.0016),(tilt+r.uniform(-.05,.05),r.uniform(-.004,.004),0)) for k in range(n)]+[((x,y,ztop),(w+.02,.05,.035)),((x,y,ztop-.03-n*s),(w,.03,.014))],m,0,'blinds'); [rod((x+q*w*.38,y,ztop),(x+q*w*.38,y,ztop-.03-n*s),.0012,mt('cordb',(.30,.28,.22),.9)) for q in(-1,1)]
# ============ 11. dormitory by the sea ============
def ironbed(l,rz=0,seed=0,bl=None,tuck=True):
    "iron bed .80 x 1.80, head at +y, mattress top z .52"
    m=metalm('ironb',(.24,.24,.22),.45,.45,0,0,5); w=mt('sheetw',(.46,.45,.41),.9)
    with G(l,(0,0,rz)) as e:
        for y,h in((.90,1.02),(-.90,.78)):
            tube([(-.40,y,0),(-.40,y,h-.12),(-.32,y,h),(.32,y,h),(.40,y,h-.12),(.40,y,0)],(.017,)*6,m,12,6); rod((-.40,y,.44),(.40,y,.44),.011,m); [rod((x,y,.44),(x,y,h),.0075,m) for x in(-.24,-.12,0,.12,.24)]
        [rod((s*.40,-.9,.36),(s*.40,.9,.36),.015,m) for s in(-1,1)]; o=box((0,0,.44),(.78,1.74,.15),aged('matt',(.34,.31,.25),(.17,.13,.08),(.85,.95),0,3),.04); o.modifiers['b'].segments=4; cush((0,.62,.565),(.60,.34,.115),w,.45,lump=.03); blanket((0,-.22,.535),(.80,1.32),bl or wool('dblk%d'%(seed%3),((.070,.078,.090),(.085,.080,.066),(.060,.075,.070))[seed%3],False),seed,.20); cush((0,.38,.555),(.80,.20,.035),w,.40,lump=.015)
    return e
def doll(l,rot=(0,0,0)):
    "small rag doll in a dress"
    c=aged('ragd',(.42,.32,.23),r=(.8,.95),sc=8); d=wool('dolld',(.10,.12,.17),False); h=wool('dollh',(.10,.055,.025),False)
    with G(l,rot) as e: ball((0,.10,.022),1,c,(.030,.034,.024)); lathe([(0,.075),(.018,.072),(.030,.03),(.055,-.05),(.052,-.052),(0,-.045)],d,32,Matrix.Translation((0,0,.018))@Matrix.Rotation(-HALF,4,'X')@Matrix.Scale(.45,4,(0,1,0))); [tube([(s*.02,.06,.02),(s*.05,.035,.018),(s*.065,.0,.012)],(.008,.008,.009),c,10,5) for s in(-1,1)]; [tube([(s*.018,-.04,.014),(s*.022,-.09,.012),(s*.024,-.125,.014)],(.010,.009,.011),c,10,5) for s in(-1,1)]; [tube([(s*.022,.115,.030),(s*.036,.09,.026),(s*.040,.06,.022)],(.010,.009,.006),h,10,5) for s in(-1,1)]; ball((0,.118,.026),1,h,(.032,.026,.024)); [ball((s*.010,.103,.0455),.0025,inkm()) for s in(-1,1)]
    return e
def ribbon(l,rot=(0,0,0),sc=1):
    m=aged('ribbon',(.56,.006,.012),(.30,.003,.006),(.25,.5),0,12)
    with G(l,rot,sc) as e:
        for s in(-1,1): sheet(lambda u,v,s=s:V((s*(.004+.034*math.sin(u*PI)),(v-.5)*.014*(1+.5*math.sin(u*PI)),.004+.016*math.sin(u*2*PI)+.006)),24,5,m,name='bow'); sheet(lambda u,v,s=s:V((s*(.004+.030*u+.008*math.sin(u*6)),(v-.5)*.013-.055*u,.004+.005*math.sin(u*8+s))),24,5,m,name='tail')
        ball((0,0,.007),1,m,(.008,.009,.006))
    return e
def dorm(light=True):
    """long night dormitory: x -2.3..2.3, y -5..3, window in the end wall (x -.62...62, z .95..2.75) over the sea. girl stands at (0,2.35) facing the glass. red ribbon on the blanket of the near right bed"""
    wm=wallm('dormw',(.34,.35,.33),(.080,.115,.115),1.2); holewall(-2.3,2.3,3.1,(-.66,.66),(.93,2.80),wm,3.09,.18); shell(-2.3,2.3,-5,3,3.1,wm,None,open_=('y1','y0')); planks(-2.3,2.3,-5,3,0,aged('corrfl',(.125,.075,.040),(.035,.022,.013),(.14,.42),0,1,isl=.30,grain=(34,2.2,34),bump=.3),.115)
    pw=paintw(); sash(0,.94,1.32,1.86,pw,3.06,3,4); box((0,2.93,.93),(1.44,.18,.035),pw,.008)
    for s in(-1,1):
        for k in range(4): ironbed((s*1.62,1.75-k*1.72,0),HALF*s*-1,k+4*(s>0)); locker=box((s*2.12,2.62-k*1.72+.02,.32),(.34,.30,.64),paintw('lockw',(.20,.22,.20)),.008); suitcase((s*.62,1.75-k*1.72+.28,.0),HALF*s+.1,((.155,.090,.050),(.075,.050,.035),(.105,.085,.060))[k%3],.40,.25,seed=k,tg=False) if k in(1,) else None
        shoes((s*.98,.10,0),HALF*s,.17); shoes((s*1.0,-1.6,0),HALF*s+.2,.16)
    ribbon((.98,-1.66,.556),(.05,0,.5),1.25); doll((1.90,.05,.62),(.0,0,-1.3)); nt=mt('nighty',(.50,.49,.46),.9); [cush((-1.05,.02,.560+.016*k),(.26,.30-.02*k,.016),nt,.4,lump=.008) for k in range(3)]
    [bulb((0,y,2.35),3.1,0,False,.17) for y in(-1.6,1.0)]
    box((0,400,-9),(1600,790,.2),seam('nsea',1.2,.12),0); mo=ball((-10.5,120,31),3.4,glow('moon',(.80,.88,1),7)); mo.visible_shadow=False
    if light: sky((.055,.080,.125),(.012,.020,.040),(.11,.145,.20),1.0,1.0,2.2); spot((-3.6,12.5,7.2),(.25,.6,.4),9500,24,(.60,.75,1),.35,.10); area((0,-3.6,2.9),(0,.4,.6),32,1.8,(.55,.70,1)); area((0,2.7,2.5),(0,-1,.6),14,1.1,(.60,.75,1)); fog(.016,(0,-1,1.5),(4.5,8,2.95))
# ============ 12. the register ============
def ledger(light=True):
    "open register on a sloped desk; the rubbed-out row is at (.09,.018). eraser at (.135,.035), new name in red. z .80 is the page"
    m=deskm(); box((0,.1,.74),(1.6,1.0,.05),m,.008); z=.765; cv=leather('ledc',(.055,.030,.020),(.22,.14,.09),.5,.7); box((0,0,z+.004),(.63,.44,.008),cv,.003); pg=aged('ledp',(.53,.475,.345),(.34,.26,.15),(.8,.95),0,3)
    def zz(x): a=abs(x); return z+.010+.024*min(1,a/.045)**.6*(1-.35*max(0,a-.05)/.25)
    [boxes([((s*.150,0,z+.015),(.292,.41,.018))],paperm(),.003) for s in(-1,1)]; [sheet(lambda u,v,s=s:V((s*(.001+.294*u),(v-.5)*.418,zz(.294*u)+.0009*nz.noise(V((u*5,v*4,s))))),50,10,pg,name='page') for s in(-1,1)]
    rl=mt('rulb',(.22,.27,.34),.9); rr_=mt('rulr',(.36,.20,.18),.9); k=mt('bluek',(.020,.026,.075),.6)
    def row(s,y,w,xs,m,t=.0004): return boxes([((s*(xs+w*(i+.5)/12),y,zz(xs+w*(i+.5)/12)+.0012),(w/12+.0008,t,.0003),(0,-s*0,0)) for i in range(12)],m,0)
    for s in(-1,1):
        for j in range(13): row(s,.140-.0245*j,.265,.018,rl)
        [boxes([((s*x,-.010,zz(x)+.0013),(.0005,.335,.0003))],rr_,0) for x in(.030,.165,.232)]; txt('REGISTER OF CHILDREN' if s<0 else 'BORN  /  PARENTS',(s*.150,.170,zz(.15)+.0014),.0115,inkm(),font='serifb',al='CENTER')
        for j in range(12):
            y=.121-.0245*j
            if s>0 and j==4: continue
            scrawl((s*.150-.110 if s>0 else -.255,y,zz(.12)+.0016),.085+.012*(j%3),.0095,k,j+20*(s>0),.0004); scrawl((s*.150+.030 if s>0 else -.110,y,zz(.18)+.0016),.040,.0085,k,j+60+20*(s>0),.0004)
    txt('REDRAWN',(.285,-.198,zz(.28)+.0014),.0045,inkm(),font='sans',al='RIGHT')
    y=.023; sm=stencilm('smudge',(.36,.31,.24),.52); [ball((.095+dx,y+dy_,zz(.09)+.0010),1,sm,(a,b,.0004)) for dx,dy_,a,b in((0,0,.055,.010),(-.03,.003,.03,.008),(.035,-.002,.026,.009))]; scrawl((.045,y-.002,zz(.09)+.0015),.085,.0095,stencilm('ghost',(.16,.17,.22),.47),77,.00035); txt('Mary Smith',(.044,y+.001,zz(.09)+.0036),.0190,redink(),(0,0,.02),'ital'); txt('9 Sept',(.180,y+.001,zz(.2)+.0032),.0165,redink(),(0,0,.02),'ital')
    with G((.150,.062,zz(.15)+.0015),(0,0,.55)): er=aged('eras',(.40,.33,.27),(.12,.10,.09),(.8,.95),0,16); o=box((0,0,.0065),(.046,.019,.012),er,.004); o.modifiers['b'].segments=4
    g=np.random.default_rng(5); n=170; P=np.stack([.105+g.normal(0,.045,n),.030+g.normal(0,.018,n),np.zeros(n)],-1); P[:,2]=[zz(abs(x))+.0014 for x in P[:,0]]; T,F=domeT(6); scat('crumbs',T,F,P,mt('crumbm',(.26,.21,.18),.95),np.stack([g.uniform(.0007,.0030,n),g.uniform(.0004,.0009,n),g.uniform(.0004,.0009,n)],-1),np.stack([0*P[:,0],0*P[:,0],g.uniform(0,6.28,n)],-1))
    with G((.135,-.062,zz(.13)+.004),(0,.0,1.05)): rod((0,-.11,.004),(0,.03,.002),.0043,aged('penh',(.03,.02,.02),r=(.2,.4),sc=8)); rod((0,.03,.002),(0,.045,.002),.0047,brassm()); tube([(0,.045,.002),(0,.061,.001),(0,.075,-.002)],(.0036,.003,.0003),steelm(),10,6); ball((0,.070,-.001),1,redink(),(.0014,.005,.0010))
    lathe([(0,0),(.027,0),(.029,.004),(.029,.036),(.015,.044),(.015,.052),(.018,.054),(.012,.056),(.010,.032),(0,.030)],glass('inkg',(.10,.12,.16),.02),32,(.36,.17,z)); lathe([(0,.012),(.024,.012),(.024,.030),(0,.030)],redink(),32,(.36,.17,z)); dlamp((-.36,.36,z),.9,30,.40)
    if light: world((.03,.04,.06),.35); spot((-.55,.50,1.50),(.06,.0,.78),46,60,WARM,.7,.03); area((.7,-.5,1.6),(0,0,.78),5,.4,COOL); area((0,-.8,1.8),(0,0,.78),4,.6,(1,.9,.78))
# ============ 13. paper families on dark water ============
def pdolls(l,rz,n,seed=0,torn=1):
    "chain of cut paper figures lying on the water, hand in hand; the last one on side `torn` is red and ripped"
    c=[(0,1.0),(.11,.97),(.15,.86),(.11,.75),(.07,.72),(.20,.68),(.50,.60),(.50,.52),(.22,.55),(.17,.45),(.30,.08),(.07,.08),(.04,.30),(0,.32)]; O=c+[(-x,z) for x,z in c[::-1][1:-1]]
    with G(l,(0,0,rz)) as e:
        for k in range(n):
            s=(1.0,.88,.62,.74)[k%4]; last=(k==(n-1 if torn>0 else 0)); m=aged('redpap',(.52,.006,.012),(.25,.004,.006),(.6,.85),0,6) if last else aged('wpap',(.58,.55,.47),(.33,.28,.20),(.55,.85),0,4); bm=bmesh.new(); P=[(x*.30,(z-.56)*.42*s+.0) for x,z in O]
            if last: P=[(x if x*torn<.10 else x*.62+.02*torn*nz.noise(V((y*90,k,1))),y) for x,y in P]
            f=bm.faces.new([bm.verts.new((x,y,0)) for x,y in P]); bmesh.ops.triangulate(bm,faces=[f]); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=3)
            for v in bm.verts: v.co.z=.010+.016*math.cos((v.co.x/.15)*HALF)*(1 if k%2 else -.25)+.006*nz.noise(v.co*9+V((k,seed,0)))
            o=M_(bm,m,'pdoll',.0008); o.location=((k-(n-1)/2)*.294,.02*math.sin(k*1.3+seed),0); o.rotation_euler=(0,0,.05*math.sin(k*2+seed))
    return e
def water(light=True):
    "night river. two torn paper chains drift apart at y -.2...9; a clock tower (own design) and a bridge with lamps at y 60, reflected"
    M,L,b=base('river',(.004,.006,.009),.045,IOR=1.33); p=co(M); bmp(M,b,[(noi(M,p,.9,4,.5,(1,2.0,1)),.10,.10),(noi(M,p,7,3,.5,(1,1.7,1)),.05,.03)]); box((0,150,-.05),(500,340,.1),M,0); pdolls((-.40,.20,0),.42,4,0,1); pdolls((.52,1.02,0),.62,4,3,-1); wp=aged('wpap',(.58,.55,.47),(.33,.28,.20),(.55,.85),0,4); [leaf(.05,.04,wp,.012,k,(x,y,.004),k) for k,(x,y) in enumerate(((.10,.62),(.16,.50),(.02,.70)))]
    st=mt('towst',(.055,.050,.042),.9); y=62; box((5,y,11),(5.2,5.2,24),st,.1); boxes([((5+sx*2.5,y-2.5,11),(.5,.5,25)) for sx in(-1,1)]+[((5,y-2.7,z),(5.6,.5,.35)) for z in(6,12,17.5,23.4)]+[((5+x,y-2.65,11),(.28,.3,22)) for x in(-1.2,0,1.2)],st,.03); lathe([(0,34),(.2,33),(.7,30),(2.3,26.6),(3.5,24.4),(3.7,23.4)],st,4,Matrix.Translation((5,y,0))@Matrix.Rotation(PI/4,4,'Z'))
    f=lathe([(0,0),(1.95,0)],glow('cface2',(1,.80,.48),3.2),64,Matrix.Translation((5,y-2.70,20.4))@Matrix.Rotation(HALF,4,'X')); k=mt('cblk',(.012,.012,.013),.5); boxes([((5+math.sin(a)*1.65,y-2.76,20.4+math.cos(a)*1.65),(.10,.05,.36),(0,a,0)) for a in[i*PI/6 for i in range(12)]]+[((5+math.sin(a)*q*.45,y-2.80,20.4+math.cos(a)*q*.45),(.13,.05,q),(0,a,0)) for a,q in((.9,1.0),(3.6,1.55))],k,0); ann2=lathe([(1.93,-.05),(2.15,-.12),(2.2,0)],st,64,Matrix.Translation((5,y-2.70,20.4))@Matrix.Rotation(HALF,4,'X'))
    boxes([((-60,y+3,3.5),(124,8,7)),((-22,y+1,6.5),(40,6,13)),((-40,y+2,8),(12,6,16)),((60,y+6,5),(100,8,10))],st,.1); g=np.random.default_rng(3); boxes([((x,y-2.06,z),(.45,.1,1.2)) for x in np.arange(-41,-3,1.6) for z in(3.5,7,10.3) if g.random()<.33],glow('winl',(1,.70,.36),2.2),0)
    bs=mt('brst',(.045,.045,.045),.9); boxes([((-20,38,4.6),(150,3,.9))],bs,.05); [box((x,38,1.8),(1.8,3.4,5),bs,.1) for x in range(-62,62,13)]; [(rod((x,36.6,5),(x,36.6,7.4),.06,bs),ball((x,36.6,7.6),.20,glow('blamp',(1,.78,.48),22))) for x in np.arange(-55.5,60,6.5)]
    if light: sky((.055,.060,.080),(.012,.017,.030),(.080,.082,.095),1.0,0,2.2); spot((-2.2,-1.6,2.5),(.05,.6,0),210,46,(1,.86,.66),.8,.10); spot((2.8,3.6,1.6),(.1,.6,0),120,46,COOL,.9,.15); fog(.0045,(0,60,14),(240,122,28.2))
# ============ 14 and 15. the mountain of files ============
def shelving(l,w,h,n,rz=0,seed=0,d=.36,red=None):
    "steel archive shelving packed with files, front to -y. red = (shelf, position 0..1) puts one red-tied file"
    m=metalm('shv',(.10,.115,.105),.35,.42,.1,0,2.4); r=random.Random(seed); cs=[cardm('fil%d'%k,c) for k,c in enumerate(((.33,.245,.135),(.25,.205,.145),(.36,.31,.215),(.17,.165,.13)))]; B=[[] for _ in cs]; lb=[]
    with G(l,(0,0,rz)) as e:
        boxes([((s*w/2,sy*d/2,h/2),(.035,.035,h)) for s in(-1,1) for sy in(-1,1)]+[((0,0,h*k/n+.02),(w,d,.022)) for k in range(n+1)],m,.002)
        for k in range(n):
            x=-w/2+.03; z=h*k/n+.033; H_=h/n-.05
            while x<w/2-.05:
                t=r.uniform(.014,.05); hh=min(H_,r.uniform(.23,.31)); q=r.randrange(4)
                if r.random()<.05: x+=r.uniform(.03,.10); continue
                B[q].append(((x+t/2,-.03+r.uniform(-.02,.012),z+hh/2),(t*.94,d-.10,hh),(0,r.uniform(-.05,.05),0))); r.random()<.5 and lb.append(((x+t/2,-.03-(d-.10)/2-.016,z+hh*.66),(min(t*.7,.02),.001,.05))); x+=t
        for b,c in zip(B,cs): b and boxes(b,c,.0015,'files')
        boxes(lb,paperm(),0,'labels')
        if red: z=h*red[0]/n+.033; x=-w/2+w*red[1]; box((x,-.075,z+.145),(.052,d-.10,.29),aged('redfile',(.50,.006,.012),(.24,.004,.007),(.5,.85),0,5),.002); box((x,-.075-(d-.10)/2-.001,z+.19),(.034,.0012,.06),paperm(),0); tube([(x,-.075-(d-.10)/2-.003,z+.05),(x+.004,-.075-(d-.10)/2-.02,z-.01),(x-.004,-.075-(d-.10)/2-.02,z-.05)],(.0013,)*3,redstr(),8,6)
    return e
def redstr(): return aged('redstring',(.60,.006,.012),(.32,.004,.008),(.7,.9),0,30)
def heap(l,n,R,h,seed=0,skip=0):
    "a mound of tied folders: stacks that get taller towards the middle"
    r=random.Random(seed); P=[]; ms=[cardm('fil%d'%k,(.3,.2,.1)) for k in range(4)]; O=[]; pr=[]
    for k in range(5): m=bpy.data.materials.get('fil%d'%(k%4)); t=.016+.007*k; o=folder(.24,.33,t,m,k); q=string4(.24,.33,t,mt('buff',(.36,.29,.19),.95),.0013); [proto(x) for x in o+q]; pr.append((o+q,t))
    for i in range(n):
        a=r.uniform(0,6.283); d=R*math.sqrt(i/n); x,y=l[0]+d*math.cos(a*7.1+i*2.4),l[1]+d*math.sin(a*7.1+i*2.4)*.75; H_=h*(1-(d/R)**1.4)*r.uniform(.75,1.15)+.03; z=l[2]; rz=r.uniform(0,3.1)
        while z<l[2]+H_:
            o,t=pr[r.randrange(5)]; rot=(r.uniform(-.05,.05),r.uniform(-.05,.05),rz+r.uniform(-.25,.25)); jx,jy=r.uniform(-.02,.02),r.uniform(-.02,.02); [pinst(q,(x+jx,y+jy,z+.002),rot) for q in o[:2]+(o[2:3] if r.random()<.4 else [])]; z+=t+.006
    return pr
def files(one=False,light=True):
    """archive room: shelving to 4.2 m on three sides, a mound of tied files (centre 0,1.6), desk front left with a microfilm reader. she stands at (.35,-.35) facing +y. one=True: all lights off but one small lamp on the red-tied file at (.05,-1.10,z .765)"""
    fl=aged('lino',(.075,.060,.042),(.025,.020,.015),(.18,.5),0,1.2); box((0,.5,-.05),(6,9,.1),fl,0); wm=wallm('arcw',(.27,.26,.22),(.065,.085,.075),1.2); shell(-2.7,2.7,-4,3.6,4.8,wm,None,open_=('y0',))
    [shelving((x,3.32,0),1.3,4.3,11,0,3+k) for k,x in enumerate((-1.98,-.66,.66,1.98))]; [shelving((s*2.48,y,0),1.3,4.3,11,-s*HALF,20+int(s*3+y)) for s in(-1,1) for y in(2.3,.98,-.34)]
    heap((0,1.75,0),62,1.55,2.5,4); heap((-1.5,.35,0),14,.55,.7,8); heap((1.55,.55,0),16,.5,.9,9)
    ld=plankm('lad',(.24,.165,.095),2,.3); a,b=V((1.42,1.15,0)),V((1.62,2.95,4.0)); [rod(a+V((s*.21,0,0)),b+V((s*.17,0,0)),.023,ld) for s in(-1,1)]; [rod(a.lerp(b,t)+V((-.20,0,0)),a.lerp(b,t)+V((.20,0,0)),.014,ld) for t in np.linspace(.07,.95,13)]
    dk=deskm(); box((-.10,-1.12,.742),(1.45,.72,.034),dk,.008); boxes([((x,-1.12,.36),(.40,.66,.72)) for x in(-.60,.40)],dk,.006); string_file((.05,-1.10,.760),.16)
    if not one:
        mreader((-.52,-1.02,.760),.45); m_=cupsau((.36,-1.25,.760),.6,.5,False); dlamp((.45,-.90,.760),-.75,30,.42); pile((-.22,-1.32,.760),.21,.30,14,paperm(),.3,2,.012,.0011); chair((-.05,-1.85,0),PI)
        cd=wool('cardi2',(.060,.085,.080),False); sheet(lambda u,v:V((-.05+(v-.5)*.46,-1.85-.225-(.055+.012*math.sin(v*9))*math.cos(u*PI)-.02,.95-.44*(1-math.sin(u*PI))*(.9+.12*math.sin(v*7))+.008*nz.noise(V((u*7,v*9,1))))),40,50,cd,name='cardigan').modifiers.new('s','SOLIDIFY').thickness=.006
        if light: world((.03,.04,.055),.5); spot((-1.0,-1.6,4.6),(.1,1.8,1.4),820,62,(1,.86,.66),.8,.10); area((1.8,-2.2,4.2),(0,1.6,1.6),46,1.2,COOL); spot((2.2,3.0,4.6),(-.2,1.4,1.6),160,60,COOL,.9,.2); fog(.016,(0,-.2,2.35),(5.3,7.3,4.6)); dust(150,(-1.4,-1.8,.8),(1.4,1.2,3.2),.8)
    elif light: r=random.Random(5); [string_file((x,y,.760),rz,False) for x,y,rz in((-.30,-1.02,-.1),(.38,-.98,.25),(-.10,-1.36,1.7),(.36,-1.33,.0))]; world((.03,.04,.06),.55); spot((-.10,-.86,1.72),(.05,-1.10,.76),44,27,WARM,.35,.02); area((.6,-2.2,2.0),(0,-1.1,.76),3.4,.5,COOL)
def string_file(l,rz=0,red=True):
    with G(l,(0,0,rz)) as e:
        folder(.24,.33,.022,None,3); string4(.24,.33,.022,redstr() if red else mt('buff',(.36,.29,.19),.95),.0021 if red else .0013); txt('CHILD FILE' if red else '',(-.072,.125,.0234),.0135,inkm(),font='serifb'); scrawl((-.095,.092,.0234),.085,.011,inkm(),3,.0004)
        if red: tube([(-.10,.168,.012),(-.10,.150,.0245),(-.10,.125,.0250)],(.0010,)*3,steelm(),6,4); tube([(-.092,.168,.012),(-.092,.140,.0245),(-.096,.125,.0250)],(.0010,)*3,steelm(),6,4)
    return e
def mreader(l,rz=0):
    m=metalm('mread',(.16,.17,.155),.25,.42,.1,0,4)
    with G(l,(0,0,rz)): box((0,0,.03),(.34,.36,.06),m,.012); box((0,.10,.30),(.38,.24,.44),m,.02); box((0,-.026,.33),(.31,.012,.31),mt('bakel',(.012,.011,.010),.35),.004); g=np.random.default_rng(2); A=np.full((120,120,3),.05); [A.__setitem__((slice(104-7*k,107-7*k),slice(14,14+int(g.uniform(40,92)))),(.62,.70,.66)) for k in range(13)]; 
    with G(l,(0,0,rz)): o=imgplane(.28,.28,imgm('film',A,1.5)); o.location=(0,-.0335,.33); [lathe([(0,0),(.055,0),(.055,.004),(.018,.005),(.018,.022),(.055,.023),(.055,.027),(0,.027)],steelm(),36,Matrix.Translation((s*.10,-.12,.062))) for s in(-1,1)]
# ============ 16. airport, about 1970 ============
def moonimg(w=360,h=270):
    y,x=np.mgrid[0:h,0:w]/h; g=np.random.default_rng(2); ar=w/h; f=lambda s:sum(np.sin(x*s*a+b)*np.cos(y*s*c+d) for a,b,c,d in g.uniform((.6,0,.6,0),(1.6,6,2.2,6),(7,4)))/3; A=np.full((h,w),.025); gr=y<.40+.012*np.sin(x*9)+.006*np.sin(x*31); A[gr]=(.42+.10*f(18)+.06*f(47))[gr]*(.55+1.1*(.40-y[gr]))
    for cx,cy,r in((.25,.20,.06),(.9,.12,.09),(1.15,.30,.04),(.55,.07,.05)): d=np.hypot(x-cx,(y-cy)*2.6)/r; A[d<1]*=.45; A[(d>1)&(d<1.25)]*=1.35
    def rect(x0,x1,y0,y1,c): A[(x>x0)&(x<x1)&(y>y0)&(y<y1)]=c
    rect(.86,1.12,.52,.70,.55); rect(.90,1.08,.70,.82,.36); rect(.82,1.16,.47,.53,.30); [A.__setitem__(np.abs((x-.99)-s*((.50-y)*.85+.10))<.010*(y>.33)*(y<.50),.6) for s in(-1,1)]; rect(.985,.995,.33,.47,.5)
    for cx,s in((.45,1.),): 
        for ox,oy,a,b in((0,.60,.052,.056),(0,.49,.062,.085),(.002,.50,.085,.055),(-.030,.37,.024,.075),(.034,.375,.024,.070),(-.085,.47,.020,.060),(.095,.50,.022,.050)): A[((x-cx-ox)/a)**2+((y-oy)/b)**2<1]=.85
        A[((x-cx-.012)/.034)**2+((y-.605)/.030)**2<1]=.07
    k=np.ones((5,5))/25; A=sum(np.roll(np.roll(A,i,0),j,1) for i in(-1,0,1) for j in(-2,-1,0,1,2))/15; A=A*(.72+.28*(np.arange(h)%3!=0))[:,None]+.05*g.normal(size=(h,w)); return np.clip(np.stack([A*.86,A*.96,A*1.05],-1),0,1)
def airport(light=True):
    """departure lounge at dusk: window wall at y 3 (x -2.5..2.5), airliner tail outside, vinyl seats facing it, television on a stand left. boy stands at (.55,1.9) facing the glass"""
    chk(-3,3,-3,3,.45,(.24,.225,.185),(.20,.185,.15)); wm=wallm('airw',(.36,.33,.26),(.22,.19,.14),.9); shell(-3,3,-3.4,3,3.3,wm,None,open_=('y1','y0')); al=metalm('alum10',(.36,.36,.35),.12,.32,.8,0,3); boxes([((x,3.05,1.65),(.07,.14,3.3)) for x in(-3,-1.5,0,1.5,3)]+[((0,3.05,z),(6,.14,.08)) for z in(.35,2.55,3.26)],al,.004); box((0,3.05,.17),(6,.10,.30),wm,0); box((0,3.06,1.75),(6,.006,2.9),glass('wpane',(.90,.94,.93),.0,1.02,.9),0)
    # seats
    vn=leather('vinyl',(.115,.075,.040),(.20,.15,.10),.35,.5)
    for k in range(4):
        x=-.95+k*.62+.45; cush((x,.55,.43),(.56,.52,.11),vn,.35); cush((x,.27,.72),(.56,.10,.46),vn,.40,(.16,0,0))
    rod((-.8,.50,.34),(1.7,.50,.34),.022,al); [rod((x,.50+d,.0),(x,.50,.34),.016,al) for x in(-.6,1.5) for d in(-.22,.22)]; suitcase((1.36,.60,.488),.10,(.155,.090,.050),.42,.27,seed=2)
    # television
    T_=(-1.55,1.75,0); wd=aged('tvw',(.15,.075,.035),(.05,.028,.015),(.14,.4),0,1.4,grain=(3,38,38))
    with G(T_,(0,0,.62)): [rod((sx*.24,sy*.15,0),(sx*.20,sy*.12,1.05),.012,al) for sx in(-1,1) for sy in(-1,1)]; box((0,0,1.06),(.62,.44,.03),wd,.005); box((0,.02,1.33),(.70,.42,.50),wd,.018); box((0,-.193,1.33),(.665,.012,.465),mt('bakel',(.012,.011,.010),.35),.006); s=imgplane(.47,.37,imgm('moontv',moonimg(),2.6),.018); s.location=(-.075,-.203,1.33); g=grid(20,20,lambda u,v:((u-.5)*.48,-.026*(1-(2*u-1)**2)*(1-(2*v-1)**2),(v-.5)*.38),glass('tvg',(.96,.98,.98),0,1.02,.95),'tvglass'); g.location=(-.075,-.207,1.33); [lathe([(0,0),(.024,0),(.020,.018),(0,.019)],al,24,Matrix.Translation((.245,-.200,1.46-.075*k))@Matrix.Rotation(HALF,4,'X')) for k in range(2)]; boxes([((.245,-.2005,1.28-.012*k),(.10,.004,.004)) for k in range(8)],al,0); [rod((0,.05,1.58),(s_*.32,.10,2.02),.003,al) for s_ in(-1,1)]; txt('REDRAWN',(-.075,-.235,1.158),.016,mt('tvtx',(.6,.6,.55),.5,0,.8),(HALF,0,0),'sans','CENTER')
    q=V(T_)+Matrix.Rotation(.62,3,'Z')@V((-.08,-.35,1.33)); spot(q,q+Matrix.Rotation(.62,3,'Z')@V((0,-1,-.15)),26,130,(.72,.86,1),1,.12)
    # ashtray stand, calendar
    lathe([(0,0),(.13,0),(.13,.012),(.03,.025),(.016,.05),(.016,.50),(.03,.54),(.11,.56),(.115,.585),(.105,.585),(.095,.57),(0,.565)],al,48,(-.62,.85,0)); q=ashtray(); q.location=(-.62,.85,.566)
    with G((-2.99,1.0,1.75),(0,0,HALF)): box((0,0,0),(.36,.004,.50),cardm('calp',(.54,.51,.43)),.001); txt('1970',(0,-.004,.17),.105,inkm(),(HALF,0,0),'serifb','CENTER'); [txt(str(d+1),(-.135+.045*((d+3)%7),-.004,.07-.055*((d+3)//7)),.022,inkm(),(HALF,0,0),'sans','CENTER') for d in range(30)]
    # airliner tail outside
    w=metalm('planew',(.42,.43,.43),.10,.28,.35,0,.5); y=31; tube([(-16,y,3.6),(-4,y,3.6),(2,y,3.75),(7,y,4.3),(10.5,y,4.9)],(1.85,1.85,1.65,.85,.12),w,40,10,'fus'); 
    def fin(P,t,m): bm=bmesh.new(); A=[bm.verts.new((x,y-t/2,z)) for x,z in P]; B=[bm.verts.new((x,y+t/2,z)) for x,z in P]; bm.faces.new(A); bm.faces.new(B); n=len(P); [bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i])) for i in range(n)]; o=M_(bm,m,'fin',0,False); d=o.modifiers.new('b','BEVEL'); d.width=.06; d.segments=3
    fin([(1.2,5.0),(7.8,5.0),(9.6,10.6),(7.2,10.6)],.28,w); fin([(4.0,6.2),(8.35,6.2),(8.65,7.2),(4.9,7.2)],.30,metalm('planeb',(.05,.08,.13),.12,.3,0,0,.6)); boxes([((7.8,y+s*2.2,4.9),(1.9,4.2,.14),(0,0,s*-.42)) for s in(-1,1)],w,.03); [box((-14+k*.62,y-1.80,4.25),(.24,.08,.34),glow('pwin',(1,.78,.46),3),.03) for k in range(24)]; box((0,60,-.7),(300,113,.2),wetm('tarm',(.10,.10,.098),.50,.25,0,.3),0); [ball((x,48+abs(x)*.3,-.3),.12,glow('runl',(1,.80,.5),30)) for x in range(-30,31,5)]
    if light: sky((.50,.33,.21),(.075,.11,.20),(.30,.25,.27),.75,0,1.8); [strip((x,-.4,3.25),(x,-.4,0),36,.12,2.4,(1,.93,.80)) for x in(-1.2,1.2)]; spot((-14,10,16),(4,31,6),12000,60,(1,.82,.60),.9,.3); area((0,2.6,2.6),(0,0,.6),26,1.8,(.72,.76,1)); boxes([((x,-.4,3.28),(.16,2.4,.03)) for x in(-1.2,1.2)],glow('tubeg',(1,.95,.84),4),.004)
# ============ 17. the records counter ============
def counter(light=True):
    """archive counter. public side y<0 (man at (0,-.75)); counter y -.25...25, top z 1.06; bars above it, shutter half down; staff side y .3..1.6 (clerk at (.25,.62)); back room shelves y 2.6 and near shelf x -1.1 at y 3.3 with the RED file (camera hides behind it, y 4.2)"""
    chk(-2.4,2.4,-3,5,.36); wm=wallm('ctw',(.32,.31,.26),(.070,.105,.090),1.3); shell(-2.4,2.4,-3.2,5.2,3.0,wm,None,open_=('y0','y1')); dk=deskm(); holewall(-2.4,2.4,3.0,(-.95,.95),(1.02,2.25),wm,0,.16); box((0,-.02,1.045),(2.10,.62,.045),dk,.010); boxes([((-1.0,-.02,1.64),(.09,.22,1.24)),((1.0,-.02,1.64),(.09,.22,1.24)),((0,-.02,2.28),(2.1,.22,.10))],dk,.008); br=metalm('barm',(.10,.095,.085),.35,.35,.7,0,4); [rod((x,.06,1.07),(x,.06,2.24),.0085,br) for x in np.arange(-.88,.89,.11) if abs(x)>.18]; rod((-.95,.06,1.42),(-.16,.06,1.42),.008,br); rod((.16,.06,1.42),(.95,.06,1.42),.008,br)
    sl=metalm('shut',(.17,.185,.165),.38,.42,.2,0,3); sheet(lambda u,v:V(((u-.5)*1.92,.105+.010*abs(math.sin(v*11*PI)),1.70+v*.54)),2,133,sl,name='shutter').modifiers.new('s','SOLIDIFY').thickness=.002; box((0,.105,1.695),(1.92,.035,.03),sl,.004); lathe([(.06,0),(.06,.0)],sl,8) if 0 else rod((-.98,.12,2.31),(.98,.12,2.31),.07,sl)
    b=brassm(); lathe([(0,.050),(.006,.050),(.007,.044),(.020,.042),(.036,.030),(.043,.012),(.044,.010),(.041,.010),(.050,.004),(.052,0),(0,0)],b,48,(-.42,-.17,1.068))
    with G((.06,-.17,1.068),(0,0,.12)): leaf(.21,.29,paperm(),.008,2); k=inkm(); txt('REQUEST FOR RECORDS',(0,.115,.0012),.0125,k,font='serifb',al='CENTER'); txt('REDRAWN',(.095,.136,.0012),.0045,k,font='sans',al='RIGHT'); [(boxes([((.0,.07-.026*j,.0011),(.17,.0004,.0002))],k,0),scrawl((-.08,.073-.026*j,.0012),.07+.02*(j%3),.009,mt('bluek',(.020,.026,.075),.6),j,.0004)) for j in range(5)]; txt('NONE FOUND',(0,-.095,.0014),.027,k,(0,0,.06),'sansb','CENTER')
    with G((.40,-.18,1.069),(0,0,-.3)): box((0,0,.0008),(.06,.09,.0008),paperm(),0); txt('47',(0,0,.0016),.040,inkm(),font='sansb',al='CENTER')
    [shelving((x,2.75,0),1.25,2.75,7,0,40+k) for k,x in enumerate((-1.70,1.70))]; shelving((1.05,4.05,0),1.25,2.75,7,PI-.0,44); shelving((-.62,3.62,0),1.30,2.75,7,PI,47,red=(3,.30)); pile((.80,.12+.35,1.07),.24,.33,1,paperm()) if 0 else None
    box((.2,-3.1,1.5),(5,.05,3),wm,0); chair((-1.55,-2.6,0),PI-.4); chair((-.95,-2.65,0),PI+.1); tubeb((0,-1.35,2.93),1.5); tubeb((0,1.15,2.93),1.5)
    if light: world((.035,.05,.06),.5); strip((0,-1.35,2.86),(0,-1.0,0),75,1.5,.12,(.86,.95,.90)); strip((0,1.15,2.86),(0,1.0,0),46,1.5,.12,(.86,.95,.90)); spot((-1.5,4.8,2.4),(-.4,3.75,1.3),52,50,WARM,.8,.06); area((1.5,-2.6,2.2),(0,0,1.2),14,.8,(1,.84,.62))
def tubeb(l,w=1.2): x,y,z=l; box((x,y,z+.03),(w+.1,.16,.05),metalm('tubef',(.34,.34,.31),.2,.4,0,0,3),.008); [rod((x-w/2,y+d,z-.01),(x+w/2,y+d,z-.01),.013,glow('tubeg2',(.88,1,.94),6)) for d in(-.04,.04)]
# ============ 18. the savings jar ============
def jar(light=True):
    "kitchen table at night, top z .76. jar at (0,0), letter at (-.17,-.10), wall calendar behind at y .62: January 1993, red ring round the middle of the month"
    m=aged('tabw',(.125,.070,.038),(.035,.020,.012),(.2,.5),0,1.2,grain=(3,38,38)); box((0,.05,.742),(1.5,1.05,.036),m,.008); z=.760; g=np.random.default_rng(4); G_=glass(); lathe([(0,0),(.052,0),(.058,.006),(.060,.02),(.060,.125),(.052,.142),(.046,.148),(.046,.160),(.049,.162),(.046,.165),(.0425,.163),(.0425,.147),(.049,.140),(.0568,.124),(.0568,.012),(.05,.008),(0,.007)],G_,64,(0,0,z)); boxes([((-.0+.012*math.sin(k),-.0602,z+.03+.0*k),(.0,.0,.0)) for k in range(1)],mt('hole',(0,0,0),1),0)
    P=[]
    for k in range(230): h=.012+.086*k/230; a=g.uniform(0,6.28); r=.040*math.sqrt(g.random()); P.append((r*math.cos(a),r*math.sin(a),h,g.uniform(-.75,.75)*(.5+.5*g.random()),g.uniform(-.75,.75)*(.5+.5*g.random())))
    coins(P,(0,0,z),R=.0125); coins([(.105,-.05,.0004,0,0),(.122,-.075,.0004,0,0),(.108,-.052,.0026,.05,.02),(.15,-.03,.0004,0,0),(-.03,-.105,.0004,0,0),(.09,-.11,.0004,0,0)],(0,0,z),R=.0125)
    with G((0,-.0612,z+.072),(HALF,0,0)): leaf(.058,.040,cardm('jlab',(.50,.44,.32)),.0,1) ; txt('MUM',(0,.001,.0014),.021,inkm(),(0,0,.05),'ital','CENTER')
    with G((-.175,-.10,z),(0,0,.30)): leaf(.15,.21,aged('ltr',(.54,.50,.40),(.36,.30,.20),(.8,.95),0,3),.012,2); [scrawl((-.060,.080-.0145*j,.0013),.115-.03*((j*3)%4==0),.0075,mt('bluek',(.020,.026,.075),.6),j+90,.00033,words=4) for j in range(11)]; txt('REDRAWN',(.068,-.098,.0012),.0042,inkm(),font='sans',al='RIGHT')
    with G((-.295,.085,z+.001),(0,0,-.35)): box((0,0,.0008),(.16,.11,.0012),aged('env',(.46,.44,.38),(.30,.25,.17),(.8,.95),0,4),.0003); box((.060,.036,.0018),(.024,.029,.0005),aged('stmp',(.10,.16,.22),(.05,.08,.11),(.6,.8),0,30),0); [ann_at((.040,.032,.0024),q) for q in(.013,.015)]; scrawl((-.055,-.005,.0018),.07,.009,inkm(),5,.0004)
    with G((-.06,-.225,z+.004),(0,0,1.25)): rod((0,-.07,.0),(0,.06,.0),.0036,aged('biro',(.44,.40,.28),r=(.2,.4),sc=6)); tube([(0,.06,0),(0,.070,0),(0,.076,0)],(.0034,.0018,.0005),brassm(),10,4)
    gl=leather('wglove',(.24,.175,.095),(.36,.28,.17),.9,.8); 
    for k,(x,y,a) in enumerate(((.27,.04,.4),(.31,.02,.7))):
        with G((x,y,z+.004+.022*k),(0,0,a)): q=[ball((0,0,.014),1,gl,(.045,.050,.015)),ball((0,-.06,.014),1,gl,(.040,.045,.016))]+[ball((-.032+.021*i,.070+.012*math.sin(i*1.1+.5),.012),1,gl,(.0115,.040,.0115),(0,0,.12-.08*i)) for i in range(4)]+[ball((.050,.0,.013),1,gl,(.013,.034,.012),(0,0,-.6))]; fuse(q,gl,.0035,5,'glove')
    q=ashtray(); q.location=(.36,-.20,z) if 0 else (.30,.26,z)
    # wall and calendar
    wp=aged('wpaper2',(.24,.225,.17),(.11,.09,.06),(.75,.95),0,.9,streak=.5,chip=(.18,.165,.135)); box((0,.68,1.5),(4,.1,3),wp,0)
    with G((.045,.622,1.17)): cp_=aged('calp2',(.56,.53,.45),(.38,.32,.22),(.75,.92),0,3); [box((.0,.004-.0012*k,-.001*k),(.36,.0008,.44),cp_,0,(0,.004*(k%3-1),0)) for k in range(5)]; k_=inkm(); txt('JANUARY 1993',(0,-.0035,.175),.036,k_,(HALF,0,0),'serifb','CENTER'); [txt('MTWTFSS'[d],(-.147+.049*d,-.0035,.128),.017,k_,(HALF,0,0),'sansb','CENTER') for d in range(7)]; [txt(str(d+1),(-.147+.049*((d+4)%7),-.0035,.086-.054*((d+4)//7)),.026,k_,(HALF,0,0),'sans','CENTER') for d in range(31)]; d=14; c=V((-.147+.049*((d+4)%7),-.0045,.086-.054*((d+4)//7))); tube([c+V((.026*math.cos(a)*(1+.05*math.sin(a*2.3)),-.0004,.025*math.sin(a)*(1+.07*math.cos(a*1.7)))) for a in np.linspace(.6,7.6,30)],(.0014,)*30,redink(),6,3); [boxes([((-.147+.049*((q+4)%7),-.0038,.086-.054*((q+4)//7)),(.040,.0006,.0016),(0,s*.75,0)) for s in(-1,1)],mt('pencilb',(.06,.06,.065),.7),0) for q in range(6)]; ball((0,-.004,.210),.006,steelm()); txt('REDRAWN',(.168,-.0035,-.208),.0060,k_,(HALF,0,0),'sans','RIGHT')
    if light: world((.03,.04,.06),.4); spot((-.42,-.15,1.75),(.03,.12,.80),62,66,WARM,.7,.035); spot((-.5,-.6,1.9),(.05,.62,1.17),26,34,WARM,.8,.05); spot((.8,.35,1.35),(0,0,.82),14,40,COOL,.9,.08); area((.4,-1.0,1.5),(0,0,.8),4,.5,(1,.9,.78))
def ann_at(l,r):
    o=ann(r-.0005,r,mt('pmk',(.03,.03,.035),.8)); o.location=l; return o
# ============ 20. the chapel ============
def chapel(light=True):
    """small plain chapel: aisle x -.55...55 along y -1..8.6, pews both sides, flowers and candles at the front (y 8), tall window behind. man stands at (0,3.2), back to camera. nothing else is shown. suitcase with the old red tag on the near pew, right"""
    st=rockm('chst',(.30,.28,.24),1.6); g=wetm('chfl',(.16,.15,.13),.90,1.,.5,.34); box((0,4,-.05),(8,14,.1),g,0); wm=plastm('chw',(.38,.36,.31)); holewall(-3.3,3.3,6.4,(-.62,.62),(2.0,4.5),wm,9.6,.3); [box((s*3.35,3.5,3.2),(.2,13,6.4),wm,0) for s in(-1,1)]; [boxes([((0,y,5.25),(6.6,.20,.22)),((-1.6,y,5.9),(3.7,.16,.18),(0,-.5,0)),((1.6,y,5.9),(3.7,.16,.18),(0,.5,0))],dkm(),.01) for y in(0,3,6,9)]; box((0,3.5,7.0),(8,13,.1),dkm(),0)
    # window with a pointed head, plain leaded glass
    n=20; P=[(-.62,2.0),(.62,2.0)]+[(-.62+1.24*math.cos(a),3.55+1.24*math.sin(a)*.95) for a in np.linspace(0,1.047,n)]+[(.62-1.24*math.cos(a),3.55+1.24*math.sin(a)*.95) for a in np.linspace(1.047,0,n)]; tube([(x*1.03,9.44,z) for x,z in P]+[(P[0][0]*1.03,9.44,P[0][1])],(.075,)*(len(P)+1),st,12,2); ld=mt('lead',(.05,.05,.05),.5,.6); boxes([((x,9.5,3.3),(.012,.02,2.6)) for x in(-.41,-.205,0,.205,.41)]+[((0,9.5,2.0+.26*k),(1.24,.02,.012)) for k in range(1,10)],ld,0); box((0,9.52,3.25),(1.24,.004,2.5),glow('chglass',(.62,.78,1),2.4),0)
    boxes([((s*(.31+.36),9.46,4.55),(.62,.10,.9),(0,s*-.80,0)) for s in(-1,1)],wm,0)
    # pews
    pw=aged('pewm',(.115,.060,.030),(.030,.017,.010),(.16,.5),0,1.2,isl=.1,grain=(3,38,38)); I=[]; J=[]
    for k in range(8):
        y=.2+k*.92
        for s in(-1,1): I+=[((s*1.83,y,.45),(2.3,.36,.035)),((s*1.83,y-.20,.72),(2.3,.030,.42),(.12,0,0)),((s*1.83,y-.24,.94),(2.36,.075,.035)),((s*1.83,y-.36,.60),(2.3,.14,.022))]; J+=[((s*(.66),y-.05,.48),(.055,.48,.96)),((s*(.66),y-.21,.98),(.065,.10,.05)),((s*3.0,y-.05,.45),(.055,.48,.9))]
    boxes(I,pw,.005); boxes(J,pw,.012); ru_=aged('runner',(.075,.080,.082),(.040,.040,.038),(.85,.95),0,2); sheet(lambda u,v:V(((u-.5)*.86,-2+10.2*v,.006+.004*nz.noise(V((u*3,v*30,0))))),20,200,ru_,name='runner')
    # front: step, table, flowers, candles
    box((0,8.7,.08),(6.6,1.7,.16),st,.015); cl=mt('altc',(.42,.41,.37),.9); box((0,8.95,.62),(1.5,.55,.90),dkm(),.01); sheet(lambda u,v:V(((u-.5)*1.62,8.95+(v-.5)*.62,1.082-.0)),4,4,cl); sheet(lambda u,v:V(((u-.5)*1.62,8.64-.01*math.sin(u*40),1.082-.24*v)),160,8,cl)
    [candle((x,8.92,1.085),h) for x,h in((-.60,.26),(-.48,.19),(.50,.24),(.62,.17))]; flowers((-.02,8.85,1.085)); flowers((-1.0,8.2,.16),stand=.75); flowers((1.0,8.2,.16),stand=.75)
    suitcase((.95,.24,.468),.35,(.135,.080,.046),.44,.28,seed=1,strap=True); [box((1.1+.55*k,.92+.0,.482),(.12,.17,.025),leather('hym',(.045,.020,.018),(.15,.09,.07),.6,2),.003,(0,0,.2*k)) for k in range(3)]
    if light: world((.05,.065,.09),.5); spot((1.4,17,8.2),(-.05,3.6,.6),26000,20,(.72,.84,1),.4,.12); area((0,9.2,3.3),(0,2,1),90,1.3,(.70,.82,1)); spot((-2.4,-1.6,3.8),(.3,1.8,.6),520,60,WARM,.9,.2); spot((.9,7.2,2.3),(0,8.85,1.35),40,40,(1,.88,.72),.9,.1); fog(.018,(0,4.6,2.8),(6.5,9.6,5.5)); dust(200,(-.9,0,.6),(.9,6,3),.7)
def dkm(): return aged('beamw',(.055,.034,.020),(.018,.012,.008),(.4,.75),0,1.,grain=(3,30,30))
def candle(l,h):
    wx=mat('wax',(.62,.56,.42),.45) if 'wax' not in bpy.data.materials else bpy.data.materials['wax']; x,y,z=l; lathe([(0,0),(.045,0),(.047,.008),(.020,.014),(.018,.05),(.028,.055),(0,.056)],brassm(),32,l); lathe([(0,.055),(.0125,.055),(.0125,.055+h-.01),(.0115,.055+h),(0,.055+h-.004)],wx,24,l,wob=.001); f=ball((x,y,z+h+.075),1,glow('flame',(1,.62,.26),60),(.006,.006,.017)); f.visible_shadow=False; point((x,y,z+h+.08),2.2,(1,.66,.34),.012)
def shade_(n,c): return A2.shade_m(n,c)
def bloom(l,rot,m,R=.045,seed=0,rows=4):
    r=random.Random(seed)
    with G(l,rot):
        for j in range(rows):
            k=9-j; q=R*(1-.21*j); 
            for i in range(k): a=(i+j*.5)/k*6.283+r.uniform(-.1,.1); e=.25+.32*j; sheet(lambda u,v,a=a,q=q,e=e:Matrix.Rotation(a,3,'Z')@V(((u-.5)*q*.85*math.sin(min(1,v*1.15)*PI*.80+.18),q*v*math.cos(e*v),.010*j*.6+q*v*math.sin(e*v)*1.0+.16*q*(2*u-1)**2)),7,7,m,name='petal')
def flowers(l,stand=0,red=True):
    "white flowers in a vase; exactly one is red when stand is 0"
    x,y,z=l; g=random.Random(int(x*100)+3); wh=shade_('petw',(.88,.85,.76)); rd_=aged('petr',(.58,.006,.014),(.30,.003,.008),(.4,.65),0,20); gr=aged('leafg',(.045,.085,.030),(.018,.034,.014),(.35,.6),0,14); 
    if stand: rod((x,y,z),(x,y,z+stand),.014,brassm()); lathe([(0,0),(.12,0),(.02,.03)],brassm(),32,l); z+=stand
    lathe([(0,0),(.045,0),(.06,.03),(.055,.10),(.036,.15),(.046,.19),(.043,.19),(.033,.15),(0,.13)],aged('vase',(.30,.31,.30),(.15,.14,.12),(.12,.35),0,5),48,(x,y,z)); n=13
    for i in range(n):
        a=i*2.4; d=.04+.12*math.sqrt(i/n); p=V((x+d*math.cos(a),y+d*math.sin(a)*.8,z+.40-.9*d+g.uniform(-.015,.02))); r_=(red and not stand and i==1); p=V((x+.03,y-.10,z+.30)) if r_ else p; tube([(x,y,z+.15),((x+p.x)/2,(y+p.y)/2,z+.26),tuple(p)],(.0028,)*3,gr,6,5); di=(p-V((x,y,z+.17))).normalized()+V((0,-.35,.2)); ro=di.to_track_quat('Z','Y').to_euler(); bloom(p,tuple(ro),rd_ if r_ else wh,.052 if r_ else .042,i)
        if i%2==0: q=p-V((0,0,.05)); sheet(lambda u,v,q=q,a=a:q+Matrix.Rotation(a+1,3,'Z')@V(((u-.5)*.035*math.sin(v*PI),.10*v,.03*math.sin(v*3)-.02*v)),5,9,gr,name='lf')
# ============ cameras: name -> (set, (camera, target, lens, focus, fstop, bounces, exposure)) ============
VIEWS={
 'dock':(dock,((.55,-5.4,.62),(-.1,3.6,5.6),23,4.9,5.6,5,.5)),
 'dock_case':(dock,((.42,-2.3,.40),(-.42,.4,.95),30,1.75,3.2,5,.5)),
 'dock_row':(lambda:dock('row'),((.6,-4.1,1.15),(-4.2,1.4,1.75),27,4.4,4,5,.5)),
 'stamp':(stampdesk,((.0,-.03,1.36),(0,0,.76),42,.59,5.6,6)),
 'stamp_low':(stampdesk,((.20,-.46,.93),(.02,-.05,.785),48,.45,4,6)),
 'window':(parlour,((-.25,-2.65,1.50),(.0,.2,1.50),34,2.5,5.6,7,.4)),
 'window_sill':(parlour,((-.42,.62,1.22),(-.14,.0,1.02),36,.55,3.2,7,.4)),
 'window_late':(lambda:parlour(True),((.10,-1.45,1.62),(.14,1.2,1.02),32,2.0,5.6,7,.4)),
 'deck':(deck,((.45,-2.7,1.75),(-.05,6,-.6),25,2.8,5.6,6)),
 'deck_flag':(deck,((.42,-.62,1.28),(.06,.3,1.13),38,.75,3.5,6)),
 'home':(homedoor,((.75,-5.0,1.35),(.02,0,1.95),28,4.6,5.6,6,.4)),
 'home_bell':(homedoor,((.70,-1.05,1.92),(1.0,0,1.95),38,.95,3.2,6,.4)),
 'home_hooks':(lambda:homedoor(1.35),((-.55,.95,1.75),(1.2,2.85,1.72),32,2.1,4,7,.4)),
 'bench':(bench,((.75,-2.75,1.45),(-.18,1.9,1.45),25,4.2,5.6,6,.7)),
 'bench_cap':(lambda:bench(),((.80,.72,.78),(.30,1.75,.55),40,1.12,3.2,6,.4)),
 'field':(outback,((.42,-1.85,1.45),(.30,5,1.0),27,2.6,8,5,.4)),
 'field_poster':(outback,((-.45,-2.15,1.42),(-.62,0,1.36),42,2.1,5.6,5)),
 'field_spades':(outback,((1.0,2.15,.72),(1.9,5.4,.50),28,2.6,4,5,.4)),
 'telegram':(telegram,((.05,-.52,1.22),(-.0,-.09,.77),38,.58,4,6,.2)),
 'telegram_drawer':(telegram,((.16,-1.12,1.24),(-.02,-.40,.72),40,.90,3.5,6,.2)),
}
VIEWS.update({
 'dorm':(dorm,((.25,-3.9,1.45),(0,3,1.12),25,4.2,5.6,5,.5)),
 'dorm_window':(dorm,((.35,.35,1.35),(-.05,3,1.55),30,2.4,4,5,.5)),
 'dorm_bed':(dorm,((.30,-2.30,1.05),(1.25,-1.45,.58),34,1.1,3.2,5,.5)),
 'ledger':(ledger,((.13,-.30,1.24),(.105,.02,.79),38,.52,4,6,.2)),
 'ledger_macro':(ledger,((.03,-.13,.93),(.105,.022,.795),50,.21,5.6,6,.2)),
 'water':(water,((-.35,-1.75,.62),(.9,8,1.55),26,2.1,5.6,5,.4)),
 'water_torn':(water,((.0,-.20,1.25),(.06,.62,0),34,1.45,5.6,5,.4)),
 'files':(files,((.55,-3.1,1.05),(.0,1.6,1.95),25,4.2,5.6,5,.4)),
 'files_desk':(files,((-.25,-2.35,1.55),(-.18,-1.05,.86),30,1.4,4,6,.3)),
 'file_one':(lambda:files(True),((.05,-1.16,1.95),(.05,-1.09,.76),44,1.17,5.6,6,.3)),
 'airport':(airport,((.10,-2.1,1.38),(.05,6,1.85),24,3.6,5.6,6,.3)),
 'airport_tv':(airport,((-.72,.50,1.36),(-1.58,1.75,1.34),36,1.3,3.5,6,.2)),
 'airport_case':(airport,((.75,-.0+1.55,.92),(1.36,.55,.60),38,1.1,3.5,6,.3)),
 'counter':(counter,((.28,-1.95,1.55),(-.02,.1,1.45),30,1.85,5.6,6,.3)),
 'counter_back':(counter,((-.62,4.65,1.52),(-.20,0,1.38),30,1.0,5.6,6,.3)),
 'jar':(jar,((.10,-.72,1.06),(-.0,.2,.93),36,.76,4,8,.2)),
 'jar_calendar':(jar,((-.05,-.05,1.22),(.045,.62,1.13),44,.66,5.6,6,.2)),
 'chapel':(chapel,((.18,-1.7,1.55),(0,8,1.75),27,5.0,5.6,5,.4)),
 'chapel_flower':(chapel,((.22,8.02,1.42),(-.0,8.8,1.33),44,.78,3.2,6,.3)),
 'chapel_tag':(chapel,((.35,-.62,.95),(.98,.3,.64),36,1.0,3.2,6,.4)),
})
if __name__=='__main__':
    n=os.environ.get('SC','dock'); f,a=VIEWS[n]; f(); print('TRIS',sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH')); snap('v10_'+n,*a)
