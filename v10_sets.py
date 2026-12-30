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
        x,y=(u-.5)*w,(v-.5)*h; e=max(0,abs(u-.5)*2-(1-cor))/cor*max(0,abs(v-.5)*2-(1-cor*w/h))/(cor*w/h); return V((x,y,.0004+curl*e*(1+nz.noise(V((round(u)*3+seed,round(v)*5,1))))*1.6+.0005*abs(nz.noise(V((x*22+seed,y*22,0))))))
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
    P=np.asarray(P,float); n=len(P); sc=np.broadcast_to(np.asarray(sc,float).reshape((-1,1) if np.ndim(sc)==1 else (-1,3) if np.ndim(sc)==2 else (1,1)),(n,3)); Q=T[None]*sc[:,None]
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
