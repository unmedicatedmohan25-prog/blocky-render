# the mother: real woman, simulated wool coat, strand hair, holding a cotton baby dress up to a closed ward door
# SC=bake solves body + cloth once and writes lib/mother.blend; SC=door / side / hand light and shoot it. SC=wb... are fast clay checks.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import people; people.LIB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'lib','woman.blend')
from people import *
N=os.environ.get('SC','door'); HERE=os.path.dirname(os.path.abspath(__file__)); LIBO=HERE+('/raw' if os.environ.get('CI') else '/lib'); os.makedirs(HERE+'/raw',exist_ok=True)
import time; T0=time.time()
def say(*a): print('::',*a,round(time.time()-T0,1))
class Woman(Person):
    "Person with the re-rigged body from mrig.py: separate high-detail head and hands that follow the same bones"
    def __init__(s,name='woman'):
        super().__init__('female',name); s.hi={k:s.o[k] for k in('hands','head')}
        for o in s.hi.values():
            me=o.data; me.shade_smooth(); a=me.attributes.new('rest','FLOAT_VECTOR','POINT'); c=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',c); a.data.foreach_set('vector',c)
    def simulate(s,*a,**k):
        s._post=[]; pb=s.rig; hi=dict(s.hi)
        # freeze the detailed parts from the same final pose the base class freezes the body in
        keep=[(n,o) for n,o in hi.items()]; T={b.name:b.matrix_basis.copy() for b in s.pb}; s.up(); dg=bpy.context.evaluated_depsgraph_get(); out={}
        for n,o in keep:
            me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); q=bpy.data.objects.new(s.name+'_'+n,me); S.collection.objects.link(q); q.matrix_world=o.matrix_world; q.parent=s.root; out[n]=q; bpy.data.objects.remove(o)
        s.H={b.name:(b.head.copy(),b.tail.copy()) for b in s.pb}; s.hi=out; return super().simulate(*a,**k)
def pose(p):
    p.hips(dz=.036,dx=-.022); p.turn('hips',(0,1,0),-3.0); p.turn('spine',(0,1,0),2.5); p.turn('spine',(1,0,0),4); p.turn('chest',(1,0,0),6); p.turn('chest',(0,1,0),2); p.turn('chest',(0,0,1),6)
    p.leg('R',(-.080,.036,.126),(-.12,-1,.45),(-.022,-.105,-.088)); p.leg('L',(.120,-.030,.126),(.16,-1,.42),(.045,-.100,-.088))
    for S_,g in(('R',-1),('L',1)): p.aim('toe.'+S_,p.pb['toe.'+S_].head+Vector((g*.012,-.055,-.004)))
    p.turn('neck',(1,0,0),14); p.turn('head',(1,0,0),17); p.turn('head',(0,1,0),-5); p.turn('head',(0,0,1),8)
    p.turn('clav.L',(0,1,0),-7); p.turn('clav.R',(0,1,0),4)
    p.reach('L',(.225,-.455,1.385),(.50,.05,.60),(-.10,-1,.04),(-1,-.12,.0)); p.curl('L',thumb=62,each=(80,86,90,94))
    p.reach('R',(-.075,-.185,1.175),(-.62,.10,.80),(.62,.02,.75),(.10,1,.12)); p.curl('R',each=(14,17,20,26),thumb=18)
def clay(name,c,d,sc,w=600,h=900,col='MATERIAL'):
    q=bpy.data.cameras.new('c'); q.type='ORTHO'; q.ortho_scale=sc; o=bpy.data.objects.new('c',q); d=Vector(d).normalized(); o.location=Vector(c)+d*4; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); S.camera=o
    r=S.render; r.engine='BLENDER_WORKBENCH'
    if os.environ.get('CI'): r.engine='CYCLES'; S.cycles.samples=12; S.cycles.use_denoising=True; world((.8,.85,.9),.35); spot(o.location+Vector((2,1,3)),c,1600,40); name='wb_'+name
    r.resolution_x=w; r.resolution_y=h; r.resolution_percentage=100; S.display.shading.color_type=col; S.display.shading.show_cavity=True; S.display.shading.light='STUDIO'; r.filepath=os.path.join(HERE,'raw' if os.environ.get('CI') else 'look_mother/wb',name+'.png'); bpy.ops.render.render(write_still=True)
if N=='wbpose':
    p=Woman('mum'); pose(p); p.up(); H_=np.isin(p.dom,[d for d in set(p.dom) if d=='head' or any(k in d for k in('hand','index','middle','ring','little','thumb'))])
    say('posed'); c=(0,-.05,.85); p.body.hide_render=False
    clay('a',c,(.75,1,.1),1.8); clay('b',c,(1,0,0),1.8); clay('c',c,(0,-1,0),1.8); h=p.pb['middle1.L'].head; clay('d',h,(1,.6,.3),.24,900,900); clay('e',h,(-1,-.2,.2),.24,900,900); clay('f',p.pb['hand.R'].tail,(-.3,-1,.2),.3,900,900)

# ---------- bakes (run once, then every shot only loads the result) ----------
def freeze(o,name=None):
    "object -> plain mesh as it looks at the current frame"
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); q=bpy.data.objects.new(name or o.name+'_f',me); S.collection.objects.link(q); q.matrix_world=o.matrix_world.copy(); return q
def skirt(p,o,z0,hem,rows=54,flare=1.2,back=1,folds=11,deep=.11):
    "grow a full skirt from the clean seam at height z0 of a garment (ignores the sleeves), folds already started"
    bm=bmesh.new(); bm.from_mesh(o.data); dl=bm.verts.layers.deform.active; rl=bm.verts.layers.float_vector['rest']; gi=p.body.vertex_groups['hips'].index
    ring=list({v for e in bm.edges if e.is_boundary for v in e.verts if abs(v.co.x)<.2 and abs(v.co.z-z0)<.035}); C=sum((v.co for v in ring),Vector())/len(ring); ring.sort(key=lambda v:math.atan2(v.co.x-C.x,-(v.co.y-C.y))); n=len(ring); A=[math.atan2(v.co.x-C.x,-(v.co.y-C.y)) for v in ring]; P=[v.co.copy() for v in ring]; prev=ring; rg=random.Random(3); ph=[rg.uniform(0,6.28) for _ in range(3)]; nf=[]
    for j in range(1,rows+1):
        t=j/rows; cur=[]
        for a,q in zip(A,P):
            r=Vector((q.x-C.x,q.y-C.y,0)); f=1+flare*t**.72*(1+(back-1)*max(0,-math.cos(a)))*(1+deep*math.sin(a*folds+ph[0]+.5*math.sin(3*a+ph[1]))+.5*deep*math.sin(a*(folds+6)+ph[2])); w=Vector((C.x+r.x*f,C.y+r.y*f*(1+.12*t),q.z*(1-t)+hem*t)); v=bm.verts.new(w); v[dl][gi]=1.; v[rl]=w; cur.append(v)
        nf+=[bm.faces.new((prev[i],prev[(i+1)%n],cur[(i+1)%n],cur[i])) for i in range(n)]; prev=cur
    bm.normal_update()
    if sum(f.normal.dot(f.calc_center_median()-C) for f in nf)<0: bmesh.ops.reverse_faces(bm,faces=nf)
    bm.normal_update(); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); print('::waist ring',n)
def bakecoat():
    p=Woman('mum'); p.scalpdata(); pose(p); wl=mat('coatwool',(.2,.16,.12),.9); TR=['hips','spine','chest','neck','thigh.L','thigh.R']+[b+s for b in('clav','uarm','farm') for s in('.L','.R')]
    def keep(c): return c.z<1.408 and c.z>.80 and not(abs(c.x)>.27 and c.z<.880)
    def ease(c):
        a=abs(c.x)
        if a>.215: return .015+.009*min(1,max(0,(1.25-c.z)/.35))          # sleeve widens to the cuff
        return .012+.012*min(1,max(0,(c.z-1.07)/.10))
    j=p.garment('coat',wl,TR,keep,ease=ease,smooth=30,cuts=[((0,0,1.055),(0,0,1))],hole=lambda c:c.z<1.055 and abs(c.x)<.185,mass=.62,bend=3.2,shrink=-.035,thick=.004,quality=6)
    skirt(p,j['o'],1.055,.330,rows=54,flare=1.22,back=1.15); say('coat',len(j['o'].data.vertices))
    def pins(g,c):
        if c.z>1.375 and abs(c.x)<.10: return 1
        if abs(c.z-1.058)<.024 and abs(c.x)<.22: return .85
        if abs(c.x)>.27 and c.z<.905: return .35
        if c.z>1.31 and abs(c.x)<.17: return .10
        return 0
    p.simulate(24,24,pins=pins); say('sim'); import json
    H=dict(H={k:[list(a),list(b)] for k,(a,b) in p.H.items()},M={k:[list(r) for r in m] for k,m in p.M.items()}); keepo={p.body,j['o'],p.hi['hands'],p.hi['head'],*p.eyes}; names=dict(body=p.body.name,coat=j['o'].name,hands=p.hi['hands'].name,head=p.hi['head'].name,eyeL=p.eyes[0].name,eyeR=p.eyes[1].name)
    for k,n in names.items(): o=bpy.data.objects[n]; o.parent=None; o.name='mo_'+k; o.data.materials.clear()
    p.body['info']=json.dumps(H); os.makedirs(HERE+'/raw',exist_ok=True); bpy.data.libraries.write(LIBO+'/mother_coat.blend',keepo,compress=True); say('saved'); return p
if N=='bakecoat':
    bakecoat(); c=(0,-.05,.85); clay('a',c,(.75,1,.1),1.8); clay('b',c,(1,0,0),1.8); clay('c',c,(0,-1,0),1.8); clay('d',c,(-.3,1,0),1.8); clay('e',(.05,0,1.2),(.6,1,.3),.7,700,900)
# ---------- the baby dress: two joined panels of cotton with real gathers, hung on a small wooden hanger and simulated ----------
def shz(x): x=abs(x); return -.030*(x/.095)**1.35                              # line of the hanger shoulders
def hangerbar(m): return tube([(x,0,shz(x)-.0062+(.0022 if abs(x)>.09 else 0)) for x in(-.098,-.085,-.055,-.025,0,.025,.055,.085,.098)],(.0035,.0060,.0064,.0068,.0074,.0068,.0064,.0060,.0035),m,n=16,sub=6,name='hanger')
def hookwire(m,top=.112,r=.0145):
    "steel hook: straight neck that the hand closes round, then the curl"
    P=[(0,0,-.004),(0,0,.03),(0,0,.06),(0,0,top-.012)]+[(r-r*math.cos(a),0,top+r*math.sin(a)) for a in[i/9*3.9 for i in range(1,10)]]; return tube(P,[.0014]*len(P),m,n=10,sub=5,name='hook')
def dressmesh(m):
    WT=-.150; HEM=-.405; NU=132
    def hw(z):
        if z>-.075: return .098
        if z>WT: return .098+(.108-.098)*(-.075-z)/(-.075-WT)*1
        t=(WT-z)/(WT-HEM); return .108+.062*t**.85
    zs=[-.075*(i/14) for i in range(15)]+[-.075+(WT+.075)*(i/14) for i in range(1,15)]+[WT+(HEM-WT)*(i/48) for i in range(1,49)]; bm=bmesh.new(); rl=bm.verts.layers.float_vector.new('rest'); F=[];B=[]; rg=np.random.default_rng(5); ph=np.cumsum(rg.uniform(.7,1.3,400)); 
    def fold(x,z,s):
        if z>WT+.012: return .0012*math.sin(x*420+s)*max(0,1-(z-WT)/.05)
        t=min(1,(WT+.012-z)/.05); k=x/hw(z)*13; i=int(k+200); f=math.sin((ph[i]+(ph[i+1]-ph[i])*(k+200-i))*3.0+s*1.7); return f*(.0040*t+.0075*max(0,(WT-z)/(WT-HEM)))
    for z in zs:
        rf=[];rb=[]
        for i in range(NU+1):
            u=-1+2*i/NU; x=u*hw(z); d=(.030+.018*max(0,(WT-z)/(WT-HEM)))*max(0,1-u*u)**.5; zz=z+shz(x)*max(0,1+z/.075)*1.0+(.0035 if z>-.075 else 0)
            for s,r in((-1,rf),(1,rb)):
                y=s*d*(min(1,.30+(-z)/.05))+fold(x,z,s)*(1-u**8); v=bm.verts.new((x,y if abs(u)<1 else 0,zz)); r.append(v); v[rl]=(x+(0 if s<0 else .7),y,z)
        F.append(rf);B.append(rb)
    nk=.034
    # sleeves: small puffs growing from the arm hole
    SL=[]
    for sd in(-1,1):
        e=0 if sd<0 else NU
        for P,s in((F,-1),(B,1)):
            rows=[[P[j][e] for j in range(0,15)]]
            for c in range(1,17):
                t=c/16; col=[]
                for j in range(15):
                    a=P[j][e].co; w=j/14; pf=.020*math.sin(min(1,t*1.12)*math.pi)**.8*math.sin(math.pi*w)**.7+.0025*math.sin(j*2.4+s)*math.sin(math.pi*w); y=s*pf+s*.010*math.sin(math.pi*w)
                    v=bm.verts.new((a.x+sd*(.058*t*(1-.25*w)),y,a.z-.034*t+(.016*math.sin(math.pi*t)*(1-w)))); v[rl]=(a.x+sd*.058*t+(0 if s<0 else .7),.3,a.z); col.append(v)
                rows.append(col)
            SL.append(rows)
    for R in(F,B):
        for j in range(len(zs)-1):
            for i in range(NU):
                xm=(R[j][i].co.x+R[j][i+1].co.x)/2; zm=zs[j]
                lim=nk*(math.sqrt(max(0,1-(zm/(-.034 if R is F else -.014))**2)) if zm>(-.034 if R is F else -.014) else 0)
                if abs(xm)<lim: continue
                bm.faces.new((R[j][i],R[j][i+1],R[j+1][i+1],R[j+1][i]))
    for rows in SL:
        for c in range(len(rows)-1):
            for j in range(14): bm.faces.new((rows[c][j],rows[c+1][j],rows[c+1][j+1],rows[c][j+1]))
    # sew shoulders, side seams below the arm hole, sleeve top and bottom
    mp={}
    for i in range(NU+1):
        if abs(F[0][i].co.x)>=nk-.002: mp[B[0][i]]=F[0][i]
    for j in range(len(zs)):
        for e in(0,NU):
            if j>=14 or j==0: mp[B[j][e]]=F[j][e]
    for k in(0,2):
        for c in range(1,17):
            for j in(0,14): mp[SL[k+1][c][j]]=SL[k][c][j]
    bmesh.ops.weld_verts(bm,targetmap=mp); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); return M_(bm,m,'dress')
def bakedress():
    wd=mat('w',(.4,.25,.12)); h=hangerbar(wd); hk=hookwire(wd); d=dressmesh(mat('cot',(.8,.8,.78))); say('dress',len(d.data.vertices)); d.data.update()
    collide(h,.0015); h.collision.cloth_friction=40; vg=d.vertex_groups.new(name='pin')
    for v in d.data.vertices:
        c=v.co
        if c.z>shz(c.x)-.004 and .030<abs(c.x)<.092 and abs(c.y)<.004: vg.add([v.index],.9,'REPLACE')
    c=d.modifiers.new('cl','CLOTH'); q=c.settings; q.quality=8; q.mass=.12; q.tension_stiffness=q.compression_stiffness=18; q.shear_stiffness=6; q.bending_stiffness=.10; q.tension_damping=q.compression_damping=6; q.air_damping=2; q.vertex_group_mass='pin'; q.pin_stiffness=1; k=c.collision_settings; k.distance_min=.0015; k.use_self_collision=True; k.self_distance_min=.0014; k.collision_quality=2; c.point_cache.frame_start=1; c.point_cache.frame_end=40; S.frame_start=1; S.frame_end=40; S.gravity=(0,0,-9.81)
    # a breath of air so front and back are not mirror images
    bpy.ops.object.effector_add(type='WIND',location=(.3,-1,-.2)); f=bpy.context.object; f.rotation_euler=Vector((-.25,1,.05)).to_track_quat('Z','Y').to_euler(); f.field.strength=9; f.field.noise=5
    for i in range(1,41): S.frame_set(i)
    q=freeze(d,'md_dress'); bpy.data.objects.remove(d); q.data.materials.clear(); say('dress sim'); bpy.data.libraries.write(LIBO+'/mother_dress.blend',{q},compress=True); say('saved')
if N=='bakedress': bakedress(); c=(0,0,-.17); clay('a',c,(0,-1,0),.56,900,900); clay('b',c,(.7,-1,.2),.56,900,900); clay('c',c,(1,.1,0),.56,900,900)
