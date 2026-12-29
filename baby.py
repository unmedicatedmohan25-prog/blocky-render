# creepy, never gory: baby shadow, porcelain doll, hand through a sheet, and the opening shot with real shadows
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from worn import *
N=os.environ['SC']
def plaster(name,c,tile=False):
    M,L,b=base(name,c,.7); P=N_(M,'ShaderNodeNewGeometry').outputs['Position']; n=N_(M,'ShaderNodeTexNoise',Scale=1.6,Detail=12,Roughness=.7); L.new(P,n.inputs['Vector']); f=N_(M,'ShaderNodeTexNoise',Scale=24,Detail=8); L.new(P,f.inputs['Vector']); mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5,5,.3); L.new(P,mp.inputs[0]); s=N_(M,'ShaderNodeTexNoise',Scale=1.5,Detail=8); L.new(mp.outputs[0],s.inputs['Vector'])
    k=ramp(M,.40,.66,(0,0,0),(1,1,1)); L.new(n.outputs['Fac'],k.inputs[0]); col=mix(M,k.outputs[0],c,tuple(x*.55 for x in c)); k2=ramp(M,.52,.70,(0,0,0),(.8,.8,.8)); L.new(s.outputs['Fac'],k2.inputs[0]); col=mix(M,k2.outputs[0],col,(c[0]*.38,c[1]*.30,c[2]*.20))
    p=ramp(M,.605,.615,(0,0,0),(1,1,1)); ad=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); ad.inputs[1].default_value=.25; L.new(f.outputs['Fac'],ad.inputs[0]); q=N_(M,'ShaderNodeMath',operation='MULTIPLY'); q.inputs[1].default_value=.86; L.new(n.outputs['Fac'],q.inputs[0]); L.new(q.outputs[0],ad.inputs[2]); L.new(ad.outputs[0],p.inputs[0]); col=mix(M,p.outputs[0],col,(.055,.046,.038)); L.new(col,b.inputs['Base Color'])
    u=N_(M,'ShaderNodeBump',Strength=.7,Distance=.004,invert=True); L.new(p.outputs[0],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.25,Distance=.004); L.new(f.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal']); return M
def enamel(): return leather('enamel',(.52,.50,.45),(.10,.045,.022),.32,.45)
def linen(name='linen',c=(.50,.48,.43)):
    M,L,b=base(name,c,.92,Sheen_Weight=.2); P=N_(M,'ShaderNodeTexCoord').outputs['Object']; n=N_(M,'ShaderNodeTexNoise',Scale=5,Detail=9); L.new(P,n.inputs['Vector']); k=ramp(M,.50,.68,(0,0,0),(1,1,1)); L.new(n.outputs['Fac'],k.inputs[0]); L.new(mix(M,k.outputs[0],c,(c[0]*.62,c[1]*.50,c[2]*.34)),b.inputs['Base Color']); w=N_(M,'ShaderNodeTexWave',Scale=1500); L.new(P,w.inputs['Vector']); u=N_(M,'ShaderNodeBump',Strength=.2,Distance=.0008); L.new(w.outputs['Fac'],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
def cot(tag=True):
    E=enamel()
    for x in(-.42,.42):
        for y in(-.24,.24): tube([(x,y,.06),(x,y,.5),(x,y,1.0)],(.016,.016,.016),E,24,16); ball((x,y,1.018),.024,E); ball((x,y,.035),.032,bpy.data.materials['black'])
        for z in(.42,.95): tube([(x,-.24,z),(x,0,z),(x,.24,z)],(.0105,)*3,E,16,12)
    for y in(-.24,.24):
        for z in(.42,.95): tube([(-.42,y,z),(0,y,z),(.42,y,z)],(.0105,)*3,E,16,20)
        for i in range(11): x=-.35+i*.07; tube([(x,y,.42),(x+random.uniform(-.002,.002),y,.68),(x,y,.95)],(.0062,)*3,E,14,16)
    bm=bmesh.new(); nx,ny=90,50; ln=linen(); G=[]
    for j in range(ny+1):
        r=[]
        for i in range(nx+1):
            x=-.405+.81*i/nx; y=-.225+.45*j/ny; e=min(1,min(i,nx-i,j,ny-j)/7); dip=-.035*math.exp(-((x+.03)**2/.045+(y)**2/.011)); w=.007*nz.noise(Vector((x*9+y*7,y*16,0)))+.0035*nz.noise(Vector((x*26,y*22-x*12,3))); r.append(bm.verts.new((x,y,.555-.05*(1-e**.4)+dip+w)))
        if G: [bm.faces.new((G[i],G[i+1],r[i+1],r[i])) for i in range(nx)]
        G=r
    M_(bm,ln,'mattress'); box((0,0,.475),(.80,.44,.09),ln,.03); pl=ball((-.29,0,.575),1,ln,(.085,.150,.032)); d=pl.modifiers.new('d','DISPLACE'); t=bpy.data.textures.new('pt','CLOUDS'); t.noise_scale=.07; d.texture=t; d.strength=.012
    if tag:
        c=leather('tagred',(.40,.0008,.006),(.40,.16,.12),.75,1.2); ob=box((0,0,-.065),(.085,.0022,.13),c,.0006); q=[ob,ball((0,-.0014,-.012),.0045,bpy.data.materials['black'],(1,.2,1)),tube([(0,-.001,-.012),(.004,.010,.030),(.010,.020,.062)],(.0011,)*3,mat('strn',(.45,.38,.28),.95),8,6),tube([(.010,.020,.062),(.022,.030,.076),(.012,.036,.082)],(.0011,)*3,bpy.data.materials['strn'],8,6)]+[box((-.004*(i%2),-.0016,-.045-i*.014),(.060-.012*(i%3),.0004,.0022),ink,0) for i in range(5)]
        for o in q: o.matrix_world=Matrix.Translation((.11,-.268,.885))@Matrix.Rotation(.20,4,'Y')@Matrix.Rotation(-.10,4,'X')@o.matrix_world
def room():
    lo=plaster('lower',(.10,.135,.125)); up=plaster('upper',(.26,.255,.235)); box((0,1.25,.62),(8,.05,1.24),lo,0); box((0,1.262,2.6),(8,.05,2.8),up,0); box((0,1.21,1.25),(8,.035,.045),bpy.data.materials.get('wd2') or leather('wd2',(.06,.045,.034),(.16,.13,.10),.5,.3),.006); box((0,1.215,.07),(8,.03,.14),bpy.data.materials['wd2'],.006)
    F=leather('lino',(.055,.058,.054),(.12,.115,.10),.30,.10); box((0,0,-.02),(8,6,.04),F,0)
    j=mat('gap',(.01,.01,.01),.9); [box((x*.4,0,.0008),(.004,6,.001),j,0) for x in range(-9,10)]; [box((0,y*.4,.0008),(8,.004,.001),j,0) for y in range(-7,4)]
def babyfig(loc,rz,sc=1):
    "a sitting baby, only ever seen as a shadow"
    k=mat('sh',(0,0,0),1); B=[ball((0,0,.43),1,k,(.082,.092,.090)),ball((0,-.030,.385),1,k,(.062,.062,.050)),ball((0,-.093,.405),.013,k),ball((0,-.018,.215),1,k,(.082,.075,.125)),ball((0,0,.09),1,k,(.100,.095,.080))]
    for s in(-1,1): B+=[ball((s*.080,.005,.415),1,k,(.012,.018,.024)),tube([(s*.070,-.01,.30),(s*.125,-.055,.265),(s*.115,-.150,.315)],(.034,.031,.021),k),tube([(s*.05,-.02,.08),(s*.115,-.135,.075),(s*.085,-.235,.045)],(.054,.046,.030),k),ball((s*.085,-.262,.062),1,k,(.024,.022,.040))]+[tube([(s*.115,-.150,.315),(s*(.115+.016*f),-.172,.335+.004*f),(s*(.115+.025*f),-.180,.352)],(.0085,.0075,.006),k,10,4) for f in(-1.2,-.4,.4,1.2)]
    o=fuse(B,k,.006,6,'baby'); o.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(sc,4)@o.matrix_world; o.visible_camera=False; o.visible_glossy=False; return o
def manfig(loc,rz):
    "real man in coat and hat for the opening shadow"
    k=mat('sh',(0,0,0),1); B=[ball((0,.01,1.72),1,k,(.080,.100,.115)),ball((0,-.035,1.66),1,k,(.050,.055,.060)),tube([(0,0,1.45),(0,0,1.62)],(.075,.062),k),ball((0,0,1.40),1,k,(.185,.115,.14)),tube([(0,0,1.45),(0,0,1.15),(0,0,.8),(0,.02,.45)],(.16,.165,.19,.23),k),rod((0,0,1.795),(0,0,1.81),.165,k),tube([(0,0,1.80),(0,0,1.87),(0,0,1.935)],(.098,.097,.083),k)]
    for s in(-1,1): B+=[ball((s*.185,0,1.45),1,k,(.075,.075,.085)),tube([(s*.20,0,1.45),(s*.275,.02,1.16),(s*.235,-.08,.90)],(.070,.058,.045),k),tube([(s*.09,0,.5),(s*.10,0,.05)],(.085,.06),k)]
    for s in(-1,1): B.append(tube([(s*.10,-.03,1.46),(s*.105,-.02,1.56),(s*.115,.01,1.615)],(.035,.030,.012),k))
    o=fuse(B,k,.012,5,'man'); o.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@o.matrix_world; o.visible_camera=False; o.visible_glossy=False; return o
if N in('hook','shadow'):
    room(); cot(); world((.012,.016,.024),.5); dst=mat('dust',(.8,.75,.65),.9,e=.4)
    for i in range(60): ball((random.uniform(-1,1),random.uniform(-1.4,.9),random.uniform(.2,2)),random.uniform(.0006,.0014),dst)
    if N=='hook': manfig((-.40,-.95,0),.35); spot((-1.60,-3.25,.80),(.15,1.2,1.25),620,60,(1,.88,.74),.55,.05); spot((2.0,.2,2.7),(0,0,.6),45,60,(.5,.66,1),1,.3); spot((1.35,-2.6,1.25),(.11,-.26,.82),95,8,(1,.95,.88),.7,.02); shoot('01_hook2',(-.02,-3.30,1.16),(.12,.3,1.18),34,3.2,3.2)
    else: babyfig((-.10,.02,.80),-.75,1.06); spot((-.78,-1.55,.42),(.10,.7,1.05),230,72,(1,.86,.70),.6,.016); spot((1.8,-.4,2.6),(0,0,.6),26,60,(.5,.66,1),1,.3); shoot('19_babyshadow',(.12,-2.55,1.02),(.10,.3,1.10),36,2.4,3.2)
if N=='doll':
    world((.012,.016,.024),.35); 
    M,L,b=base('porc',(.60,.51,.44),.16,Coat_Weight=.6,Coat_Roughness=.12); P=N_(M,'ShaderNodeNewGeometry').outputs['Position']; w=N_(M,'ShaderNodeTexNoise',Scale=16,Detail=5); L.new(P,w.inputs['Vector']); mm=N_(M,'ShaderNodeMix',data_type='VECTOR'); mm.inputs[0].default_value=.035; L.new(P,mm.inputs[4]); L.new(w.outputs['Color'],mm.inputs[5]); v=N_(M,'ShaderNodeTexVoronoi',Scale=17); v.feature='DISTANCE_TO_EDGE'; L.new(mm.outputs[1],v.inputs['Vector']); v2=N_(M,'ShaderNodeTexVoronoi',Scale=120); v2.feature='DISTANCE_TO_EDGE'; L.new(mm.outputs[1],v2.inputs['Vector'])
    rg=N_(M,'ShaderNodeTexNoise',Scale=9,Detail=2); L.new(P,rg.inputs['Vector']); on=ramp(M,.47,.56,(0,0,0),(1,1,1)); L.new(rg.outputs['Fac'],on.inputs[0]); cr=ramp(M,.006,.016,(1,1,1),(0,0,0)); L.new(v.outputs['Distance'],cr.inputs[0]); fc=mix(M,1.0,cr.outputs[0],on.outputs[0],'MULTIPLY'); cz=ramp(M,.02,.05,(.30,.30,.30),(0,0,0)); L.new(v2.outputs['Distance'],cz.inputs[0]); gr=N_(M,'ShaderNodeTexNoise',Scale=30,Detail=9); L.new(P,gr.inputs['Vector']); gk=ramp(M,.50,.72,(0,0,0),(.75,.75,.75)); L.new(gr.outputs['Fac'],gk.inputs[0]); c=mix(M,gk.outputs[0],(.60,.51,.44),(.26,.19,.13)); c=mix(M,cz.outputs[0],c,(.12,.08,.05)); c=mix(M,fc,c,(.010,.007,.006)); L.new(c,b.inputs['Base Color']); u=N_(M,'ShaderNodeBump',Strength=.8,Distance=.0016,invert=True); L.new(fc,u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal'])
    Hd=[ball((0,.004,.012),1,M,(.064,.066,.068)),ball((0,-.020,-.030),1,M,(.049,.043,.040)),ball((0,-.045,-.052),1,M,(.017,.013,.012)),tube([(0,-.050,.004),(0,-.0600,-.012),(0,-.0560,-.018)],(.0045,.0066,.0052),M),ball((.0050,-.0560,-.0165),.0042,M),ball((-.0050,-.0560,-.0165),.0042,M)]
    for s in(-1,1): Hd+=[ball((s*.027,-.040,-.028),1,M,(.022,.0165,.020)),ball((s*.063,.004,-.008),1,M,(.007,.012,.016))]
    Hd+=[ball((-.0068,-.0605,-.0325),1,M,(.0068,.0045,.0032)),ball((.0068,-.0605,-.0325),1,M,(.0068,.0045,.0032)),ball((0,-.0590,-.0385),1,M,(.0090,.0050,.0038)),tube([(0,.004,-.05),(0,.006,-.105)],(.026,.030),M)]
    h=fuse(Hd,M,.0014,12,'doll'); sk=mat('socket',(.004,.003,.003),.8)
    for s in(-1,1):
        cu=ball((s*.0245,-.0600,.0040),1,sk,(.0128,.0150,.0098)); bo=h.modifiers.new('b%d'%s,'BOOLEAN'); bo.object=cu; bo.operation='DIFFERENCE'; bo.solver='EXACT'; cu.hide_render=True; cu.hide_viewport=True; ball((s*.0245,-.040,.0040),.0125,sk)
        if s>0:
            ey=mat('eyew',(.52,.48,.42),.04); ball((s*.0245,-.0470,.0040),.0104,ey); D=Vector((-.10,-1,.02)).normalized(); c0=Vector((s*.0245,-.0470,.0040)); ball(c0+D*.0062,1,mat('iris',(.045,.075,.095),.05),(.0060,.0045,.0060)); ball(c0+D*.0078,1,mat('pup',(.002,.002,.002),.03),(.0030,.0032,.0030))
            lm=mat('lash',(.02,.012,.01),.8); [tube([(s*.0245+q*.0115,-.0560-.002*(1-abs(q)),.0110-.004*q*q),(s*.0245+q*.0145,-.0625,.0148-.004*q*q)],(.00035,.0001),lm,6,3) for q in np.linspace(-1,1,17)]
    lp=mat('lip',(.16,.045,.040),.3)
    ln=linen('lace',(.42,.39,.33)); 
    for r in range(3):
        bm=bmesh.new(); p=None
        for k in range(7):
            t=k/6; R=[]
            for i in range(221): a=i/220*6.2832; f=.010*t*math.sin(a*26+r)+.004*t*math.sin(a*9); q=.034+.050*t+.012*r*t; R.append(bm.verts.new((q*math.cos(a)+f*math.cos(a),.004+(q*.8+f)*math.sin(a),-.082-.010*r-.020*t-.05*t*t+.5*f)))
            if p: [bm.faces.new((p[i],p[i+1],R[i+1],R[i])) for i in range(220)]
            p=R
        M_(bm,ln,'lace',.0008)
    bd=ball((0,.012,-.215),1,ln,(.078,.058,.115)); d=bd.modifiers.new('d','DISPLACE'); t=bpy.data.textures.new('bt','CLOUDS'); t.noise_scale=.03; d.texture=t; d.strength=.014
    # thinning, matted curls
    NS,NP=5200,26; pos=[]; 
    while len(pos)<NS:
        q=rng.normal(size=3); q/=np.linalg.norm(q)
        if q[2]<-.05 or(q[1]<-.05 and q[2]<.50+.42*max(0,1-abs(q[0])*1.6)) or nz.noise(Vector(q*2.4))>.22: continue
        p=np.array((0,.004,.012))+q*np.array((.0645,.0665,.0685)); k=np.round(q*7)/7; ph=(k@np.array((5.,9.,3.)))*3; sg=1 if q[0]>=0 else -1; ln_=.105+.03*rng.random(); Q=[]
        for i in range(NP):
            t=i/(NP-1); r_=.0072*min(1,t*3); a=ph+t*17; g_=p+np.array((sg*.052*min(1,t*2.4)*(1-abs(q[0]))+q[0]*.014*min(1,t*2),.026*min(1,t*2.2)*(1 if q[1]<0 else .1),-ln_*t**1.35+.012*q[2]*math.sin(min(1,t*2)*3.1)))+r_*np.array((math.cos(a),math.sin(a),.15*math.sin(a*2)))+rng.normal(size=3)*.0007; c_=(g_-np.array((0,.004,.012)))/np.array((.067,.069,.071)); l=np.linalg.norm(c_); g_=np.array((0,.004,.012))+(g_-np.array((0,.004,.012)))/l if l<1 else g_; Q.append(g_)
        pos.append(Q)
    hc=bpy.data.hair_curves.new('dh'); hc.add_curves([NP]*NS); hc.attributes['position'].data.foreach_set('vector',np.array(pos,dtype=np.float32).ravel()); ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.full(NS*NP,.00009,dtype=np.float32)); ho=bpy.data.objects.new('dh',hc); S.collection.objects.link(ho); hm=mat('dhair',(.045,.026,.015),.42); hc.materials.append(hm)
    rt=box((.052,-.058,-.190),(.050,.0016,.076),leather('tagred',(.40,.0008,.006),(.40,.16,.12),.75,1.2),.0005,(.16,.10,-.12)); [box((.052,-.0600-.0011*i*-1.0*.0,-.175-i*.009),(.034,.0004,.0014),ink,0,(.16,.10,-.12)) for i in range(4)]; tube([(.052,-.058,-.152),(.035,-.050,-.120),(.015,-.040,-.098)],(.0008,)*3,mat('strn',(.45,.38,.28),.95),8,8)
    bw=plaster('back',(.085,.078,.068)); box((0,.42,0),(3,.03,3),bw,0); box((0,.12,-.345),(1.2,.7,.04),leather('shelf',(.045,.030,.020),(.12,.09,.06),.5,.5),.004)
    spot((-.42,-.44,.34),(0,-.03,-.01),7.5,34,(1,.90,.78),.6,.012); spot((.40,.26,.26),(0,0,.0),6.5,44,(.50,.66,1),.6,.03); shoot('20_doll',(.030,-.405,-.028),(.004,0,-.042),56,.345,3.4)
if N=='sheet':
    world((.012,.016,.024),.3); hm=mat('hid2',(0,0,0),1); T_=Matrix.Translation((0,0,0)); H=[ball((0,0,-.010),1,hm,(.021,.011,.022))]
    for i,(x,l,a) in enumerate(((-.0165,.030,-.20),(-.0058,.034,-.05),(.0052,.0325,.09),(.0155,.0265,.26))): H.append(tube([(x,0,.004),(x+math.sin(a)*l*.6,-.002,.008+l*.6),(x+math.sin(a)*l,-.0035,.008+l)],(.0066,.0062,.0052),hm,14,5))
    H+=[tube([(.018,0,-.020),(.034,-.002,-.008),(.042,-.0035,.006)],(.0078,.0070,.0056),hm,14,5),tube([(0,.004,-.024),(.002,.022,-.052),(.004,.055,-.085)],(.0135,.0145,.017),hm,16,6)]
    h=fuse(H,hm,.0016,4,'tiny'); sc=1.18; h.matrix_world=Matrix.Translation((0,.075,.02))@Matrix.Rotation(-.10,4,'X')@Matrix.Rotation(.16,4,'Y')@Matrix.Scale(sc,4)@h.matrix_world; h.keyframe_insert('location',frame=1); h.location.y=-.022; h.keyframe_insert('location',frame=20); collide(h,.0012)
    h.collision.cloth_friction=20
    bm=bmesh.new(); n=230; G=None; pin=[]
    for j in range(n+1):
        r=[]
        for i in range(n+1): x=-.17+.34*i/n; z=-.21+.44*j/n; r.append(bm.verts.new((x,.006*math.sin(x*42+.8*math.sin(z*9))*(.10+.75*(abs(z)/.2)**1.5)+.0022*nz.noise(Vector((x*40,z*18,0))),z))); e=min(i,n-i,j,n-j); pin.append(1. if e<3 else 0)
        if G: [bm.faces.new((G[i],G[i+1],r[i+1],r[i])) for i in range(n)]
        G=r
    sh=M_(bm,linen('sheet',(.56,.53,.47)),'sheet'); cloth(sh,pin,30,shrink=-.01,mass=.12,bend=.08,q=8); c=sh.modifiers['cl'].collision_settings; c.distance_min=.0012; c.collision_quality=5; sh.modifiers['cl'].settings.tension_stiffness=25; sh.modifiers['cl'].settings.bending_stiffness=.6; sh.modifiers['cl'].settings.effector_weights.gravity=.15
    S.frame_start=1; S.frame_end=30
    for f in range(1,31): S.frame_set(f)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(sh.evaluated_get(dg)); q=bpy.data.objects.new('sb',me); S.collection.objects.link(q); bpy.data.objects.remove(sh); me.shade_smooth(); q.modifiers.new('s','SOLIDIFY').thickness=.0006; u=q.modifiers.new('u','SUBSURF'); u.levels=u.render_levels=1; h.hide_render=True
    box((0,.5,0),(3,.02,3),mat('bk',(.01,.01,.012),1),0); spot((-.46,-.13,.22),(0,-.01,.03),9.5,40,(1,.90,.78),.8,.008); spot((.45,-.35,-.05),(0,0,.0),.55,50,(.5,.66,1),1,.1); shoot('21_sheet',(.0,-.50,.02),(0,0,.005),56,.485,4)
