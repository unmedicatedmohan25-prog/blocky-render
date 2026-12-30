# video 03 sets: bridge and fog, ship deck, 1950 ward, 1970s train, courthouse steps. Units metres, +z up. Shares helpers with v13_sets
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','slides')]
from v13_sets import *
def fogvol(l,s,dens,seed=1,top=.55,fall=.35,c=(1,1,1),glow=None,sc=1.6,squash=.5,an=.4):
    "rolling fog bank in a box: thick low, torn at the top. glow=((x,y,z),radius,strength) is the red deep inside"
    M=bpy.data.materials.new('fogv'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); L=q.links; o=N_(M,'ShaderNodeOutputMaterial'); v=N_(M,'ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value=(*c,1); v.inputs['Anisotropy'].default_value=an; v.inputs['Density Attribute'].default_value=''; g=N_(M,'ShaderNodeTexCoord').outputs['Generated']; w=N_(M,'ShaderNodeTexCoord').outputs['Object']; sp=N_(M,'ShaderNodeSeparateXYZ'); L.new(g,sp.inputs[0]); n=noi(M,vadd(M,w,(seed*17.3,seed*5.1,0)),sc,6,.58,(1,1,1/squash)); big=noi(M,vadd(M,w,(seed*7.3,3,0)),sc*.28,2,.5); hgt=mth(M,'ADD',top,mth(M,'MULTIPLY',mth(M,'SUBTRACT',big,.5),1.3)); e=mth(M,'DIVIDE',mth(M,'SUBTRACT',hgt,sp.outputs[2]),fall); e=mth(M,'ADD',e,mth(M,'MULTIPLY',mth(M,'SUBTRACT',n,.52),4.2)); d=rmp(M,e,.0,1.); ed=None
    for i in(0,1): a=mth(M,'MULTIPLY',mth(M,'MINIMUM',sp.outputs[i],mth(M,'SUBTRACT',1.,sp.outputs[i])),9.); ed=a if ed is None else mth(M,'MINIMUM',ed,a)
    d=mth(M,'MULTIPLY',d,mth(M,'MINIMUM',ed,1.)); D=mth(M,'MULTIPLY',d,dens); L.new(D,v.inputs['Density'])
    if glow:
        ds=N_(M,'ShaderNodeVectorMath',operation='DISTANCE'); L.new(N_(M,'ShaderNodeNewGeometry').outputs['Position'],ds.inputs[0]); ds.inputs[1].default_value=glow[0]; k=mth(M,'SUBTRACT',1.,mth(M,'DIVIDE',ds.outputs['Value'],glow[1])); k=mth(M,'POWER',mth(M,'MAXIMUM',k,0),1.8); L.new(mth(M,'MULTIPLY',mth(M,'MULTIPLY',D,k),glow[2]),v.inputs['Emission Strength']); v.inputs['Emission Color'].default_value=(1,.035,.018,1)
    L.new(v.outputs[0],o.inputs['Volume']); b=box((0,0,0),s,M,0); b.location=l; S.cycles.volume_bounces=0; return b
def seam_(name='seaw',c=(.004,.008,.011),k=1.):
    M,L,b=base(name,c,.10); p=co(M); a=noi(M,p,.10*k,6,.6,(1,2.2,1)); f=noi(M,p,.9*k,7,.62,(1,1.8,1)); g=noi(M,p,5*k,4,.6,(1,1.6,1)); L.new(rmp(M,f,.70,.82,c,(.10,.12,.13)),b.inputs['Base Color']); bmp(M,b,[(a,.9,2.2/k),(f,.8,.35/k),(g,.45,.05/k)]); return M
def city(m,x0,x1,y0,y1,hf,seed=1,n=900,lit=.22,smin_=1.):
    "hill houses as two meshes: dark blocks and lit windows. hf(x,y) is the ground"
    r=random.Random(seed); B=[];W=[]; D=[]
    for i in range(n):
        x=r.uniform(x0,x1); y=r.uniform(y0,y1); g=hf(x,y)
        if g<2: continue
        w,d,h=r.uniform(7,11)*smin_,r.uniform(9,14)*smin_,r.uniform(8,15)*smin_*(1+.9*(r.random()<.06)); B.append(((x,y,g+h/2-4),(w,d,h+8),(0,0,0))); 
        if r.random()<.6: B.append(((x,y,g+h+.9),(w*.86,d*.8,1.8),(0,0,0)))
        if r.random()<.35: B.append(((x+w*.3,y,g+h+2),(.9,.9,3.2)))
        for f in range(int(h//3.2)):
            for c in range(3):
                if r.random()<lit: W.append(((x+(c-1)*w*.30,y-d/2-.06,g+1.8+f*3.2),(1.1,.1,1.7)))
    boxes(B,m,0,'city'); boxes(W,mat('citywin',(1,.62,.27),.5,e=9),0,'citywin')
def bay(light=True,fog_=True):
    """Night strait, bridge crossing left to right at y 520, water z 0, deck z 67, towers x -210 and 430, hill city behind. Camera near (0,0,3..20) looks to +y. Red glow lives in the fog under the deck. No people here."""
    sky((.030,.036,.050),(.004,.007,.014),(.050,.056,.070),.9,.6,1.4); se=seam_('seaw',(.004,.008,.011),.30); box((0,1500,-.5),(7000,3600,1),se,0); st=metalm('brsteel',(.050,.018,.014),.35,.55,0,0,.05); Y=520.; T=(-150.,420.); I=[]
    for tx in T:
        for s in(-1,1):
            for z0,z1,w in((0,70,11),(70,120,9.4),(120,168,8.2),(168,215,7)): I+=[((tx,Y+s*13.7,(z0+z1)/2),(w,w*.85,z1-z0)),((tx,Y+s*13.7,(z0+z1)/2),(w*.55,w*1.02,z1-z0))]
        for z,h in((78,9),(118,8),(166,8),(209,9)): I.append(((tx,Y,z),(6.4,28,h)))
        for z in(16,40): 
            for a in(-.75,.75): I.append(((tx,Y,z),(3,34,3),(a,0,0)))
        box((tx,Y,3),(34,52,12),rockm('pier',(.10,.09,.08),.12),1.5)
    X0,X1=-900,1300; I+=[((( X0+X1)/2,Y+s*13.7,64.5),(X1-X0,1.4,1.2)) for s in(-1,1)]+[(((X0+X1)/2,Y+s*13.7,57),(X1-X0,1.4,1.2)) for s in(-1,1)]+[(((X0+X1)/2,Y,65.6),(X1-X0,28,1.0))]
    for k in range(int((X1-X0)/15.2)): x=X0+k*15.2; I+=[((x,Y+s*13.7,60.7),(.9,1.1,7.5)) for s in(-1,1)]+[((x+7.6,Y+s*13.7,60.7),(17,.8,.8),(0,(.46 if k%2 else -.46),0)) for s in(-1,1)]
    boxes(I,st,0,'bridge'); cb=mat('cabl',(.02,.012,.010),.6)
    def zc(x):
        if T[0]<=x<=T[1]: u=(x-(T[0]+T[1])/2)/((T[1]-T[0])/2); return 74+u*u*138
        d=(T[0]-x) if x<T[0] else (x-T[1]); return max(66,212-d*.40)
    J=[]
    for s in(-1,1):
        tube([(x,Y+s*13.7,zc(x)) for x in np.linspace(X0,X1,90)],[.55]*90,cb,8,1)
        for k in range(int((X1-X0)/7.6)): x=X0+k*7.6; z=zc(x); z>69 and J.append(((x,Y+s*13.7,(z+65)/2),(.16,.16,z-65)))
    boxes(J,cb,0,'hangers'); lg=mat('brl',(1,.62,.26),.4,e=60); [ball((x,Y-13,70.5),.55,lg) for x in range(-480,900,46)]; [ball((tx,Y,219),1.3,mat('airw',(1,.75,.45),.4,e=40)) for tx in T]
    # city hills
    hf=lambda x,y:max(-5,70*math.exp(-((x-160)/210)**2-((y-1750)/260)**2)+95*math.exp(-((x+230)/190)**2-((y-1950)/260)**2)+60*math.exp(-((x-520)/230)**2-((y-1850)/250)**2)+14*nz.noise(V((x*.006,y*.006,0)))-6); gm=mat('hill',(.012,.013,.013),.95); bm=sheet(lambda u,v:V((-1200+u*2600,1250+v*1300,hf(-1200+u*2600,1250+v*1300))),110,60,gm); city(mat('blocks',(.040,.040,.044),.8),-650,900,1400,2150,hf,3,1300,.24)
    # buoy near the lens
    bu=metalm('buoy',(.055,.060,.058),.62,.40,0,0,.8); b0=now(); lathe([(0,-.8),(1.0,-.7),(1.15,0),(1.15,.35),(1.0,.50),(.30,.62),(0,.62)],bu,48); [tube([(math.cos(a)*.85,math.sin(a)*.85,.5),(math.cos(a)*.30,math.sin(a)*.30,2.6)],(.035,.03),bu,10,3) for a in(.3,1.87,3.44,5.01)]; [tube([(math.cos(a)*q,math.sin(a)*q,z) for a in np.linspace(0,6.2832,17)],(.022,)*17,bu,8,2) for q,z in((.66,1.25),(.48,1.9),(.31,2.6))]; lathe([(0,1.55),(.20,1.58),(.17,1.85),(.06,1.98),(0,2.0)],metalm('bell',(.20,.13,.05),.3,.4,.8),32); lathe([(0,2.62),(.16,2.62),(.16,2.68),(.11,2.70),(.12,2.95),(.05,3.05),(0,3.06)],bu,32); g=grp(b0,'buoy',(-2.6,13.5,-.1),.4); g.rotation_euler=(.10,.13,.4)
    if light: sun((.55,-.42,-.55),.22,(.55,.70,1),2); area((160,1000,420),(140,520,100),2.2e6,220,(.60,.74,1)); spot((-40,-60,60),(-2.6,13.5,1.5),9000,14,(.72,.82,1),.8,1.5)
    if fog_: fogvol((150,760,48),(1500,620,150),.0085,2,.62,.40,(.86,.90,.96),((150,700,30),250,16.),.0065,.55); fogvol((60,300,9),(900,420,34),.0060,5,.35,.45,(.86,.90,.96),((130,440,8),200,9.),.012,.4)
def deck(light=True,spray_=True):
    """Grey ship deck at night, bow to +x, rail along y 1.6, sea and city beyond. Hose lies on the deck with its nozzle clamped at (.35,1.45,1.25) and mist leaving it. Two sailors stand at (-.15,1.0) and (-.95,.85). Red valve wheel at (-1.02,1.42,1.02)."""
    sky((.030,.038,.052),(.004,.007,.014),(.045,.050,.064),.8,.4,1.6); gr=metalm('navy',(.105,.118,.125),.42,.36); dk=metalm('deckp',(.045,.050,.054),.40,.22); box((0,-1.6,-.05),(16,7.0,.1),dk,0); [box((-7.5+k*1.5,-1.6,.0015),(.012,7,.004),gr,0) for k in range(11)]; [ball((-7.5+k*1.5+s*.05,-4+j*.12,.002),.009,gr,(1,1,.5)) for k in(3,4,5,6,7) for s in(-1,1) for j in range(46)]
    box((0,1.80,.05),(16,.06,.22),gr,.01); [tube([(x,1.76,0),(x,1.76,1.10)],(.022,.018),gr,12,2) for x in np.arange(-6,6.1,1.2)]; [tube([(x0,1.76,z-(.0 if z>1 else .02)),(x0+.6,1.76,z-.035),(x0+1.2,1.76,z-.0 if z>1 else z-.02)],(.010,)*3,gr,8,4) for x0 in np.arange(-6,5,1.2) for z in(.40,.74,1.08)]
    # hydrant with the red wheel, hose, nozzle
    tube([(-1.02,1.50,0),(-1.02,1.50,.86),(-1.02,1.50,.98)],(.055,.055,.06),gr,20,3); lathe([(0,0),(.095,0),(.095,.02),(.06,.03),(.06,.16),(.085,.17),(.085,.19),(0,.19)],gr,32,(-1.02,1.50,.86)); rv=metalm('valve',(.55,.010,.010),.30,.35); c=V((-1.02,1.34,1.00)); tube([c+V((math.cos(a)*.125,0,math.sin(a)*.125)) for a in np.linspace(0,6.2832,25)],(.013,)*25,rv,12,2); [rod(c,c+V((math.cos(a)*.122,0,math.sin(a)*.122)),.008,rv) for a in np.arange(5)*1.2566+.3]; rod(c+V((0,-.02,0)),c+V((0,.16,0)),.014,gr)
    hs=clothm('hose',(.30,.27,.20)); br=steelm('brass',(.45,.28,.10),.28); P=[(-.94,1.50,.97),(-.72,1.40,.80),(-.62,1.05,.25),(-.40,.55,.045),(.25,.20,.045),(.85,.55,.045),(.55,1.02,.05),(-.05,.90,.05),(-.35,1.30,.10),(-.20,1.52,.65),(.05,1.50,1.12),(.36,1.62,1.26)]; tube(P,(.036,)*12,hs,20,10); T=(V((.80,1.98,1.52))-V((.36,1.62,1.26))).to_track_quat('Z','Y').to_matrix().to_4x4(); lathe([(.040,-.03),(.050,0),(.050,.06),(.038,.08),(.034,.30),(.028,.42),(.036,.44),(.036,.48),(.022,.48),(.018,.30)],br,40,Matrix.Translation((.36,1.62,1.26))@T); boxes([((.36,1.70,1.13),(.10,.12,.10))],gr,.01)
    # rope coil, bollard, hatch, lamp, puddles come from the wet deck
    rp=clothm('rope',(.26,.21,.13)); tube([((1.95+(.33-.012*(k%26)*.0-.05*math.sin(k/26*3.1)*0)*math.cos(k*.2417)*(1-.0011*k),(.35+.33*math.sin(k*.2417)*(1-.0011*k)),.022+.0021*k)) for k in range(150)],(.020,)*150,rp,10,1); [lathe([(0,0),(.17,0),(.17,.03),(.12,.05),(.11,.40),(.16,.43),(.17,.50),(.14,.54),(0,.55)],gr,40,(x,1.15,0)) for x in(1.55,2.05)]
    bh=box((-3.6,-.8,1.3),(1.6,2.6,2.6),gr,.02); boxes([((-2.78,-.6,1.05),(.05,.75,1.75))],metalm('hatch',(.085,.095,.10),.5,.4),.03); tube([(-2.72,-.6+.14*math.cos(a),1.10+.14*math.sin(a)) for a in np.linspace(0,6.2832,17)],(.012,)*17,gr,8,2); lantern((-2.55,.35,2.05),0,True); point((-2.55,.35,2.2),38 if light else 0,(1,.70,.40),.03)
    se=seam_('sead',(.004,.008,.011),.8); box((0,700,-7),(4000,1395,1),se,0); hf=lambda x,y:max(-9,50*math.exp(-((x-60)/160)**2-((y-900)/170)**2)+65*math.exp(-((x+190)/140)**2-((y-1000)/170)**2)+40*math.exp(-((x-330)/150)**2-((y-950)/170)**2)-7); sheet(lambda u,v:V((-700+u*1400,640+v*560,hf(-700+u*1400,640+v*560))),90,40,mat('hill',(.012,.013,.013),.95)); city(mat('blocks',(.045,.045,.050),.8),-420,520,700,1080,hf,5,900,.34)
    if spray_:
        # mist leaving the nozzle: a widening torn cone toward the city
        M=bpy.data.materials.new('mist'); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); L=q.links; o=N_(M,'ShaderNodeOutputMaterial'); v=N_(M,'ShaderNodeVolumeScatter'); v.inputs['Anisotropy'].default_value=.45; p=N_(M,'ShaderNodeTexCoord').outputs['Object']; s=N_(M,'ShaderNodeSeparateXYZ'); L.new(p,s.inputs[0]); n=noi(M,p,1.7,7,.65,(1,1,.45)); z=s.outputs[2]; r=mth(M,'SQRT',mth(M,'ADD',mth(M,'MULTIPLY',s.outputs[0],s.outputs[0]),mth(M,'MULTIPLY',s.outputs[1],s.outputs[1])),0); R=mth(M,'ADD',mth(M,'MULTIPLY',z,.24),.02); k=mth(M,'SUBTRACT',1.,mth(M,'DIVIDE',r,R)); e=rmp(M,mth(M,'ADD',mth(M,'MULTIPLY',k,1.2),mth(M,'MULTIPLY',mth(M,'SUBTRACT',n,.55),2.8)),.0,.9); L.new(mth(M,'MINIMUM',mth(M,'DIVIDE',mth(M,'MULTIPLY',e,.65),mth(M,'ADD',mth(M,'MULTIPLY',z,.55),.10)),4.),v.inputs['Density']); L.new(v.outputs[0],o.inputs['Volume']); b=box((0,0,4),(4.4,4.4,8),M,0); b.data.transform(Matrix.Translation((0,0,4))); b.location=(0,0,0); b.matrix_world=Matrix.Translation(V((.36,1.62,1.26))+(T@V((0,0,.47))))@T; S.cycles.volume_bounces=0
        spot((.0,-.6,2.9),(1.2,2.5,1.8),320 if light else 0,58,(.80,.88,1),.8,.08)
    if light: spot((-2.4,-1.6,3.2),(.1,1.2,.5),260,50,(1,.80,.58),.8,.08); spot((3.2,2.6,3.0),(-.2,1.1,.8),200,46,(.55,.70,1),.8,.2); fogvol((0,420,20),(1500,560,75),.0035,3,.35,.5,(.86,.90,.96),((60,520,10),260,8.),.011,.5)
def ward(light=True,empty=True):
    """1950 single ward. Bed head at the back wall, centre (0,.55), window right of it at x 1.05 with red-lit fog outside. empty=True: made bed, flat pillow, glasses on the blanket. Nurse stands at (-.95,.4) by the rail; doctor at (-1.0,-.9). Free floor y -3..-1."""
    world((.010,.013,.018),.3); box((0,-.4,-.03),(5.4,7,.06),tilem('wfl',(.13,.13,.12),.30,(.02,.02,.018),.16,(0,1)),0); pl=plastm('wwall',(.27,.30,.265)); tl=tilem('wtl',(.33,.35,.315),.15); Y=2.05
    boxes([((-.95,Y+.08,1.7),(3.0,.16,3.4)),((2.15,Y+.08,1.7),(1.0,.16,3.4)),((1.05,Y+.08,.50),(1.2,.16,1.0)),((1.05,Y+.08,3.0),(1.2,.16,.9))],pl,0); box((-2.4,-.4,1.7),(.1,7,3.4),pl,0); box((-.60,Y-.01,.66),(3.6,.03,1.32),tl,0); box((-.5,Y-.02,1.335),(3.8,.05,.035),metalm('wdado',(.05,.06,.055),.2),.006)
    wd=leather('wfr',(.46,.45,.40),(.18,.13,.09),.5,.4); boxes([((1.05+s*.60,Y-.01,1.78),(.07,.12,1.62)) for s in(-1,1)]+[((1.05,Y-.01,z),(1.27,.12,.07)) for z in(1.0,2.57)]+[((1.05,Y+.02,1.78),(.035,.05,1.55)),((1.05,Y+.02,1.78),(1.15,.05,.035)),((1.05,Y-.07,.975),(1.36,.22,.035))],wd,.006); gl=box((1.05,Y+.05,1.78),(1.16,.004,1.52),corneam(),0); gl.visible_shadow=False
    # iron bed
    en=metalm('bedi',(.50,.49,.44),.24,.30,0,0,2.); X=.46; y0,y1=-.45,1.55
    for y,h in((y0,.92),(y1,1.12)):
        tube([(-X,y,.06),(-X,y,h-.10),(-X+.10,y,h),(0,y,h+.02),(X-.10,y,h),(X,y,h-.10),(X,y,.06)],(.019,)*7,en,16,8); tube([(-X,y,.46),(X,y,.46)],(.012,.012),en,12,2); [tube([(x,y,.46),(x,y,h+.0)],(.0075,.0075),en,10,2) for x in(-.30,-.15,0,.15,.30)]; [ball((s*X,y,.045),.042,mat('cast',(.02,.02,.02),.5),(.5,1,1)) for s in(-1,1)]
    [box((s*X,(y0+y1)/2,.44),(.03,y1-y0,.05),en,.004) for s in(-1,1)]; [tube([(s*X,-.10,.50),(s*X,-.09,.74),(s*X,.02,.80),(s*X,.55,.80),(s*X,.66,.74),(s*X,.67,.50)],(.010,)*6,en,12,6) for s in(-1,)]
    sh=clothm('wsheet',(.55,.54,.50)); slab((0,.55,.555),(.86,1.92,.16),sh,.045,1,.005); slab((0,1.28,.675),(.62,.40,.10),clothm('wpil',(.60,.59,.55)),.045,5,.014,.03)
    bl=clothm('wblk',(.17,.185,.20)); 
    def bz_(u,v): x=(u-.5)*1.34; ax=abs(x); y=-.42+v*1.34; e=max(0,ax-.42); z=.648-(e*1.0 if e>.0 else 0)*1.0-.012*ss(.30,.42,ax); xx=math.copysign(min(ax,.42)+.045*(1-math.exp(-e*30))+.010*math.sin(y*17+ax*3)*min(1,e*6),x); return V((xx,y,max(.18,z)+.0045*nz.noise(V((x*5,y*5,0)))+.004*nz.noise(V((x*13,y*3,4)))))
    sheet(bz_,110,110,bl).modifiers.new('s','SOLIDIFY').thickness=.009; sheet(lambda u,v:V((lambda q:(q.x*1.012,.80+v*.20,q.z+.010+.012*math.sin(v*3.14)))(bz_(u,.92))),110,16,sh).modifiers.new('s','SOLIDIFY').thickness=.005
    # his glasses
    b0=now(); fr=leather('horn',(.030,.014,.008),(.10,.05,.02),.25,4)
    for s in(-1,1): tube([(s*.034+.023*math.cos(a),0,.022+.019*math.sin(a)) for a in np.linspace(0,6.2832,25)],(.0024,)*25,fr,10,2); q=lathe([(0,0),(.022,0)],corneam(),32,Matrix.Translation((s*.034,0,.022))@Matrix.Rotation(math.pi/2,4,'X')); q.visible_shadow=False; tube([(s*.058,0,.028),(s*.060,.05,.028),(s*.055,.10,.024),(s*.045,.128,.008)],(.0020,.0022,.0024,.003),fr,8,6)
    tube([(-.012,0,.026),(0,-.002,.031),(.012,0,.026)],(.0022,)*3,fr,8,5); g=grp(b0,'glasses',(.06,.22,.664),.35); g.rotation_euler=(-.15,0,.35); g.scale=(1.15,)*3
    # table, water, chart, radiator, curtain
    tm=metalm('wtab',(.30,.31,.28),.3,.35); tx,ty=-.80,1.38; box((tx,ty,.74),(.44,.38,.025),tm,.006); box((tx,ty,.35),(.40,.34,.02),tm,.005); [tube([(tx+a*.19,ty+b*.16,.73),(tx+a*.19,ty+b*.16,0)],(.011,.011),tm,12,2) for a in(-1,1) for b in(-1,1)]; ql=(tx+.05,ty-.05,.753); lathe([(0,.004),(.029,.004),(.033,.115),(.0345,.115),(.0305,0),(0,0)],glassm(),40,ql); lathe([(0,.005),(.0288,.005),(.0312,.062),(0,.062)],bpy.data.materials.get('water') or glassm(),40,ql); tube([(tx-.08+.034*math.cos(a),ty-.06+.034*math.sin(a),.7535) for a in np.linspace(0,6.2832,33)],(.0009,)*33,mat('ring',(.10,.10,.09),.1),6,1); box((tx-.09,ty+.06,.762),(.13,.17,.022),leather('book',(.05,.030,.020),(.12,.08,.05),.6),.003,(0,0,.3))
    box((0,y0-.030,.70),(.22,.008,.30),leather('clipb',(.13,.080,.040),(.2,.14,.08),.5),.004); box((0,y0-.036,.685),(.20,.002,.26),paper,0); [box((-.01,y0-.0375,.785-.018*k),(.15*random.uniform(.5,1),.0006,.0028),ink,0) for k in range(11)]; box((0,y0-.040,.835),(.07,.012,.025),steelm(),.004)
    rd=metalm('wrad',(.34,.34,.30),.30,.35); [slab((.62+k*.075,Y-.16,.44),(.058,.13,.66),rd,.026,k,0) for k in range(12)] if 0 else boxes([((.62+k*.075,Y-.16,.44),(.056,.13,.66)) for k in range(12)],rd,.024); tube([(1.52,Y-.16,.16),(1.62,Y-.16,.16),(1.62,Y-.16,0)],(.016,)*3,rd,12,5); ct=clothm('wcur',(.42,.41,.36))
    for s,wv in((-1,.24),(1,.30)): sheet(lambda u,v:V((1.05+s*(.70-wv*u*(1+.25*v)),Y-.135+.030*math.sin(u*26+s)*(.55+.45*v)+.02*v,2.62-1.52*v)),90,40,ct).modifiers.new('s','SOLIDIFY').thickness=.0015
    rod((.25,Y-.13,2.64),(1.85,Y-.13,2.64),.011,metalm('rodb',(.30,.20,.08),.3,.35,.9)); tr=metalm('ivs',(.35,.35,.34),.25,.3,.7); tube([(-.62,.95,0),(-.62,.95,1.85),(-.58,.95,1.90),(-.52,.95,1.86)],(.010,)*4,tr,12,5) if not empty else None
    if light:
        cagelamp((-.15,.25,2.55),150,(1,.90,.74),80,.7,.18); spot((1.3,3.4,2.5),(.2,.5,.6),260,30,(.55,.68,.95),.8,.25); spot((-2.0,-1.8,2.2),(0,.6,.6),30,46,(1,.90,.78),1,.3); fogvol((1.05,4.2,1.7),(5.5,3.6,4.4),1.1,4,.95,.6,(.80,.84,.90),((1.25,3.3,1.35),2.1,1.1),.9,.7); point((1.25,3.0,1.1),9,(1,.035,.018),.3); fog(.016,(0,-.6,1.6),(4.6,5,3.2))
def train(light=True):
    """1976 commuter carriage at night. Double seats face the camera (-y) along the right, aisle at x -.55..-.10. The reader sits at (.42,1.55), hips z .46, feet y 1.05; his folded newspaper waits on the seat. Standing room in the aisle, pole at (-.12,.95). Route map with the red line over the window."""
    world((.010,.013,.018),.3); fl=leather('lino',(.055,.050,.045),(.10,.09,.08),.34,.12); box((0,2.4,-.03),(2.7,8,.06),fl,0); wl=leather('melam',(.36,.31,.215),(.20,.15,.09),.40,.10); al=steelm('trimal',(.50,.50,.48),.26); dk=mat('nightw',(.004,.006,.010),.05); W=1.32
    for s in(-1,1):
        boxes([((s*W,2.4,.45),(.06,8,.90)),((s*W,2.4,2.12),(.06,8,.55))]+[((s*W,y,1.36),(.06,.36,.95)) for y in np.arange(-1.0,7,1.55)],wl,.004)
        for y in np.arange(-.225,6.5,1.55): box((s*(W+.02),y,1.36),(.02,1.20,.90),dk,0); boxes([((s*(W-.03),y,z),(.030,1.26,.045)) for z in(.92,1.82)]+[((s*(W-.03),y+t*.61,1.37),(.030,.045,.94)) for t in(-1,1)]+[((s*(W-.03),y,1.62),(.022,1.20,.022))],al,.008)
        sheet(lambda u,v:V((s*(W-.45*v**1.6),-1.6+u*8,2.02+.36*math.sin(v*math.pi/2))),4,14,wl)
        # luggage rack
        tube([(s*1.02,-1.5,1.93),(s*1.02,6.4,1.93)],(.013,.013),al,12,2); [tube([(s*(1.30-.05*k),-1.5,1.89+.008*k),(s*(1.30-.05*k),6.4,1.89+.008*k)],(.004,.004),al,6,2) for k in range(5)]; [tube([(s*1.30,y,1.84),(s*1.02,y,1.93)],(.010,.010),al,8,2) for y in np.arange(-1.0,6.5,1.55)]
    box((0,2.4,2.39),(2.0,8,.04),wl,0); lt=mat('fluor',(.92,1,.88),.4,e=5.5); [box((0,y,2.355),(.20,1.05,.03),lt,.01) for y in np.arange(.2,6.5,1.5)]; boxes([((s*.115,2.4,2.355),(.02,8,.045)) for s in(-1,1)],al,.004); box((0,6.4,1.2),(2.7,.06,2.4),wl,0); box((-.32,6.36,1.05),(.74,.03,2.0),leather('tdoor',(.27,.23,.16),(.16,.12,.08),.4,.2),.02); box((-.32,6.34,1.45),(.44,.02,.62),dk,.03)
    vn_=leather('vinyl',(.33,.105,.025),(.17,.075,.035),.33,.8); vb=leather('vinylb',(.095,.050,.028),(.17,.10,.06),.38,.8)
    def seat(y,m,face=-1):
        b=now(); slab((0,0,.42),(.98,.47,.13),m,.05,y,.004); q=slab((0,.255,.78),(.98,.11,.66),m,.05,y+3,.004); q.rotation_euler=(-.16,0,0); [tube([(x,-.225,.48),(x,-.10,.492),(x,.10,.487),(x,.19,.50)],(.0022,)*4,vb,6,4) for x in(-.33,-.165,0,.165,.33)]; tube([(-.46,.285,1.08),(-.20,.300,1.13),(.20,.300,1.13),(.46,.285,1.08)],(.014,)*4,al,12,6); boxes([((x,.02,.18),(.04,.40,.36)) for x in(-.40,.40)]+[((0,.33,.60),(1.0,.02,.72),(-.16,0,0))],metalm('seatb',(.10,.10,.095),.25,.4,.4),.006); g=grp(b,'seat',(0,y,0)); return g
    for k,y in enumerate((1.55,2.55,3.55,4.55,5.55)): g=seat(y,vn_ if k%2==0 else vb); g.location.x=.76; g=seat(y+.1,vb if k%2==0 else vn_); g.location.x=-1.02; g.scale=(.55,1,1)
    [tube([(x,y,0),(x,y,2.36)],(.016,.016),al,20,2) for x,y in((-.12,.95),(.18,3.05),(-.12,5.05))]; [lathe([(.030,0),(.030,.03),(.016,.05)],al,24,(-.12,.95,0))]
    # newspaper, briefcase, ticket, gum and crumbs
    newspaper((.44,1.46,.492),.16,.34,.27,4); bc=leather('brief',(.050,.026,.014),(.17,.10,.055),.36,.8); slab((1.02,1.05,.20),(.13,.42,.32),bc,.022,2,.002); tube([(1.02,.95,.36),(1.02,.97,.405),(1.02,1.13,.405),(1.02,1.15,.36)],(.009,)*4,bc,12,6); [box((.952,1.05+s*.12,.30),(.006,.035,.03),steelm('brass',(.45,.28,.10),.28),.002) for s in(-1,1)]; box((-.30,.55,.0012),(.052,.030,.0006),mat('tick',(.42,.36,.20),.8),0,(0,0,.6)); papercup((-.62,1.7,0)); [box((random.uniform(-.6,.2),random.uniform(-.2,4),.001),(.02*random.random()+.006,.012,.0008),paper,0,(0,0,random.uniform(0,3))) for _ in range(40)]
    # route strip above the window with the red line
    box((1.255,1.32,1.98),(.012,1.10,.17),mat('strip',(.52,.50,.43),.5),.003); rl=mat('rline',(.72,.008,.008),.5,e=.7); box((1.247,1.32,1.98),(.004,.98,.014),rl,0); [lathe([(0,.004),(.011,.004),(.011,0)],mat('stn',(.03,.03,.03),.5) if 'stn' not in bpy.data.materials else bpy.data.materials['stn'],20,Matrix.Translation((1.246,.88+k*.11,1.98))@Matrix.Rotation(-math.pi/2,4,'Y')) for k in range(9)]; [box((1.247,.88+k*.11,2.02),(.002,.006,.034),ink,0,(.6,0,0)) for k in range(9)]
    [tube([(-.62,y,2.33),(-.62,y,2.10)],(.008,.008),vb,8,2) for y in np.arange(.6,6,.55)]; [tube([(-.62,y+.045*math.cos(a),2.05+.06*math.sin(a)) for a in np.linspace(0,6.2832,17)],(.007,)*17,al,8,2) for y in np.arange(.6,6,.55)]; tube([(-.62,-1.5,2.33),(-.62,6.4,2.33)],(.013,.013),al,10,2)
    if light: [area((0,y,2.30),(0,y,0),13 if k!=0 else 20,.45,(.90,1,.86)) for k,y in enumerate((1.25,3.4,5.4))]; [point((s*3.0,y,1.6),30,c,.15) for s,y,c in((1,1.9,(1,.62,.3)),(-1,3.2,(.6,.75,1)),(1,4.6,(1,.7,.4)))]; streaks=mat('strk',(1,.66,.34),.5,e=7); [box((1.75,y,z),(.01,L,.012),streaks,0) for y,z,L in((.1,1.52,.55),(1.5,1.30,.7),(2.9,1.60,.4),(4.2,1.38,.8))]; fog(.012,(0,2.2,1.18),(2.5,8,2.3))
def court(light=True):
    """Courthouse steps on a wet winter evening, 14 steps rising to +y from (0,2), tread .34, rise .155, columns behind, doors at (0,11). Lead man climbs at x .3; family of twelve fits on the pavement x -2.2..2.2, y -.5..1.5. Press at (-2.6,1). Handrail at x -1.15."""
    sky((.055,.062,.080),(.012,.017,.030),(.075,.080,.095),.9,0,1.5); sn=rockm('cstone',(.27,.255,.225),1.3,True); st2=rockm('ctread',(.22,.21,.19),2.1,True); N=14; tr,ri=.34,.155; M=st2; b=M.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value=.55; b.inputs['Coat Roughness'].default_value=.10; boxes([((0,-3.0,-.05),(24,10,.10))],st2,0)
    r=random.Random(3); boxes([((x,2+k*tr+tr/2+.4,k*ri+ri/2),(2.36,tr+.8,ri)) for k in range(N) for x in np.arange(-7.2,7.3,2.4)+ (.0 if k%2 else 1.2)],st2,.010,'steps'); Z=N*ri; Yt=2+N*tr; boxes([((0,Yt+5,Z-.1),(18,10,.2))],st2,0)
    # cheek walls, lamps
    for s in(-1,1): boxes([((s*6.6,4.3,.95),(1.3,5.6,1.9)),((s*6.6,4.3,1.95),(1.5,5.8,.14)),((s*6.6,1.4,.8),(1.7,1.3,1.6)),((s*6.6,1.4,1.66),(1.9,1.5,.14))],sn,.02); streetlamp((s*6.6,1.4,1.7),0,1.9); point((s*6.6,1.2,3.9),160 if light else 0,(1,.76,.48),.13)
    # fluted columns
    def col():
        n=120; bm=bmesh.new(); pr=None; H_=7.6
        for z,R in((0,.50),(.8,.50),(2.5,.493),(4.5,.465),(6.2,.435),(H_,.41)):
            ring=[bm.verts.new((((R-.032*abs(math.sin(k/n*math.pi*20))**.6*-1-.032)*math.cos(k/n*6.2832)),((R-.032*abs(math.sin(k/n*math.pi*20))**.6*-1-.032)*math.sin(k/n*6.2832)),z)) for k in range(n)]
            if pr: [bm.faces.new((pr[k],pr[(k+1)%n],ring[(k+1)%n],ring[k])) for k in range(n)]
            pr=ring
        o=M_(bm,sn,'column',0,False); return o
    c0=proto(col()); bs=proto(lathe([(.70,0),(.70,.12),(.66,.15),(.68,.24),(.60,.30),(.56,.36),(.50,.40)],sn,64)); cp_=proto(lathe([(.40,7.55),(.43,7.62),(.41,7.70),(.52,7.86),(.62,7.95),(.64,8.0)],sn,64))
    for x in(-5.4,-3.24,-1.62,1.62,3.24,5.4): [pinst(o,(x,Yt+1.5,Z)) for o in(c0,bs,cp_)]
    boxes([((x,Yt+1.5,Z+8.08),(1.4,1.4,.16)) for x in(-5.4,-3.24,-1.62,1.62,3.24,5.4)]+[((0,Yt+1.6,Z+8.7),(13.4,1.7,1.1)),((0,Yt+1.5,Z+9.4),(14.0,2.2,.28)),((0,Yt+1.6,Z+10.3),(13.4,1.7,1.6))],sn,.03); boxes([((-3.9,Yt+5.0,Z+4.5),(6.0,.5,9)),((3.9,Yt+5.0,Z+4.5),(6.0,.5,9)),((0,Yt+5.0,Z+7.0),(2.0,.5,4.4))],sn,.01); boxes([((-6+k*.40,Yt+.55,Z+9.10),(.20,.30,.22)) for k in range(31)],sn,.008)
    wd=plankm('cdoor',(.11,.060,.030),2,.12); dg=mat('dglass',(1,.70,.40),.3,e=1.4); br=steelm('brass',(.45,.28,.10),.28)
    for s in(-1,1): boxes([((s*.50,Yt+4.86,Z+2.3),(.96,.09,4.5))],wd,.01); box((s*.50,Yt+4.80,Z+2.9),(.58,.02,2.4),dg,0); boxes([((s*.50,Yt+4.78,Z+1.7+.8*k),(.60,.03,.05)) for k in range(4)]+[((s*.50,Yt+4.78,Z+2.9),(.05,.03,2.4))],wd,.004); tube([(s*.10,Yt+4.74,Z+1.0),(s*.10,Yt+4.68,Z+1.05),(s*.10,Yt+4.68,Z+1.45),(s*.10,Yt+4.74,Z+1.5)],(.014,)*4,br,12,6); box((s*.5,Yt+4.80,Z+.35),(.8,.02,.36),br,.004)
    lt=lambda s_,z,sz:sten(s_,(0,Yt+.735,z),sz,mat('carve',(.045,.040,.034),.9),(math.pi/2,0,0),.004); lt('UNITED STATES COURT HOUSE',Z+8.70,.50)
    # handrail near the walker, wet leaves, dropped paper, press camera tripod gap
    for x in(-1.15,1.75): P=[(x,1.72,.88),(x,1.95,.93)]+[(x,2+k*tr,.93+k*ri) for k in(1,7,N)]+[(x,Yt+.35,Z+.92)]; tube(P,(.024,)*len(P),br,16,5); [tube([(x,2+k*tr+.17,(k+1)*ri),(x,2+k*tr+.17,.93+(k+.5)*ri)],(.016,.016),metalm('post2',(.03,.032,.032),.3,.4,.5),12,2) for k in(0,4,8,12)]
    lf=leaves(leafm()); 
    for i in range(170): k=r.choice([-1]*3+list(range(N))); y=(2+k*tr+r.uniform(.02,.30)) if k>=0 else r.uniform(-1.5,2); pinst(r.choice(lf),(r.uniform(-4,4),y,(k+1)*ri+.006 if k>=0 else .006),(r.uniform(-.2,.2),.1,r.uniform(0,6)),r.uniform(.05,.09))
    newspaper((-.55,.55,.004),.5,.34,.26,2); ag=leather('agedp2',(.48,.42,.31),(.58,.52,.42),.92,.5); [box((r.uniform(-.8,1.2),2+k*tr+.18,(k+1)*ri+.003),(.21,.28,.001),ag,0,(0,0,r.uniform(0,3))) for k in(1,3)]
    rf=bpy.data.materials.get('filered') or leather('filered',(.40,.004,.008),(.45,.26,.20),.6,1.); box((.62,2+2*tr+.20,3*ri+.016),(.25,.33,.022),rf,.003,(0,0,.5))
    if light: spot((0,Yt+3.6,Z+5.6),(0,3.2,.3),1500,62,(1,.80,.56),.8,.25); [spot((x,Yt+.3,Z+.15),(x*1.0,Yt+1.4,Z+7),240,60,(1,.78,.52),.9,.06) for x in(-3.24,-1.62,1.62,3.24)]; spot((7,-6,8),(0,4,1.5),1500,42,(.55,.68,1),.9,.6); fog(.016,(0,3.5,5),(20,17,11))
def vbridge(): bay(); snap('03_bridge',(0,0,3.4),(18,520,92),27,None,8,3,.35)
def vdeck(): deck(); snap('03_deck',(-.62,-2.35,1.30),(.42,3.0,1.42),24,3.6,4,4,.2)
def vward(): ward(); snap('03_ward',(-.95,-2.55,1.50),(.22,.75,.90),27,2.9,3.2,6,.15)
def vglasses(): ward(); snap('03_ward_glasses',(-.16,-.62,1.02),(.10,.40,.70),42,.95,2.8,6,.15)
def vtrain(): train(); snap('03_train',(-.40,-1.05,1.42),(.30,1.75,1.0),25,2.6,3.5,6)
def vcourt(): court(); snap('03_court',(.55,-3.9,.62),(.0,5.2,3.35),23,6.2,4,5,.2)
VIEWS3={k[1:]:globals()[k] for k in('vbridge','vdeck','vward','vglasses','vtrain','vcourt')}
if __name__=='__main__': VIEWS3[VIEW]()
