# the fugitive, v2: natural proportions, cloth-simulated wool coat, real hair strands, gaslit wet street
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh, numpy as np
from mathutils import Matrix, noise as nz
rng=np.random.default_rng(3); VIEW=os.environ.get('SC','full')
# ---------- materials ----------
def N_(M,t,**k):
    n=M.node_tree.nodes.new(t)
    for a,v in k.items():
        if a in n.inputs: n.inputs[a].default_value=v
        else: setattr(n,a,v)
    return n
def base(name,c,r,**k):
    M=mat(name,c,r); b=M.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return M,M.node_tree.links,b
def ramp(M,a,b,ca,cb):
    k=N_(M,'ShaderNodeValToRGB'); k.color_ramp.elements[0].position=a; k.color_ramp.elements[1].position=b; k.color_ramp.elements[0].color=(*ca,1); k.color_ramp.elements[1].color=(*cb,1); return k
def mix(M,f,a,b,mode='MIX'):
    L=M.node_tree.links; m=N_(M,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for i,v in((0,f),(6,a),(7,b)):
        if isinstance(v,(int,float)): m.inputs[i].default_value=v
        elif isinstance(v,tuple): m.inputs[i].default_value=(*v,1)
        else: L.new(v,m.inputs[i])
    return m.outputs[2]
def wool(name='wool',c=(.030,.030,.034),mud=True):
    M,L,b=base(name,c,.86,Sheen_Weight=.35,Sheen_Roughness=.45); g=N_(M,'ShaderNodeNewGeometry'); P=g.outputs['Position']
    n1=N_(M,'ShaderNodeTexNoise',Scale=7,Detail=8); L.new(P,n1.inputs['Vector']); n2=N_(M,'ShaderNodeTexNoise',Scale=60,Detail=5); L.new(P,n2.inputs['Vector'])
    col=mix(M,n1.outputs['Fac'],tuple(x*.5 for x in c),tuple(x*1.7 for x in c)); fz=ramp(M,.60,.74,(0,0,0),(1,1,1)); L.new(n2.outputs['Fac'],fz.inputs[0]); col=mix(M,fz.outputs[0],col,tuple(x*2.6 for x in c))
    ed=ramp(M,.515,.56,(0,0,0),(.7,.7,.7)); L.new(g.outputs['Pointiness'],ed.inputs[0]); col=mix(M,ed.outputs[0],col,(.12,.112,.10))
    if mud:
        s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); a=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(n1.outputs['Fac'],a.inputs[0]); a.inputs[1].default_value=.75; L.new(s.outputs[2],a.inputs[2]); k=ramp(M,.72,.98,(1,1,1),(0,0,0)); L.new(a.outputs[0],k.inputs[0]); col=mix(M,k.outputs[0],col,(.085,.062,.040))
    L.new(col,b.inputs['Base Color']); w1=N_(M,'ShaderNodeTexWave',Scale=170,Distortion=1.2); w1.bands_direction='DIAGONAL'; L.new(P,w1.inputs['Vector']); u=N_(M,'ShaderNodeBump',Strength=.35,Distance=.0012); L.new(w1.outputs['Fac'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.5,Distance=.004); L.new(n2.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal'])
    rr=ramp(M,.42,.62,(.55,.55,.55),(.95,.95,.95)); L.new(n1.outputs['Fac'],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness']); return M
def leather(name,c,wear=(.16,.10,.06),r=.38,sc=1):
    M,L,b=base(name,c,r); g=N_(M,'ShaderNodeNewGeometry'); o=N_(M,'ShaderNodeTexCoord').outputs['Object']; n=N_(M,'ShaderNodeTexNoise',Scale=26*sc,Detail=9,Roughness=.7); L.new(o,n.inputs['Vector']); v=N_(M,'ShaderNodeTexVoronoi',Scale=330*sc); L.new(o,v.inputs['Vector'])
    k=ramp(M,.58,.70,(0,0,0),(1,1,1)); L.new(n.outputs['Fac'],k.inputs[0]); e=ramp(M,.52,.60,(0,0,0),(1,1,1)); L.new(g.outputs['Pointiness'],e.inputs[0]); col=mix(M,k.outputs[0],c,tuple(x*.35 for x in c)); col=mix(M,e.outputs[0],col,wear); L.new(col,b.inputs['Base Color'])
    rr=ramp(M,.35,.7,(r*.6,)*3,(min(1,r*2),)*3); L.new(n.outputs['Fac'],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness']); u=N_(M,'ShaderNodeBump',Strength=.3,Distance=.0008); L.new(v.outputs['Distance'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.35,Distance=.003); L.new(n.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal']); return M
def M_(bm,m,name,solid=0,smooth=True):
    me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); o.data.materials.append(m)
    if smooth: me.shade_smooth()
    if solid: d=o.modifiers.new('s','SOLIDIFY'); d.thickness=solid; d.offset=0
    return o
def spl(P,sub):
    P=[Vector(q) for q in P]; out=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for k in range(sub): t=k/sub; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[P[-1]]
def tube(P,R,m,n=24,sub=8,name='tube',close=True,solid=0):
    c=spl(P,sub); r=[x[0] for x in spl([(q,0,0) for q in R],sub)]; bm=bmesh.new(); prev=None; T=(c[1]-c[0]).normalized(); u=T.orthogonal().normalized(); ring0=None
    for i,q in enumerate(c):
        T=(c[min(i+1,len(c)-1)]-c[max(i-1,0)]).normalized(); u=(u-T*u.dot(T)).normalized(); v=T.cross(u); ring=[bm.verts.new(q+(u*math.cos(a)+v*math.sin(a))*r[i]) for a in[j/n*6.28319 for j in range(n)]]
        if prev: [bm.faces.new((prev[j],prev[(j+1)%n],ring[(j+1)%n],ring[j])) for j in range(n)]
        else: ring0=ring
        prev=ring
    if close: bm.faces.new(ring0); bm.faces.new(prev)
    return M_(bm,m,name,solid)
def fuse(objs,m,vox,smooth=6,name='fused'):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; r.use_smooth_shade=True; s=o.modifiers.new('sm','SMOOTH'); s.iterations=smooth; s.factor=.5; bpy.ops.object.convert(target='MESH'); o=bpy.context.object; o.data.materials.clear(); o.data.materials.append(m); o.name=name; return o
def collide(o,th=.006):
    o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=th; o.collision.cloth_friction=8; return o
def cloth(o,pin,frames,shrink=0,mass=.55,bend=1.2,q=7,selfc=False):
    vg=o.vertex_groups.new(name='pin')
    for i,w in enumerate(pin):
        if w>0: vg.add([i],w,'REPLACE')
    c=o.modifiers.new('cl','CLOTH'); s=c.settings; s.quality=q; s.mass=mass; s.tension_stiffness=30; s.compression_stiffness=22; s.shear_stiffness=10; s.bending_stiffness=bend; s.air_damping=1.2; s.vertex_group_mass='pin'; s.pin_stiffness=1; s.shrink_min=-shrink
    c.collision_settings.use_collision=True; c.collision_settings.distance_min=.006; c.collision_settings.collision_quality=3; c.collision_settings.use_self_collision=selfc; c.collision_settings.self_distance_min=.004; c.point_cache.frame_start=1; c.point_cache.frame_end=frames; return o
# ---------- body (walking toward camera = -y) ----------
W=wool(); TR=wool('trouser',(.020,.020,.023)); BT=leather('boot',(.016,.012,.010)); GL=leather('glove',(.014,.011,.010),(.09,.06,.04),.42,1.6); hid=mat('hid',(0,0,0),1)
torso=[ball((0,0,1.34),1,hid,(.150,.100,.20)),ball((0,.005,1.12),1,hid,(.132,.090,.18)),ball((0,.0,.96),1,hid,(.158,.112,.11))]
Lk=[((-.090,.0,.95),(-.100,-.20,.55),(-.095,-.30,.12)),((.090,.02,.95),(.100,.075,.52),(.105,.40,.23))]
legs=[tube(k,(.098,.070,.052),TR,name='leg') for k in Lk]
[collide(o) for o in torso+legs]
for k,pitch in zip(Lk,(-.20,.85)):
    f=Vector(k[2]); sh=[ball((0,-.055,-.055),1,BT,(.045,.095,.036)),ball((0,-.125,-.062),1,BT,(.043,.050,.028)),ball((0,.020,-.045),1,BT,(.040,.052,.050)),tube([(0,.012,-.05),(0,.010,.06),(0,.006,.15)],(.044,.047,.055),BT)]; o=fuse(sh,BT,.007,5,'boot'); so=box((0,-.055,-.094),(.082,.245,.016),mat('sole',(.012,.010,.009),.7),.006); hl=box((0,.045,-.108),(.074,.065,.026),bpy.data.materials['sole'],.004)
    for q in(o,so,hl): q.matrix_world=Matrix.Translation(f)@Matrix.Rotation(-pitch if pitch<0 else pitch,4,'X')@q.matrix_world
# arms: right arm relaxed into pocket, left carries the file low at his side
AR=[(-.185,.0,1.475),(-.262,.075,1.215),(-.205,-.035,.985)]; AL=[(.185,.0,1.475),(.278,.040,1.205),(.325,-.135,.985)]
for a in(AR,AL): collide(tube(a,(.050,.042,.034),hid,name='arm'),.005)
# ---------- coat ----------
prof=[(1.585,.074,.070),(1.560,.118,.082),(1.535,.158,.094),(1.500,.190,.112),(1.440,.198,.128),(1.340,.194,.134),(1.220,.172,.121),(1.130,.155,.109),(1.095,.155,.109),(1.020,.182,.132),(.86,.240,.190),(.66,.310,.270),(.36,.410,.385)]
def pr(z):
    for (z0,a0,b0),(z1,a1,b1) in zip(prof,prof[1:]):
        if z<=z0 and z>=z1: t=(z0-z)/(z0-z1); return a0+(a1-a0)*t,b0+(b1-b0)*t
    return prof[-1][1:]
def surf(a,z,off=0): rx,ry=pr(z); e=abs(math.cos(a))**.82*(1 if math.cos(a)>0 else -1); return Vector(((rx+off)*e,(ry+off)*math.sin(a),z))
nz_,na=118,190; jt=None; bm=bmesh.new(); G=[]; pin=[]; op=lambda z:.10 if z>1.12 else .10+.55*(1.12-z)
for j in range(nz_+1):
    z=1.585-(1.585-.36)*j/nz_; g=-.12+.62*max(0,min(1,(1.12-z)/.76))**1.4; a0=-1.5708+max(g,-.12); a1=4.7124-max(g,-.12); row=[]
    for i in range(na+1):
        t=i/na; a=a0+(a1-a0)*t; p=surf(a,z,(.012 if i<na*.12 else 0)+.004*nz.noise(Vector((a*3,z*6,1)))); row.append(bm.verts.new(p)); pin.append(1.0 if z>1.40 else max(0,(z-1.24)/.16)*.9 if z>1.24 else (1.0 if 1.085<z<1.14 else 0))
    if G: [bm.faces.new((G[-1][i],G[-1][i+1],row[i+1],row[i])) for i in range(na)]
    G.append(row)
coat=M_(bm,W,'coat'); FR=2 if VIEW=='head' else 44
# start slightly compressed so wool has spare length; wind pushes it back and to his left
cloth(coat,pin,FR,shrink=.035,mass=.7,bend=2.0,selfc=False)
SL=[]
for a,sgn in((AR,-1),(AL,1)):
    P=[Vector(a[0])+Vector((-sgn*.075,0,.012)),Vector(a[0])+Vector((-sgn*.012,0,-.018)),*[Vector(q) for q in a[1:]]]; o=tube(P,(.040,.069,.061,.053),W,n=56,sub=30,name='sleeve',close=False); zs=[v.co for v in o.data.vertices]; n=56; R=len(zs)//n; w=[1.0 if i//n<36 else (1.0 if i//n>R-4 else 0) for i in range(len(zs))]; cloth(o,w,FR,shrink=.06,mass=.45,bend=.9,q=6); SL.append(o)
for s in(-1,1): ball((s*.156,.0,1.464),1,W,(.080,.088,.066),(0,s*.66,0))
def wind(loc,rot,st):
    bpy.ops.object.effector_add(type='WIND',location=loc,rotation=rot); f=bpy.context.object.field; f.strength=st; f.noise=1.5; f.flow=.4
wind((-.8,-2,.7),(-1.38,0,-.95),float(os.environ.get('WIND','1000')))
S.frame_start=1; S.frame_end=FR
for f in range(1,FR+1): S.frame_set(f)
bpy.context.view_layer.update()
def bake(o,solid,sub=1):
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q=bpy.data.objects.new(o.name+'_b',me); S.collection.objects.link(q); q.matrix_world=o.matrix_world; bpy.data.objects.remove(o); me.shade_smooth(); d=q.modifiers.new('s','SOLIDIFY'); d.thickness=solid; d.offset=1
    if sub: u=q.modifiers.new('u','SUBSURF'); u.levels=u.render_levels=sub
    return q
coat=bake(coat,.0075)
# a gust catches the skirt: the leeward side lifts and streams, the other side stays pressed to him
GD=Vector((-.86,.51,0)); GA=float(os.environ.get('GUST','.46'))
for v in coat.data.vertices:
    u=max(0,min(1,(1.085-v.co.z)/.73))
    if u>0:
        rd=Vector((v.co.x,v.co.y-.01,0)).normalized(); w=(max(0,.5+.5*rd.dot(GD)))**1.3; a=math.atan2(rd.y,rd.x); rp=math.sin(a*6+u*3.2)*.050+math.sin(a*11-u*4+1)*.016
        v.co+=GD*(GA*w*u**1.55)+rd*(rp*u**1.3*(.35+w))+Vector((0,0,(.20*w+.03*math.sin(a*5+1)*w)*u**2))
coat.data.update(); SL=[bake(o,.006) for o in SL]
# hem stitching rides on the finished cloth edge
st=mat('thread',(.14,.13,.115),.9); me=coat.data; V=[me.vertices[i].co.copy() for i in range(len(me.vertices))]; row=lambda j:[V[j*(na+1)+i] for i in range(na+1)]
sb=bmesh.new()
def dash(a,b,nr):
    d=(b-a); q=a+nr*.0088; s=d.cross(nr).normalized()*.0009; vs=[sb.verts.new(p) for p in(q-s,q+s,q+d*.6+s,q+d*.6-s)]; sb.faces.new(vs)
nrm=[v.normal.copy() for v in me.vertices]
for j in(nz_-3,):
    for i in range(0,na,1): k=j*(na+1)+i; dash(V[k],V[k+1],nrm[k]); dash(V[k],V[k+1],-nrm[k]*.2)
for i in(3,na-3):
    for j in range(26,nz_-3): k=j*(na+1)+i; dash(V[k],V[k+na+1],nrm[k])
M_(sb,st,'stitch',smooth=False)
# lapels, upturned collar, storm flap: patches that follow the chest
def patch(pts,off,m,nu=14,name='patch',curl=0):
    "pts: list of rows [(a_in,a_out,z)]"
    bm=bmesh.new(); prev=None
    for (ai,ao,z) in pts:
        r=[]
        for i in range(nu+1): t=i/nu; a=ai+(ao-ai)*t; r.append(bm.verts.new(surf(a,z,off+curl*math.sin(t*3.1416)+.002*nz.noise(Vector((a*9,z*14,3))))))
        if prev: [bm.faces.new((prev[i],prev[i+1],r[i+1],r[i])) for i in range(nu)]
        prev=r
    o=M_(bm,m,name); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.006; d.offset=1; u=o.modifiers.new('u','SUBSURF'); u.levels=u.render_levels=1; return o
C=-1.5708
for s in(-1,1):
    rows=[]
    for k in range(25):
        z=1.545-.36*k/24; t=k/24; inn=.30*(1-t)+.02; w=(.62*(1-t)**.75+.03) if k>5 else (.30+.09*k*.62); rows.append((C+s*inn,C+s*(inn+min(w,.60*(1-t)**.75+.03)),z))
    patch(rows,.017,W,name='lapel',curl=.007)
bm=bmesh.new(); prev=None
for k in range(13):
    t=k/12; r=[]
    for i in range(81):
        q=i/80; a=C+.34+(6.2832-.68)*q; back=.5-.5*math.cos(q*6.2832); h=(.066+.026*back)*t; fl=.014+.050*t**1.6*(1.25-back*.6); rad=.074+fl; r.append(bm.verts.new((rad*1.02*math.cos(a)+.003*nz.noise(Vector((q*9,t*3,0))),.012+rad*1.02*math.sin(a),1.565+h+.016*back+.004*nz.noise(Vector((q*7,0,2))))))
    if prev: [bm.faces.new((prev[i],prev[i+1],r[i+1],r[i])) for i in range(80)]
    prev=r
o=M_(bm,W,'collar'); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.0065; u=o.modifiers.new('u','SUBSURF'); u.levels=u.render_levels=1
bl=leather('belt',(.018,.014,.012),(.045,.030,.020),.45,1.2); bm=bmesh.new(); prev=None
for z,o_ in((1.139,.009),(1.136,.0135),(1.096,.0135),(1.093,.009)):
    r=[bm.verts.new(surf(i/120*6.2832,z+.004*math.sin(i/120*6.2832*2),o_)) for i in range(120)]
    if prev: [bm.faces.new((prev[i],prev[(i+1)%120],r[(i+1)%120],r[i])) for i in range(120)]
    prev=r
o=M_(bm,bl,'belt'); o.modifiers.new('s','SOLIDIFY').thickness=.003
bz_=leather('brass',(.30,.19,.08),(.5,.36,.18),.35,2); bz_.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=1; [box((.045+dx,-.1285,1.116+dz),sz,bz_,.0015) for dx,dz,sz in((-.026,0,(.006,.006,.054)),(.026,0,(.006,.006,.054)),(0,.026,(.058,.006,.006)),(0,-.026,(.058,.006,.006)),(.004,0,(.05,.004,.004)))]
tube([(.075,-.124,1.116),(.105,-.128,1.09),(.112,-.150,1.00),(.105,-.175,.90)],(.004,)*4,bl) if 0 else None
bt=leather('button',(.05,.035,.022),(.2,.15,.1),.3,3)
def near(a,z): 
    j=round((1.585-z)/(1.585-.36)*nz_); p=surf(a,z); r=row(j); return min(r,key=lambda v:(v-p).length)
for z in(1.27,1.19,1.03):
    for s in(-1,1):
        p=near(C+s*.50,z); bb=ball(p+Vector((s*.002,-.0135,0)),.0135,bt,(1,.38,1)); 
        for dx,dz in((-.003,.003),(.003,.003),(-.003,-.003),(.003,-.003)): ball(p+Vector((s*.002+dx,-.0188,dz)),.0011,hid)
# scarf, loosely wrapped (old charcoal knit)
SC_=wool('scarf',(.050,.048,.046),False)
for k in range(5):
    P=[]; 
    for i in range(15): a=i/14*6.2832+k*.7; P.append((.072*math.cos(a)*(1+.04*k),(.000-.0105*k)+(.074+.003*k)*math.sin(a),1.572+.021*k+.009*math.sin(a+k*1.7)-.012*math.sin(a)*(k>2)))
    o=tube(P,[.020+.004*math.sin(i*1.9+k) for i in range(15)],SC_,n=18,sub=8,name='scarf'); dm=o.modifiers.new('d','DISPLACE'); tx=bpy.data.textures.new('sc%d'%k,'CLOUDS'); tx.noise_scale=.03; dm.texture=tx; dm.strength=.012
patch([(C-.30,C+.27,1.56-.02*k) for k in range(20)],-.012,SC_,20,'scarffront',.012)
# ---------- head ----------
SK,L_,b_=base('skin',(.060,.040,.031),.55,Subsurface_Weight=.15); HZ=1.735
hd=[ball((0,.012,HZ+.025),1,SK,(.0755,.0960,.0890)),ball((0,-.030,HZ-.030),1,SK,(.058,.054,.082)),ball((0,-.048,HZ-.090),1,SK,(.034,.030,.026)),ball((0,-.020,HZ-.075),1,SK,(.050,.058,.034)),tube([(0,-.078,HZ+.012),(0,-.090,HZ-.016),(0,-.080,HZ-.026)],(.0070,.0095,.0095),SK),ball((0,-.074,HZ-.056),1,SK,(.022,.014,.010)),tube([(0,.02,HZ-.05),(0,.018,HZ-.17)],(.055,.060),SK)]
for s in(-1,1): hd+=[ball((s*.034,-.044,HZ-.018),1,SK,(.026,.024,.026)),ball((s*.076,.014,HZ-.008),1,SK,(.007,.018,.030),(0,0,s*.35))]
b_.inputs['Roughness'].default_value=1; b_.inputs['Specular IOR Level'].default_value=.05
TILT=Matrix.Translation((0,0,HZ-.150))@Matrix.Rotation(.24,4,'X')@Matrix.Rotation(.20,4,'Z')@Matrix.Scale(1.10,4)@Matrix.Translation((0,0,-(HZ-.12)))
head=fuse(hd,SK,.0040,16,'head'); head.matrix_world=TILT@head.matrix_world
# thick swept-back hair, individual strands
C0=np.array((0,.012,HZ+.025)); E=np.array((.0775,.0980,.0915)); NS,NP=(26000,15); pos=[]
clump=rng.normal(size=(260,3)); clump/=np.linalg.norm(clump,axis=1)[:,None]; cj=rng.normal(size=(260,3))
while len(pos)<NS:
    d=rng.normal(size=3); d/=np.linalg.norm(d)
    if d[1]<.20 and d[2]<.10+.45*max(0,-d[1]): continue
    if d[2]<-.42: continue
    if d[1]<-.30 and d[2]<.60+.12*abs(d[0]): continue
    p=C0+E*d; k=int(np.argmax(clump@d)); fr=max(0,-d[1]*.9+.35)*max(0,d[2])**.5; side=abs(d[0]); ln=(.165 if d[2]>.35 else .050+.10*max(0,d[2]))*(1+.2*rng.normal()); lift=.050*fr+.003+.016*max(0,d[2]); Q=[p.copy()]; q=p.copy(); jt=rng.normal(size=3)*.045; st_=ln/(NP-1)
    for i in range(1,NP):
        t=i/(NP-1); n=(q-C0)/E; n/=np.linalg.norm(n); flow=np.array((d[0]*.25+.10*cj[k,0]+.10+.75*fr,1.0,(-.10-.75*t if q[1]>C0[1]+.01 else .12)+.10*cj[k,1])); flow-=n*flow@n; flow/=np.linalg.norm(flow); up=n*(1.9*fr*(1-t*2.3)+.10*(1-t)) ; v=flow+up+jt+.05*cj[k]; q=q+v/np.linalg.norm(v)*st_; r=(q-C0)/E; l=np.linalg.norm(r); mn=1.03+.05*np.sin(t*3.1)
        if l<mn: q=C0+(q-C0)*mn/l
        hh=1+(lift+.008)/.08
        if l>hh: q=C0+(q-C0)*(hh/l*.5+.5)
        Q.append(q.copy())
    pos.append(Q)
P=np.array(pos,dtype=np.float32); rt=(P[:,0]-C0)/E; rt/=np.linalg.norm(rt,axis=1)[:,None]; cid=np.argmax(rt@clump.T,axis=1); tt=np.linspace(0,1,NP)[None,:,None]
for k in range(260):
    m_=cid==k
    if m_.sum()>3: P[m_]+=(P[m_].mean(0,keepdims=True)-P[m_])*(.80*tt**.8)
T4=np.array(TILT); P=(P@T4[:3,:3].T+T4[:3,3]).astype(np.float32); hc=bpy.data.hair_curves.new('hair'); hc.add_curves([NP]*NS); hc.attributes['position'].data.foreach_set('vector',P.ravel()); ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.tile(np.linspace(.000075,.000022,NP),NS).astype(np.float32)); ho=bpy.data.objects.new('hair',hc); S.collection.objects.link(ho)
HM=bpy.data.materials.new('hairm'); HM.use_nodes=True; q=HM.node_tree; q.nodes.clear(); oo=q.nodes.new('ShaderNodeOutputMaterial'); hh=q.nodes.new('ShaderNodeBsdfHairPrincipled'); hh.parametrization='COLOR'; [setattr(i,'default_value',v) for n_,v in(('Color',(.0035,.0028,.0026,1)),('Roughness',.24),('Radial Roughness',.35)) for i in hh.inputs if i.name==n_]; q.links.new(hh.outputs[0],oo.inputs[0]); hc.materials.append(HM)
cp=ball((0,.024,HZ+.029),1,mat('cap',(.010,.008,.007),.8),(.0770,.0930,.0900)); bm=bmesh.new(); cp.data.transform(cp.matrix_world); cp.matrix_world=Matrix.Identity(4); bm.from_mesh(cp.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<HZ+(.020 if v.co.y<.02 else -.03)],context='VERTS'); bm.to_mesh(cp.data); cp.matrix_world=TILT
if VIEW=='head':
    world((.35,.37,.42),.25); spot((.9,1.0,2.6),(0,0,1.72),60,40,(1,.92,.82),.6,.05); spot((-1.0,.6,2.0),(0,0,1.7),30,40,(.8,.88,1),.6,.1); shoot('H_head',(.55,-1.0,1.72),(0,0,1.68),60,1.12,4,4); sys.exit(0)
# ---------- file carried at his side, gloved fingers curled under it ----------
RF=leather('redfile',(.27,.0006,.004),(.20,.07,.05),.5,.6); pg=mat('pages',(.52,.45,.33),.95,noise=30); fx=.322; RT=Matrix.Rotation(-.72,4,'Z')@Matrix.Rotation(-.05,4,'Y')@Matrix.Rotation(.22,4,'X'); piv=Matrix.Translation(Vector(AL[2])+Vector((.002,-.004,-.012))-(RT@Vector((.034,.012,.040))))@RT
def put(o): o.matrix_world=piv@o.matrix_world; return o
for s,t in((-1,.004),(1,.004)): put(box((s*.013,0,-.02),(t,.335,.250),RF,.0015))
put(box((0,-.004,-.018),(.019,.322,.236),pg,.001)); [put(box((random.uniform(-.008,.008),-.17-random.uniform(0,.008),-.02+random.uniform(-.004,.004)),(.0007,.03,.225+random.uniform(-.02,.01)),pg,0,(random.uniform(-.02,.02),0,0))) for _ in range(9)]
sr=mat('string',(.33,.27,.18),.95); [put(tube(q,(.0016,)*5,sr,8,6)) for q in([(-.017,.05,-.147),(-.018,.05,0),(0,.05,.108),(.018,.05,0),(.017,.05,-.147)],[(-.017,-.17,.02),(-.018,0,.02),(-.018,.17,.02),(0,.172,.02),(.018,.17,.02)],[(.018,.17,.02),(.0185,.05,.02),(.018,-.05,.02),(.017,-.17,.02),(0,-.172,.02)])]
hp=[]
hp+= [ball((.036,-.005,-.055),1,GL,(.018,.044,.050)),tube([(.034,.012,.045),(.036,.008,.0),(.036,.002,-.04)],(.036,.031,.033),GL)]
for i,y in enumerate((-.040,-.014,.012,.036)): hp.append(tube([(.037,y*.9,-.080),(.036,y,-.126),(.026,y*1.02,-.1585),(.004,y*1.02,-.1595),(-.016,y,-.1555),(-.0245,y,-.140)],(.0125,.0118,.0108,.0104,.0100,.0086),GL,16,6))
hp.append(tube([(.040,-.030,-.030),(.040,-.062,-.050),(.030,-.084,-.074),(.0235,-.092,-.096)],(.0150,.0135,.0118,.0100),GL,16,6)); put(fuse(hp,GL,.0028,4,'hand'))
# ---------- street ----------
def bricks(w,h,seed):
    M,L,b=base('br%d'%seed,(.1,.06,.05),.8); g=N_(M,'ShaderNodeTexCoord').outputs['UV']; t=N_(M,'ShaderNodeTexBrick',Scale=1,**{'Brick Width':.225,'Row Height':.075,'Mortar Size':.006,'Mortar Smooth':.35,'Bias':-.2}); L.new(g,t.inputs['Vector']); t.inputs['Color1'].default_value=(.115,.058,.042,1); t.inputs['Color2'].default_value=(.045,.030,.026,1); t.inputs['Mortar'].default_value=(.075,.070,.062,1)
    n=N_(M,'ShaderNodeTexNoise',Scale=1.1,Detail=12,Roughness=.72); L.new(g,n.inputs['Vector']); f=N_(M,'ShaderNodeTexNoise',Scale=38,Detail=6); L.new(g,f.inputs['Vector']); mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5,.35,1); L.new(g,mp.inputs[0]); s=N_(M,'ShaderNodeTexNoise',Scale=1.6,Detail=7); L.new(mp.outputs[0],s.inputs['Vector'])
    k=ramp(M,.44,.66,(0,0,0),(1,1,1)); L.new(n.outputs['Fac'],k.inputs[0]); k2=ramp(M,.50,.68,(0,0,0),(.85,.85,.85)); L.new(s.outputs['Fac'],k2.inputs[0]); c=mix(M,k.outputs[0],t.outputs['Color'],(.022,.019,.018)); c=mix(M,k2.outputs[0],c,(.012,.011,.011)); chip=ramp(M,.70,.73,(0,0,0),(1,1,1)); L.new(f.outputs['Fac'],chip.inputs[0]); c=mix(M,chip.outputs[0],c,(.17,.105,.08)); L.new(c,b.inputs['Base Color'])
    r=ramp(M,.4,.65,(.28,.28,.28),(.9,.9,.9)); L.new(s.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness']); u=N_(M,'ShaderNodeBump',Strength=.9,Distance=.012,invert=True); L.new(t.outputs['Fac'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.6,Distance=.006); L.new(f.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal']); return M
def wall_(x,y0,y1,z0,z1,m,face):
    bm=bmesh.new(); uv=bm.loops.layers.uv.new('u'); v=[bm.verts.new(p) for p in((x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1))]; f=bm.faces.new(v)
    for l in f.loops: l[uv].uv=(l.vert.co.y,l.vert.co.z)
    return M_(bm,m,'wall',smooth=False)
bk=bricks(1,1,1); stn=leather('stone',(.085,.080,.072),(.16,.15,.135),.6,.12); irn=leather('iron',(.020,.021,.022),(.12,.055,.028),.42,.5); wd=leather('wood',(.030,.020,.014),(.09,.065,.045),.5,.3); gls=mat('glass',(.012,.014,.017),.08)
for s in(-1,1):
    X=s*2.35; wall_(X,-4,34,0,9,bk,s); box((X-s*.05,15,.30),(.12,38,.60),stn,.015); box((X-s*.45,15,.05),(.9,38,.12),stn,.02)
    for i in range(7):
        y=1.6+i*4.4+(.9 if s>0 else 0); 
        for zc in(2.15,5.2):
            box((X-s*.03,y,zc),(.10,1.02,1.62),wd,.01); box((X-s*.075,y,zc),(.03,.84,1.44),gls,0); [box((X-s*.095,y+q,zc),(.03,.03,1.44),wd,0) for q in(-.28,0,.28)]; [box((X-s*.095,y,zc+q),(.03,.84,.03),wd,0) for q in(-.36,0,.36)]; box((X-s*.08,y,zc-.86),(.24,1.22,.10),stn,.012); box((X-s*.05,y,zc+.92),(.14,1.25,.20),stn,.012)
        if i<5: rod((X-s*.09,y+2.2,0),(X-s*.09,y+2.2,9),.05,irn); [rod((X-s*.09,y+2.2,z),(X-s*.09,y+2.2,z+.09),.062,irn) for z in(1.2,3.4,5.6)]
    if s<0:
        for i in range(60): y=2.6+i*.13; rod((X-s*.80,y,.1),(X-s*.80,y,1.10),.0085,irn); ball((X-s*.80,y,1.13),.017,irn,(1,1,2))
        rod((X-s*.80,2.6,1.02),(X-s*.80,10.3,1.02),.013,irn)
def lamp(x,y,e,sc=1):
    fl=mat('gas',(1,.66,.34),.5,e=36); rod((x,y,0),(x,y,.55),.085,irn,.060); rod((x,y,.55),(x,y,2.75),.040,irn,.030); [ball((x,y,z),.062,irn,(1,1,.55)) for z in(.56,1.3,2.62)]; rod((x-.26,y,2.52),(x+.26,y,2.52),.013,irn)
    for a in range(4): c,s=math.cos(a*1.5708+.785),math.sin(a*1.5708+.785); rod((x+c*.095,y+s*.095,2.78),(x+c*.165,y+s*.165,3.18),.009,irn)
    rod((x,y,3.18),(x,y,3.36),.20,irn,.045); ball((x,y,3.40),.035,irn); box((x,y,2.77),(.17,.17,.03),irn,.004); ball((x,y,2.93),.032,fl,(1,1,2.0)); point((x,y,2.94),e,(1,.74,.48),.05)
lamp(-1.30,3.1,150); lamp(1.38,7.6,240); lamp(-1.30,13.5,260); lamp(1.38,20,260)
# cobbles: real stones, rounded, uneven, wet, puddles between
nx,ny=(620,1500); xs=np.linspace(-1.9,1.9,nx); ys=np.linspace(-3.6,10.5,ny); XX,YY=np.meshgrid(xs,ys); rw=np.floor(YY/.115); off=(rw%2)*.09+.02*np.sin(rw*7.3); cl=np.floor((XX+off)/.18); h1=np.modf(np.abs(np.sin(rw*12.9898+cl*78.233)*43758.5453))[0]; h2=np.modf(np.abs(np.sin(rw*39.3+cl*11.1)*24634.6))[0]; h3=np.modf(np.abs(np.sin(rw*3.7+cl*51.9)*9634.6))[0]
u=((XX+off)/.18-cl-.5)*2; v=(YY/.115-rw-.5)*2; dome=(1-np.abs(u)**(5+3*h2))*(1-np.abs(v)**(4.5+3*h1)); dome=np.clip(dome,0,1)**.55
big=.020*np.sin(XX*1.7+1)*np.sin(YY*.9)+.012*np.sin(XX*3.9+YY*2.3); ZZ=-.030+.034*dome*(.80+.35*h1)+dome*(.007*(h2-.5)*u+.007*(h3-.5)*v)+big*.55+.0014*np.sin(XX*190+h1*30)*np.sin(YY*170+h2*20); co=np.stack([XX,YY,ZZ],-1).reshape(-1,3).astype(np.float32); idx=np.arange(nx*ny).reshape(ny,nx); F=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4)
me=bpy.data.meshes.new('cob'); me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth(); at=me.attributes.new('tone','FLOAT','POINT'); at.data.foreach_set('value',h1.ravel().astype(np.float32)); o=bpy.data.objects.new('cob',me); S.collection.objects.link(o)
CB,L,b=base('cobm',(.04,.038,.036),.35); a=N_(CB,'ShaderNodeAttribute',attribute_name='tone'); g=N_(CB,'ShaderNodeNewGeometry'); n=N_(CB,'ShaderNodeTexNoise',Scale=45,Detail=8); L.new(g.outputs['Position'],n.inputs['Vector']); n2=N_(CB,'ShaderNodeTexNoise',Scale=1.3,Detail=6); L.new(g.outputs['Position'],n2.inputs['Vector']); c=mix(CB,a.outputs['Fac'],(.022,.021,.022),(.075,.066,.056)); c=mix(CB,n.outputs['Fac'],c,(.030,.026,.022)); L.new(c,b.inputs['Base Color']); r=ramp(CB,.40,.62,(.10,.10,.10),(.50,.50,.50)); L.new(n2.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness']); u_=N_(CB,'ShaderNodeBump',Strength=.35,Distance=.004); L.new(n.outputs['Fac'],u_.inputs['Height']); L.new(u_.outputs[0],b.inputs['Normal']); me.materials.append(CB)
wt=mat('water',(.006,.006,.007),.03); box((0,3.4,-.034),(3.9,15,.02),wt,0); box((0,22,-.03),(4.2,24,.04),CB,0)
for i in range(16):
    p=(random.uniform(-1.5,1.5),random.uniform(-1.2,6)); bm=bmesh.new(); s=random.uniform(.05,.12); R=[[bm.verts.new(((i_-3)*s/3*1.4,(j_-3)*s/3,.010*nz.noise(Vector((i_*.6,j_*.6,i)))+.006)) for i_ in range(7)] for j_ in range(7)]; [bm.faces.new((R[y][x],R[y][x+1],R[y+1][x+1],R[y+1][x])) for x in range(6) for y in range(6)]; q=M_(bm,pg,'scrap'); q.location=(*p,.012); q.rotation_euler=(0,0,random.uniform(0,6))
# ---------- air + light ----------
fg=bpy.data.materials.new('fog'); fg.use_nodes=True; q=fg.node_tree; q.nodes.clear(); o_=q.nodes.new('ShaderNodeOutputMaterial'); v_=q.nodes.new('ShaderNodeVolumeScatter'); v_.inputs['Density'].default_value=float(os.environ.get('FOG','.024')); v_.inputs['Anisotropy'].default_value=.55; q.links.new(v_.outputs[0],o_.inputs['Volume']); bx=box((0,14,4.4),(4.66,38,8.9),fg,0); S.cycles.volume_bounces=1
world((.010,.014,.022),.6); spot((.55,9.0,3.4),(0,0,1.1),1700,34,(1,.84,.66),.6,.10); spot((-1.5,2.6,3.0),(0,0,1.45),190,32,(1,.86,.70),.6,.05); spot((2.1,.75,2.1),(.1,0,1.05),150,44,(.80,.88,1),.9,.12); spot((-2.0,.55,1.9),(-.1,0,1.05),110,44,(1,.88,.72),.9,.12); spot((1.9,-1.9,3.0),(0,0,1.0),30,44,(.52,.68,1),1,.35); spot((1.2,-1.5,1.1),(.33,0,.92),55,17,(1,.97,.93),1,.15)
cam={'full':((.42,-3.95,.55),(.03,0,.90),47,3.9,2.8),'close':((.42,-1.45,1.50),(.01,0,1.47),46,1.45,3.2),'hand':((.78,-1.25,1.08),(.27,-.12,.95),46,1.35,4),'back':((-.75,2.6,1.2),(0,0,1.02),40,2.6,2.8)}[VIEW]
shoot('H_'+VIEW,cam[0],cam[1],cam[2],cam[3],cam[4],6)
