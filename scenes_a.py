import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
N=os.environ['SC']
if N=='cloud':
    from host import rings,tube
    world((.010,.016,.028),1); box((0,60,-.5),(400,200,1),mat('soil',(.012,.014,.012),1),0)
    CX=-5; CY=50
    smoke=mat('smoke',(.26,.21,.19),1,noise=1); nt=smoke.node_tree; b=nt.nodes['Principled BSDF']; gc=nt.nodes.new('ShaderNodeNewGeometry')
    nz=nt.nodes['Noise Texture']; nz.inputs['Scale'].default_value=.55; nz.inputs['Detail'].default_value=10; nt.links.new(gc.outputs['Position'],nz.inputs['Vector'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=1.1; nt.links.new(nz.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    t=bpy.data.textures.new('c','CLOUDS'); t.noise_scale=2.0; t.noise_depth=5
    def puff(l,r,sub=5):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=(l[0]+CX,l[1]+CY,l[2])); o=bpy.context.object; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=r*.6; d.texture_coords='GLOBAL'; fin(o,smoke,True)
    for k in range(26): puff((random.uniform(-.6,.6),random.uniform(-.6,.6),.6+k*.78),(2.75-.8*math.sin(k/25*3.14))*random.uniform(.62,1.05))
    for k in range(18): a=k/18*6.283; puff((math.cos(a)*7.4,math.sin(a)*5,22.6+random.uniform(-.8,.8)),random.uniform(3.0,4.1))
    for k in range(10): a=k/10*6.283; puff((math.cos(a)*4.6,math.sin(a)*3.4,26.6+random.uniform(-.5,.6)),3.7)
    puff((0,0,29.4),4.5); puff((1.6,-1,28.4),3.4)
    for k in range(20): a=k/20*6.283; puff((math.cos(a)*10.5,math.sin(a)*5,.5),random.uniform(1.5,2.5),4)
    # ragged scraps breaking off the cap and a collar round the stem
    for k in range(26): a=random.uniform(0,6.283); puff((math.cos(a)*random.uniform(9.5,12.5),math.sin(a)*5,21.5+random.uniform(-2.2,4)),random.uniform(.5,1.3),4)
    for k in range(12): a=k/12*6.283; puff((math.cos(a)*2.9,math.sin(a)*2.4,14.5+random.uniform(-.4,.4)),random.uniform(.8,1.2),4)
    R=(1,.022,.010)
    point((CX-1,CY-9,13),9000,R,2.5); point((CX+3,CY-8,3),5200,R,2); point((CX,CY-7,19),3000,(1,.05,.015),2); area((CX+34,CY-34,48),(CX,CY,25),19000,16,(.5,.62,.85))
    import bmesh; bm=bmesh.new()
    for i in range(22000):
        y=random.random()**1.7*30-.5; x=random.uniform(-1,1)*(1.2+y*.45); h=random.uniform(.08,.21); w=.005+.0009*y; q=random.uniform(-.09,.09); a=random.uniform(-.6,.6)
        v=[bm.verts.new(p) for p in((x-w*math.cos(a),y-w*math.sin(a),0),(x+w*math.cos(a),y+w*math.sin(a),0),(x+q,y+q*.4,h))]; bm.faces.new(v)
    me=bpy.data.meshes.new('g'); bm.to_mesh(me); o=bpy.data.objects.new('g',me); S.collection.objects.link(o); fin(o,mat('grass',(.10,.13,.07),.8))
    # fence behind the cow
    fw=mat('fence',(.13,.11,.09),.9,noise=9); wi=mat('wire',(.3,.32,.35),.4,.7); fp=[]
    for i in range(12): x=-6.6+i*1.2; y=10.5+i*.12; q=random.uniform(-.05,.05); rod((x,y,0),(x+q,y,1.22),.055,fw,.048); fp.append((x+q*.8,y-.05))
    for (x,y),(x2,y2) in zip(fp,fp[1:]):
        for z in(.45,.78,1.10): tube([(x,y,z),((x+x2)/2,(y+y2)/2,z-.03),(x2,y2,z)],(.007,.007,.007),wi,None,n=5,sub=4); [rod((x+(x2-x)*u,y+(y2-y)*u,z-.055),(x+(x2-x)*u+.02,y+(y2-y)*u,z+.03),.006,wi) for u in(.3,.7)]
    # farmhouse, one lit window
    hs=mat('house',(.07,.07,.075),.9); hx,hy=-8.6,33; box((hx,hy,1.4),(3.4,3,2.8),hs,0)
    bm=bmesh.new(); V=[bm.verts.new((hx+a,hy+q,z)) for a,q,z in((-1.95,-1.7,2.7),(1.95,-1.7,2.7),(1.95,1.7,2.7),(-1.95,1.7,2.7),(-1.95,0,4.3),(1.95,0,4.3))]; [bm.faces.new([V[i] for i in f]) for f in((0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5),(0,3,2,1))]
    me=bpy.data.meshes.new('roof'); bm.to_mesh(me); o=bpy.data.objects.new('roof',me); S.collection.objects.link(o); fin(o,mat('roof',(.03,.03,.034),.8)); box((hx+1.1,hy+.3,4.2),(.45,.45,1.4),hs,0)
    box((hx+.75,hy-1.52,1.5),(.62,.04,.85),mat('lit',(1,.66,.28),.5,e=5),0); box((hx+.75,hy-1.55,1.5),(.05,.03,.85),hs,0); box((hx+.75,hy-1.55,1.5),(.62,.03,.05),hs,0); box((hx-.75,hy-1.52,1.0),(.8,.04,1.9),mat('door',(.02,.02,.022),.8),0)
    # far trees
    lf=mat('leaf',(.025,.034,.028),1); t2=bpy.data.textures.new('l','CLOUDS'); t2.noise_scale=.5; t2.noise_depth=4
    for i in range(17):
        x=random.uniform(3,19) if i<13 else random.uniform(-15,-11.5); y=random.uniform(34,42); h=random.uniform(2.4,4.6); rod((x,y,0),(x,y,h*.6),.14,lf,.08)
        for k in range(3): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=h*random.uniform(.24,.33),location=(x+random.uniform(-.6,.6),y,h*(.55+.17*k))); o=bpy.context.object; d=o.modifiers.new('d','DISPLACE'); d.texture=t2; d.strength=1.1; d.texture_coords='GLOBAL'; fin(o,lf)
    # cow, side on, head down: overlapping lofts fused by a voxel remesh
    cw=mat('cow',(.5,.5,.5),.7); nt=cw.node_tree; b=nt.nodes['Principled BSDF']; g=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.9; n.inputs['Detail'].default_value=1.5
    k=nt.nodes.new('ShaderNodeValToRGB'); e=k.color_ramp.elements; e[0].position=.51; e[1].position=.535; e[0].color=(.018,.016,.015,1); e[1].color=(.52,.50,.46,1); nt.links.new(g.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],k.inputs[0]); nt.links.new(k.outputs[0],b.inputs['Base Color'])
    P=[]
    bm=bmesh.new(); prev=None; m=28
    for x,z,rz,ry in((-.80,1.02,.08,.06),(-.74,1.02,.22,.14),(-.60,1.02,.33,.21),(-.38,1.02,.39,.27),(0,.98,.41,.32),(.35,.98,.41,.32),(.62,1.05,.35,.29),(.82,1.10,.28,.22),(.93,1.12,.18,.13),(.96,1.12,.05,.04)):
        ring=[bm.verts.new((x,ry*math.cos(a),z+rz*math.sin(a))) for a in[i/m*6.28319 for i in range(m)]]
        if prev: [bm.faces.new((prev[i],prev[(i+1)%m],ring[(i+1)%m],ring[i])) for i in range(m)]
        else: bm.faces.new(ring)
        prev=ring
    bm.faces.new(prev); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('body'); bm.to_mesh(me); o=bpy.data.objects.new('body',me); S.collection.objects.link(o); P.append(o)
    P.append(tube([(-.48,0,1.16),(-.86,0,1.00),(-1.10,0,.76)],(.29,.19,.135),cw,None)); P.append(tube([(-1.05,0,.82),(-1.17,0,.58),(-1.25,0,.36)],(.155,.128,.092),cw,None))
    for s in(-1,1):
        P.append(tube([(-.52,s*.15,.88),(-.50,s*.15,.45),(-.50+s*.07,s*.15,.0)],(.15,.068,.055),cw,None)); P.append(tube([(.70,s*.16,.98),(.60,s*.17,.66),(.80,s*.16,.42),(.72-s*.08,s*.16,.0)],(.24,.15,.068,.055),cw,None))
        P.append(ball((-1.00,s*.24,.84),.115,cw,(.42,1.35,.62),(s*.35,0,0)))
    P.append(ball((.40,0,.62),.16,cw,(1.1,.9,.8)))
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in P]; bpy.context.view_layer.objects.active=P[0]; bpy.ops.object.join(); c=bpy.context.object; c.data.materials.clear(); c.data.materials.append(cw)
    d=c.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=.022; d.use_smooth_shade=True; d=c.modifiers.new('s','SMOOTH'); d.iterations=5; d.factor=.6
    dk=mat('dk',(.02,.018,.016),.8); T=[c,tube([(.94,0,1.27),(1.06,0,1.05),(1.04,0,.62)],(.03,.022,.016),dk,None),ball((1.04,0,.55),.05,dk,(.8,.8,2)),ball((-1.265,0,.325),.108,mat('muzzle',(.13,.085,.08),.45),(1,1.12,.85),(0,-.4,0))]+[ball((-1.165,q*.122,.665),.022,black) for q in(-1,1)]+[ball((-1.35,q*.05,.33),.016,black) for q in(-1,1)]
    for s in(-1,1): T.append(tube([(-1.08,s*.09,.88),(-1.10,s*.23,1.00),(-1.19,s*.21,1.14)],(.036,.026,.007),mat('horn',(.5,.46,.38),.5),None))
    cp=bpy.data.objects.new('cow',None); S.collection.objects.link(cp)
    for q in T: q.parent=cp
    cp.location=(1.10,5.5,0); cp.rotation_euler=(0,0,-.16)
    spot((4.5,11,7),(1.2,5.5,1),3200,30,(.62,.78,1),.8,.2); spot((-1.5,-3,5),(1.2,5,.8),420,34,(.62,.75,1),1,.4)
    ash=mat('ash',(1,.03,.02),.8,e=5)
    for i in range(110):
        y=random.uniform(3,16); ball((random.uniform(-.42,.42)*(y+1),y,random.uniform(.3,.60*y+.8)),random.uniform(.002,.005)*(1+y*.18),ash)
    spot((-7,2,6),(0,9,0),1300,60,(.6,.75,1)); shoot('2_cloud',(0,-1.6,.62),(0,20,4.9),30,6.6,4)
if N=='milk':
    from host import rings,mesh
    import bmesh
    world((.02,.028,.04),.3); box((0,-1.3,-.05),(9,6.5,.1),mat('wood',(.11,.066,.042),.38,noise=3),0); box((0,4,2),(14,.1,8),wall,0)
    mk=mat('milk',(.86,.84,.78),.3); nt=mk.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value=.15; b.inputs['Subsurface Scale'].default_value=.03
    def nd(ty,**kw):
        q=nt.nodes.new(ty)
        for a,v in kw.items(): setattr(q,a,v)
        return q
    def rng(src,a,b_,c=0,d=1):
        q=nd('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP'); [setattr(q.inputs[i+1],'default_value',v) for i,v in enumerate((a,b_,c,d))]; nt.links.new(src,q.inputs[0]); return q.outputs[0]
    def mul(a,b_): q=nd('ShaderNodeMath',operation='MULTIPLY'); nt.links.new(a,q.inputs[0]); nt.links.new(b_,q.inputs[1]); return q.outputs[0]
    g=nd('ShaderNodeNewGeometry'); mp=nd('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(.3,.55,0); mp.inputs['Scale'].default_value=(1,1,1.5); nt.links.new(g.outputs['Position'],mp.inputs['Vector'])
    n=nd('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.5; n.inputs['Detail'].default_value=4; n.inputs['Distortion'].default_value=2.2; nt.links.new(mp.outputs[0],n.inputs['Vector'])
    su=nd('ShaderNodeMath',operation='SUBTRACT'); su.inputs[1].default_value=.5; nt.links.new(n.outputs['Fac'],su.inputs[0]); ab=nd('ShaderNodeMath',operation='ABSOLUTE'); nt.links.new(su.outputs[0],ab.inputs[0])
    sp=nd('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'],sp.inputs[0]); low=rng(sp.outputs[2],.45,.80,1,0)
    v=mul(rng(ab.outputs[0],.008,.045,1,0),low); halo=mul(rng(ab.outputs[0],.02,.15,.30,0),low)
    mx=nd('ShaderNodeMix',data_type='RGBA'); mx.inputs[6].default_value=(.86,.84,.78,1); mx.inputs[7].default_value=(.60,.10,.09,1); nt.links.new(halo,mx.inputs[0])
    m2=nd('ShaderNodeMix',data_type='RGBA'); m2.inputs[7].default_value=(.50,.002,.004,1); nt.links.new(mx.outputs[2],m2.inputs[6]); nt.links.new(v,m2.inputs[0]); nt.links.new(m2.outputs[2],b.inputs['Base Color'])
    b.inputs['Emission Color'].default_value=(1,.008,.008,1); em=nd('ShaderNodeMath',operation='MULTIPLY'); em.inputs[1].default_value=.22; nt.links.new(v,em.inputs[0]); nt.links.new(em.outputs[0],b.inputs['Emission Strength'])
    gl=bpy.data.materials.new('glass'); gl.use_nodes=True; q=gl.node_tree; q.nodes.clear(); o_=q.nodes.new('ShaderNodeOutputMaterial'); m_=q.nodes.new('ShaderNodeMixShader'); f_=q.nodes.new('ShaderNodeFresnel'); f_.inputs[0].default_value=1.4; t_=q.nodes.new('ShaderNodeBsdfTransparent'); s_=q.nodes.new('ShaderNodeBsdfGlossy'); s_.inputs['Roughness'].default_value=.05
    q.links.new(f_.outputs[0],m_.inputs[0]); q.links.new(t_.outputs[0],m_.inputs[1]); q.links.new(s_.outputs[0],m_.inputs[2]); q.links.new(m_.outputs[0],o_.inputs[0])
    rings([(1.10,.001,.001,0),(1.10,.355,.355,0),(1.115,.378,.378,0),(1.08,.377,.377,0),(.06,.318,.318,0),(.03,.30,.30,0),(.03,.001,.001,0)],mk,None,solid=0,name='milk')
    rings([(1.30,.402,.402,0),(1.0,.383,.383,0),(.05,.326,.326,0),(0,.315,.315,0),(0,.001,.001,0)],gl,None,solid=0,name='glass')
    rm=mat('rim',(.55,.6,.65),.15); bpy.ops.mesh.primitive_torus_add(location=(0,0,1.30),major_radius=.402,minor_radius=.007,major_segments=96); fin(bpy.context.object,rm,True)
    # milk bottle: full to the neck, crimped foil cap
    w=mat('bm',(.80,.79,.74),.22); c=(.86,1.35); rings([(z,r,r,0,*c) for z,r in((2.0,.001),(2.0,.135),(1.86,.135),(1.70,.155),(1.52,.235),(1.36,.315),(1.22,.335),(.06,.335),(0,.31))],w,None,solid=0,name='bottle')
    rings([(z,r,r,f,*c) for z,r,f in((2.16,.001,0),(2.16,.145,0),(2.15,.156,.001),(2.09,.165,.004),(2.03,.172,.008))],mat('foil',(.62,.64,.67),.28,.9),None,solid=0,name='cap')
    # condensation: beads and a few runs on glass and bottle
    wa=mat('water',(.9,.95,1),.03); wa.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=1; wa.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.33
    d0=ball((0,0,-9),1,wa); 
    def bead(cx,cy,r,a,z,s,run=1): o=d0.copy(); o.location=(cx+r*math.cos(a),cy+r*math.sin(a),z); o.rotation_euler=(0,0,a); o.scale=(s*.5,s,s*run); S.collection.objects.link(o)
    for i in range(210): z=random.uniform(.04,1.2); bead(0,0,.326+(z-.05)*.06,-1.5708+random.uniform(-1.5,1.5),z,random.choice((.004,.005,.006,.008,.011)),random.uniform(1,1.4))
    for i in range(7): z=random.uniform(.3,1.0); a=-1.5708+random.uniform(-1.2,1.2); [bead(0,0,.326+(z-u*.02-.05)*.06,a+.01*math.sin(u),z-u*.02,.0075-.0005*u,1.8) for u in range(9)]
    for i in range(130): bead(*c,.336,-1.75+random.uniform(-1.4,1.4),random.uniform(.05,1.2),random.uniform(.004,.010),1.2)
    # wet ring, scratches, crumbs
    bpy.ops.mesh.primitive_torus_add(location=(.05,-.04,.0),major_radius=.36,minor_radius=.006,major_segments=80); fin(bpy.context.object,wa,True)
    sc=mat('scr',(.20,.13,.09),.6); s2=mat('scr2',(.03,.018,.012),.7)
    for i in range(60): box((random.uniform(-1.6,1.6),random.uniform(-2.6,1.4),.0006),(random.uniform(.1,.7),random.uniform(.002,.005),.001),random.choice((sc,s2)),0,(0,0,random.gauss(.25,.35)))
    for y in(-2.35,-1.45,-.55,.35,1.25): box((0,y,.0004),(9,.012,.001),s2,0)
    cr=mat('crumb',(.50,.33,.17),.9)
    for i in range(70): q=random.gauss(0,.22); ball((.62+q,-.55+random.gauss(0,.16),.006),random.uniform(.005,.017),cr,(1,random.uniform(.6,1),random.uniform(.5,.9)),(random.random(),random.random(),random.random()*3))
    # crumpled striped tea towel
    tl=mat('towel',(.42,.43,.42),.95); nt=tl.node_tree; b=nt.nodes['Principled BSDF']; uv=nt.nodes.new('ShaderNodeAttribute'); uv.attribute_name='st'; k=nt.nodes.new('ShaderNodeValToRGB'); k.color_ramp.interpolation='CONSTANT'; e=k.color_ramp.elements; e[0].color=(.42,.43,.42,1); e[1].position=.5; e[1].color=(.07,.11,.18,1); nt.links.new(uv.outputs['Fac'],k.inputs[0]); nt.links.new(k.outputs[0],b.inputs['Base Color'])
    from mathutils import noise as mn
    bm=bmesh.new(); la=bm.verts.layers.float.new('st'); G=[]
    for i in range(121):
        G.append([])
        for j in range(91):
            u,vv=i/120,j/90; x=-1.55+u*1.0+.05*math.sin(vv*5); y=-.55+vv*.95+.04*math.sin(u*7); z=.012+.075*max(0,mn.noise((u*3.2,vv*2.2,1)))+.05*abs(mn.noise((u*6+vv*4,vv*3,4)))*min(1,8*min(u,1-u,vv,1-vv)); q=bm.verts.new((x*.94-y*.25,y+x*.12,z)); q[la]=1.0 if (u*100%25)<3 or 5<(u*100%25)<6.5 else 0.0; G[-1].append(q)
    for i in range(120):
        for j in range(90): bm.faces.new((G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1]))
    mesh(bm,tl,'towel',None,.006)
    # chair beyond the table, moonlit window with sill and curtain
    ch=mat('chair',(.035,.035,.04),.6)
    for x in(-1.75,-1.42,-1.09,-.76): rod((x,2.5,-1),(x,2.5,1.75),.04,ch)
    rod((-1.85,2.5,1.8),(-.66,2.5,1.8),.065,ch)
    pn=mat('pane',(.022,.046,.10),.8,e=.5); fr=mat('frame',(.05,.05,.05),.6)
    box((-1.05,3.93,2.75),(1.5,.02,1.7),pn,0); box((-1.05,3.90,2.75),(.06,.05,1.7),fr,0); box((-1.05,3.90,2.75),(1.5,.05,.06),fr,0)
    for a,q,w in(((-1.8,2.0),(-1.3,2.7),.035),((-1.3,2.7),(-.95,3.5),.02),((-1.3,2.7),(-.6,2.95),.018),((-1.5,2.42),(-1.6,3.3),.018),((-1.12,3.1),(-1.4,3.5),.01),((-.95,2.83),(-.6,3.3),.01)): rod((a[0],3.915,a[1]),(q[0],3.915,q[1]),w,black,w*.5)
    for x in(-1.83,-.27): box((x,3.9,2.75),(.09,.06,1.88),fr,0)
    for z in(1.86,3.64): box((-1.05,3.9,z),(1.65,.06,.09),fr,0)
    area((-.9,-3.4,2.2),(0,0,.6),48,1.3,(.92,.95,1)); spot((-2.6,-2.6,3.0),(0,0,.65),330,30,(.90,.95,1),.9,.35); area((2.6,-1.5,2.6),(.3,.6,.7),38,1.2,(1,.86,.70)); area((0,-2.6,3.6),(0,-1.6,0),42,2.5,(.7,.8,1)); spot((-1.5,-1,3),(0,4,2),85,60,(.6,.7,.9),1)
    shoot('3_milk',(0,-3.9,1.42),(0,0,.86),37,3.9,1.8,6)
if N=='table':
    from host import rings,tube,mesh
    import bmesh
    world((.02,.025,.035),.15); box((0,4,-.05),(14,18,.1),floor,0); box((0,7.6,2.5),(14,.1,6),mat('pw',(.16,.13,.10),.7,noise=2),0)
    tw=mat('tw',(.13,.068,.038),.52,noise=2); tw.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.25; box((0,2.0,.76),(1.36,6.7,.08),tw,.02); box((0,2.2,.36),(.8,5.6,.7),coat,0)
    sk=mat('skin',(.36,.24,.18),.6); sh=mat('shirt',(.62,.60,.55),.8); hr=mat('hair',(.022,.016,.012),.85); so=mat('socket',(.035,.02,.015),.9); ti=mat('tie',(.02,.02,.025),.6); cw=mat('chair',(.05,.028,.018),.4); br=mat('brass',(.5,.36,.16),.3,.8)
    def poly(pts,m,p): bm=bmesh.new(); bm.faces.new([bm.verts.new(q) for q in pts]); return mesh(bm,m,'poly',p,.004,False)
    def man(x,y,rz,c,hat=0,look=0,stand=0,lean=0,sc=1):
        "adult in a suit, local -y is forward, origin on the floor"
        p=bpy.data.objects.new('man',None); S.collection.objects.link(p); st=mat('suit',c,.8); lp=mat('lapel',[v*1.5 for v in c],.7); L=lean
        rings([(1.445,.055,.055,0,0,-L),(1.425,.085,.068,0,0,-L),(1.400,.165,.088,0,0,-L),(1.370,.232,.108,0,0,-L*.95),(1.30,.250,.124,.001,0,-L*.85),(1.16,.222,.134,.002,0,-L*.65),(1.0,.200,.136,.003,0,-L*.4),(.82,.196,.140,.004,0,-L*.15),(.55-stand,.215,.155,.005,0,0)],st,p)
        for s in(-1,1):
            A=[(s*.212,-L*.9,1.312),(s*.300,-.09-L*.6,1.04),(s*.075,-.44,.885)] if not stand else [(s*.212,-L*.9,1.312),(s*.300,-.05-L*.6,1.04),(s*.235,-.30,.86-stand)]
            tube(A,(.088,.070,.050),st,p,crease=.002); v=(Vector(A[2])-Vector(A[1])).normalized(); q=Vector(A[2]); tube([q-v*.02,q+v*.022],(.043,.042),sh,p); o=ball(q+v*.065,.045,sk,(.95,1.35,.62)); o.parent=p
            poly([(s*.012,-.150-L*.55,1.09),(s*.052,-.128-L*.9,1.405),(s*.115,-.120-L*.9,1.36),(s*.098,-.140-L*.8,1.25)],lp,p)
        poly([(-.055,-.112-L*.9,1.415),(.055,-.112-L*.9,1.415),(0,-.146-L*.6,1.09)],sh,p); poly([(-.016,-.122-L*.9,1.405),(.016,-.122-L*.9,1.405),(.024,-.150-L*.65,1.15),(0,-.154-L*.6,1.09),(-.024,-.150-L*.65,1.15)],ti,p)
        h=bpy.data.objects.new('head',None); S.collection.objects.link(h); h.parent=p; h.location=(0,-L-.005,1.405); h.rotation_euler=(.10,0,look)
        tube([(0,.01,-.05),(0,-.005,.10)],(.060,.056),sk,h); rings([(.03,.070,.066,0),(-.01,.078,.074,0)],sh,h,solid=.006)
        P=[ball((0,.012,.205),1,sk,(.079,.098,.100)),ball((0,-.030,.125),1,sk,(.060,.066,.072)),ball((0,-.062,.078),1,sk,(.034,.026,.024)),ball((0,-.092,.160),1,sk,(.013,.020,.028)),ball((0,-.078,.205),1,sk,(.055,.016,.012))]+[ball((s*.080,.012,.165),1,sk,(.011,.020,.031)) for s in(-1,1)]
        bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in P]; bpy.context.view_layer.objects.active=P[0]; bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); o.parent=h
        d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=.006; d.use_smooth_shade=True; d=o.modifiers.new('s','SMOOTH'); d.iterations=4; d.factor=.6
        for q in[ball((0,.030,.212),1,hr,(.088,.102,.108)),ball((0,-.101,.108),1,so,(.022,.006,.003))]+[ball((s*.030,-.083,.183),1,so,(.017,.010,.009)) for s in(-1,1)]+[ball((s*.031,-.090,.203),1,hr,(.019,.007,.004)) for s in(-1,1)]: q.parent=h
        if hat: # fedora: pinched crown, band, dipped brim
            hm=mat('felt',[v*.8 for v in c],.85)
            rings([(.352,.001,.001,0),(.350,.040,.062,0),(.362,.068,.092,0),(.350,.078,.103,0),(.262,.091,.116,0),(.246,.093,.118,0)],hm,h); rings([(.276,.0935,.1185,0),(.248,.0960,.1210,0)],ti,h,solid=.004); rings([(.250,.092,.117,0,0,0),(.243,.125,.150,0,0,0),(.247,.158,.186,0,0,-.006)],hm,h,solid=.007)
        p.location=(x,y,stand); p.rotation_euler=(0,0,rz); p.scale=(sc,)*3
    def sheet(x,y,a,w=.21,h=.29,z=.803):
        box((x,y,z),(w,h,.002),paper,0,(0,0,a)); c_,s_=math.cos(a),math.sin(a)
        for i in range(11):
            l=w*(.42 if i==0 else random.uniform(.55,.8)); u=-w*.40+l/2 if i else 0; v=h*(.40-.075*i); box((x+u*c_-v*s_,y+u*s_+v*c_,z+.0013),(l,.0065 if i==0 else .0038,.0006),ink,0,(0,0,a))
    gm=mat('tumbler',(.95,.97,1),.02); q=gm.node_tree.nodes['Principled BSDF']; q.inputs['Transmission Weight'].default_value=1; q.inputs['IOR'].default_value=1.35
    def tumbler(x,y): rings([(.90,.036,.036,0,x,y),(.803,.029,.029,0,x,y)],gm,None,solid=.003); rod((x,y,.803),(x,y,.865),.028,gm,.032)
    def pen(x,y,a): c_,s_=math.cos(a)*.07,math.sin(a)*.07; rod((x-c_,y-s_,.809),(x+c_,y+s_,.809),.0055,black); rod((x+c_,y+s_,.809),(x+c_*1.22,y+s_*1.22,.806),.005,br,.001)
    G=[(.050,.052,.060),(.066,.056,.046),(.038,.042,.054)]
    for i,y in enumerate((2.05,3.15,4.25)):
        for s in(-1,1):
            man(s*.93,y,-s*1.5708,G[(i+(s>0))%3],hat=(i+(s>0))%2,look=s*(.42 if i<2 else .55)*(1 if i%2 else .8),lean=.05+.05*((i+(s>0))%2),sc=1.0+.02*((i*2+(s>0))%3))
            for yy in(-.21,.21): box((s*1.17,y+yy,.86),(.05,.05,.70),cw,.012)
            for z in(.80,.98,1.16): box((s*1.17,y,z),(.03,.42,.085),cw,.01)
            sheet(s*.33,y-.20,random.uniform(-.25,.25)); 
            if i!=1: sheet(s*.30,y-.13,random.uniform(-.5,.5),z=.8065)
            pen(s*.17,y-.24,1.3+random.uniform(-.5,.5)); tumbler(s*.52,y+.33)
    man(0,5.72,0,(.045,.047,.055),hat=1,stand=.24,lean=.12,sc=1.06)
    box((0,2.55,.812),(.34,.46,.022),mat('folder',(.36,.0015,.003),.7),.003,(0,0,.20)); box((0,2.55,.8245),(.19,.07,.002),paper,0,(0,0,.20)); box((0,2.555,.8260),(.13,.008,.001),ink,0,(0,0,.20)); box((.003,2.537,.8260),(.09,.006,.001),ink,0,(0,0,.20))
    # ashtrays with cigarettes and butts
    ar=mat('tray',(.20,.21,.22),.25,.3); aw=mat('ashes',(.22,.21,.20),1)
    for x,y in((.02,3.35),(-.12,1.62)):
        rings([(.833,.082,.082,.002,x,y),(.829,.066,.066,0,x,y),(.808,.055,.055,0,x,y),(.808,.001,.001,0,x,y)],ar,None,solid=.005); ball((x,y,.808),.045,aw,(1,1,.12))
        for a in(.6,2.4,4.4): rod((x+.02*math.cos(a),y+.02*math.sin(a),.814),(x+.085*math.cos(a),y+.085*math.sin(a),.838),.0052,sh)
    # wall map and clock
    mp=mat('map',(.30,.27,.20),.9); nt=mp.node_tree; b=nt.nodes['Principled BSDF']; g=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.1; n.inputs['Detail'].default_value=7; k=nt.nodes.new('ShaderNodeValToRGB'); e=k.color_ramp.elements; e[0].position=.50; e[1].position=.515; e[0].color=(.30,.28,.22,1); e[1].color=(.10,.095,.075,1); nt.links.new(g.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],k.inputs[0]); nt.links.new(k.outputs[0],b.inputs['Base Color'])
    box((-1.42,7.53,2.28),(1.75,.02,1.15),mp,0); [box((-1.42+u*.29,7.517,2.28),(.006,.004,1.15),ink,0) for u in range(-2,3)]; [box((-1.42,7.517,2.28+u*.29),(1.75,.004,.006),ink,0) for u in(-1,0,1)]
    for z in(1.69,2.87): box((-1.42,7.51,z),(1.85,.05,.05),cw,.01)
    for x in(-2.31,-.53): box((x,7.51,2.28),(.05,.05,1.2),cw,.01)
    X,Z=1.35,2.62; rod((X,7.55,Z),(X,7.49,Z),.30,cw); rod((X,7.50,Z),(X,7.48,Z),.265,mat('face',(.45,.43,.37),.7))
    for i in range(12): a=i*.5236; box((X+.225*math.sin(a),7.475,Z+.225*math.cos(a)),(.014,.006,.045),ink,0,(0,a,0))
    for a,l,w in((-.42,.14,.02),(1.05,.20,.013)): box((X+l/2*math.sin(a),7.47,Z+l/2*math.cos(a)),(w,.006,l),ink,0,(0,a,0))
    for x in[-3.3+i*.6 for i in range(12)]: box((x,7.54,.75),(.03,.03,1.5),cw,0)
    box((0,7.53,1.5),(14,.05,.07),cw,0)
    LY=3.25; LZ=2.62; em=mat('bulb',(1,.80,.50),.5,e=14); sd=mat('shade',(.03,.045,.038),.4)
    rod((0,LY,LZ+.25),(0,LY,6),.010,black); rings([(LZ+.27,.03,.03,0,0,LY),(LZ+.25,.07,.07,0,0,LY),(LZ+.16,.13,.13,0,0,LY),(LZ,.40,.40,0,0,LY)],sd,None); ball((0,LY,LZ+.05),.075,em)
    spot((0,LY,LZ-.03),(0,LY,0),820,164,(1,.80,.55),.35,.07); spot((0,7.3,3.9),(0,5,1.2),130,70,(.6,.75,1),1,.3); spot((0,5.6,4.2),(0,7.6,2.3),70,110,(.75,.78,.85),1,.4); area((0,-1.6,3.2),(0,1.8,.8),9,2,(.75,.8,1))
    shoot('4_table',(0,-1.95,2.10),(0,3.6,1.46),30,5.2,3.2)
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
    world((.02,.025,.035),.2); box((0,0,-.05),(9,9,.1),floor,0); box((0,2.06,2.5),(9,.1,5),wall,0); tiles(2,-3,3,1.4); box((0,1.97,1.42),(6,.05,.05),iron)
    dr=mat('door',(.20,.21,.20),.45,noise=4); box((.1,1.95,1.12),(1.16,.10,2.3),iron,.01); box((.1,1.9,1.1),(1.0,.08,2.18),dr,.01); box((.1,1.855,1.55),(.62,.012,.85),mat('pane',(.55,.004,.006),.5,e=.55),0)
    for x in(-.21,.1,.41): box((x,1.845,1.55),(.02,.02,.85),dr,0)
    box((.1,1.845,1.55),(.62,.02,.02),dr,0); box((.1,1.86,.012),(.98,.05,.02),mat('leak',(1,.02,.02),.5,e=5),0); ball((.50,1.80,1.02),.035,iron)
    # small white dress on a hanger, lofted rings
    import bmesh; bm=bmesh.new(); cx,cy=.42,.35; prev=None; n=64
    for z,rx,ry,p in((1.42,.055,.035,0),(1.40,.085,.04,0),(1.36,.095,.045,0),(1.26,.095,.05,.0),(1.22,.10,.055,.003),(1.12,.14,.075,.010),(1.0,.18,.10,.016),(.88,.215,.12,.022)):
        ring=[bm.verts.new((cx+(rx+p*math.cos(11*a))*math.cos(a),cy+(ry+p*math.cos(11*a))*math.sin(a),z)) for a in[i/n*6.2832 for i in range(n)]]
        if prev: [bm.faces.new((prev[i],prev[(i+1)%n],ring[(i+1)%n],ring[i])) for i in range(n)]
        prev=ring
    me=bpy.data.meshes.new('d'); bm.to_mesh(me); o=bpy.data.objects.new('d',me); S.collection.objects.link(o); wh=mat('white',(.80,.79,.75),.9); fin(o,wh); [setattr(f,'use_smooth',True) for f in me.polygons]; o.modifiers.new('s','SOLIDIFY').thickness=.004
    for s in(-1,1): rod((cx+s*.075,cy,1.375),(cx+s*.15,cy,1.27),.036,wh,.045)
    bpy.ops.mesh.primitive_torus_add(location=(cx,cy,1.235),major_radius=.099,minor_radius=.008); q=bpy.context.object; q.scale=(1,.56,1); fin(q,mat('rib',(.5,.5,.47),.6))
    rod((cx-.1,cy,1.40),(cx,cy,1.46),.007,iron); rod((cx+.1,cy,1.40),(cx,cy,1.46),.007,iron); rod((cx,cy,1.46),(cx,cy,1.53),.006,iron)
    # mother from behind, arm raised to hold the hanger
    X,Y=-.42,.0; blob([((X,Y,1.10),(.19,.13,.32)),((X,Y,1.33),(.235,.12,.09)),((X-.24,Y,1.10),(.075,.085,.28)),((X+.30,Y+.10,1.33),(.17,.07,.07),(0,-.25,0)),((X+.58,Y+.25,1.47),(.18,.05,.05),(0,-.30,.4)),((X,Y,.78),(.25,.17,.34)),((X,Y,.45),(.28,.19,.30)),((X,Y,1.47),(.065,.065,.1))],mat('mcoat',(.045,.05,.06),.9),.03)
    ha=mat('hair',(.035,.022,.016),.55); ball((X,Y,1.655),.118,ha,(.95,1,1.2)); ball((X,Y-.10,1.60),.062,ha,(1.15,.8,.9)); ball((X+.80,Y+.34,1.525),.034,mat('sk',(.42,.30,.24),.6),(1.2,.8,1))
    for s in(-.08,.08): rod((X+s,Y,.3),(X+s,Y,.03),.045,mat('leg',(.22,.17,.15),.6),.033); ball((X+s,Y+.03,.03),.05,black,(.8,1.6,.6))
    spot((1.6,-2.3,3.3),(cx,cy,1.15),330,24,(.95,.97,1),.8,.08); spot((-2.6,-2.4,3),(-.2,1.6,1.2),260,60,(.6,.72,.95),1,.3); point((.1,1.55,1.5),14,(1,.02,.02),.25); point((.1,1.6,.08),5,(1,.02,.02),.1)
    shoot('6_dress',(-.05,-3.1,1.28),(-.02,.6,1.08),40,3.4,2.4)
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
