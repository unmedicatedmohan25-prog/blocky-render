# one-off, laptop only: re-rigs the CC0 woman with joints that sit INSIDE her (the first library put them ~5 cm off), fresh weights,
# and high-detail hands (nails, creases) and head. Writes lib/woman.blend (female_body, female_hands, female_head, eyes, rig)
import bpy, glob, os, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
H=os.path.dirname(os.path.abspath(__file__)); f=glob.glob(H+'/../assets/human_base_meshes/x/**/*.blend',recursive=True)[0]
bpy.ops.wm.open_mainfile(filepath=f,use_scripts=False); O=bpy.data.objects; SC=bpy.context.scene; o=O['GEO-body_female_realistic']; ox=o.matrix_world.translation.copy(); dg=bpy.context.evaluated_depsgraph_get()
def link(q): SC.collection.objects.link(q); return q
for q in(o,O[o.name+'.eye.L'],O[o.name+'.eye.R']):
    if not SC.collection.objects.get(q.name): link(q)
    q.hide_viewport=False; q.hide_set(False)
L={}
for lv in(1,2,3):
    o.modifiers[0].levels=lv; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); me.transform(Matrix.Translation((-ox.x,0,0))); L[lv]=me; print('::L',lv,len(me.vertices),me.has_custom_normals)
E_=[]
for k in('L','R'):
    e=O[o.name+'.eye.'+k]; me=e.data.copy(); me.transform(e.matrix_world); me.transform(Matrix.Translation((-ox.x,0,0))); E_.append(link(O.new('female_eye'+k,me)))
co=np.empty(len(L[1].vertices)*3,'f'); L[1].vertices.foreach_get('co',co); co=co.reshape(-1,3); z0=co[:,2].min(); print('::z0',z0,co.max(0))
bv=BVHTree.FromPolygons([v.co for v in L[1].vertices],[p.vertices for p in L[1].polygons])
def mid(y,z,x0=.30,x1=.46):
    "x halfway through the hand at (y,z)"
    a=bv.ray_cast(Vector((x1,y,z)),Vector((-1,0,0)),x1-x0); b=bv.ray_cast(Vector((x0,y,z)),Vector((1,0,0)),x1-x0)
    return Vector(((a[0].x+b[0].x)/2 if a[0] and b[0] else float('nan'),y,z))
J={'hip':(0,.005,.93),'waist':(0,.0,1.055),'chest':(0,.012,1.20),'neck':(0,.012,1.385),'head':(0,-.030,1.487),'top':(0,-.035,1.64),'cl':(.022,-.022,1.355),'sh':(.160,.004,1.325),'el':(.250,.029,1.057),'wr':(.343,-.026,.866),'th':(.085,.008,.865),'kn':(.106,.008,.445),'an':(.124,.036,.078),'ba':(.147,-.085,.022),'toe':(.158,-.140,.014)}
J={k:Vector(v) for k,v in J.items()}
YZ={'index':((-.091,.796),(-.1095,.7625),(-.1225,.7415),(-.1325,.7235)),'middle':((-.0708,.789),(-.0875,.7500),(-.0955,.7255),(-.1010,.7035)),'ring':((-.050,.786),(-.0600,.7475),(-.0660,.7225),(-.0695,.7010)),'little':((-.0285,.786),(-.0245,.7560),(-.0250,.7350),(-.0257,.7130))}
for g,P in YZ.items():
    for i,(y,z) in enumerate(P): J[g+str(i+1)]=mid(y,z)
J['thumb0']=Vector((.338,-.058,.846)); J['thumb1']=mid(-.098,.8265); J['thumb2']=mid(-.1236,.808); J['thumb3']=mid(-.1415,.7935)
print('::J',{k:tuple(round(x,3) for x in v) for k,v in J.items() if k[-1].isdigit()})
ad=bpy.data.armatures.new('female_rig'); a=link(O.new('female_rig',ad)); bpy.context.view_layer.objects.active=a; bpy.ops.object.mode_set(mode='EDIT'); E=ad.edit_bones
def bn(n,h,t,p=None,con=False): b=E.new(n); b.head=h; b.tail=t; b.parent=E[p] if p else None; b.use_connect=con
bn('hips',J['hip'],J['waist']); bn('spine',J['waist'],J['chest'],'hips',True); bn('chest',J['chest'],J['neck'],'spine',True); bn('neck',J['neck'],J['head'],'chest',True); bn('head',J['head'],J['top'],'neck',True)
for s,S in((1,'.L'),(-1,'.R')):
    m=lambda k:Vector((J[k].x*s,J[k].y,J[k].z))
    bn('clav'+S,m('cl'),m('sh'),'chest'); bn('uarm'+S,m('sh'),m('el'),'clav'+S); bn('farm'+S,m('el'),m('wr'),'uarm'+S,True); bn('hand'+S,m('wr'),m('middle1'),'farm'+S)
    bn('thigh'+S,m('th'),m('kn'),'hips'); bn('shin'+S,m('kn'),m('an'),'thigh'+S,True); bn('foot'+S,m('an'),m('ba'),'shin'+S,True); bn('toe'+S,m('ba'),m('toe'),'foot'+S,True)
    for g in('thumb','index','middle','ring','little'):
        P=[m(g+str(i)) for i in((0,1,2,3) if g=='thumb' else (1,2,3,4))]; pa='hand'+S
        for i in range(3): bn(f'{g}{i+1}{S}',P[i],P[i+1],pa,i>0); pa=f'{g}{i+1}{S}'
bpy.ops.armature.select_all(action='SELECT'); bpy.ops.armature.calculate_roll(type='GLOBAL_NEG_Y'); bpy.ops.object.mode_set(mode='OBJECT')
body=link(O.new('female_body',L[1])); px=link(O.new('proxy',L[1].copy())); r=px.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.0042
def act(*q): [x.select_set(False) for x in bpy.context.view_layer.objects]; [x.select_set(True) for x in q]; bpy.context.view_layer.objects.active=q[-1]
act(px); bpy.ops.object.modifier_apply(modifier='r'); print('::proxy',len(px.data.vertices)); act(px,a); bpy.ops.object.parent_set(type='ARMATURE_AUTO'); nm=[g.name for g in px.vertex_groups]; W=np.zeros((len(px.data.vertices),len(nm)),'f')
for v in px.data.vertices:
    for g in v.groups: W[v.index,g.group]=g.weight
bad=(W.sum(1)<1e-4); print('::proxy weights',len(nm),'unweighted',bad.sum()); kd=KDTree(int((~bad).sum()))
for i in np.nonzero(~bad)[0]: kd.insert(px.data.vertices[i].co,int(i))
kd.balance(); hi=nm.index('head'); ni=nm.index('neck')
def weigh(ob):
    [ob.vertex_groups.new(name=n) for n in nm]; me=ob.data
    for v in me.vertices:
        n=kd.find_n(v.co,4); w=sum(W[i]/(d+1e-5) for _,i,d in n); w/=w.sum()
        # the skull is one solid piece: everything over the jaw line rides on the head bone
        h=min(1,max(0,(v.co.z-(1.452-.45*(v.co.y+.05)*(v.co.y>-.05)*.6))/.030)) if abs(v.co.x)<.12 else 0
        if v.co.z>1.42 and abs(v.co.x)<.12: w=w*(1-h); w[hi]+=h
        for k in np.argsort(w)[-5:]:
            if w[k]>.004: ob.vertex_groups[int(k)].add([v.index],float(w[k]),'REPLACE')
    md=ob.modifiers.new('a','ARMATURE'); md.object=a; ob.parent=a
def cut(me,keep):
    import bmesh; c=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',c); c=c.reshape(-1,3); k=keep(c); bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not k[v.index]],context='VERTS'); bm.to_mesh(me); bm.free(); return me
hands=link(O.new('female_hands',cut(L[3],lambda c:(np.abs(c[:,0])>.28)&(c[:,2]<.915)&(c[:,2]>.60)))); head=link(O.new('female_head',cut(L[2],lambda c:(c[:,2]>1.40)&(np.abs(c[:,0])<.12)))); print('::hi',len(hands.data.vertices),len(head.data.vertices))
for q in(body,hands,head): q.data.materials.clear(); q.data.shade_smooth(); weigh(q)
for e in E_: g=e.vertex_groups.new(name='head'); g.add(range(len(e.data.vertices)),1,'REPLACE'); md=e.modifiers.new('a','ARMATURE'); md.object=a; e.parent=a; e.data.materials.clear()
os.makedirs(H+'/lib',exist_ok=True); bpy.data.libraries.write(H+'/lib/woman.blend',{a,body,hands,head,*E_},compress=True); print('::LIB',os.path.getsize(H+'/lib/woman.blend'))
