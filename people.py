# real people: rigged CC0 bodies, clothes cut from the body and simulated from a rest pose INTO the pose, hair as real strands.
# usage: p=Person('male'); p.reach('L',(x,y,z)); ...; g=p.garment(...); p.simulate(); p.dress(...)   (person faces -y, feet at z=0, moves as one through p.place)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from worn import *
from mathutils import Quaternion
from mathutils.bvhtree import BVHTree
LIB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'lib','people.blend')
def rco(M): return N_(M,'ShaderNodeAttribute',attribute_name='rest').outputs['Vector']      # cloth texture rides on the cloth
def fabric(name,c,kind='wool',mud=0,wear=1,rough=.88,stripe=None):
    M,L,b=base(name,c,rough,Sheen_Weight=.25 if kind!='cotton' else .12,Sheen_Roughness=.5); P=rco(M)
    def ns(s,d=6): n=N_(M,'ShaderNodeTexNoise',Scale=s,Detail=d); L.new(P,n.inputs['Vector']); return n.outputs['Fac']
    a,f=ns(6,8),ns(150,4); k=ramp(M,.3,.7,tuple(x*.62 for x in c),tuple(x*1.35 for x in c)); L.new(a,k.inputs[0]); col=k.outputs[0]
    k2=ramp(M,.60,.76,(0,0,0),(.55*wear,)*3); L.new(f,k2.inputs[0]); col=mix(M,k2.outputs[0],col,tuple(min(1,x*2.4+.01) for x in c))
    if stripe:
        w=N_(M,'ShaderNodeTexWave',Scale=stripe,Distortion=0); w.bands_direction='X'; L.new(P,w.inputs['Vector']); k3=ramp(M,.965,.99,(0,0,0),(.5,.5,.5)); L.new(w.outputs['Fac'],k3.inputs[0]); col=mix(M,k3.outputs[0],col,tuple(min(1,x*3+.05) for x in c))
    if mud:
        s=N_(M,'ShaderNodeSeparateXYZ'); L.new(P,s.inputs[0]); m=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(a,m.inputs[0]); m.inputs[1].default_value=.7; L.new(s.outputs[2],m.inputs[2]); k4=ramp(M,mud,mud+.26,(.8,.8,.8),(0,0,0)); L.new(m.outputs[0],k4.inputs[0]); col=mix(M,k4.outputs[0],col,(.075,.055,.036))
    L.new(col,b.inputs['Base Color']); w1=N_(M,'ShaderNodeTexWave',Scale=230 if kind!='cotton' else 420,Distortion=1.5); w1.bands_direction='DIAGONAL'; L.new(P,w1.inputs['Vector'])
    u=N_(M,'ShaderNodeBump',Strength=.28 if kind!='cotton' else .10,Distance=.0009); L.new(w1.outputs['Fac'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.35,Distance=.0022); L.new(f,u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal']); return M
def skin(name,c=(.42,.25,.18),old=.5,stubble=0):
    M,L,b=base(name,c,.52,Subsurface_Weight=.16,Subsurface_Scale=.012); b.inputs['Subsurface Radius'].default_value=(1,.35,.18); P=rco(M)
    def ns(s,d=6): n=N_(M,'ShaderNodeTexNoise',Scale=s,Detail=d); L.new(P,n.inputs['Vector']); return n.outputs['Fac']
    k=ramp(M,.34,.68,(c[0]*.72,c[1]*.60,c[2]*.58),(min(1,c[0]*1.12),c[1]*1.05,c[2]*.98)); L.new(ns(22,7),k.inputs[0]); col=k.outputs[0]; k2=ramp(M,.62,.72,(0,0,0),(.45,.45,.45)); L.new(ns(160,3),k2.inputs[0]); col=mix(M,k2.outputs[0],col,(c[0]*.5,c[1]*.36,c[2]*.32)); L.new(col,b.inputs['Base Color'])
    v=N_(M,'ShaderNodeTexVoronoi',Scale=900); L.new(P,v.inputs['Vector']); u=N_(M,'ShaderNodeBump',Strength=.22,Distance=.0004); L.new(v.outputs['Distance'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.30*old,Distance=.0016); L.new(ns(75,8),u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal'])
    r=ramp(M,.35,.65,(.42,)*3,(.68,)*3); L.new(ns(40),r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness']); return M
def hairm(name,c=(.010,.007,.005),rough=.30):
    M=bpy.data.materials.new(name); M.use_nodes=True; q=M.node_tree; q.nodes.clear(); o=q.nodes.new('ShaderNodeOutputMaterial'); h=q.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization='COLOR'
    for n,v in(('Color',(*c,1)),('Roughness',rough),('Radial Roughness',.42),('Random Roughness',.25)): [setattr(i,'default_value',v) for i in h.inputs if i.name==n]
    q.links.new(h.outputs[0],o.inputs[0]); return M
def fractions(v,a,b): return max(0,min(1,(v-a)/(b-a)))
class Person:
    def __init__(s,sex='male',name=None,height=None):
        with bpy.data.libraries.load(LIB) as (a,t): t.objects=[n for n in a.objects if n.startswith(sex+'_')]
        s.name=name or sex; s.sex=sex; s.o={}
        for o in t.objects: S.collection.objects.link(o); s.o[o.name.split('.')[0].replace(sex+'_','')]=o
        s.rig=s.o['rig']; s.body=s.o['body']; s.rig.hide_render=True; s.pb=s.rig.pose.bones; s.cl=[]; s.extra=[]; s.scale=1 if not height else height/(1.69 if sex=='male' else 1.64)
        for b in s.pb: b.rotation_mode='QUATERNION'
        me=s.body.data; s.rest=np.array([v.co for v in me.vertices]); a=me.attributes.new('rest','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',s.rest.astype(np.float32).ravel())
        nm=[g.name for g in s.body.vertex_groups]; s.dom=np.array([nm[max(v.groups,key=lambda g:g.weight).group] for v in me.vertices]); s.root=bpy.data.objects.new(s.name+'_root',None); S.collection.objects.link(s.root); me.shade_smooth()
        s.J={b.name:(b.bone.head_local.copy(),b.bone.tail_local.copy()) for b in s.pb}
    # ----- posing (all targets in the person's own space, metres of the rest body) -----
    def up(s): bpy.context.view_layer.update()
    def head_of(s,b): return s.pb[b].head.copy()
    def rot(s,b,q):
        "rotate bone b about its own head by world quaternion q"
        s.up(); p=s.pb[b]; h=p.head.copy(); p.matrix=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@p.matrix; s.up()
    def turn(s,b,axis,deg): s.rot(b,Quaternion(Vector(axis),math.radians(deg)))
    def aim(s,b,to): s.up(); s.rot(b,(s.pb[b].tail-s.pb[b].head).rotation_difference(Vector(to)-s.pb[b].head))
    def limb(s,u,l,to,pole):
        s.up(); a=s.pb[u].head.copy(); to=Vector(to); L1=s.pb[u].length; L2=s.pb[l].length; d=to-a; D=min(d.length,(L1+L2)*.998); n=d.normalized(); x=(L1*L1-L2*L2+D*D)/(2*D); h=math.sqrt(max(0,L1*L1-x*x)); pv=Vector(pole)-a; pv=(pv-n*pv.dot(n)).normalized(); e=a+n*x+pv*h; s.aim(u,e); s.aim(l,a+n*D); return e
    def reach(s,S_,wrist,pole=None,hand=None,palm=None):
        "wrist target; pole = where the elbow points; hand = direction of the fingers; palm = direction the palm faces"
        sg=1 if S_=='L' else -1; s.up(); sh=s.pb['uarm.'+S_].head.copy(); pole=pole or tuple(sh+Vector((sg*.25,.35,-.6))); s.limb('uarm.'+S_,'farm.'+S_,wrist,pole)
        if hand: s.up(); s.aim('hand.'+S_,s.pb['hand.'+S_].head+Vector(hand))
        if palm:
            s.up(); h=s.pb['hand.'+S_]; ax=(h.tail-h.head).normalized(); cur=s.palm(S_); w=Vector(palm); cur-=ax*cur.dot(ax); w-=ax*w.dot(ax); an=cur.angle(w)*(1 if cur.cross(w).dot(ax)>0 else -1); s.rot('farm.'+S_,Quaternion((s.pb['farm.'+S_].tail-s.pb['farm.'+S_].head).normalized(),an*.55)); s.up(); s.aim('hand.'+S_,s.pb['hand.'+S_].head+(Vector(hand) if hand else ax)); s.up(); h=s.pb['hand.'+S_]; ax=(h.tail-h.head).normalized(); cur=s.palm(S_); cur-=ax*cur.dot(ax); w=Vector(palm); w-=ax*w.dot(ax); s.rot('hand.'+S_,Quaternion(ax,cur.angle(w)*(1 if cur.cross(w).dot(ax)>0 else -1)))
    def palm(s,S_):
        "palm normal from the knuckle line"
        s.up(); h=s.pb['hand.'+S_].head; i=s.pb['index1.'+S_].head-h; l=s.pb['little1.'+S_].head-h; n=i.cross(l).normalized(); return n if S_=='R' else -n
    def curl(s,S_,a=45,thumb=25,spread=0,each=None):
        for k,g in enumerate(('index','middle','ring','little')):
            e=(each or (a,)*4)[k]
            for j,f in((1,.85),(2,1.15),(3,.7)):
                s.up(); n=s.palm(S_); b=s.pb[f'{g}{j}.{S_}']; d=(b.tail-b.head).normalized(); l=(s.pb['little1.'+S_].head-s.pb['index1.'+S_].head).normalized(); ax=d.cross(n); ax=(l*(1 if ax.dot(l)>0 else -1)); ax-=d*ax.dot(d); s.rot(b.name,Quaternion(ax.normalized(),math.radians(e*f)))
        for j,f in((1,.5),(2,.8),(3,1)):
            s.up(); n=s.palm(S_); b=s.pb[f'thumb{j}.{S_}']; d=(b.tail-b.head).normalized(); t=(s.pb['middle1.'+S_].head+n*.045); w=(t-b.head).normalized(); q=d.rotation_difference(w); s.rot(b.name,Quaternion().slerp(q,min(1,thumb/60*f)))
    def leg(s,S_,ankle,pole=None,foot=None):
        sg=1 if S_=='L' else -1; s.up(); h=s.pb['thigh.'+S_].head; s.limb('thigh.'+S_,'shin.'+S_,ankle,pole or tuple(h+Vector((sg*.03,-1,-.3)))); s.aim('foot.'+S_,s.pb['foot.'+S_].head+Vector(foot or (sg*.03,-.07,-.03)));
    def hips(s,dz=0,dy=0,dx=0): s.up(); p=s.pb['hips']; p.matrix=Matrix.Translation((dx,dy,dz))@p.matrix; s.up()
    def sit(s,seat=.46,lean=6,spread=.10,fwd=.40):
        "seat height of a chair; knees bent, feet flat"
        s.hips(dz=seat+.09-s.J['thigh.L'][0].z); s.turn('spine',(1,0,0),lean*.6); s.turn('chest',(1,0,0),lean*.4)
        for S_,g in(('L',1),('R',-1)): s.leg(S_,(g*(.09+spread*.6),-fwd,.075),(g*(.10+spread),-1.4,1.2),(g*.03,-.09,-.03))
    # ----- clothes -----
    def garment(s,name,m,parts,where=None,ease=.012,smooth=14,cuts=(),hem=None,flare=0,rows=0,slit=None,back=1,wrist=.93,mass=.35,bend=.8,shrink=0,thick=.0035,hole=None,waist=None,tight=None,quality=6,sleeve=None):
        "parts: bones whose skin the garment covers. cuts: [(point,normal)] straight seams put in before the sim. hem/flare/rows: a skirt grown from the lowest edge. hole(co)->True removes cloth"
        me=s.body.data; ok=np.isin(s.dom,parts); R=s.rest
        if where is not None: ok&=np.array([where(Vector(c)) for c in R])
        o=s.body.copy(); o.data=me.copy(); o.name=s.name+'_'+name; S.collection.objects.link(o); o.data.materials.clear(); o.data.materials.append(m); bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not ok[v.index]],context='VERTS'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        for p,n in cuts: bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=p,plane_no=n,dist=.0004)
        if hole: bmesh.ops.delete(bm,geom=[f for f in bm.faces if hole(f.calc_center_median())],context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        # take the anatomy out, then add room
        dl=bm.verts.layers.deform.active; rl=bm.verts.layers.float_vector.get('rest')
        for k in range(smooth): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bm.normal_update(); mv=[(v,v.normal*(ease(v.co) if callable(ease) else ease)) for v in bm.verts]
        for v,d in mv: v.co+=d
        gi={g.name:g.index for g in s.body.vertex_groups}
        if hem is not None:
            es=[e for e in bm.edges if e.is_boundary]; lo=min(v.co.z for e in es for v in e.verts); top=waist or lo+.03; es=[e for e in es if all(abs(v.co.x)<.30 and v.co.z<top for v in e.verts)]
            ring=sorted({v for e in es for v in e.verts},key=lambda v:math.atan2(v.co.y-.0,v.co.x)); C=sum((v.co for v in ring),Vector())/len(ring); ring.sort(key=lambda v:math.atan2(v.co.x-C.x,-(v.co.y-C.y)))    # starts at the back, front is angle 0
            old=set(bm.faces); z0=C.z; prev=ring; n=len(ring); ang=[math.atan2(v.co.x-C.x,-(v.co.y-C.y)) for v in ring]; P0=[v.co.copy() for v in ring]
            for j in range(1,rows+1):
                t=j/rows; cur=[]
                for i,p in enumerate(P0):
                    r=Vector((p.x-C.x,p.y-C.y,0)); f=1+flare*(t**.8)*(1 if p.y<C.y else back)*(1+.10*math.sin(ang[i]*9)); q=Vector((C.x+r.x*f,C.y+r.y*f,p.z*(1-t)+hem*t)); v=bm.verts.new(q); v[dl][gi['hips']]=1.0; cur.append(v)
                    if rl: v[rl]=q
                for i in range(n):
                    k=(i+1)%n
                    if slit and min(abs(ang[i]),abs(ang[k]))<1e-9+slit*.5 and ang[i]*ang[k]<=0 and i<n-1: continue
                    try: bm.faces.new((prev[i],prev[k],cur[k],cur[i]))
                    except ValueError: pass
                prev=cur
            nf=[f for f in bm.faces if f not in old]; bm.normal_update()
            if sum(f.normal.dot(Vector((f.calc_center_median().x-C.x,f.calc_center_median().y-C.y,0))) for f in nf)<0: bmesh.ops.reverse_faces(bm,faces=nf)
        bm.normal_update(); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth()
        o['pinfn']=0; g=dict(o=o,m=m,mass=mass,bend=bend,shrink=shrink,thick=thick,tight=tight,q=quality); s.cl.append(g); return g
    def simulate(s,move=22,settle=20,pins=None,wind=None,colliders=(),gravity=1):
        "body travels from the rest pose into the pose; cloth follows by physics. pins(garment,co)->weight"
        F=move+settle; s.up(); T={b.name:b.matrix_basis.copy() for b in s.pb}; S.frame_start=1; S.frame_end=F
        for b in s.pb:
            b.matrix_basis=Matrix.Identity(4); b.keyframe_insert('rotation_quaternion',frame=1); b.keyframe_insert('location',frame=1); b.matrix_basis=T[b.name]; b.keyframe_insert('rotation_quaternion',frame=move); b.keyframe_insert('location',frame=move)
        sk=s.body.copy(); sk.data=s.body.data.copy(); S.collection.objects.link(sk); sk.name=s.name+'_col'; sk.hide_render=True
        bm=bmesh.new(); bm.from_mesh(sk.data); far=set(range(len(s.dom)))-{i for i,d in enumerate(s.dom) if not any(k in d for k in('index','middle','ring','little','thumb','toe'))}; bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.verts[i] for i in far],context='VERTS'); bm.to_mesh(sk.data); bm.free()
        am=[m for m in sk.modifiers if m.type=='ARMATURE'][0]; am.show_viewport=False; d=sk.modifiers.new('dec','DECIMATE'); d.ratio=.22; bpy.context.view_layer.objects.active=sk; bpy.ops.object.modifier_move_to_index(modifier='dec',index=0); bpy.ops.object.modifier_apply(modifier='dec'); am.show_viewport=True; bsm=[m for m in s.body.modifiers if m.type=='ARMATURE'][0]; bsm.show_viewport=False; sk.modifiers.new('c','COLLISION'); sk.collision.thickness_outer=.003; sk.collision.thickness_inner=.012; sk.collision.cloth_friction=12
        S.gravity=(0,0,-9.81*gravity)
        for g in s.cl:
            o=g['o']; vg=o.vertex_groups.new(name='pin')
            for v in o.data.vertices:
                w=(pins(g,v.co) if pins else 0) or 0
                if w>0: vg.add([v.index],w,'REPLACE')
            c=o.modifiers.new('cl','CLOTH'); q=c.settings; q.quality=g['q']; q.mass=g['mass']; q.tension_stiffness=q.compression_stiffness=35; q.shear_stiffness=12; q.bending_stiffness=g['bend']; q.tension_damping=q.compression_damping=12; q.shear_damping=8; q.bending_damping=.8; q.air_damping=1.5; q.vertex_group_mass='pin'; q.pin_stiffness=1; q.shrink_min=g['shrink']; q.use_dynamic_mesh=False
            k=c.collision_settings; k.distance_min=g.get('gap',.004); k.collision_quality=2; k.friction=9; k.use_self_collision=False; c.point_cache.frame_start=1; c.point_cache.frame_end=F
        if wind: bpy.ops.object.effector_add(type='WIND',location=wind[0]); f=bpy.context.object; f.rotation_euler=Vector(wind[1]).to_track_quat('Z','Y').to_euler(); f.field.strength=wind[2]; f.field.noise=2; f.field.flow=.5; s.wind=f
        for f in range(1,F+1): S.frame_set(f)
        bsm.show_viewport=True; s.up(); dg=bpy.context.evaluated_depsgraph_get()
        def fr(o,keep=True):
            e=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(e,preserve_all_data_layers=True,depsgraph=dg); n=o.name; o.name=n+'_src'; q=bpy.data.objects.new(n,me); S.collection.objects.link(q); q.matrix_world=o.matrix_world; q.parent=s.root; return q
        s.M={b.name:b.matrix.copy()@b.bone.matrix_local.inverted() for b in s.pb}       # rest -> posed, for props and hair
        nb=fr(s.body); eyes=[fr(s.o[k]) for k in('eyeL','eyeR')]
        # the skull may follow head and neck together: measure its true movement so eyes, hair and hats sit exactly
        tp=s.rest[:,2].max(); ix=[i for i,d in enumerate(s.dom) if d=='head' and s.rest[i,2]>tp-.13]; A=s.rest[ix]; B=np.array([nb.data.vertices[i].co for i in ix]); ca,cb_=A.mean(0),B.mean(0); U_,_,Vt=np.linalg.svd((A-ca).T@(B-cb_)); D_=np.diag([1,1,np.sign(np.linalg.det(Vt.T@U_.T))]); R_=Vt.T@D_@U_.T; H4=Matrix(R_.tolist()).to_4x4(); H4.translation=Vector(cb_-R_@ca); fx_=H4@s.M['head'].inverted(); s.M['head']=H4
        for e in eyes: e.matrix_world=fx_@e.matrix_world
        for g in s.cl: o=g['o']; g['o']=fr(o); bpy.data.objects.remove(o)
        for o in(sk,s.body,s.o['eyeL'],s.o['eyeR']): bpy.data.objects.remove(o)
        s.body=nb; s.eyes=eyes; s.o={}; bpy.data.objects.remove(s.rig)
        if wind: bpy.data.objects.remove(s.wind)
        return s
    def place(s,loc=(0,0,0),rz=0,sc=None): s.root.location=loc; s.root.rotation_euler=(0,0,rz); s.root.scale=(sc or s.scale,)*3; s.up(); return s
    def finish(s,sk=None,glove=None,hide=()):
        "skin or gloves on the body, skin that clothes cover is removed, eyes shaded"
        sk=sk or skin(s.name+'_skin'); me=s.body.data; me.materials.clear(); me.materials.append(sk); dm=s.dom
        if glove: me.materials.append(glove)
        H_=np.array([any(k in d for k in('hand','thumb','index','middle','ring','little')) for d in dm]); bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
        if glove:
            for S_ in('L','R'): H_|=(dm=='farm.'+S_)&(np.linalg.norm(s.rest-np.array(s.J['hand.'+S_][0]),axis=1)<.085)     # glove cuff under the sleeve
            bm.normal_update()
            for v in bm.verts:
                if H_[v.index]: v.co+=v.normal*.0014
            for f in bm.faces: f.material_index=int(all(H_[v.index] for v in f.verts))
        hd=np.isin(dm,[h for h in hide]); bmesh.ops.delete(bm,geom=[v for v in bm.verts if hd[v.index]],context='VERTS'); bm.to_mesh(me); bm.free()
        for g in s.cl:
            o=g['o']; d=o.modifiers.new('s','SOLIDIFY'); d.thickness=g['thick']; d.offset=1; u=o.modifiers.new('u','SUBSURF'); u.levels=0; u.render_levels=1; o.data.shade_smooth()
        ey=mat(s.name+'_eye',(.55,.50,.46),.12); L=ey.node_tree.links; g=N_(ey,'ShaderNodeTexCoord'); sp=N_(ey,'ShaderNodeSeparateXYZ'); L.new(g.outputs['Generated'],sp.inputs[0]); ds=N_(ey,'ShaderNodeVectorMath',operation='DISTANCE'); cb=N_(ey,'ShaderNodeCombineXYZ'); L.new(sp.outputs[0],cb.inputs[0]); L.new(sp.outputs[2],cb.inputs[2]); L.new(cb.outputs[0],ds.inputs[0]); ds.inputs[1].default_value=(.5,0,.5); k=ramp(ey,.10,.26,(.004,.004,.004),(.50,.45,.41)); k.color_ramp.elements.new(.12).color=(.16,.10,.055,1); k.color_ramp.elements.new(.225).color=(.05,.03,.02,1); L.new(ds.outputs['Value'],k.inputs[0]); L.new(k.outputs[0],ey.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
        for e in s.eyes: e.data.materials.clear(); e.data.materials.append(ey); e.data.shade_smooth()
        return s
    def patch(s,g,inside,off=.005,m=None,name='patch',thick=.004,curl=0):
        "lapel, collar, pocket flap: a piece of the finished garment lifted off by `off`, chosen in rest space"
        o=g['o']; q=bpy.data.objects.new(o.name+'_'+name,o.data.copy()); S.collection.objects.link(q); q.parent=s.root; bm=bmesh.new(); bm.from_mesh(q.data); rl=bm.verts.layers.float_vector['rest']; bmesh.ops.delete(bm,geom=[f for f in bm.faces if not inside(sum((v[rl] for v in f.verts),Vector())/len(f.verts))],context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.normal_update()
        for v,n in[(v,v.normal.copy()) for v in bm.verts]: v.co+=n*(off+(curl if v.is_boundary else 0))
        bm.to_mesh(q.data); bm.free()
        if m: q.data.materials.clear(); q.data.materials.append(m)
        d=q.modifiers.new('s','SOLIDIFY'); d.thickness=thick; d.offset=1; b=q.modifiers.new('b','BEVEL'); b.width=.0012; b.segments=2; u=q.modifiers.new('u','SUBSURF'); u.render_levels=1; u.levels=0; return q
    def wrap(s,g,grid,off=.005,m=None,name='wrap',thick=.004,close=False,edge=.0012,taper=None):
        "clean-edged lapel, belt, flap or strap: rows of rest-space points laid on the finished cloth, so they follow every fold with smooth borders"
        o=g['o']; key='_bv'
        if key not in g:
            me=o.data; me.calc_loop_triangles(); R=[Vector(a.vector) for a in me.attributes['rest'].data]; T=[tuple(t.vertices) for t in me.loop_triangles]; g[key]=(BVHTree.FromPolygons(R,T),R,T,[v.co.copy() for v in me.vertices],[v.normal.copy() for v in me.vertices])
        bv,R,T,P,Nn=g[key]; from mathutils.interpolate import poly_3d_calc as bc
        bm=bmesh.new(); rl=bm.verts.layers.float_vector.new('rest'); prev=None; V=[]
        for i,row in enumerate(grid):
            r=[]
            for j,q in enumerate(row):
                q=Vector(q); h=bv.find_nearest(q); t=T[h[2]]; w=bc([R[k] for k in t],h[0]); c=sum((P[k]*x for k,x in zip(t,w)),Vector()); n=sum((Nn[k]*x for k,x in zip(t,w)),Vector()).normalized(); f=taper(i/(len(grid)-1),j/max(1,len(row)-1)) if taper else 1; v=bm.verts.new(c+n*(off*f)); v[rl]=q; r.append(v)
            if prev:
                k=len(r); [bm.faces.new((prev[j],prev[(j+1)%k],r[(j+1)%k],r[j])) for j in range(k if close else k-1)]
            prev=r; V.append(r)
        for _ in range(3): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.4,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        q=M_(bm,m or g['m'],o.name+'_'+name); q.parent=s.root
        co=sum((v.co for v in q.data.vertices),Vector())/len(q.data.vertices); p0=q.data.polygons[len(q.data.polygons)//2]; nn=bv.find_nearest(Vector(q.data.attributes['rest'].data[p0.vertices[0]].vector)); sg=1 if p0.normal.dot(Nn[T[nn[2]][0]])>0 else -1
        d=q.modifiers.new('s','SOLIDIFY'); d.thickness=thick; d.offset=sg; b=q.modifiers.new('b','BEVEL'); b.width=edge; b.segments=2; b.limit_method='ANGLE'; u=q.modifiers.new('u','SUBSURF'); u.render_levels=1; u.levels=0; return q
    def pin(s,bone,objs):
        "rigid thing modelled in rest space (hat, glasses, badge) that rides on a bone"
        for o in objs: o.matrix_world=s.M[bone]@o.matrix_world; o.parent=s.root
        return objs
    def at(s,g,p):
        "finished position + normal of the garment point nearest to rest point p"
        o=g['o']; a=o.data.attributes['rest'].data; p=Vector(p); i=min(range(len(a)),key=lambda k:(Vector(a[k].vector)-p).length_squared); v=o.data.vertices[i]; return v.co.copy(),v.normal.copy()
    def button(s,g,p,m,r=.009):
        c,n=s.at(g,p); q=n.to_track_quat('Z','Y'); o=ball(c+n*(g['thick']+.003),1,m,(r,r,r*.35)); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q; o.parent=s.root; return o
    # ----- hair: strands rooted on the real scalp -----
    def hair(s,scalp,flow,length,lift,m,n=26000,clumps=240,clump=.75,frizz=.05,np_=14,r=(.000075,.000025),seed=5,keepout=.004,wave=None):
        "scalp(co)->0..1 density in rest space; flow(root,point,t)->direction; length(root); lift(root,t)"
        R=np.random.default_rng(seed); me=s.body.data; ok=[f for f in s.rf if scalp(f[3])>0]; A=np.array([f[4]*scalp(f[3]) for f in ok]); A/=A.sum(); ix=R.choice(len(ok),n,p=A); P=[]; roots=[]
        cj=R.normal(size=(clumps,3)); bv=s.bvh
        for k in ix:
            a,b,c,ct,_,N=ok[k]; u,v=R.random(2)
            if u+v>1: u,v=1-u,1-v
            q=a+(b-a)*u+(c-a)*v; roots.append(q[:]); 
        ro=np.array(roots); cc=ro[R.choice(n,clumps,replace=False)]; cid=np.argmin(((ro[:,None,:]-cc[None])**2).sum(-1),1)
        for i in range(n):
            q=Vector(roots[i]); rt=q.copy(); ln=length(rt)*(1+.16*R.normal()); st=ln/(np_-1); jt=Vector(R.normal(size=3)*frizz); K=Vector(cj[cid[i]])*.10; Q=[q.copy()]; h=bv.find_nearest(q); N=h[1]
            for j in range(1,np_):
                t=j/(np_-1); d=Vector(flow(rt,q,t)); hh=bv.find_nearest(q); N=hh[1] if (hh[0]-q).length<.05 else N; d-=N*d.dot(N)*(1-.75*t); d.normalize(); d=(d+N*lift(rt,t)+jt+K).normalized(); q=q+d*st; hh=bv.find_nearest(q); w=(q-hh[0]).dot(hh[1])
                if w<keepout*min(1,t*5): q=hh[0]+hh[1]*keepout*min(1,t*5)
                Q.append(q.copy())
            P.append(Q)
        P=np.array(P,dtype=np.float64); tt=np.linspace(0,1,np_)[None,:,None]
        for k in range(clumps):
            z=cid==k
            if z.sum()>3: P[z]+=(P[z].mean(0,keepdims=True)-P[z])*(clump*tt**.9)
        if wave: P=wave(P,tt,cid)
        M4=np.array(s.M['head']); P=(P@M4[:3,:3].T+M4[:3,3]).astype(np.float32); hc=bpy.data.hair_curves.new(s.name+'_hair'); hc.add_curves([np_]*n); hc.attributes['position'].data.foreach_set('vector',P.ravel()); ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.tile(np.linspace(r[0],r[1],np_),n).astype(np.float32)); o=bpy.data.objects.new(s.name+'_hair',hc); S.collection.objects.link(o); hc.materials.append(m); o.parent=s.root; return o
    def scalpdata(s):
        "call before simulate(): head surface in rest space for hair roots and collisions"
        me=s.body.data; me.calc_loop_triangles(); hd=np.isin(s.dom,['head','neck']); s.rf=[]; T=[]
        for t in me.loop_triangles:
            if hd[t.vertices[0]] and hd[t.vertices[1]] and hd[t.vertices[2]]: a,b,c=[me.vertices[i].co.copy() for i in t.vertices]; s.rf.append((a,b,c,(a+b+c)/3,t.area,t.normal.copy())); T.append(tuple(t.vertices))
        s.bvh=BVHTree.FromPolygons([v.co.copy() for v in me.vertices],T); s.hz=(min(f[3].z for f in s.rf),max(f[3].z for f in s.rf)); return s
def fedora(m,band,c=(0,-.018,1.665),tilt=.10,sc=1):
    "worn felt hat in rest space, crown with a real crease"
    bm=bmesh.new(); prev=None; n=96; pr=[]
    for r,z in((.0905,.0),(.0925,.012),(.0915,.045),(.0875,.080),(.080,.103),(.064,.114),(.040,.117),(.012,.116)): pr.append((r,z,0))
    def pt(r,z,a,brim=0):
        x,y=r*.92*math.cos(a),r*1.16*math.sin(a)
        if not brim and z>.06:
            f=(z-.06)/.057; d=math.exp(-(x/.022)**2)*.030*f*(1-.35*(y>0)); z-=d; k=math.exp(-((y+.075)/.045)**2)*f; x*=1-.30*k; z+=.006*f*(-y/.1)
        if brim: z+=-.018*brim*math.cos(a)**2*0+.016*brim**1.5*abs(math.cos(a))**2.2-.017*brim*max(0,-math.sin(a))**1.5+.010*brim*max(0,math.sin(a))
        return Vector((x+.0012*nz.noise(Vector((x*40,y*40,z*40))),y,z+.0016*nz.noise(Vector((x*22+3,y*22,z*22)))))
    rows=[[pt(.0905+.058*t,.002-.003*t,a,t) for a in[i/n*6.28319 for i in range(n)]] for t in(1,.985,.8,.6,.4,.2,.05)]+[[pt(r,z,a) for a in[i/n*6.28319 for i in range(n)]] for r,z,_ in pr]
    for R in rows:
        r=[bm.verts.new(p) for p in R]
        if prev: [bm.faces.new((prev[i],prev[(i+1)%n],r[(i+1)%n],r[i])) for i in range(n)]
        prev=r
    bm.faces.new(prev); rl=bm.verts.layers.float_vector.new('rest')
    for v in bm.verts: v[rl]=v.co
    h=M_(bm,m,'hat'); d=h.modifiers.new('s','SOLIDIFY'); d.thickness=.0032; u=h.modifiers.new('u','SUBSURF'); u.render_levels=1; u.levels=0
    bm=bmesh.new(); prev=None
    for z in(.004,.006,.033,.035):
        r=[bm.verts.new(pt(.0945 if .005<z<.034 else .0915,z,a)) for a in[i/n*6.28319 for i in range(n)]]
        if prev: [bm.faces.new((prev[i],prev[(i+1)%n],r[(i+1)%n],r[i])) for i in range(n)]
        prev=r
    b=M_(bm,band,'band'); X=Matrix.Translation(c)@Matrix.Rotation(tilt,4,'X')@Matrix.Scale(sc,4); b.matrix_world=X; h.matrix_world=X; return [h,b]
