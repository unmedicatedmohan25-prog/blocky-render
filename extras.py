import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from host import *; from mathutils import Matrix; import bmesh
N=os.environ['SC']
def leather(c=(.013,.013,.014)):
    M=mat('leather',c,.42); nt=M.node_tree; n=nt.nodes.new('ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value=420; u=nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.25; u.inputs['Distance'].default_value=.001; g=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(g.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs['Distance'],u.inputs['Height']); nt.links.new(u.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal']); return M
def grip(loc,rot=(0,0,0),sc=1,th=.002):
    "gloved right hand pinching a thin card lying in its local XZ plane; arm goes to +x"
    p=bpy.data.objects.new('grip',None); S.collection.objects.link(p); L=leather(); st=mat('stitch',(.20,.19,.17),.8); b=th/2+.0088
    pm=ball((.082,.010,0),1,L,(.046,.019,.044)); pm.parent=p; k=ball((.055,.016,.004),1,L,(.022,.016,.041)); k.parent=p
    for z,l,r in((.031,.050,.0088),(.011,.058,.0092),(-.010,.053,.0090),(-.029,.040,.0082)):
        tube([(.060,.018,z),(.036,.032,z*1.02),(.010,.026,z*.97),(.030-l,b,z*.90)],(.0112,.0106,r*1.05,r*.86),L,p,crease=.0003); t=ball((.030-l,b,z*.90),r*.88,L); t.parent=p
        for q in(.0,1): s=ball((.050-q*.010,.031+q*.003,z*1.02),.0011,st); s.parent=p
    tube([(.092,-.006,.034),(.064,-.022,.040),(.034,-.022,.030),(.006,-b,.016)],(.0150,.0135,.0115,.0090),L,p,crease=.0003); t=ball((.006,-b,.016),.0092,L); t.parent=p
    tube([(.105,.008,0),(.135,.006,-.004),(.165,.004,-.008)],(.030,.028,.032),L,p,crease=.0006)
    c=mat('sleeve',(.030,.031,.036),.8,noise=60); tube([(.150,.004,-.006),(.26,.01,-.03),(.46,.03,-.09)],(.044,.050,.062),c,p,crease=.0012); tube([(.150,.004,-.006),(.153,.004,-.0065),(.156,.004,-.007)],(.0455,.0465,.0455),mat('cuff',(.016,.016,.019),.8),p)
    p.location=loc; p.rotation_euler=rot; p.scale=(sc,)*3; return p
def lines(X,Z,w,n,dz,y,m=ink,h=.0035):
    for i in range(n): box((X-(w*(.1 if i%3==2 else 0)),y,Z-i*dz),(w*(.8 if i%3==2 else 1),.0006,h),m,0)
def cot():
    o0=set(bpy.data.objects); I=iron
    for x in(-.42,.42):
        for y in(-.24,.24): rod((x,y,.06),(x,y,1.0),.016,I); ball((x,y,1.02),.026,I); ball((x,y,.035),.032,black)
        for z in(.42,.95): rod((x,-.24,z),(x,.24,z),.010,I)
    for y in(-.24,.24):
        for z in(.42,.95): rod((-.42,y,z),(.42,y,z),.010,I)
        for i in range(11): x=-.35+i*.07; rod((x,y,.42),(x,y,.95),.006,I)
    box((0,0,.50),(.80,.44,.10),mat('matt',(.55,.54,.50),.9,noise=9),.03); box((-.28,0,.57),(.18,.30,.06),mat('pil',(.62,.61,.57),.9,noise=9),.025)
    box((.12,-.262,.84),(.085,.004,.13),red,.001); rod((.12,-.258,.905),(.12,-.25,.95),.0015,mat('str',(.6,.57,.5),.9))
    return [o for o in bpy.data.objects if o not in o0]
def xflesh():
    M=bpy.data.materials.new('xf'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); a=q.nodes.new('ShaderNodeAddShader'); t=q.nodes.new('ShaderNodeBsdfTransparent'); e=q.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(.10,.30,.42,1); e.inputs[1].default_value=.085; q.links.new(t.outputs[0],a.inputs[0]); q.links.new(e.outputs[0],a.inputs[1]); q.links.new(a.outputs[0],o.inputs[0]); return M
def dust(n,a,b,m=None):
    m=m or mat('dust',(.8,.78,.7),.9,e=.6)
    for i in range(n): ball([random.uniform(a[k],b[k]) for k in range(3)],random.uniform(.00018,.00045),m)
def steel(): return mat('steel2',(.42,.44,.45),.26,1,noise=40)
if N=='tag':
    world((.02,.025,.03),.25); tiles(.9,-1.2,1.2,2.2,.15); I=iron
    for z in(1.0,): rod((-1,.12,z),(1,.12,z),.014,I)
    for i in range(16): x=-.75+i*.1; rod((x,.12,.2),(x,.12,1),.0075,I)
    box((0,0,.80),(.10,.002,.15),red,.0008); ball((0,-.0016,.857),.006,black,(1,.2,1)); rod((0,0,.857),(.012,.06,.94),.0012,mat('str',(.62,.58,.5),.9)); rod((.012,.06,.94),(.02,.12,1.012),.0012,mat('str',(.62,.58,.5),.9))
    text('INFANT',(0,-.0022,.833),.0175,ink,(1.5708,0,0),'arialbd.ttf'); lines(0,.810,.076,5,.0155,-.0013,h=.0014)
    grip((.043,0,.768),(0,.42,0)); dust(70,(-.2,-.3,.6),(.25,.1,1.05))
    spot((.10,-.62,.92),(.05,.1,.80),15,70,(.93,.97,1),.5,.006); spot((.5,.55,1.25),(.1,0,.78),26,50,(.6,.75,1)); shoot('02_tag',(-.045,-.44,.865),(.022,.05,.822),34,.45,2.8)
if N=='corridor':
    world((.02,.026,.035),.12); box((0,9,-.03),(6,26,.06),floor,0); lt=mat('line',(.10,.10,.10),.3)
    for i in range(40): box((0,-2+i*.6,.001),(5,.008,.002),lt,0)
    for s in(-1,1): box((s*2.05,9,1.7),(.1,26,3.4),wall,0); box((s*1.99,9,.62),(.03,26,1.24),mat('dado',(.12,.15,.145),.35,noise=6),0); box((s*1.98,9,1.25),(.05,26,.04),iron)
    C=cot()
    for i in range(9):
        for s in(-1,1):
            if i==0 and s==-1: continue
            for o in C: q=o.copy(); S.collection.objects.link(q); q.matrix_world=Matrix.Translation((s*1.34,1.1+i*1.35,0))@Matrix.Rotation(s*1.5708,4,'Z')@o.matrix_world if 0 else q.matrix_world; q.location=Vector((s*1.34,1.1+i*1.35,0))+o.location
    for o in C: o.location=o.location+Vector((-1.34,1.1,0))
    for i in range(6): y=1.2+i*2.7; rod((0,y,2.55),(0,y,3.4),.01,black); rod((0,y,2.42),(0,y,2.56),.20,mat('sh',(.02,.03,.028),.4),.05); ball((0,y,2.45),.045,mat('bl',(1,.9,.75),.5,e=14)); spot((0,y,2.4),(0,y,0),(520 if i!=1 else 90),150,(1,.93,.8),.7,.06)
    box((0,16,1.3),(1.5,.1,2.6),mat('dr',(.13,.14,.14),.5),0); [box((s*.3,15.94,1.75),(.34,.02,.5),mat('gl',(.6,.72,.8),.4,e=1.6),0) for s in(-1,1)]
    box((-.86,-1.35,1.3),(.30,.12,3),mat('jamb',(.05,.055,.055),.6),.01); hatman(.15,11.2,0); spot((-.2,-3.2,2.2),(-.8,-1.35,1.4),30,40,(.6,.75,1)); shoot('03_corridor',(-.18,-2.6,1.55),(.10,5,.62),30,4.2,2.6)
if N=='globe':
    LAND=[[(-168,66),(-140,70),(-95,72),(-80,68),(-94,60),(-82,54),(-78,62),(-64,59),(-56,52),(-66,45),(-76,36),(-81,26),(-90,30),(-97,26),(-95,18),(-87,21),(-83,10),(-78,8),(-92,14),(-106,20),(-118,33),(-124,46),(-135,58),(-152,59)],
    [(-78,8),(-62,10),(-50,1),(-35,-6),(-40,-21),(-56,-36),(-65,-42),(-68,-54),(-74,-48),(-71,-20),(-81,-5)],[(-50,60),(-42,61),(-22,70),(-20,80),(-60,81),(-68,76),(-54,70)],
    [(-16,14),(-8,5),(8,4),(13,-12),(18,-34),(28,-32),(40,-16),(40,-3),(51,11),(43,12),(33,29),(10,37),(-6,35),(-16,24)],[(44,-24),(49,-14),(47,-25)],
    [(-9,37),(-9,43),(-1,44),(-4,48),(8,54),(9,57),(20,54),(24,60),(18,61),(23,66),(12,56),(5,61),(18,70),(40,67),(68,69),(104,77),(140,73),(178,68),(162,60),(157,51),(142,59),(135,44),(127,40),(126,35),(118,38),(121,29),(108,21),(109,12),(103,2),(98,16),(90,22),(80,15),(77,8),(72,20),(58,25),(56,18),(44,13),(35,28),(36,36),(27,37),(22,37),(13,45),(18,40),(12,42),(3,43),(-2,37)],
    [(-5,50),(1,51),(-2,55),(-3,58),(-6,57),(-3,54)],[(-10,52),(-6,52),(-6,55),(-10,54)],[(114,-22),(130,-12),(137,-12),(142,-11),(153,-26),(147,-39),(131,-32),(115,-34)],[(131,31),(140,36),(142,45),(138,37)],[(167,-46),(178,-38),(173,-41)],[(96,5),(106,-6),(100,0)],[(109,1),(117,7),(118,-1),(110,-3)],[(131,-1),(147,-6),(150,-10),(138,-8)],[(-24,65),(-14,65),(-16,67)]]
    def inside(x,y,P):
        c=False;j=len(P)-1
        for i in range(len(P)):
            if (P[i][1]>y)!=(P[j][1]>y) and x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0]: c=not c
            j=i
        return c
    world((.02,.025,.035),.2); from mathutils import noise as nz
    R=.5; C=Vector((0,0,1.2)); bm=bmesh.new(); U,V=420,210; T=math.radians(23); grid=[]
    def pt(lo,la,r=R): a=math.radians(lo+0); b=math.radians(la); v=Vector((math.cos(b)*math.sin(a),-math.cos(b)*math.cos(a),math.sin(b)))*r; return C+Matrix.Rotation(-.25,3,'Y')@(Matrix.Rotation(.30,3,'Z')@v)
    for j in range(V+1):
        row=[]
        for i in range(U):
            lo=-180+360*i/U; la=-90+180*j/V; n=nz.noise(Vector((lo*.22,la*.22,0)))*3.4+nz.noise(Vector((lo*.6,la*.6,4)))*1.6; L=la>-88 and any(inside(lo+n,la+n*.6,P) for P in LAND) or la+n<-70; row.append((bm.verts.new(pt(lo,la,R*(1.012 if L else 1))),L))
        grid.append(row)
    for j in range(V):
        for i in range(U):
            q=[grid[j][i],grid[j][(i+1)%U],grid[j+1][(i+1)%U],grid[j+1][i]]
            try: f=bm.faces.new([a[0] for a in q]); f.material_index=int(sum(a[1] for a in q)>=2)
            except ValueError: pass
    o=mesh(bm,mat('sea',(.018,.024,.030),.5,noise=5),'globe'); o.data.materials.append(mat('land',(.40,.33,.22),.75,noise=9))
    br=mat('brass',(.45,.30,.12),.3,1); bpy.ops.mesh.primitive_torus_add(location=C,major_radius=.545,minor_radius=.010,major_segments=96,rotation=(1.5708,.25,0)); fin(bpy.context.object,br,True); rod((0,0,.45),(0,0,.66),.03,br); rod((0,0,.40),(0,0,.45),.24,mat('base',(.06,.035,.02),.3),.20); box((0,.2,.36),(4,2.4,.08),mat('dk',(.065,.04,.026),.28,noise=2),.01)
    D=(-1.5,1.5); hub=Vector((.33,-.62,.415)); th=mat('thread',(.7,.004,.008),.6,e=.5)
    for lo,la in((-1,52),(-77,39),(-88,42),(-70,-33),(-47,-23),(-79,44),(12,52),(-3,40)):
        a=pt(lo,la,R*1.02); 
        if a.y>.12: continue
        ball(a,.0095,red); rod(a,a+(a-C).normalized()*.03,.002,iron); ball(a+(a-C).normalized()*.034,.0085,red)
        s=a+(a-C).normalized()*.034; Q=[]
        for t_ in range(13):
            q=s.lerp(hub,t_/12); d=q-C; Q.append(C+d.normalized()*max(d.length,.534) if d.length<.534 else q)
        tube(Q,[.0021]*13,th,None,n=8,sub=4)
    box((.33,-.62,.408),(.24,.32,.014),fo:=mat('fo',(.62,.003,.006),.55,e=.12),.002,(0,0,.2)); ball(hub,.011,iron)
    [box((-.42+random.uniform(-.12,.12),-.55+random.uniform(-.1,.1),.402+i*.0015),(.2,.28,.001),paper,0,(0,0,random.uniform(-.6,.6))) for i in range(5)]
    spot((-1.7,-1.7,2.7),C,420,30,(1,.90,.74),.6,.06); spot((1.6,1.5,2.0),C,300,45,(.5,.68,1)); shoot('04_globe',(.10,-2.45,1.36),(.03,0,1.00),36,2.1,2.8)
if N=='xray':
    world((.006,.01,.016),.3); bz=mat('bezel',(.05,.055,.06),.45,.4); box((0,.05,1),(1.02,.06,1.5),bz,.015); box((0,.018,1),(.92,.01,1.40),mat('film',(.006,.020,.034),.35,e=.55),0)
    fl=xflesh(); bo=mat('bone',(.60,.80,.90),.6,e=1.0); nt=bo.node_tree; g=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5.5; n.inputs['Detail'].default_value=6; k=nt.nodes.new('ShaderNodeValToRGB'); k.color_ramp.elements[0].position=.46; k.color_ramp.elements[1].position=.56; k.color_ramp.elements[0].color=(.55,.78,.90,1); k.color_ramp.elements[1].color=(1,.008,.012,1)
    ge=nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(ge.outputs['Position'],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],k.inputs[0]); nt.links.new(k.outputs[0],nt.nodes['Principled BSDF'].inputs['Emission Color']); nt.links.new(k.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    def bone(a,b,r):
        a,b=Vector(a),Vector(b); d=b-a; tube([a,a+d*.18,a+d*.5,a+d*.82,b],(r*1.25,r*.95,r*.68,r*.88,r*1.08),bo,None,n=16,sub=5); ball(a,r*1.22,bo); ball(b,r*1.1,bo)
    def P(x,z): return (x*.80,-.02,.62+z*.80)
    F=[((-.115,.36),(-.150,.60),(-.168,.745),(-.178,.845)),((-.040,.38),(-.050,.645),(-.055,.81),(-.058,.915)),((.035,.37),(.048,.615),(.056,.765),(.061,.87)),((.102,.34),(.140,.53),(.162,.645),(.174,.735))]
    for i,f in enumerate(F):
        w=((-.05,.13),(-.017,.14),(.017,.14),(.052,.125))[i]; Q=[P(*w)]+[P(*q) for q in f]; r=.0215-.002*(i==3)
        for a,b,rr in zip(Q,Q[1:],(r,r*.95,r*.82,r*.68)): d=(Vector(b)-Vector(a)).normalized()*.017; bone(Vector(a)+d,Vector(b)-d,rr)
        tube([(q[0],-.002,q[2]) for q in Q]+[(Q[-1][0]*1.01,-.002,Q[-1][2]+.022)],(.05,.048,.041,.036,.030,.016),fl,None)
    Q=[P(-.075,.085),P(-.185,.24),P(-.262,.365),P(-.305,.455)]
    for a,b,rr in zip(Q,Q[1:],(.021,.019,.016)): d=(Vector(b)-Vector(a)).normalized()*.016; bone(Vector(a)+d,Vector(b)-d,rr)
    tube([(q[0],-.002,q[2]) for q in Q]+[(Q[-1][0]-.012,-.002,Q[-1][2]+.024)],(.05,.049,.041,.034,.016),fl,None); ball((0,0,.80),1,fl,(.125,.014,.15))
    for x,z,r in((-.055,.075,.021),(-.02,.085,.022),(.018,.085,.023),(.052,.07,.020),(-.04,.035,.022),(-.002,.030,.022),(.036,.030,.020)): ball(P(x,z),r*.9,bo,(1,.7,.9))
    bone(P(-.030,-.03),P(-.040,-.42),.032); bone(P(.036,-.03),P(.046,-.42),.026); tube([(0,-.002,.66),(0,-.002,.5),(0,-.002,.25)],(.078,.085,.095),fl,None)
    for s in(-.28,.28): box((s,-.01,1.70),(.10,.035,.05),iron,.004)
    text('L',(.37,-.012,1.52),.08,mat('lt',(.7,.85,.95),.5,e=1.2),(1.5708,0,0),'arialbd.ttf'); wall2=box((0,.6,1),(6,.1,5),wall,0); spot((-1.6,-1.5,2.8),(0,.3,1),50,60,(.6,.75,1)); shoot('09_xray',(.0,-2.35,1.10),(0,0,1.02),44,2.35,4,12)
if N in('page','drawer'): 
    world((.02,.025,.03),.2)
if N=='page':
    box((0,0,-.03),(3,3,.06),mat('desk',(.07,.042,.028),.75,noise=3),0)
    for k in range(5): box((random.uniform(-.02,.02),random.uniform(-.01,.01),.001+k*.0004),(.216,.279,.0003),paper,0,(0,0,random.uniform(-.06,.06)))
    pm=mat('pg',(.66,.61,.50),.95); box((0,0,.0036),(.216,.279,.0004),pm,0); y=.112
    text('ATOMIC ENERGY COMMISSION',(0,y,.0040),.0088,ink); text('MEETING, 1955',(0,y-.014,.0040),.0076,ink); y=.068
    for i,l in enumerate(('"If anybody knows how to','do a good job of','BODY SNATCHING,','they will really be','serving their country."')): text(l,(0,y-i*.0235,.0040),.0128 if i!=2 else .0185,ink if i!=2 else mat('ri',(.6,.004,.008),.7,e=.1))
    box((0,y-2*.0235-.0125,.0040),(.17,.0013,.0003),red,0)
    for i in range(6): box((-.004*(i%2),-.062-i*.0105,.0039),(.165-.02*(i%3),.0024,.0002),ink,0)
    text('REDRAWN',(.078,-.130,.0040),.0052,ink); g=grip((.108,-.085,.0068),(-1.5708,0,.25),1,.004); dust(60,(-.15,-.2,.01),(.15,.2,.2))
    for i in range(4): box((-.30+i*.05,.24+.01*i,.003+i*.004),(.2,.28,.003),paper,0,(0,0,.5+i*.12))
    spot((-.16,.10,.52),(0,.01,0),8.5,58,(.93,.97,1),.6,.006); shoot('12_page',(.022,-.12,.36),(.010,.004,0),30,.38,4)
if N=='drawer':
    st=mat('cab',(.10,.13,.12),.38,.5,noise=12); hd=steel(); box((0,.62,1),(1.6,.02,2.4),st,.0)
    for i in(-1,0,1):
        for j in(-2,-1,1,2): box((i*.44,.60,1.0+j*.27),(.42,.03,.25),st,.006); box((i*.44,.578,1.04+j*.27),(.11,.008,.04),paper,.001); rod((i*.44-.05,.57,.96+j*.27),(i*.44+.05,.57,.96+j*.27),.007,hd)
        if i: box((i*.44,.60,1.0),(.42,.03,.25),st,.006)
    F=-.02; box((0,F,1.0),(.42,.024,.25),st,.006); box((0,F-.014,1.05),(.12,.004,.045),paper,.001); text('1955',(0,F-.0165,1.05),.030,ink,(1.5708,0,0)); box((0,.3,.885),(.38,.62,.008),st,0)
    for s in(-1,1): box((s*.196,.3,.99),(.008,.62,.21),st,.001); rod((s*.05,F-.012,.985),(s*.05,F-.045,.985),.006,hd)
    rod((-.055,F-.045,.985),(.055,F-.045,.985),.007,hd)
    ps=mat('pastel',(.60,.56,.47),.9,noise=30)
    for r in range(15):
        for c in range(4): x=-.135+c*.09+random.uniform(-.006,.006); y=.035+r*.038; a=random.uniform(-.12,.12); box((x,y,1.035+random.uniform(-.008,.010)),(.072,.0022,.105),red if (r*7+c*3)%4 else ps,.0006,(-.22,a,0)); [box((x+.001,y-.0045-.012*(q-1)*-.18,1.063-q*.013),(.05,.0004,.0018),ink,0,(-.22,a,0)) for q in range(3)]
    grip((.0,F-.045,.982),(0,1.45,0),1.0,.014); dust(90,(-.3,-.4,.9),(.3,.3,1.4)); spot((.05,-.72,1.62),(0,.12,1.0),26,66,(.93,.97,1),.6,.008); shoot('B_drawer',(-.05,-.52,1.50),(.015,.12,1.0),29,.66,3)
if N=='shoes':
    world((.02,.026,.035),.15); stl=steel(); box((0,.3,-.03),(3,3,.06),mat('tb',(.05,.055,.06),.35,noise=5),0); box((0,0,.004),(.44,.30,.006),stl,.003)
    for a,b in(((-.22,-.15),(.22,-.15)),((.22,-.15),(.22,.15)),((.22,.15),(-.22,.15)),((-.22,.15),(-.22,-.15))): rod((*a,.018),(*b,.018),.0075,stl); ball((*a,.018),.0075,stl)
    wh=mat('shoe',(.74,.72,.66),.55,noise=45); so=mat('sole',(.36,.27,.18),.8,noise=30); inn=mat('inn',(.10,.09,.08),.95); stt=mat('sti',(.42,.38,.30),.9)
    def shoe(x,y,rz,lean=0):
        p=bpy.data.objects.new('shoe',None); S.collection.objects.link(p); wdt=lambda t:1
        rings([(.0085,.0250,.0545,0),(.006,.0258,.0555,0),(.001,.0255,.0550,0),(0,.0001,.0001,0)],so,p,solid=0)
        rings([(.047,.0170,.0220,.0,0,.026),(.0478,.0182,.0232,.0,0,.026),(.044,.0196,.0262,0,0,.0250),(.036,.0214,.0350,.0002,0,.0175),(.028,.0232,.0455,.0003,0,.0070),(.018,.0246,.0525,.0002,0,.0012),(.008,.0246,.0540,0,0,0)],wh,p,solid=.0012); par(ball((0,.026,.040),1,inn,(.0165,.0215,.0035)),p)
        for i in range(44): a=i/44*6.283; par(ball((.0252*math.cos(a),.0546*math.sin(a),.0125),.0006,stt),p)
        tube([(-.0205,.008,.030),(-.012,.0,.0475),(.0,-.003,.0510),(.012,.0,.0475),(.0205,.008,.030)],(.0028,)*5,wh,p,n=12); par(ball((.0205,.006,.034),.0040,stl,(.5,1,1)),p)
        p.location=(x,y,.0085); p.rotation_euler=(0,lean,rz); return p
    shoe(-.052,.012,.14); shoe(.030,.026,-.16)
    box((.112,-.052,.0095),(.062,.100,.0014),red,.0004,(0,0,-.5)); ball((.092,-.090,.0104),.0040,black,(1,1,.15)); [box((.115+q*.0045,-.047+q*.0085,.0104),(.040,.0012,.0002),ink,0,(0,0,-.5)) for q in(-1,0,1,2)]
    tube([(.092,-.090,.0112),(.05,-.108,.0100),(-.02,-.100,.0095),(-.07,-.118,.0095)],(.0009,)*4,mat('str',(.6,.56,.48),.9),None,n=8)
    for i in range(26): x=random.uniform(-.2,.2); y=random.uniform(-.13,.13); a=random.uniform(0,3); box((x,y,.0074),(random.uniform(.01,.05),.0003,.0001),mat('scr',(.75,.77,.78),.3,1) if i==0 else bpy.data.materials['scr'],0,(0,0,a))
    dust(80,(-.2,-.2,.01),(.2,.2,.16)); spot((-.50,-.12,.72),(0,0,.02),34,40,(.95,.97,1),.7,.02); spot((.5,.7,.35),(0,0,.03),16,50,(.55,.7,1)); shoot('16_shoes',(.03,-.36,.225),(.012,.004,.012),42,.42,4)
if N=='rise':
    world((.02,.025,.035),.05); bz=black; box((0,8,-.05),(6,34,.1),floor,0); cb=mat('card',(.34,.27,.19),.9,noise=7); bx=box((0,0,-50),(.42,.30,.34),cb,.01); ld=box((0,0,-50),(.44,.32,.06),cb,.008); tg=box((0,0,-50),(.008,.12,.16),red,0); st=mat('steel',(.16,.17,.18),.4,.7); lb=box((0,0,-50),(.0088,.09,.010),ink,0)
    for s in(-1,1):
        for r in range(26):
            z=.12+r*.52; box((s*1.53,10,z-.02),(.52,22,.03),st,0)
            for i in range(52):
                y=-.6+i*.37; j=random.uniform(-.03,.03)
                if random.random()<.03: continue
                for o0,l in((bx,(s*1.5+j,y,z+.17)),(ld,(s*1.5+j,y,z+.36)),(tg,(s*1.5+j-s*.216,y,z+.17)),(lb,(s*1.5+j-s*.216,y,z+.20)),(lb,(s*1.5+j-s*.216,y,z+.165))): o=o0.copy(); o.location=l; S.collection.objects.link(o)
        for i in range(11): box((s*1.26,-.78+i*2.0,6.8),(.035,.03,13.6),st,0)
    for i in range(6): spot((0,1.2+i*3.2,13.4),(0,1.2+i*3.2,0),2400,44,(1,.92,.78),.6,.15)
    box((-.52,-.62,.98),(.44,.32,.06),cb,.008,(0,0,.3)); box((-.52,-.62,.78),(.42,.30,.34),cb,.01,(0,0,.3)); box((-.47,-.785,.80),(.13,.006,.17),red,.001,(0,0,.3)); host((.42,3.0,0),.2,1,'walk'); spot((-1.0,.4,3.0),(.42,3.0,1.2),90,30,(.8,.9,1)); shoot('14_rise',(.02,-2.5,.95),(0,4.2,3.55),24,4.6,2.8)
