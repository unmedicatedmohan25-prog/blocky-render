# secret 1955 meeting, real people. scenes: table, whisper, hands, one/face (suit check)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from suit import *
N=os.environ['SC']
if N in('one','face'):
    world((.35,.37,.42),.25); box((0,0,-.05),(8,8,.1),mat('gf',(.12,.12,.12),.8),0)
    def pz(p):
        if N=='one': p.turn('spine',(1,0,0),3); p.reach('L',(.20,-.26,1.02),None,(-.5,-.8,-.1),(-.3,0,-1)); p.curl('L',30,30); p.reach('R',(-.25,-.03,.86)); p.curl('R',28,20); look(p,(-.5,-2,1.5))
        else: p.sit(.46,8); arm(p,'L',(.13,-.40)); arm(p,'R',(-.15,-.42)); p.curl('L',22,15); p.curl('R',30,20); look(p,(.1,-1.5,.9))
    m=suitman('a',pz,(.035,.036,.045),None,'side',.6,stubble=.6,full=N=='one',hi=N=='face',table=None if N=='one' else .76,face=dict(jaw=.4,nose=.5,brow=.6,chin=.4),bulk=.15); m.place((0,0,0),0)
    if N=='face': box((0,-.24*m.sc-.6,.74),(1.6,1.2,.04),mat('tb',(.10,.05,.025),.4))
    spot((1.0,-1.6,2.6),(0,0,1.2),170,50,(1,.86,.68),.8,.06); spot((-1.5,1.6,2.4),(0,0,1.3),120,50,(.7,.82,1),.8,.1)
    if N=='one': shoot('s_one',(.5,-3.3,1.25),(0,0,.90),50)
    else: shoot('s_face',(.45,-1.75,1.32),(0,-.12,1.10),56)
# ---------- the room ----------
WARM=(1,.76,.48); TZ=.76; HW=.45
def wood(name,c,axis=1,r=.34,wear=.5):
    M,L,b=base(name,c,r); o=N_(M,'ShaderNodeTexCoord').outputs['Object']; mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=[(1.2 if k==axis else 22) for k in range(3)]; L.new(o,mp.inputs[0]); n=N_(M,'ShaderNodeTexNoise',Scale=2.2,Detail=10,Roughness=.65,Distortion=.6); L.new(mp.outputs[0],n.inputs['Vector']); k=ramp(M,.30,.70,tuple(x*.42 for x in c),tuple(x*1.45 for x in c)); L.new(n.outputs[0],k.inputs[0]); col=k.outputs[0]
    g=N_(M,'ShaderNodeTexNoise',Scale=5,Detail=9); L.new(o,g.inputs['Vector']); w=ramp(M,.52,.70,(0,0,0),(wear,)*3); L.new(g.outputs[0],w.inputs[0]); col=mix(M,w.outputs[0],col,tuple(x*1.9+.012 for x in c)); L.new(col,b.inputs['Base Color'])
    q=ramp(M,.3,.7,(r*.65,)*3,(min(1,r*1.8),)*3); L.new(g.outputs[0],q.inputs[0]); L.new(q.outputs[0],b.inputs['Roughness']); u=N_(M,'ShaderNodeBump',Strength=.25,Distance=.0012); L.new(n.outputs[0],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
def scratches(n,x,y,z,m,seed=2):
    R=np.random.default_rng(seed); bm=bmesh.new()
    for i in range(n):
        p=Vector((R.uniform(-x,x),R.uniform(-y,y),z)); a=R.normal()*.5+(1.57 if R.random()<.7 else 0); l=R.exponential(.05)+.015; c=R.normal()*2.; w=R.uniform(.0002,.0006); prev=None
        for k in range(8):
            d=Vector((math.cos(a),math.sin(a),0)); s_=d.cross(Vector((0,0,1)))*w*math.sin(math.pi*(k+.4)/7.8); v=(bm.verts.new(p+s_),bm.verts.new(p-s_))
            if prev and abs(p.x)<x and abs(p.y)<y: bm.faces.new((prev[0],v[0],v[1],prev[1]))
            prev=v; p=p+d*l/7; a+=c*l/7
    return M_(bm,m,'scr')
def sheetp(l,rz,m,w=.21,h=.29,seed=1,bend=.004):
    bm=bmesh.new(); g=[[bm.verts.new((w*(i/8-.5),h*(j/10-.5),.0012+bend*max(0,nz.noise(Vector((i*.4+seed*7,j*.35,seed)))+.35*(i in(0,8))*(j in(0,10))))) for j in range(11)] for i in range(9)]
    for i in range(8):
        for j in range(10): bm.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
    o=M_(bm,m,'paper',.0004); o.location=l; o.rotation_euler=(0,0,rz); return o
def lines(l,rz,m,n=21,seed=3,w=.15):
    R=np.random.default_rng(seed); bm=bmesh.new()
    for i in range(n):
        y=.115-.0105*i; x=-w/2
        while x<w/2-.01:
            q=min(R.uniform(.008,.03),w/2-x); v=[bm.verts.new((a,b,.0052)) for a,b in((x,y),(x+q,y),(x+q,y+.0017),(x,y+.0017))]; bm.faces.new(v); x+=q+.004
            if i%5==4 and x>0: break
    o=M_(bm,m,'type'); o.location=l; o.rotation_euler=(0,0,rz); return o
def lathe(P,m,l,n=40,name='lathe'):
    bm=bmesh.new(); prev=None
    for r,z in P:
        R=[bm.verts.new((r*math.cos(k/n*6.28319),r*math.sin(k/n*6.28319),z)) for k in range(n)]
        if prev: [bm.faces.new((prev[k],prev[(k+1)%n],R[(k+1)%n],R[k])) for k in range(n)]
        prev=R
    o=M_(bm,m,name); o.location=l; return o
def thin(name,c,gloss=.09):
    "clear glass that lets light through (no black glass)"
    M=bpy.data.materials.new(name); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); t=q.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(*c,1); g=q.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.03; x=q.nodes.new('ShaderNodeMixShader'); l=q.nodes.new('ShaderNodeLayerWeight'); l.inputs[0].default_value=.25; m=q.nodes.new('ShaderNodeMath'); m.operation='MULTIPLY_ADD'; m.inputs[1].default_value=.75; m.inputs[2].default_value=gloss; m.use_clamp=True; q.links.new(l.outputs['Facing'],m.inputs[0]); q.links.new(m.outputs[0],x.inputs[0]); q.links.new(t.outputs[0],x.inputs[1]); q.links.new(g.outputs[0],x.inputs[2]); q.links.new(x.outputs[0],o.inputs[0]); return M
def glassm(): return thin('glass',(.90,.92,.92))
def whiskey(): return thin('whis',(.80,.42,.10),.05)
def paperm():
    M,L,b=base('pp',(.55,.50,.40),.9); o=N_(M,'ShaderNodeTexCoord').outputs['Object']; n=N_(M,'ShaderNodeTexNoise',Scale=13,Detail=8); L.new(o,n.inputs['Vector']); k=ramp(M,.3,.75,(.42,.36,.26),(.58,.53,.43)); L.new(n.outputs[0],k.inputs[0]); L.new(k.outputs[0],b.inputs['Base Color']); return M
def tumbler(l,gl,wh): lathe([(0,0),(.034,0),(.038,.09),(.0355,.09),(.032,.012),(0,.012)],gl,l); lathe([(0,.0125),(.0318,.0125),(.0335,.038),(0,.038)],wh,l)
def ashtray(l,gl,ash,cg):
    lathe([(0,0),(.055,0),(.062,.026),(.052,.026),(.045,.008),(0,.008)],gl,l); lathe([(0,.0085),(.036,.0085),(.02,.013),(0,.015)],ash,l)
    for a in(.4,2.4,4.1): x=Vector(l); cigar(x+Vector((.02*math.cos(a),.02*math.sin(a),.016)),x+Vector((.05*math.cos(a+.5),.05*math.sin(a+.5),.020)),cg,False)
def cigar(a,b,cg,lit=True):
    a,b=Vector(a),Vector(b); d=(b-a); rod(a,a+d*.30,.0041,cg[1]); rod(a+d*.3,b,.0040,cg[0])
    if lit: rod(b,b+d.normalized()*.004,.0040,cg[2]); rod(b+d.normalized()*.004,b+d.normalized()*.013,.0039,cg[3],.0030)
def cgm(): return(mat('cgw',(.70,.67,.60),.8),mat('cgf',(.42,.24,.10),.8),mat('cge',(1,.22,.04),.8,e=9),mat('cga',(.30,.29,.28),.95))
def chair(l,rz,m,lm,studs=True):
    X=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z'); O=[]
    for x in(-.20,.20): O.append(box((x,.22,.50),(.042,.045,1.0),m,.008)); O.append(box((x,-.20,.22),(.042,.042,.44),m,.006))
    O+=[box((0,0,.44),(.45,.46,.035),m,.01),box((0,0,.465),(.42,.42,.04),lm,.015),box((0,.22,.985),(.46,.05,.075),m,.018),box((0,.22,.60),(.40,.03,.05),m,.008),box((0,.215,.79),(.36,.045,.27),lm,.02)]
    if studs:
        br=mat('stud',(.35,.22,.08),.3,1)
        for i in range(15):
            for z in(.665,.915): O.append(ball((-.168+.024*i,.239,z),.0052,br))
    for o in O: bpy.context.view_layer.update(); o.matrix_world=X@o.matrix_world
    return O
def folder(l,rz,op=0):
    m,L,b=base('folder',(.50,.006,.008),.55); n=N_(m,'ShaderNodeTexNoise',Scale=24,Detail=9); o=N_(m,'ShaderNodeTexCoord').outputs['Object']; L.new(o,n.inputs['Vector']); k=ramp(m,.33,.70,(.17,.002,.003),(.46,.007,.008)); L.new(n.outputs[0],k.inputs[0]); n3=N_(m,'ShaderNodeTexNoise',Scale=70,Detail=6); L.new(o,n3.inputs['Vector']); k3=ramp(m,.62,.74,(0,0,0),(.5,.5,.5)); L.new(n3.outputs[0],k3.inputs[0]); L.new(mix(m,k3.outputs[0],k.outputs[0],(.50,.10,.07)),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.72; u=N_(m,'ShaderNodeBump',Strength=.25,Distance=.001); L.new(n.outputs[0],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal'])
    pg=mat('fpg',(.62,.56,.44),.9,noise=18); root=bpy.data.objects.new('folder',None); S.collection.objects.link(root); Q=[]
    for i in range(6): p=sheetp((.002*(i%3)-.002,.003*(i%2),.003+.0022*i),.012*(i%3-1),pg,.222,.300,i+4,.0015); Q.append(p)
    a=box((0,0,.0012),(.235,.315,.0016),m,.0005); c=box((0,0,.0185),(.235,.315,.0016),m,.0005); t=box((.128,.07,.0175),(.024,.085,.0014),m,.0005); lb=box((.02,.075,.0196),(.115,.055,.0006),mat('lbl',(.66,.60,.47),.9,noise=20),0); s1=box((-.1175,0,.0098),(.0016,.315,.0186),m,.0005); Q+=[a,c,t,lb,s1]
    ik=mat('fink',(.05,.012,.012),.9)
    for i,w in enumerate((.09,.07,.05)): Q.append(box((.02-.045+w/2,.092-.015*i,.0201),(w,.003,.0002),ik,0))
    for q in Q: q.parent=root
    root.location=l; root.rotation_euler=(0,0,rz); return root
def smoke(l,s,dens,noise=6,name='sm'):
    M=bpy.data.materials.new(name); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); v=q.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Color'].default_value=(.85,.83,.80,1); v.inputs['Anisotropy'].default_value=.25; q.links.new(v.outputs[0],o.inputs['Volume'])
    if noise:
        c=q.nodes.new('ShaderNodeTexCoord'); n=q.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=noise; n.inputs['Detail'].default_value=5; n.inputs['Distortion'].default_value=1.2; q.links.new(c.outputs['Object'],n.inputs['Vector']); r=q.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.36; r.inputs[2].default_value=.72; r.inputs[3].default_value=dens*.25; r.inputs[4].default_value=dens*2.2; q.links.new(n.outputs[0],r.inputs[0]); q.links.new(r.outputs[0],v.inputs['Density'])
    else: v.inputs['Density'].default_value=dens
    return box(l,s,M,0)
def wisp(a,h,seed=1,r=.004):
    "thin smoke line rising from a cigarette"
    M=bpy.data.materials.new('wisp'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); v=q.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=4; v.inputs['Color'].default_value=(.9,.9,.92,1); q.links.new(v.outputs[0],o.inputs['Volume']); P=[];R=[]
    for i in range(12): t=i/11; P.append(Vector(a)+Vector((.045*t*math.sin(t*9+seed),.035*t*math.sin(t*7+2*seed),h*t))); R.append(r*(.35+2.4*t))
    tube(P,R,M,12,6,'wisp')
def lamp(x,y,z,e,cone=158):
    "enamel shade, bulb, one hard warm key"
    en=mat('enam',(.012,.022,.018),.28); inn=mat('enin',(.75,.70,.58),.5); lathe([(.022,.20),(.030,.19),(.036,.15),(.075,.125),(.20,.012),(.205,.0)],en,(x,y,z)); lathe([(.032,.148),(.072,.120),(.197,.010),(.2045,.0005)],inn,(x,y,z)); rod((x,y,z+.2),(x,y,4),.005,black); ball((x,y,z+.045),.030,mat('bulb',(1,.72,.40),.4,e=26)); spot((x,y,z+.005),(x,y,0),e,cone,WARM,.22,.028)
def room(y0,y1):
    pn=wood('panel',(.030,.016,.009),2,.42,.35); fl=wood('floorw',(.022,.013,.009),1,.30,.6); W=1.95; box((0,1,-.03),(6,9,.06),fl,0)
    def wallrun(a,b,fix,ax):
        n=round(abs(b-a)/.62)
        for i in range(n):
            u=a+(b-a)*(i+.5)/n; w=abs(b-a)/n
            for z,h in((.50,.72),(1.62,1.30),(2.75,.75)):
                f=lambda du,dz,sx,sz,d,th:box((u+du,fix-d,z+dz) if ax=='x' else (fix-d*(1 if fix>0 else -1),u+du,z+dz),(sx,th,sz) if ax=='x' else (th,sx,sz),pn,.006)
                f(0,0,w-.16,h-.14,.004,.03)
                for g in(1,-1): f(g*(w-.14)/2,0,.022,h-.12,.016,.03); f(0,g*(h-.12)/2,w-.12,.022,.016,.03)
        if ax=='x': box(((a+b)/2,fix+.03,1.6),(abs(b-a),.05,3.3),pn,0); box(((a+b)/2,fix-.03,.96),(abs(b-a),.05,.05),pn,.012); box(((a+b)/2,fix-.02,.09),(abs(b-a),.04,.18),pn,.01)
        else: g=1 if fix>0 else -1; box((fix+.03*g,(a+b)/2,1.6),(.05,abs(b-a),3.3),pn,0); box((fix-.03*g,(a+b)/2,.96),(.05,abs(b-a),.05),pn,.012)
    wallrun(-W,W,y1,'x'); wallrun(y0,y1,W,'y'); wallrun(y0,y1,-W,'y'); return pn
def tableset(L_=2.1,yc=0):
    tw=wood('tabw',(.085,.040,.018),1,.30,.55); box((0,yc,TZ-.02),(2*HW,L_,.04),tw,.007); box((0,yc,TZ-.085),(2*HW-.10,L_-.1,.09),tw,.004)
    for x in(-1,1):
        for y in(-1,1): box((x*(HW-.08),yc+y*(L_/2-.10),.34),(.08,.08,.68),tw,.01)
    o=scratches(260,HW-.02,L_/2-.02,TZ+.0003,mat('scr',(.26,.15,.08),.6)); o.location.y=yc; o=scratches(60,HW-.02,L_/2-.02,TZ+.0004,mat('scrd',(.012,.006,.003),.6),7); o.location.y=yc; return tw
def ring(x,y,r=.036):
    "old glass stain: flat, broken, darker wood"
    bm=bmesh.new(); prev=None
    for i in range(73):
        t=i/72*6.28319; w=.0009*(.3+max(0,.6+nz.noise(Vector((math.cos(t)*2+x*30,math.sin(t)*2,y*30)))*1.6)); v=[bm.verts.new((x+(r+g*w)*math.cos(t),y+(r+g*w)*math.sin(t),TZ+.0003)) for g in(-1,1)]
        if prev: bm.faces.new((prev[0],v[0],v[1],prev[1]))
        prev=v
    M_(bm,mat('ring',(.020,.009,.004),.5),'ring')
class At:
    "where a man sits, so his pose can look at world points"
    def __init__(s,loc,rz,h=1.77): s.loc=Vector(loc); s.rz=rz; s.h=h; s.sc=h/1.69
    def __call__(s,w): return Matrix.Rotation(-s.rz,3,'Z')@(Vector(w)-s.loc)/s.sc
    def dirw(s,d): return Matrix.Rotation(-s.rz,3,'Z')@Vector(d)
def pen(p,S_,m,m2):
    a=(p.handpt('index3',S_)+p.handpt('thumb3',S_))/2; k=p.handpt('index1',S_); d=(k-a).normalized(); d=(d+Vector((0,0,.55))).normalized(); tip=a-d*((a.z-TZ-.002)/max(.2,d.z)); rod(tip,tip+d*.012,.0008,m2,.0036); rod(tip+d*.012,tip+d*.135,.0044,m)
def cigin(p,S_,cg,sm_=True):
    a=(p.handpt('index2',S_)+p.handpt('middle2',S_))/2; i=p.handpt('index1',S_); l=p.handpt('little1',S_); h=p.handpt('hand',S_,0); ax=(i-l).normalized(); n=(i-h).cross(l-h).normalized(); n=-n if S_=='R' else n
    o=-n if (-n).z>n.z else n; d=(o*1.0+ax*.25).normalized(); b=a+d*.055; cigar(a-d*.022,b,cg)
    if sm_: wisp(b+d*.012,.42,2,.0028)
if N=='table':
    world((.05,.06,.08),.05); room(-3.4,2.25); L_=2.10; tableset(L_); T_=time.time()
    FO=(.02,-.50,TZ); SK=dict(a=(.52,.335,.24),b=(.44,.27,.19),c=(.56,.38,.29),d=(.48,.30,.21))
    def lean(p,a=12): p.sit(.46,a)
    A=[]
    def man(name,loc,rz,pose,h=1.77,**k): q=At(loc,rz,h); m=suitman(name,lambda p:pose(p,q),height=h,table=TZ,**k); m.place(loc,rz); A.append(m); return m
    X=HW+.255
    # near left: leaning in, forearms on the table
    def p1(p,q): lean(p,17); arm(p,'L',(.16,-.46),(-.75,-.7,-.05)); arm(p,'R',(-.12,-.44),(.65,-.8,-.05)); p.curl('L',30,20); p.curl('R',24,14); look(p,q((.35,-.62,1.02)))
    man('m1',(-X,-.66,0),math.pi/2,p1,1.80,cloth_colour=(.036,.037,.045),hat=(.050,.042,.034),age=.5,skin_colour=SK['a'],seed=3,stripe=20,tie=(.05,.010,.010),face=dict(jaw=.7,nose=.5,brow=.6,chin=.5,nosew=.2),bulk=.2)
    # near right: writing
    def p2(p,q): lean(p,14); arm(p,'R',(-.10,-.45),(.42,-.85,-.22),(.75,.1,-.65)); p.curl('R',48,45,each=(38,50,60,64)); arm(p,'L',(.17,-.42),(-.6,-.8,-.04)); p.curl('L',12,8); look(p,q((.10,-1.0,.95)),.75)
    m2=man('m2',(X,-.62,0),-math.pi/2,p2,1.74,cloth_colour=(.060,.052,.042),hair_style='recede',age=.85,grey=.65,skin_colour=SK['c'],seed=5,tie=(.02,.03,.05),face=dict(jaw=-.5,nose=.9,nosew=-.3,cheek=.5,long=.7,fat=-.5),bulk=.05,stubble=.2)
    # middle left: cigarette by the face
    def p3(p,q): lean(p,4); tz=TZ/q.sc; arm(p,'L',(.14,-.40),(-.9,-.45,-.03)); p.curl('L',26,18); p.reach('R',(-.135,-.335,tz+.262),(-.22,-.36,tz-.4),(.10,-.05,1),(.35,.9,0)); p.curl('R',30,30,each=(14,17,50,62)); look(p,q((.1,-1.1,1.12)))
    m3=man('m3',(-X-.02,.04,0),math.pi/2,p3,1.76,cloth_colour=(.022,.023,.026),hair_style='slick',age=.35,grey=.05,skin_colour=SK['b'],seed=8,tie=(.04,.04,.045),face=dict(jaw=.1,nose=.2,cheek=.9,chin=.6,long=.4,brow=.4),bulk=0,stubble=.8)
    # middle right: hands folded
    def p4(p,q): lean(p,9); tz=TZ/q.sc; arm(p,'R',(-.085,-.43),(.82,-.55,-.03)); p.curl('R',30,14); w=(.080,-.415,tz+.062); arm(p,'L',w,(-.84,-.50,-.10),(0,.25,-1)); p.curl('L',36,20); look(p,q((-.1,-1.3,1.05)))
    man('m4',(X+.01,.06,0),-math.pi/2,p4,1.78,cloth_colour=(.030,.034,.042),hat=(.026,.026,.029),age=.7,grey=.5,skin_colour=SK['d'],seed=11,tie=(.06,.045,.02),face=dict(jaw=.9,fat=.9,nosew=.8,chin=-.1,nose=.1,brow=.7),bulk=.8,hat_tilt=.13)
    # far left: chin on hand
    def p5(p,q):
        lean(p,15); look(p,q((.1,-1.0,.95)),.8); c=headpt(p,(-.022,-.128,1.448)); arm(p,'R',tuple(c+Vector((-.050,-.004,-.074))),(.30,-.10,1),(.05,.9,.5),(-.20,-.42,-.6)); p.curl('R',62,30); arm(p,'L',(.12,-.38),(-.95,-.3,-.03)); p.curl('L',22,12)
    man('m5',(-X,.72,0),math.pi/2,p5,1.73,cloth_colour=(.055,.050,.050),hair_style='side',age=.6,grey=.3,hair_colour=(.05,.028,.014),skin_colour=SK['c'],seed=14,tie=(.03,.012,.02),face=dict(jaw=.3,fat=.4,nose=-.3,nosew=.4,brow=.3,lip=.6),bulk=.35)
    # far right: hand on papers
    def p6(p,q): lean(p,11); arm(p,'R',(-.05,-.47),(-.1,-1,-.04)); p.curl('R',7,4); arm(p,'L',(.19,-.37),(-.7,-.7,-.03)); p.curl('L',38,25); look(p,q((-.05,-1.4,1.05)))
    man('m6',(X,.76,0),-math.pi/2,p6,1.79,cloth_colour=(.024,.026,.034),hat=(.060,.055,.048),age=.4,skin_colour=SK['a'],seed=17,stripe=26,tie=(.05,.05,.05),face=dict(jaw=-.2,long=.8,nose=.7,cheek=.3,chin=.3),bulk=.1)
    # the man at the head, leaning on his knuckles
    def p7(p,q): p.turn('spine',(1,0,0),13); p.turn('chest',(1,0,0),7); tz=TZ/q.sc; arm(p,'L',(.27,-.33,tz+.030),(.10,-.95,-.12),(0,0,-1),(.55,.3,1.0)); arm(p,'R',(-.27,-.33,tz+.030),(-.10,-.95,-.12),(0,0,-1),(-.55,.3,1.0)); p.curl('L',14,8,3); p.curl('R',14,8,3); look(p,q((.95,-1.0,1.15)))
    man('m7',(0,L_/2+.235,0),0,p7,1.84,cloth_colour=(.020,.020,.023),hat=(.018,.017,.018),age=.6,skin_colour=SK['d'],seed=20,tie=(.10,.008,.010),face=dict(jaw=.6,nose=.4,brow=.9,chin=.7,cheek=.4),bulk=.15,hat_tilt=.27,hat_dy=-.004)
    for m in A[:6]: chair((m.root.location.x+math.copysign(.06,m.root.location.x),m.root.location.y,0),m.root.rotation_euler.z,wood('chw%s'%m.name,(.035,.017,.009),2),leather('chl%s'%m.name,(.030,.012,.008),(.10,.05,.03),.42),False)
    chair((-.19,-1.40,.09),math.pi+.14,wood('chf',(.045,.022,.011),0),leather('chlf',(.035,.012,.008),(.12,.06,.035),.40))
    pp=paperm(); ik=mat('typ',(.10,.09,.085),.9)
    for i,(x,y,r) in enumerate(((.27,-.63,-1.45),(-.24,-.50,1.7),(-.29,.06,1.5),(.30,.12,-1.7),(.25,.74,-1.5),(.28,.69,-1.3),(-.24,.66,1.75),(.02,.62,.2),(-.03,-.02,.5))): sheetp((x,y,TZ+.001+.0008*(i%3)),r,pp,seed=i); lines((x,y,TZ+.001+.0008*(i%3)),r,ik,seed=i)
    folder((.03,-.42,TZ+.001),.22)
    gl=glassm(); wh=whiskey(); ash=mat('ash',(.20,.19,.185),.95,noise=60); cg=cgm()
    tumbler((-.10,.28,TZ),gl,wh); tumbler((.12,-.16,TZ),gl,wh); tumbler((-.08,-.78,TZ),gl,wh); ashtray((-.02,.13,TZ),gl,ash,cg); ashtray((.10,.45,TZ),gl,ash,cg); [ring(*q) for q in((-.15,.33),(.17,-.25),(-.05,-.84),(.33,-.92),(-.33,-.95))]
    pen(m2,'R',mat('pen',(.01,.01,.012),.2),mat('nib',(.6,.45,.2),.25,1)); cigin(m3,'R',cg)
    lamp(-.10,.02,2.00,150); smoke((0,.1,1.45),(3.0,3.2,1.5),.034,3.2)
    for g in(1,-1): spot((g*1.75,1.5,2.75),(g*.72,-.1,1.25),34,75,(.55,.70,1),.9,.12)
    spot((-.7,2.1,2.95),(0,1.2,1.5),16,60,(.55,.70,1),.9,.1); print('::scene %.0f'%(time.time()-T0))
    spot((-1.3,-2.3,2.3),(-.2,-1.45,.95),15,40,WARM,.8,.08)
    shoot('04_table3',(.07,-2.58,1.60),(.0,.3,1.18),37,2.45,3.6,bounces=8)

if N=='whisper':
    world((.05,.06,.08),.05); room(-2.2,1.9)
    o=tableset(1.6,-.98)
    def pa(p,q): p.sit(.46,23); arm(p,'R',(-.16,-.47),(.25,-.95,-.04)); p.curl('R',14,8); arm(p,'L',(.12,-.44),(-.7,-.7,-.03)); p.curl('L',26,16); look(p,q((.10,-.22,1.21)))
    def pb(p,q): p.sit(.46,7); arm(p,'L',(.12,-.42),(-.85,-.5,-.03)); p.curl('L',32,18); arm(p,'R',(-.10,-.45),(.7,-.7,-.03)); p.curl('R',24,14); look(p,q((.30,-1.3,.98)))
    def man(name,loc,rz,pose,h,**k): q=At(loc,rz,h); m=suitman(name,lambda p:pose(p,q),height=h,table=TZ,hi=True,**k); m.place(loc,rz); return m
    a=man('wa',(-.40,.13,0),.92,pa,1.78,cloth_colour=(.026,.027,.032),hair_style='slick',age=.55,grey=.25,skin_colour=(.50,.32,.23),seed=8,tie=(.05,.045,.03),face=dict(cheek=.8,nose=.6,chin=.4,brow=.6,jaw=.1,long=.3),bulk=0,stubble=.7,edge=-.30)
    b=man('wb',(.185,.06,0),-.12,pb,1.76,cloth_colour=(.046,.042,.038),hat=(.034,.031,.029),age=.75,grey=.4,skin_colour=(.52,.335,.245),seed=3,stripe=20,tie=(.09,.008,.010),face=dict(jaw=.6,fat=.5,nosew=.5,brow=.8,chin=.2),bulk=.4,stubble=.5,hat_tilt=.20)
    folder((-.10,-.52,TZ+.001),.2); cg=cgm(); ashtray((.20,-.50,TZ),glassm(),mat('ash',(.20,.19,.185),.95,noise=60),cg)
    spot((.95,-.62,2.05),(-.02,-.05,1.18),105,62,WARM,.35,.030); smoke((0,.3,1.35),(3.2,2.6,1.5),.05,3.2)
    spot((-1.3,1.3,2.3),(-.1,.0,1.2),42,55,(.55,.70,1),.8,.10); spot((1.0,1.5,2.4),(.2,.05,1.2),26,55,(.55,.70,1),.8,.10); print('::scene %.0f'%(time.time()-T0))
    shoot('04b_whisper',(.0,-1.50,1.25),(.0,0,1.135),46,1.42,3.2,bounces=6)
if N=='hands':
    world((.05,.06,.08),.05); room(-2.2,2.0); tableset(2.1,-.55); TH=.0135
    def pa(p,q): tz=TZ/q.sc; p.sit(.46,17); arm(p,'R',(-.055,-.56,tz+.062),(.06,-1,-.06),(0,0,-1)); p.curl('R',7,5,3,each=(5,7,8,10)); settle(p,'R',(TZ+TH)/q.sc,.002); arm(p,'L',(.22,-.36),(-.8,-.6,-.03)); p.curl('L',34,20); look(p,q((0,-1.4,1.0)))
    def pb(p,q): p.sit(.46,8); tz=TZ/q.sc; arm(p,'R',(-.085,-.42),(.82,-.55,-.03)); p.curl('R',30,14); arm(p,'L',(.080,-.405,tz+.062),(-.84,-.50,-.10),(0,.25,-1)); p.curl('L',36,20)
    def man(name,loc,rz,pose,h,**k): q=At(loc,rz,h); m=suitman(name,lambda p:pose(p,q),height=h,table=TZ,**k); m.place(loc,rz); return m
    a=man('ha',(.02,.74,0),0,pa,1.80,hi=True,cloth_colour=(.026,.027,.033),hat=(.02,.02,.022),age=.8,skin_colour=(.50,.32,.235),seed=9,stripe=22,tie=(.06,.05,.045),face=dict(jaw=.5,brow=.7),bulk=.1)
    man('hb',(-.74,-.02,0),math.pi/2,pb,1.77,cloth_colour=(.055,.050,.044),hair_style='side',age=.6,seed=5,bulk=.4)
    f=folder((.055,.035,TZ+.0005),-.10); f.scale=(1,1,.68)
    pp=paperm(); ik=mat('typ',(.10,.09,.085),.9)
    for i,(x,y,r_) in enumerate(((-.29,.10,1.75),(.30,-.30,.4),(-.20,-.42,-.3))): sheetp((x,y,TZ+.001),r_,pp,seed=i); lines((x,y,TZ+.001),r_,ik,seed=i)
    gl=glassm(); cg=cgm(); ash=mat('ash',(.20,.19,.185),.95,noise=60); ashtray((.30,.16,TZ),gl,ash,cg); cigar((.345,.13,TZ+.031),(.292,.165,TZ+.025),cg); wisp((.285,.17,TZ+.033),.40,2,.0024); tumbler((-.13,-.20,TZ),gl,whiskey()); ring(-.05,-.27); ring(.16,-.31)
    lamp(.16,.02,1.86,85,150); smoke((0,.1,1.35),(2.6,2.6,1.3),.03,3.2); spot((1.2,1.6,2.3),(0,.55,1.1),34,60,(.55,.70,1),.8,.1); spot((-1.5,1.2,2.2),(-.5,.0,1.1),24,60,(.55,.70,1),.8,.1); print('::scene %.0f'%(time.time()-T0))
    shoot('04c_hands',(-.12,-.76,1.30),(.03,.08,.80),44,1.00,3.4,bounces=8)
