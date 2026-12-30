# the new fugitive placed in the baby bones sets
import sys,os; H_=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H_)
N=os.environ['SC']; os.environ['GUST']={'archive':'.30','rise':'.34'}.get(N,'.0'); s=open(os.path.join(H_,'hero2.py')).read(); s=s[:s.index("# ---------- street")]; exec(compile(s,'hero2.py','exec'),globals())
def cardm():
    M,L,b=base('cardb',(.24,.17,.105),.9); O=N_(M,'ShaderNodeNewGeometry').outputs['Position']; n=N_(M,'ShaderNodeTexNoise',Scale=3.5,Detail=11,Roughness=.7); L.new(O,n.inputs['Vector']); f=N_(M,'ShaderNodeTexNoise',Scale=55,Detail=5); L.new(O,f.inputs['Vector']); k=ramp(M,.42,.66,(0,0,0),(1,1,1)); L.new(n.outputs['Fac'],k.inputs[0]); c=mix(M,k.outputs[0],(.24,.17,.105),(.085,.058,.036)); e=ramp(M,.66,.70,(0,0,0),(.7,.7,.7)); L.new(f.outputs['Fac'],e.inputs[0]); c=mix(M,e.outputs[0],c,(.36,.29,.20)); L.new(c,b.inputs['Base Color']); u=N_(M,'ShaderNodeBump',Strength=.5,Distance=.004); L.new(f.outputs['Fac'],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
def floorm():
    M,L,b=base('conc',(.07,.068,.064),.4); O=N_(M,'ShaderNodeNewGeometry').outputs['Position']; n=N_(M,'ShaderNodeTexNoise',Scale=1.5,Detail=12,Roughness=.68); L.new(O,n.inputs['Vector']); v=N_(M,'ShaderNodeTexVoronoi',Scale=1.1); v.feature='DISTANCE_TO_EDGE'; w=mix(M,.12,O,n.outputs['Color']); L.new(w,v.inputs['Vector']); c=mix(M,n.outputs['Fac'],(.035,.034,.033),(.105,.10,.092)); k=ramp(M,.004,.012,(1,1,1),(0,0,0)); L.new(v.outputs['Distance'],k.inputs[0]); L.new(mix(M,k.outputs[0],c,(.008,.008,.008)),b.inputs['Base Color']); r=ramp(M,.38,.62,(.16,.16,.16),(.60,.60,.60)); L.new(n.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness']); u=N_(M,'ShaderNodeBump',Strength=.3,Distance=.004); L.new(n.outputs['Fac'],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return M
def fogbox(d,l,z):
    fg=bpy.data.materials.new('fog'); fg.use_nodes=True; q=fg.node_tree; q.nodes.clear(); o_=q.nodes.new('ShaderNodeOutputMaterial'); v_=q.nodes.new('ShaderNodeVolumeScatter'); v_.inputs['Density'].default_value=d; v_.inputs['Anisotropy'].default_value=.5; q.links.new(v_.outputs[0],o_.inputs['Volume']); box(l,z,fg,0); S.cycles.volume_bounces=0
if N in('archive','rise'):
    world((.012,.016,.024),.25); box((0,10,-.03),(6,34,.06),floorm(),0); cb=cardm(); st=leather('rack',(.055,.062,.062),(.15,.070,.035),.45,.4); tr=leather('tagred',(.46,.004,.009),(.45,.28,.22),.75,1.2); HI=9 if N=='archive' else 20
    B0=[box((0,0,-60-i),(.42,.30,.33),cb,.012) for i in range(3)]; ld=box((0,0,-60),(.445,.325,.055),cb,.008); tg=box((0,0,-60),(.003,.105,.145),tr,.0005); lb=box((0,0,-60),(.0036,.080,.0045),ink,0); W0=1.62
    def cp(o,l,r=0,t=0): q=o.copy(); q.location=l; q.rotation_euler=(t,0,r); S.collection.objects.link(q)
    for s_ in(-1,1):
        for r in range(HI):
            z=.12+r*.52; box((s_*W0,10,z-.02),(.54,29,.028),st,0); box((s_*(W0-.265),10,z-.018),(.012,29,.05),st,0)
            for i in range(76):
                y=-3.6+i*.37
                if random.random()<.035: continue
                j=random.uniform(-.045,.035); a=random.uniform(-.07,.07); x=s_*(W0+j-.01); cp(random.choice(B0),(x,y,z+.165),a); cp(ld,(x,y,z+.345+random.uniform(-.004,.006)),a+random.uniform(-.03,.03)); t=random.uniform(-.16,.16); fx_=x-s_*.2125; cp(tg,(fx_,y+random.uniform(-.03,.03),z+.17),a,t); [cp(lb,(fx_-s_*.0002,y,z+.205-q*.022),a,t) for q in range(3)]
        for i in range(14): box((s_*(W0-.27),-3.42+i*2.0,HI*.26),(.036,.03,HI*.52),st,.002)
    for i in range(24): cp(random.choice([ld,tg]),(0,0,-90))
    for i in range(14): p=box((random.uniform(-1,1),random.uniform(-2,7),.003+i*.0004),(.21,.29,.0006),bpy.data.materials['pages'],0,(random.uniform(-.01,.01),random.uniform(-.02,.02),random.uniform(0,3)))
    top=HI*.52+.3
    for i in range(7):
        y=1.8+i*3.4; spot((0,y,min(top,4.6) if N=='archive' else top),(0,y,0),(900 if N=='archive' else 5200)*(1 if i else .8),70 if N=='archive' else 42,(1,.87,.70),.7,.12)
        if N=='archive': rod((0,y,4.72),(0,y,4.86),.22,st,.05); ball((0,y,4.70),.06,mat('bl%d'%i,(1,.86,.66),.5,e=26))
    spot((.3,6.5,3.4),(0,0,1.2),900,32,(1,.86,.70),.6,.08); spot((1.5,-1.9,2.6),(.2,0,.95),30,34,(.6,.74,1),1,.3); spot((1.1,-1.6,1.1),(.33,0,.92),48,17,(1,.97,.93),1,.15); spot((-.2,-3.6,2.7),(1.4,2.5,1.4),160,70,(1,.93,.84),1,.3); spot((.2,-3.6,2.7),(-1.4,2.5,1.4),160,70,(1,.93,.84),1,.3); fogbox(.022,(0,9,5),(2.6 if 0 else 3.8,27,11))
    if N=='archive': shoot('10_archive',(.30,-3.75,.72),(.02,0,1.0),42,3.75,2.8,5)
    else: box((-.62,-2.35,.98),(.445,.325,.055),cb,.008,(0,0,.3)); box((-.62,-2.35,.79),(.42,.30,.33),cb,.012,(0,0,.3)); shoot('14_rise2',(.05,-4.3,.62),(0,2.0,2.75),22,4.3,3.2,5)
if N=='wall':
    # seen from behind, facing his wall of evidence
    M,L,b=base('cork',(.17,.10,.055),.95); O=N_(M,'ShaderNodeNewGeometry').outputs['Position']; n=N_(M,'ShaderNodeTexNoise',Scale=130,Detail=6); L.new(O,n.inputs['Vector']); n2=N_(M,'ShaderNodeTexNoise',Scale=1.8,Detail=9); L.new(O,n2.inputs['Vector']); L.new(mix(M,n2.outputs['Fac'],mix(M,n.outputs['Fac'],(.055,.032,.018),(.27,.17,.10)),(.05,.034,.022),'MULTIPLY') if 0 else mix(M,n.outputs['Fac'],(.055,.032,.018),(.25,.155,.09)),b.inputs['Base Color'])
    world((.012,.016,.024),.3); Y=-1.35; box((0,Y-.03,1.6),(4.2,.05,2.6),M,0); box((0,0,-.03),(7,8,.06),leather('plank',(.050,.032,.021),(.12,.085,.055),.42,.12),0); [box((x*.18-2.6,0,.001),(.006,8,.002),ink,0) for x in range(30)]
    ag=leather('agedp',(.50,.42,.29),(.6,.52,.40),.92,.5); rd=mat('yarn',(.42,.002,.006),.9); pn=[]; random.seed(12)
    for r in range(5):
        for c in range(8):
            x=-1.75+c*.5+random.uniform(-.09,.09); z=.72+r*.47+random.uniform(-.07,.07); a=random.uniform(-.17,.17); w,h=random.choice(((.21,.28),(.21,.28),(.16,.12),(.28,.20),(.12,.16))); q0=box((x,Y+.004+random.uniform(0,.003),z),(w,.0014,h),ag,0,(random.uniform(-.02,.05),a,0)); f_=h<.18
            if f_: box((x,Y+.0075,z),(w*.86,.0004,h*.78),mat('ph',(.05,.047,.043),.5) if 'ph' not in bpy.data.materials else bpy.data.materials['ph'],0,(0,a,0)); 
            else: [box((x+random.uniform(-.004,.004),Y+.0088,z+h*.36-k*.021),(w*random.uniform(.55,.82),.0004,.0042),ink,0,(0,a,0)) for k in range(int(h*.75/.021))]
            t_=Vector((x,Y+.020,z+h*.40)); ball(t_,.0085,tr if 0 else red); pn.append(t_)
    for k in range(34): a_,b_2=random.sample(range(len(pn)),2); (pn[a_]-pn[b_2]).length<1.5 and tube([pn[a_],(pn[a_]+pn[b_2])/2+Vector((0,.012,-.022)),pn[b_2]],(.0019,)*3,rd,6,8)
    spot((-1.5,.2,2.75),(0,Y,1.55),420,84,(1,.88,.72),.9,.05); spot((1.9,1.0,2.5),(0,0,1.3),110,40,(.70,.80,1),.8,.12); spot((-1.3,1.4,2.2),(0,0,1.2),50,40,(1,.8,.6),1,.2); fogbox(.035,(0,.6,1.6),(6,4.6,3.4)); shoot('13_wall',(.42,2.55,1.42),(-.05,0,1.30),36,2.55,3.2,5)
