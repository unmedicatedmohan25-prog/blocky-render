import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from host import *
N=os.environ['SC']
def hospital():
    "checker floor tiles, sign plate, scuffs, kick plate, chart"
    rg=random.Random(2); tm=[mat('ft%d'%k,c,.16,noise=6) for k,c in enumerate(((.17,.17,.165),(.075,.078,.08)))]; T=[box((0,0,-40-k),(.296,.296,.012),m,.002) for k,m in enumerate(tm)]
    for i in range(-10,11):
        for j in range(-9,7): o=T[(i+j)%2].copy(); o.location=(i*.3,j*.3+.13,-.006+rg.uniform(-.0006,.0006)); o.rotation_euler=(rg.uniform(-.003,.003),rg.uniform(-.003,.003),0); S.collection.objects.link(o)
    sc=mat('scuff',(.045,.045,.045),.8)
    for i in range(60): box((rg.uniform(-.36,.56),1.858,rg.uniform(.12,.75)),(rg.uniform(.02,.11),.002,.0025),sc,0,(0,rg.uniform(-.5,.5),0))
    for i in range(40): box((rg.uniform(-1.6,1.6),rg.uniform(-1,1.7),.0012),(rg.uniform(.03,.16),.003,.0008),sc,0,(0,0,rg.uniform(-.6,.6)))
    box((.1,1.856,.14),(.92,.006,.22),mat('kick',(.30,.30,.30),.35,.7,noise=8),.002); pl=mat('plate',(.55,.54,.50),.5,noise=7)
    box((.1,1.85,2.075),(.40,.010,.095),pl,.003); text('WARD 3',(.1,1.843,2.075),.070,ink,(1.5708,0,0),'arialbd.ttf')
    box((.98,1.96,1.72),(.34,.012,.24),pl,.003); [text(t,(.98,1.952,z),h,red if k==0 else ink,(1.5708,0,0),'arialbd.ttf') for k,(t,z,h) in enumerate((('NO ENTRY',1.775,.052),('STAFF ONLY',1.71,.036),('BY ORDER',1.66,.026)))]; [ball((.98+a*.155,1.952,1.72+b*.105),.006,iron) for a in(-1,1) for b in(-1,1)]
    rod((-1.05,1.93,0),(-1.05,1.93,5),.03,iron); rod((-1.16,1.93,0),(-1.16,1.93,5),.018,iron); [box((-1.10,1.94,z),(.20,.03,.03),iron,.003) for z in(.5,1.7,2.9)]
def mother(X,Y,H):
    "1950s mother from behind (faces +y), right arm lifted to the hanger at H"
    p=bpy.data.objects.new('mother',None); S.collection.objects.link(p); c=fab('mcoat',(.075,.085,.11),.75); th=mat('mth',(.17,.19,.24),.7); sk=mat('msk',(.40,.28,.22),.55); hr=mat('mhair',(.045,.026,.017),.34); lg=mat('leg',(.24,.17,.14),.5); so=mat('mshoe',(.014,.013,.013),.2)
    B=dens([(1.402,.048,.050,0),(1.388,.082,.062,0),(1.365,.132,.076,0),(1.335,.166,.086,0),(1.27,.172,.098,.001),(1.18,.158,.102,.0015),(1.09,.134,.092,.002),(1.045,.121,.086,.003)])
    K=dens([(1.045,.121,.086,.003),(1.00,.142,.108,.005),(.92,.178,.142,.009),(.80,.222,.182,.015),(.64,.272,.226,.022),(.47,.318,.265,.029)],7); rings(B,c,p,n=128); rings(K,c,p,n=190)
    bk=lambda R,x,z,o=.004:Vector((x,(at(R,z)[2]+o)*math.sqrt(max(0,1-(x/(at(R,z)[1]+o))**2))*-1,z))
    # back seams with stitching, belt with bow, hem thread
    stitch([bk(B,0,1.36-.30*i/12) for i in range(13)],th,p)
    for s in(-1,1): tube([bk(B,s*(.105-.045*i/10),1.33-.27*i/10,.001) for i in range(11)],[.0016]*11,c,p,n=6,sub=2); stitch([bk(B,s*(.112-.045*i/10),1.33-.27*i/10) for i in range(11)],th,p)
    rings([(1.066,.130,.095,0),(1.062,.134,.099,0),(1.030,.135,.100,0),(1.026,.131,.096,0)],fab('mbelt',(.035,.038,.05),.5,0),p,solid=.004)
    for s in(-1,1): tube([(s*.004,-.108,1.047),(s*.035,-.122,1.068),(s*.062,-.116,1.050),(s*.035,-.118,1.032),(s*.004,-.108,1.045)],(.007,.010,.011,.010,.007),c,p,n=10); tube([(s*.004,-.110,1.045),(s*.020,-.135,.985),(s*.030,-.165,.915)],(.006,.009,.010),c,p,n=10)
    for dz in(.020,.028):
        r=at(K,.47+dz); stitch([Vector(((r[1]+k+.005)*math.cos(a),(r[2]+k+.005)*math.sin(a),.47+dz)) for a in[i/220*6.28319 for i in range(221)] for k in[r[3]*(math.sin(7*a)+.6*math.sin(13*a+1.7)+.4*math.sin(19*a+(.47+dz)*3))]],th,p)
    # turned-down round collar
    rings([(1.428,.058,.058,0),(1.424,.066,.066,0),(1.395,.098,.080,0),(1.372,.124,.092,0)],c,p,n=64,solid=.006); stitch([Vector((.1225*math.cos(a),.0925*math.sin(a),1.379)) for a in[i/90*6.28319 for i in range(91)]],th,p)
    # neck, bowed head, hair drawn into a low bun
    tube([(0,.0,1.38),(0,.006,1.44),(0,.018,1.50)],(.044,.039,.042),sk,p); h=bpy.data.objects.new('mh',None); S.collection.objects.link(h); h.location=(0,.018,1.50); h.rotation_euler=(-.20,.07,-.22); h.parent=p
    par(ball((0,.022,.085),1,sk,(.070,.086,.108)),h); C=Vector((0,.004,.100)); par(ball(C,1,hr,(.0775,.090,.104)),h); bn=Vector((0,-.092,.158)); par(ball(bn,1,hr,(.054,.046,.050)),h)
    for s in(-1,1): par(ball((s*.073,.022,.072),.019,sk,(.35,.7,1.2)),h)
    rg=random.Random(4); T=[]
    for i in range(520):
        a=rg.uniform(-.5,3.64); st=Vector((math.cos(a),.30+rg.uniform(-.1,.35),math.sin(a))).normalized(); en=Vector((rg.gauss(0,.12),-1,.30+rg.gauss(0,.10))).normalized(); e=rg.uniform(.001,.0045)
        P=[]
        for u in[k/13 for k in range(14)]: d=(st*(1-u)+en*u).normalized(); P.append(C+Vector((d.x*(.0775+e),d.y*(.090+e),d.z*(.104+e))))
        T.append((P,rg.uniform(.0012,.0020)))
    for i in range(260):
        a=rg.uniform(0,6.28); r0=rg.uniform(.15,1.45); e=rg.uniform(0,.003); T.append(([bn+Vector(((.054+e)*math.sin(r0+.25*u)*math.cos(a+1.9*u),-(.046+e)*math.cos(r0+.25*u),(.050+e)*math.sin(r0+.25*u)*math.sin(a+1.9*u))) for u in[k/12 for k in range(13)]],.0014))
    for s in(-1,1): T.append(([Vector((s*(.045+.012*math.sin(3*u)),-.052-.01*u,.030-.055*u)) for u in[k/10 for k in range(11)]],.0009))
    o=strands(T,hr,h); par(rod(bn+Vector((-.075,-.018,.030)),bn+Vector((.075,-.020,-.022)),.0022,iron),h)
    # arms: right one raised to the hanger, left hand pressed to her chest
    W=Vector(H)-Vector((X,Y,0)); S1=Vector((.138,0,1.325)); w=W+Vector((-.070,-.045,-.035)); m=(S1+w)/2+Vector((.0,-.03,-.075)); sleeve(S1,m,w-(w-m).normalized()*.02,(.058,.040),c,p); par(ball((.136,0,1.318),.054,c,(1.05,1.05,1)),p)
    d=(w-m).normalized(); tube([w-d*.045,w-d*.015],(.046,.046),c,p,n=24,sub=3); d2=(W-w).normalized()
    tube([w-d*.03,w+d2*.012,w+d2*.045],(.020,.021,.024),sk,p,n=14)
    sd=d2.cross(Vector((0,0,1))).normalized()
    for i in range(4): q=w+d2*.050+Vector((0,0,.020-.015*i))-sd*.004; tube([q,q+d2*.030-sd*.010,q+d2*.046+sd*.006,q+d2*.030+sd*.018],(.0085,.0080,.0072,.0055),sk,p,n=10,sub=4)
    tube([w+d2*.022+Vector((0,0,.018)),w+d2*.050+Vector((0,0,.036)),w+d2*.078+Vector((0,0,.030))],(.010,.009,.006),sk,p,n=10,sub=4)
    a,e,w=Vector((-.138,0,1.325)),Vector((-.232,.02,1.085)),Vector((-.10,.17,1.14)); sleeve(a,e,w,(.058,.040),c,p,2); par(ball((-.136,0,1.318),.054,c,(1.05,1.05,1)),p)
    # seamed stockings, low heels
    for s in(-1,1):
        x=s*.062; L=[(x,0,.62),(x,-.004,.44),(x,-.014,.31),(x,.0,.17),(x,.004,.085)]; tube(L,(.058,.047,.046,.030,.0245),lg,p); tube([(x,-.052,.44),(x,-.0605,.31),(x,-.031,.17),(x,-.021,.09)],[.0013]*4,so,p,n=6)
        tube([(x,-.030,.066),(x,.02,.060),(x,.095,.028),(x,.150,.020),(x,.170,.019)],(.026,.030,.032,.026,.012),so,p,n=18); par(rod((x,-.032,.0),(x,-.030,.060),.011,so,.022),p); par(box((x,.10,.005),(.055,.14,.008),so,.003),p)
    p.location=(X,Y,0); p.rotation_euler=(0,0,.0)
if N=='cloud':
    world((.012,.018,.03),1); box((0,60,-.5),(400,200,1),mat('soil',(.012,.014,.012),1),0)
    smoke=mat('smoke',(.20,.17,.16),1); t=bpy.data.textures.new('c','CLOUDS'); t.noise_scale=2.2; t.noise_depth=4
    def puff(l,r):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5,radius=r,location=l); o=bpy.context.object; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=r*.55; d.texture_coords='GLOBAL'; fin(o,smoke,True)
    for k in range(9): puff((random.uniform(-.4,.4),70,1+k*2.1),2.3-.05*k)
    for k in range(18): a=k/18*6.283; puff((math.cos(a)*7,70+math.sin(a)*5,23+random.uniform(-.7,.7)),3.6)
    for k in range(9): a=k/9*6.283; puff((math.cos(a)*4,70+math.sin(a)*3,26.5),3.6)
    puff((0,70,28.5),4.6)
    for k in range(16): a=k/16*6.283; puff((math.cos(a)*9,70+math.sin(a)*4,.6),1.9)
    point((0,60,14),52000,(1,.05,.02),3); point((0,63,2),30000,(1,.07,.03),2); area((30,30,45),(0,70,24),26000,20,(.5,.6,.8))
    import bmesh; bm=bmesh.new()
    for i in range(15000):
        y=random.random()**1.7*26+1.2; x=random.uniform(-1,1)*(1+y*.45); h=random.uniform(.10,.24); w=.006+.0009*y; b=random.uniform(-.09,.09); a=random.uniform(-.6,.6)
        v=[bm.verts.new(p) for p in((x-w*math.cos(a),y-w*math.sin(a),0),(x+w*math.cos(a),y+w*math.sin(a),0),(x+b,y+b*.4,h))]; bm.faces.new(v)
    me=bpy.data.meshes.new('g'); bm.to_mesh(me); o=bpy.data.objects.new('g',me); S.collection.objects.link(o); fin(o,mat('grass',(.10,.13,.07),.8))
    # cow, side on, grazing
    cw=mat('cow',(.03,.028,.026),.9); X,Y=1.25,9.5
    blob([((X,Y,1.0),(.62,.3,.36)),((X+.45,Y,1.02),(.33,.29,.36)),((X-.5,Y,1.08),(.32,.26,.33)),((X-.85,Y,.88),(.26,.15,.18),(0,.75,0)),((X-1.1,Y,.52),(.22,.11,.12),(0,-1.0,0))],cw,.05)
    for dx in(-.42,-.3,.42,.56): rod((X+dx,Y+(.1 if dx in(-.3,.56) else -.1),.85),(X+dx,Y,0),.10,cw,.05)
    rod((X+.76,Y,1.2),(X+.84,Y,.45),.025,cw); 
    for s in(-1,1): ball((X-.98,Y+s*.16,.74),.09,cw,(.5,1,.5))
    ash=mat('ash',(1,.03,.02),.8,e=5)
    for i in range(130):
        y=random.uniform(1.6,14); ball((random.uniform(-.42,.42)*(y+1),y,random.uniform(.15,.62*y+.8)),random.uniform(.003,.0065)*(1+y*.18),ash)
    spot((-7,2,6),(0,8,0),1500,60,(.6,.75,1)); shoot('2_cloud',(0,-1.6,.62),(0,20,6.6),30,9,2.0)
if N=='milk':
    world((.02,.028,.04),.25); box((0,1,-.05),(8,5,.1),mat('wood',(.075,.048,.032),.35,noise=3),0); box((0,4,2),(12,.1,8),wall,0)
    mk=mat('milk',(.86,.84,.78),.35); nt=mk.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value=.25
    g=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.6; n.inputs['Detail'].default_value=5; n.inputs['Distortion'].default_value=2.2
    k=nt.nodes.new('ShaderNodeValToRGB'); k.color_ramp.elements[0].position=.50; k.color_ramp.elements[1].position=.64
    nt.links.new(g.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],k.inputs[0]); mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(.86,.84,.78,1); mx.inputs[7].default_value=(.6,.004,.006,1)
    nt.links.new(k.outputs[0],mx.inputs[0]); nt.links.new(mx.outputs[2],b.inputs['Base Color']); b.inputs['Emission Color'].default_value=(1,.01,.01,1); mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=.55; nt.links.new(k.outputs[0],mu.inputs[0]); nt.links.new(mu.outputs[0],b.inputs['Emission Strength'])
    gl=bpy.data.materials.new('glass'); gl.use_nodes=True; q=gl.node_tree; q.nodes.clear(); o_=q.nodes.new('ShaderNodeOutputMaterial'); m_=q.nodes.new('ShaderNodeMixShader'); f_=q.nodes.new('ShaderNodeFresnel'); f_.inputs[0].default_value=1.35; t_=q.nodes.new('ShaderNodeBsdfTransparent'); s_=q.nodes.new('ShaderNodeBsdfGlossy'); s_.inputs['Roughness'].default_value=.04
    q.links.new(f_.outputs[0],m_.inputs[0]); q.links.new(t_.outputs[0],m_.inputs[1]); q.links.new(s_.outputs[0],m_.inputs[2]); q.links.new(m_.outputs[0],o_.inputs[0])
    rod((0,0,.07),(0,0,.98),.29,mk,.355); rod((0,0,0),(0,0,1.28),.315,gl,.40)
    bpy.ops.mesh.primitive_torus_add(location=(0,0,1.28),major_radius=.395,minor_radius=.010); fin(bpy.context.object,gl,True); rod((0,0,0),(0,0,.05),.31,gl)
    w=mat('bm',(.6,.6,.56),.4); rod((.75,1.5,0),(.75,1.5,1.4),.33,w); rod((.75,1.5,1.4),(.75,1.5,1.85),.33,w,.16); rod((.75,1.5,1.85),(.75,1.5,2.1),.16,w)
    # shadow of a child's chair back
    for x in(-1.7,-1.35,-1.0,-.65): rod((x,2.2,0),(x,2.2,1.9),.045,coat)
    rod((-1.8,2.2,1.95),(-.55,2.2,1.95),.07,coat)
    spot((-2.6,-1.2,3.2),(0,0,.6),420,34,(.86,.93,1),.8,.12); spot((2.5,2.5,2.6),(0,0,.8),170,40,(1,.85,.7)); spot((-1.5,-1,3),(0,4,2),240,50,(.6,.7,.9),1); point((0,-.62,.25),3,(1,.02,.02),.1)
    shoot('3_milk',(0,-4.0,1.25),(0,0,.78),38,4.0,1.6,6)
if N=='table':
    world((.02,.025,.035),.12); box((0,4,-.05),(12,16,.1),floor,0); box((0,10,2.5),(12,.1,6),wall,0); box((0,3.4,.76),(1.7,6.4,.08),mat('tw',(.07,.04,.026),.22,noise=2),.02); box((0,3.4,.36),(1.2,5.6,.7),coat,0)
    def man(x,y,face,stand=0):
        z=stand; L=[((x,y,1.02+z),(.21,.15,.36)),((x,y,1.28+z),(.29,.14,.11)),((x-.0,y+.24,1.12+z),(.09,.09,.24)) if 0 else ((x,y,1.42+z),(.08,.08,.12))]
        if face: L+=[((x,y+.27*s,1.14+z),(.09,.10,.22)) for s in(-1,1)]+[((x-face*.2,y+.24*s,.92+z),(.23,.075,.075)) for s in(-1,1)]; L[1]=((x,y,1.28+z),(.14,.30,.11)); L[0]=((x,y,1.02+z),(.16,.22,.36))
        else: L+=[((x+.29*s,y,1.12+z),(.09,.10,.27)) for s in(-1,1)]+[((x,y,.6+z),(.23,.14,.45))]
        blob(L,coat,.035); ball((x-(.03*face),y-(0 if face else .02),1.62+z),.125,mat('skin',(.16,.12,.10),.7),(.95,.95,1.2)); ball((x+(.02*face),y+.02,1.68+z),.125,black,(1.02,1.04,1.0))
    for y in(1.7,3.1,4.5): man(-1.12,y,-1); man(1.12,y,1)
    man(0,7.1,0,.18)
    for y in(1.7,3.1,4.5):
        for s in(-1,1): box((s*.55,y+random.uniform(-.05,.05),.806),(.24,.33,.006),paper,0,(0,0,random.uniform(-.2,.2)))
    box((0,2.35,.81),(.36,.48,.02),red,.003,(0,0,.16)); box((.0,2.35,.823),(.2,.05,.004),paper,0,(0,0,.16))
    rod((0,3.6,2.62),(0,3.6,5),.012,black); rod((0,3.6,2.42),(0,3.6,2.66),.42,mat('shade',(.02,.03,.028),.4),.09); ball((0,3.6,2.47),.09,mat('bulb',(1,.86,.62),.5,e=26))
    spot((0,3.6,2.4),(0,3.4,0),560,118,(1,.86,.66),.5,.07); spot((0,9,3.6),(0,7,1.4),150,60,(.6,.75,1)); area((0,9.6,2.6),(0,3,1),26,3,(.5,.65,1))
    shoot('4_table',(0,-1.75,1.95),(0,3.6,1.32),30,4.2,2.4)
if N=='shelves':
    world((.02,.025,.035),.06); box((0,14,-.05),(6,34,.1),floor,0); box((0,31,2),(6,.1,6),black,0)
    cb=mat('card',(.34,.27,.19),.9,noise=7); bx=box((0,0,-50),(.42,.30,.34),cb,.01); ld=box((0,0,-50),(.44,.32,.06),cb,.008); tg=box((0,0,-50),(.008,.12,.16),red,0)
    st=mat('steel',(.16,.17,.18),.4,.7)
    for s in(-1,1):
        for r in range(7):
            z=.12+r*.52; box((s*1.33,14.4,z-.02),(.52,29,.03),st,0)
            for i in range(78):
                y=.2+i*.37; j=random.uniform(-.02,.02)
                for o0,l in((bx,(s*1.3+j,y,z+.17)),(ld,(s*1.3+j,y,z+.36)),(tg,(s*1.3+j-s*.216,y,z+.17))): o=o0.copy(); o.location=l; S.collection.objects.link(o)
        for i in range(15): box((s*1.06,.02+i*2.0,1.9),(.035,.03,3.8),st,0)
    for i in range(8): y=1.7+i*3.6; spot((0,y,4.4),(0,y,0),330*(.9**i),92,(1,.92,.78),.7,.12)
    man=blob([((0,8.8,1.16),(.2,.13,.36)),((0,8.8,1.42),(.27,.13,.1)),((-.27,8.8,1.18),(.08,.09,.3)),((.27,8.8,1.18),(.08,.09,.3)),((0,8.8,.7),(.23,.14,.4)),((-.1,8.8,.3),(.09,.09,.38)),((.1,8.8,.3),(.09,.09,.38)),((0,8.8,1.56),(.07,.07,.1))],coat,.035); ball((0,8.8,1.74),.12,black,(.95,.95,1.2)); rod((0,8.8,1.80),(0,8.8,1.815),.21,black); rod((0,8.8,1.81),(0,8.8,1.93),.135,black,.12)
    shoot('5_shelves',(0,-2.3,1.5),(0,8,1.72),30,5,2.4)
if N=='dress':
    world((.02,.025,.035),.2); box((0,0,-.06),(9,9,.1),mat('gr',(.03,.03,.03),.8),0); hospital();  box((0,2.06,2.5),(9,.1,5),wall,0); tiles(2,-3,3,1.4); box((0,1.97,1.42),(6,.05,.05),iron)
    dr=mat('door',(.20,.21,.20),.45,noise=4); box((.1,1.95,1.12),(1.16,.10,2.3),iron,.01); box((.1,1.9,1.1),(1.0,.08,2.18),dr,.01); box((.1,1.855,1.55),(.62,.012,.85),mat('pane',(.55,.004,.006),.5,e=.55),0)
    for x in(-.21,.1,.41): box((x,1.845,1.55),(.02,.02,.85),dr,0)
    box((.1,1.845,1.55),(.62,.02,.02),dr,0); box((.1,1.86,.012),(.98,.05,.02),mat('leak',(1,.02,.02),.5,e=5),0); ball((.50,1.80,1.02),.035,iron)
    # small white dress on a hanger, lofted rings
    import bmesh; bm=bmesh.new(); cx,cy=.36,.30; prev=None; n=64
    for z,rx,ry,p in((1.42,.055,.035,0),(1.40,.085,.04,0),(1.36,.095,.045,0),(1.26,.095,.05,.0),(1.22,.10,.055,.003),(1.12,.14,.075,.010),(1.0,.18,.10,.016),(.88,.215,.12,.022)):
        ring=[bm.verts.new((cx+(rx+p*math.cos(11*a))*math.cos(a),cy+(ry+p*math.cos(11*a))*math.sin(a),z)) for a in[i/n*6.2832 for i in range(n)]]
        if prev: [bm.faces.new((prev[i],prev[(i+1)%n],ring[(i+1)%n],ring[i])) for i in range(n)]
        prev=ring
    me=bpy.data.meshes.new('d'); bm.to_mesh(me); o=bpy.data.objects.new('d',me); S.collection.objects.link(o); wh=mat('white',(.80,.79,.75),.9); fin(o,wh); [setattr(f,'use_smooth',True) for f in me.polygons]; o.modifiers.new('s','SOLIDIFY').thickness=.004
    for s in(-1,1): rod((cx+s*.075,cy,1.375),(cx+s*.15,cy,1.27),.036,wh,.045)
    bpy.ops.mesh.primitive_torus_add(location=(cx,cy,1.235),major_radius=.099,minor_radius=.008); q=bpy.context.object; q.scale=(1,.56,1); fin(q,mat('rib',(.5,.5,.47),.6))
    rod((cx-.1,cy,1.40),(cx,cy,1.46),.007,iron); rod((cx+.1,cy,1.40),(cx,cy,1.46),.007,iron); rod((cx,cy,1.46),(cx,cy,1.53),.006,iron)
    mother(-.27,-.02,(cx,cy,1.515))
    spot((1.6,-2.3,3.3),(cx,cy,1.15),330,24,(.95,.97,1),.8,.08); spot((-2.6,-2.4,3),(-.2,1.6,1.2),260,60,(.6,.72,.95),1,.3); spot((-1.9,.9,2.5),(-.27,0,1.1),120,46,(.68,.8,1),.8,.15); spot((.9,1.5,2.7),(-.27,0,1.3),45,40,(1,.80,.70),.8,.15); point((.1,1.55,1.5),14,(1,.02,.02),.25); point((.1,1.6,.08),5,(1,.02,.02),.1)
    spot((.5,-1.9,2.7),(-.27,-.05,1.60),26,16,(1,.88,.76),.8,.06)
    for o in S.objects: o.visible_camera=o.visible_camera and o.type!='LIGHT'; o.visible_glossy=not(o.type=='LIGHT' and o.location.z<.3)
    shoot('6_dress',(.05,-3.1,1.22),(.02,.6,.93),40,3.35,2.8)
if N=='file':
    world((.02,.025,.035),.15); box((0,0,-.05),(5,5,.1),mat('desk',(.07,.042,.028),.3,noise=3),0)
    fo=mat('folder',(.42,.31,.18),.85,noise=5); R=(0,0,.09)
    for k in range(4): box((.03*k-.04,.02*k-.03,.006+k*.004),(1.02,1.36,.003),paper,0,(0,0,.09+random.uniform(-.07,.07)))
    box((0,0,.03),(1.06,1.42,.014),fo,.003,R); box((-.36,.73,.03),(.36,.09,.012),fo,.004,R)
    text('PROJECT',(-.015,.25,.040),.17,ink,R); text('SUNSHINE',(-.002,.08,.040),.17,ink,R); box((-.0,-.03,.039),(.8,.008,.003),ink,0,R)
    st=mat('stamp',(.55,.004,.006),.7,e=.12); text('SECRET',(.10,-.30,.040),.19,st,(0,0,.30),'arialbd.ttf')
    for a,b,w,h in((0,.115,.80,.014),(0,-.115,.80,.014),(-.40,0,.014,.24),(.40,0,.014,.24)): c,s=math.cos(.30),math.sin(.30); box((.10+a*c-b*s,-.30+a*s+b*c,.040),(w,h,.003),st,0,(0,0,.30))
    # hospital tag lying across the corner
    box((-.36,-.56,.045),(.17,.28,.006),red,.002,(0,0,1.0)); [box((-.36+k*.035,-.56-k*.022+.0,.050),(.010,.13-.03*k,.002),ink,0,(0,0,1.0-1.5708+1.5708)) for k in(-1,0,1)]
    rod((.72,-.5,.02),(.50,.35,.02),.016,mat('pencil',(.03,.03,.03),.4))
    for i in range(7): box((-1.2,-1.5+i*.44,1.5),(.02,.16,3),black,0,(0,0,.5))
    spot((-3.1,-.6,2.9),(0,0,0),900,46,(1,.90,.74),.5,.02); spot((1.6,1.8,2.4),(0,0,0),60,60,(.5,.65,1))
    shoot('7_file',(0,-.62,2.55),(0,-.06,0),44,2.55,2.8)
