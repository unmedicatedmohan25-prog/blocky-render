from kit import *
import bmesh
def mesh(bm,m,name,parent=None,solid=0,smooth=True):
    me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); o.data.materials.append(m)
    if smooth: [setattr(f,'use_smooth',True) for f in me.polygons]
    if solid: d=o.modifiers.new('s','SOLIDIFY'); d.thickness=solid; d.offset=0
    if parent: o.parent=parent
    return o
def rings(R,m,p,n=96,solid=.008,a0=0,a1=6.28319,seed=0,name='loft'):
    "R: (z,rx,ry,fold[,dx,dy]) rows from top to bottom"
    bm=bmesh.new(); prev=None; full=a1-a0>6.28
    for r in R:
        z,rx,ry,f=r[:4]; dx,dy=(r[4:6] if len(r)>5 else (0,0)); ring=[]
        for i in range(n if full else n+1):
            a=a0+(a1-a0)*i/n; k=f*(math.sin(7*a+seed)+.6*math.sin(13*a+1.7+seed)+.4*math.sin(19*a+z*3)); ring.append(bm.verts.new((dx+(rx+k)*math.cos(a),dy+(ry+k)*math.sin(a),z)))
        if prev:
            for i in range(n): j=(i+1)%len(ring); bm.faces.new((prev[i],prev[j],ring[j],ring[i]))
        prev=ring
    return mesh(bm,m,name,p,solid)
def tube(P,Rr,m,p,n=20,sub=8,crease=0):
    P=[Vector(q) for q in P]; pts=[];rad=[]
    for i in range(len(P)-1):
        a=P[max(i-1,0)];b=P[i];c=P[i+1];d=P[min(i+2,len(P)-1)]
        for k in range(sub): t=k/sub; pts.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)); rad.append(Rr[i]*(1-t)+Rr[i+1]*t)
    pts.append(P[-1]);rad.append(Rr[-1]); bm=bmesh.new(); prev=None; up=Vector((0,1,.01))
    for i,q in enumerate(pts):
        T=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); u=T.cross(up).normalized(); v=T.cross(u); r=rad[i]+crease*math.sin(i*1.9)
        ring=[bm.verts.new(q+(u*math.cos(a)+v*math.sin(a))*r) for a in[j/n*6.28319 for j in range(n)]]
        if prev: [bm.faces.new((prev[j],prev[(j+1)%n],ring[(j+1)%n],ring[j])) for j in range(n)]
        else: bm.faces.new(ring)
        prev=ring
    bm.faces.new(prev); return mesh(bm,m,'tube',p)
def par(o,p): o.parent=p; return o
def host(loc=(0,0,0),rz=0,scale=1,pose='stand',file=True,legs=True):
    "faceless fugitive: hood, upturned collar, belted trenchcoat, gloves, red file. Faces -y"
    p=bpy.data.objects.new('host',None); S.collection.objects.link(p)
    ct=mat('trench',(.030,.031,.036),.72,noise=9); hd=mat('hood',(.016,.017,.020),.9); gv=mat('glove',(.012,.012,.013),.4); vo=mat('void',(0,0,0),1); vo.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0
    w=.10 if pose=='run' else .0; hem=.05 if pose=='run' else 0
    rings([(1.535,.06,.06,0),(1.515,.13,.085,0),(1.475,.205,.112,0),(1.40,.232,.130,.001),(1.25,.222,.138,.002),(1.10,.192,.128,.003),(1.06,.186,.125,.003),(1.02,.196,.133,.005),(.88,.222,.160,.008,0,w*.2),(.70,.250,.188,.011,0,w*.6),(.52,.280+hem,.215+hem,.014,0,w*1.2),(.40,.300+hem*1.6,.235+hem*1.6,.016,0,w*1.8)],ct,p)
    rings([(1.505,.155,.098,0),(1.45,.232,.130,0),(1.36,.250,.146,.001),(1.255,.246,.154,.004)],ct,p,name='cape')
    rings([(1.088,.196,.134,.001),(1.075,.200,.138,.001),(1.045,.200,.138,.001),(1.032,.196,.134,.001)],hd,p,solid=.006)
    par(box((.02,-.142,1.06),(.062,.014,.056),iron,.006),p); par(box((.13,-.155,.95),(.036,.010,.22),hd,.004,(0,.12,.25)),p)
    # front flap edge, lapels, buttons
    par(box((.045,-.146,1.24),(.012,.012,.36),hd,.004,(.05,.05,0)),p)
    for s in(-1,1): par(box((s*.062,-.128,1.40),(.070,.014,.17),ct,.006,(.20,s*-.42,s*.30)),p)
    for z in(1.29,1.19,.96,.84):
        for s in(-1,1): par(ball((s*.072,-.150-(.012 if z<1 else 0)-(.02 if z<.9 else 0),z),.0125,iron,(1,.5,1)),p)
    # upturned collar, open at the front (-y = 4.712 rad)
    rings([(1.665,.158,.150,0,0,.004),(1.60,.142,.132,0),(1.50,.112,.100,0)],ct,p,n=60,solid=.012,a0=-1.05,a1=4.19,name='collar')
    # hood shell with face opening
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=48,ring_count=32); h=bpy.context.object; h.scale=(.132,.152,.178); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); h.location=(0,.012,1.70); bm=bmesh.new(); bm.from_mesh(h.data)
    dead=[v for v in bm.verts if v.co.y<-.055 and (v.co.x/.088)**2+((v.co.z+.02)/.135)**2<1]; bmesh.ops.delete(bm,geom=dead,context='VERTS')
    for v in bm.verts:
        if v.co.z>.10 and v.co.y>0: v.co.z+=.02*(v.co.y/.15); v.co.y+=.02
        if v.co.y<-.06: v.co.y-=.022
    bm.to_mesh(h.data); bm.free(); d=h.modifiers.new('s','SOLIDIFY'); d.thickness=.012; fin(h,hd,True); par(h,p); par(ball((0,.02,1.695),1,vo,(.108,.118,.150)),p)
    if legs:
        L={'stand':[((-.09,0,.55),(-.095,-.01,.32),(-.10,.01,.09)),((.09,0,.55),(.10,-.02,.32),(.11,0,.09))],'run':[((-.09,0,.62),(-.10,-.26,.46),(-.10,-.20,.12)),((.09,0,.62),(.10,.12,.34),(.10,.46,.32))],'walk':[((-.09,0,.6),(-.10,-.14,.36),(-.10,-.20,.09)),((.09,0,.6),(.10,.08,.34),(.10,.26,.13))]}[pose]
        for l in L: tube(l,(.09,.07,.055),hd,p); q=l[-1]; par(ball((q[0],q[1]-.05,q[2]-.03),.06,gv,(.85,1.9,.85)),p)
    A={'stand':[((-.205,0,1.44),(-.275,.03,1.18),(-.235,-.05,.95)),((.205,0,1.44),(.30,.03,1.20),(.13,-.185,1.13))],
       'run':[((-.205,0,1.44),(-.30,.20,1.26),(-.27,.02,1.06)),((.205,0,1.44),(.31,.03,1.20),(.13,-.19,1.15))],
       'desk':[((-.205,0,1.44),(-.31,-.10,1.20),(-.20,-.40,1.06)),((.205,0,1.44),(.31,-.10,1.20),(.20,-.40,1.06))]}; A['walk']=A['run']
    for a in A[pose]: tube(a,(.082,.070,.056),ct,p,crease=.0022); v=(Vector(a[2])-Vector(a[1])).normalized(); q=Vector(a[2])+v*.045; tube([Vector(a[2])-v*.035,Vector(a[2])+v*.006],(.063,.060),hd,p); par(ball(q,.041,gv,(1,1.1,1.15)),p)
    if file and pose!='desk':
        f=mat('rf',(.62,.003,.006),.55,e=.16); par(box((.175,-.165,1.17),(.25,.030,.33),f,.004,(.10,.20,.28)),p); par(box((.172,-.168,1.18),(.225,.022,.345),paper,.002,(.10,.20,.28)),p)
    p.location=loc; p.rotation_euler=(.13 if pose=='run' else 0,0,rz); p.scale=(scale,)*3; return p
def hatman(x,y,rz=0,scale=1):
    p=bpy.data.objects.new('gov',None); S.collection.objects.link(p)
    rings([(1.53,.06,.06,0),(1.50,.15,.09,0),(1.44,.215,.12,0),(1.2,.215,.135,.002),(1.0,.21,.14,.004),(.6,.25,.18,.008),(.42,.265,.19,.010)],coat,p)
    for s in(-1,1): tube([(s*.2,0,1.42),(s*.29,.02,1.16),(s*.25,-.08,.93)],(.08,.066,.05),coat,p); tube([(s*.09,0,.5),(s*.1,0,.08)],(.08,.055),black,p); par(ball((s*.1,-.05,.05),.055,black,(.9,1.8,.8)),p)
    par(rod((0,0,1.5),(0,0,1.6),.06,black),p); par(ball((0,0,1.68),.11,black,(.92,.98,1.2)),p); par(rod((0,0,1.745),(0,0,1.76),.20,black),p); par(rod((0,0,1.76),(0,0,1.88),.125,black,.105),p); p.location=(x,y,0); p.rotation_euler=(0,0,rz); p.scale=(scale,)*3
def brick(l,s,c=(.12,.075,.06)):
    M=mat('brick',c,.75); nt=M.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexBrick'); g=nt.nodes.new('ShaderNodeTexCoord'); m=nt.nodes.new('ShaderNodeSeparateXYZ'); k=nt.nodes.new('ShaderNodeCombineXYZ'); ad=nt.nodes.new('ShaderNodeMath')
    nt.links.new(g.outputs['Object'],m.inputs[0]); nt.links.new(m.outputs[0],ad.inputs[0]); nt.links.new(m.outputs[1],ad.inputs[1]); nt.links.new(ad.outputs[0],k.inputs[0]); nt.links.new(m.outputs[2],k.inputs[1]); nt.links.new(k.outputs[0],t.inputs['Vector'])
    t.inputs['Scale'].default_value=4; t.inputs['Color1'].default_value=(*c,1); t.inputs['Color2'].default_value=(*[x*.6 for x in c],1); t.inputs['Mortar'].default_value=(.03,.03,.03,1); u=nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.6; u.inputs['Distance'].default_value=.02
    nt.links.new(t.outputs['Color'],b.inputs['Base Color']); nt.links.new(t.outputs['Fac'],u.inputs['Height']); u.invert=True; nt.links.new(u.outputs[0],b.inputs['Normal']); return box(l,s,M,0)
def wet():
    M=mat('wet',(.028,.03,.034),.1); nt=M.node_tree; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.3; k=nt.nodes.new('ShaderNodeMapRange'); k.inputs['From Min'].default_value=.4; k.inputs['From Max'].default_value=.62; k.inputs['To Min'].default_value=.04; k.inputs['To Max'].default_value=.5; nt.links.new(n.outputs['Fac'],k.inputs[0]); nt.links.new(k.outputs[0],nt.nodes['Principled BSDF'].inputs['Roughness']); return M
def alley():
    world((.015,.022,.035),.5); box((0,8,-.05),(8,30,.1),wet(),0)
    for s in(-1,1): brick((s*1.95,8,3),(.2,28,7))
    for y,z in((3.2,3.1),(6.5,3.4)): box((-1.72,y,z),(.36,1.5,.05),iron,0); [rod((-1.55,y-.7+i*.2,z),(-1.55,y-.7+i*.2,z+.55),.012,iron) for i in range(8)]
    rod((1.78,1.6,0),(1.78,1.6,7),.055,iron)
def poster(y,s,z=1.5,rx=0):
    # wanted sheet showing an empty hood
    X=s*1.838; r=(0,0,s*-1.5708); box((X,y,z),(.006,.46,.64),paper,0,(rx,0,0)); X-=s*.006
    text('WANTED',(X,y,z+.22),.115,ink,(1.5708,0,s*-1.5708),'arialbd.ttf'); ball((X,y,z),.13,black,(.02,.85,1.1)); ball((X,y,z-.17),.17,black,(.02,1.1,.45)); box((X,y,z-.265),(.003,.34,.03),red,0)
