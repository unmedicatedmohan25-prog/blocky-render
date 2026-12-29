import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from host import *
N=os.environ['SC']
def fog(d,l,s):
    M=bpy.data.materials.new('fog'); M.use_nodes=True; n=M.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); v=n.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=d; v.inputs['Anisotropy'].default_value=.45; n.links.new(v.outputs[0],o.inputs['Volume']); box(l,s,M,0); S.cycles.volume_bounces=0
if N=='hero':
    H=1.25; alley(H); [pier(s,2.6,.66,H) for s in(-1,1)]; poster(2.585,-1,1.62,.03,-.83,sc=1.08); poster(2.585,1,1.66,-.04,.86,sc=1.08); poster(2.58,-1,.93,-.06,-.90,sc=.95)
    binn(.90,2.05,.12); crate(-.86,2.10,0,.40,.2); crate(-.90,2.16,.41,.30,-.25); crate(.92,1.2,0,.3,.5)
    host((0,1.2,0),.16); fog(.016,(0,8,3),(H*2-.25,26,6.5))
    spot((.15,12,3.4),(0,1,1.0),2600,30,(.62,.78,1),.5,.15); spot((-.95,2.45,3.0),(0,1.2,1.45),170,50,(.70,.84,1),.8,.12); spot((1.0,2.4,2.7),(.05,1.2,1.35),120,50,(.80,.88,1),.8,.12)
    spot((-1.05,-1.7,2.5),(.05,1.2,1.10),70,34,(.82,.89,1),.9,.5); spot((.2,-.6,3.3),(-.95,2.6,1.35),110,44,(1,.86,.66),.9,.1); spot((-.2,-.6,3.3),(.95,2.6,1.4),110,44,(1,.86,.66),.9,.1); point((1.0,4.2,2.6),14,(1,.03,.02),.1)
    for o in S.objects: o.visible_camera=o.visible_camera and o.type!='LIGHT'
    shoot('8_host',(-.10,-3.0,.42),(0,1.2,.68),48,4.05,3.2)
if N=='chase':
    H=1.8; alley(H); [pier(s,5.6,.45,H) for s in(-1,1)]; poster(3.0,1,1.55,-.03,hw=H); poster(5.585,-1,1.6,.03,-1.56); binn(-1.35,3.6,.1); crate(1.35,3.6,0,.42,.3); crate(1.32,3.6,.42,.30,-.2)
    host((-.12,1.15,0),.66,1,'run'); [hatman(x,y,0,1.03) for x,y in((-1.32,7.0),(.72,7.9),(1.30,7.1))]; fog(.032,(0,8,3),(H*2-.25,26,6.5))
    for x,y in((.52,7.6),(1.10,6.8)): spot((x,y,1.22),(x*.3+.1,0,.95),1100,26,(1,.93,.8),.5,.03); ball((x,y-.03,1.22),.055,mat('tor',(1,.93,.8),.5,e=60)); rod((x,y,1.22),(x,y+.2,1.2),.03,black)
    spot((0,15,5),(0,6,1),2600,40,(.55,.7,1),.6,.2); spot((-1.0,2.7,3.0),(0,1.1,1.4),190,50,(.70,.84,1),.8,.12); spot((1.1,2.6,2.8),(0,1.1,1.2),130,50,(.8,.88,1),.8,.12); spot((-1.1,-1.8,2.3),(0,1.0,1.05),85,38,(.78,.87,1),.9,.4)
    random.seed(3)
    for i in range(5): x,y,z=random.uniform(-.9,1.0),random.uniform(1.9,3.6),random.uniform(.15,.5); sheet([[Vector((x+u*.05,y+.03*math.sin(u+v+i),z+v*.07+.02*math.sin(u*1.3+i))) for u in range(4)] for v in range(4)],paper,None,.001)
    for o in S.objects: o.visible_camera=o.visible_camera and o.type!='LIGHT'
    shoot('9_chase',(.30,-2.7,.52),(0,1.1,.74),44,3.75,3.0)
if N=='desk':
    world((.02,.025,.035),.15); brick((0,2.4,2),(6,.1,5),(.10,.075,.065)); wd=mat('dk',(.085,.050,.032),.32,noise=2)
    for i in range(8): box((0,-1.12+i*.20,.74),(2.8,.197,.07),wd,.004)
    box((0,2.32,1.85),(2.5,.05,1.7),mat('cork',(.24,.15,.085),.95,noise=14),.01); [box((x,2.30,1.85),(.05,.08,1.76),wd,.006) for x in(-1.27,1.27)]; [box((0,2.30,z),(2.59,.08,.05),wd,.006) for z in(.98,2.72)]
    random.seed(9); pin=[]; ph=mat('ph',(.16,.16,.16),.35,noise=3)
    for i in range(20):
        x=-1.05+(i%5)*.52+random.uniform(-.07,.07); z=1.20+(i//5)*.42+random.uniform(-.05,.05); r=random.uniform(-.14,.14)
        if i%3==1: # abstract photographs: a building, a road, a blank figure
            box((x,2.285,z),(.30,.004,.24),paper,0,(0,r,0)); box((x,2.282,z+.008),(.27,.003,.19),ph,0,(0,r,0)); k=i%4
            if k==0: [box((x-.08+.055*q,2.279,z-.03+.012*(q%2)),(.045,.002,.09+.024*(q%2)),black,0,(0,r,0)) for q in range(4)]
            elif k==1: rod((x,2.279,z-.08),(x,2.279,z+.03),.05,black,.004)
            else: ball((x,2.279,z+.03),.026,black,(1,.05,1.2)); ball((x,2.279,z-.045),.055,black,(1,.03,.75))
        else: box((x,2.285,z),(.27,.004,.33),paper,0,(0,r,0)); [box((x+random.uniform(-.01,.01),2.281,z-.10+k*.035),(random.uniform(.13,.2),.002,.010),red if (i+k)%11==0 else ink,0,(0,r,0)) for k in range(6)]
        pin.append((x,2.265,z+.11)); ball(pin[-1],.014,red)
    for a,b in((0,6),(6,12),(12,3),(3,9),(9,13),(13,7),(7,1),(1,11),(11,5),(5,2),(2,8),(8,14),(14,18),(18,12),(16,7)): rod(pin[a],pin[b],.0032,red)
    host((0,.44,-.235),0,1,'desk',legs=False); fo=mat('fo',(.62,.003,.006),.55,e=.05)
    for s in(-1,1): box((s*.152,-.10,.782),(.300,.40,.007),fo,.002,(0,s*-.02,0)); [box((s*.15,-.10,.789+.002*k),(.262,.36,.0012),paper,0,(0,0,random.uniform(-.05,.05))) for k in range(4)]
    for k in range(9): box((-.15+random.uniform(-.012,.0),-.235+k*.032,.7965),(random.uniform(.15,.2),.008,.001),black if k in(2,5,6) else ink,0)
    box((.15,-.02,.7965),(.17,.13,.001),ph,0); ball((.15,-.005,.798),.026,black,(1,1.15,.03)); ball((.15,-.065,.798),.046,black,(1,.5,.03)); [box((.15,-.14-k*.03,.7965),(.19,.007,.001),ink,0) for k in range(4)]; t=text('SECRET',(.13,-.235,.7985),.046,red,(0,0,.16),'arialbd.ttf')
    # lamp: arm, shade, visible bulb
    rod((-.80,.14,.775),(-.80,.14,.80),.10,black); rod((-.80,.14,.8),(-.74,.24,1.22),.012,iron); rod((-.74,.24,1.22),(-.54,.08,1.38),.012,iron); ball((-.74,.24,1.22),.02,iron); rod((-.47,.02,1.27),(-.54,.08,1.385),.115,mat('sh',(.02,.05,.042),.3),.040); ball((-.462,.013,1.257),.032,mat('blb',(1,.80,.5),.5,e=22))
    # tape recorder
    box((.55,.22,.825),(.38,.28,.095),mat('rcb',(.055,.057,.062),.4),.012); box((.55,.22,.874),(.35,.25,.004),mat('rct',(.16,.16,.165),.35,.6),.003)
    for s in(-1,1): rod((.55+s*.088,.25,.877),(.55+s*.088,.25,.888),.074,mat('rl',(.30,.29,.27),.3,.6)); rod((.55+s*.088,.25,.888),(.55+s*.088,.25,.891),.052,black); rod((.55+s*.088,.25,.89),(.55+s*.088,.25,.898),.014,iron); [box((.55+s*.088+.030*math.cos(a),.25+.030*math.sin(a),.892),(.030,.012,.002),iron,0,(0,0,a)) for a in(.3,2.39,4.49)]
    [box((.45+.034*k,.12,.882),(.026,.030,.014),iron,.003) for k in range(5)]; ball((.685,.115,.886),.014,mat('rec',(1,.02,.02),.5,e=40)); point((.685,.10,.93),.5,(1,.03,.02),.01); tube([(.37,.24,.80),(.30,.28,.782),(.40,.36,.782),(.9,.38,.782)],[.005]*4,black,None,n=8)
    # mug, pen, loose photographs, scratches, dust, scraps
    mg=mat('mug',(.30,.29,.27),.3); m_=rings([(.872,.040,.040,0),(.870,.043,.043,0),(.80,.042,.042,0),(.776,.036,.036,0)],mg,None,n=40,solid=.005); m_.location=(-.52,-.22,0); rod((-.52,-.22,.78),(-.52,-.22,.853),.037,mat('cof',(.02,.010,.006),.08)); tube([(-.560,-.235,.855),(-.592,-.247,.845),(-.592,-.247,.808),(-.558,-.234,.798)],[.0055]*4,mg,None,n=10)
    rod((.36,-.36,.783),(.46,-.24,.783),.0055,black); rod((.46,-.24,.783),(.469,-.229,.783),.005,iron,.001)
    for x,y,r in((-.40,-.42,.4),(.58,-.30,-.35),(-.62,-.46,-.2)): box((x,y,.778),(.16,.12,.002),paper,0,(0,0,r)); box((x,y,.7795),(.14,.095,.001),ph,0,(0,0,r)); ball((x+.01,y,.780),.022,black,(1,1.2,.03))
    sc=mat('scr',(.17,.11,.075),.6)
    for i in range(60): x,y,a,l=random.uniform(-.95,.95),random.uniform(-.85,.3),random.uniform(-.5,.5),random.uniform(.03,.16); box((x,y,.7752),(l,.0011,.0006),sc,0,(0,0,a))
    du=box((0,0,-40),(.0016,.0013,.0008),mat('dust',(.4,.38,.34),.9),0)
    for i in range(700): o=du.copy(); o.location=(random.uniform(-.95,.95),random.uniform(-.85,.35),.7757); S.collection.objects.link(o)
    for i in range(70): o=du.copy(); o.location=(random.uniform(-.5,.4),random.uniform(-.5,.3),random.uniform(.85,1.3)); S.collection.objects.link(o)
    spot((-.445,.0,1.225),(-.02,-.12,.78),30,125,(1,.78,.48),.6,.03); spot((1.4,.3,3.3),(0,2.3,1.85),210,60,(.75,.82,1),1,.2); spot((-1.5,1.9,2.6),(0,.5,1.35),120,44,(.55,.72,1),.7,.1); spot((1.4,1.9,2.4),(0,.5,1.35),80,44,(.65,.78,1),.7,.1)
    for o in S.objects: o.visible_camera=o.visible_camera and o.type!='LIGHT'
    shoot('10_desk',(0,-1.75,1.98),(0,.35,1.04),30,2.05,3.2)
