# cut the approved CC0 body pack down to rigged male + female bodies -> lib/people.blend (bones ready, weights ready)
import bpy, glob, os, math
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
H=os.path.dirname(os.path.abspath(__file__)); f=glob.glob(H+'/../assets/human_base_meshes/x/**/*.blend',recursive=True)[0]
bpy.ops.wm.open_mainfile(filepath=f,use_scripts=False)
O=bpy.data.objects; W=lambda n:(O[n].matrix_world.translation.copy())
sk={n:O['GEO-skeletion.'+n] for n in('arm_humerus.L','arm_radius.L','hand_center.L','leg_femur.L','leg_tibula.L','foot_talus.L','metatarsal.3.L','distal.3.L','spine_lumbar_l5','spine_thoracic_10','spine_thoracic_2','spine_cervical_c5','spine_cervical_c1','clavicle.L')}
off=sk['spine_lumbar_l5'].matrix_world.translation.x; P=lambda o:(o.matrix_world.translation-Vector((off,0,0)))
def cen(o):
    v=[o.matrix_world@x.co for x in o.data.vertices]; return sum(v,Vector())/len(v)-Vector((off,0,0))
def far(o,p):
    v=[o.matrix_world@x.co-Vector((off,0,0)) for x in o.data.vertices]; return max(v,key=lambda q:(q-p).length)
J={'hip':P(sk['spine_lumbar_l5']),'chest':P(sk['spine_thoracic_10']),'neck':P(sk['spine_thoracic_2']),'head':P(sk['spine_cervical_c1']),'top':Vector((0,-.02,1.72)),'sh':P(sk['arm_humerus.L']),'el':P(sk['arm_radius.L']),'wr':P(sk['hand_center.L']),'th':P(sk['leg_femur.L']),'kn':P(sk['leg_tibula.L']),'an':P(sk['foot_talus.L']),'ba':P(sk['metatarsal.3.L'])}
J['toe']=far(sk['distal.3.L'],J['ba']); J['cl']=Vector((.025,J['sh'].y-.01,J['sh'].z+.02))
for g in('thumb','index','middle','ring','little'):
    a=P(O[f'GEO-skeletion.proximal.{g}.L']); d=O[f'GEO-skeletion.distal.{g}.L']; c=P(d)
    J[g+'2']=c if g=='thumb' else P(O[f'GEO-skeletion.middle.{g}.L']); J[g+'1']=a; J[g+'3']=c; J[g+'4']=far(d,a)
    if g=='thumb': J['thumb0']=P(O['GEO-skeletion.metacarpal.thumb.L'])
# clean copies at the origin
BD={}
for sx in('male','female'):
    o=O[f'GEO-body_{sx}_realistic']; ox=o.location.x; parts=[]
    for q in(o,O[o.name+'.eye.L'],O[o.name+'.eye.R']):
        mw=q.matrix_world.copy(); q.parent=None; q.matrix_world=mw
        for c in list(q.users_collection): c.objects.unlink(q)
        bpy.context.scene.collection.objects.link(q); q.location.x-=ox; q.asset_clear() if q.asset_data else None
        if q is o:
            q.modifiers[0].levels=1; q.modifiers[0].render_levels=1; q.modifiers[0].sculpt_levels=1; q.hide_viewport=False
        q.data=q.data.copy() if q.data.users>1 else q.data; parts.append(q)
    BD[sx]=parts
base={sx:np.array([v.co for v in BD[sx][0].data.vertices]) for sx in BD}
kd=KDTree(len(base['male'])); [kd.insert(Vector(c),i) for i,c in enumerate(base['male'])]; kd.balance()
JF={k:v+Vector(np.mean([base['female'][i]-base['male'][i] for _,i,_ in kd.find_n(v,60)],axis=0)) for k,v in J.items()}
keep=set()
bpy.ops.object.select_all(action='DESELECT') if bpy.context.object and bpy.context.object.mode=='OBJECT' else None
for sx,JJ in(('male',J),('female',JF)):
    ob,eL,eR=BD[sx]; bpy.context.view_layer.objects.active=ob; [setattr(x,'select_set',None) if 0 else x.select_set(False) for x in bpy.context.view_layer.objects]; ob.select_set(True)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.modifier_apply(modifier=ob.modifiers[0].name)
    ad=bpy.data.armatures.new(sx+'_rig'); a=O.new(sx+'_rig',ad); bpy.context.scene.collection.objects.link(a); bpy.context.view_layer.objects.active=a; bpy.ops.object.mode_set(mode='EDIT'); E=ad.edit_bones
    def bn(n,h,t,p=None,con=False):
        b=E.new(n); b.head=h; b.tail=t; b.parent=E[p] if p else None; b.use_connect=con; return b
    bn('hips',JJ['hip']+Vector((0,0,-.05)),JJ['hip']+Vector((0,0,.07))); bn('spine',JJ['hip']+Vector((0,0,.07)),JJ['chest'],'hips',True); bn('chest',JJ['chest'],JJ['neck'],'spine',True); bn('neck',JJ['neck'],JJ['head'],'chest',True); bn('head',JJ['head'],JJ['top'],'neck',True)
    for s,S in((1,'.L'),(-1,'.R')):
        m=lambda k:Vector((JJ[k].x*s,JJ[k].y,JJ[k].z))
        bn('clav'+S,m('cl'),m('sh'),'chest'); bn('uarm'+S,m('sh'),m('el'),'clav'+S); bn('farm'+S,m('el'),m('wr'),'uarm'+S,True); bn('hand'+S,m('wr'),m('middle1'),'farm'+S)
        bn('thigh'+S,m('th'),m('kn'),'hips'); bn('shin'+S,m('kn'),m('an'),'thigh'+S,True); bn('foot'+S,m('an'),m('ba'),'shin'+S,True); bn('toe'+S,m('ba'),m('toe'),'foot'+S,True)
        for g in('thumb','index','middle','ring','little'):
            if g=='thumb': bn('thumb1'+S,m('thumb0'),m('thumb1'),'hand'+S); bn('thumb2'+S,m('thumb1'),m('thumb3'),'thumb1'+S,True); bn('thumb3'+S,m('thumb3'),m('thumb4'),'thumb2'+S,True)
            else: bn(g+'1'+S,m(g+'1'),m(g+'2'),'hand'+S); bn(g+'2'+S,m(g+'2'),m(g+'3'),g+'1'+S,True); bn(g+'3'+S,m(g+'3'),m(g+'4'),g+'2'+S,True)
    # one clear bend axis per bone: arms/fingers bend round local X
    bpy.ops.armature.select_all(action='SELECT'); bpy.ops.armature.calculate_roll(type='GLOBAL_NEG_Y'); bpy.ops.object.mode_set(mode='OBJECT')
    [x.select_set(False) for x in bpy.context.view_layer.objects]; ob.select_set(True); a.select_set(True); bpy.context.view_layer.objects.active=a; print(sx,bpy.ops.object.parent_set(type='ARMATURE_AUTO'))
    if sx=='female':   # heat weights fail on her; both bodies share one topology, so his weights fit vertex for vertex
        mb=BD['male'][0]; ob.vertex_groups.clear(); [ob.vertex_groups.new(name=g.name) for g in mb.vertex_groups]
        for v in mb.data.vertices:
            for g in v.groups:
                if g.weight>.001: ob.vertex_groups[g.group].add([v.index],g.weight,'REPLACE')
    nw=sum(1 for v in ob.data.vertices if not v.groups); print(sx,'verts',len(ob.data.vertices),'without weight',nw)
    for e in(eL,eR):
        [x.select_set(False) for x in bpy.context.view_layer.objects]; e.select_set(True); bpy.context.view_layer.objects.active=e; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        g=e.vertex_groups.new(name='head'); g.add(range(len(e.data.vertices)),1,'REPLACE'); md=e.modifiers.new('a','ARMATURE'); md.object=a; e.parent=a
    ob.name=sx+'_body'; eL.name=sx+'_eyeL'; eR.name=sx+'_eyeR'; keep|={ob,eL,eR,a}
# left arm bones for the X-ray
L=[o for o in O if o.name.startswith('GEO-skeletion') and o.name.endswith('.L') and any(k in o.name for k in('thumb','index','middle','ring','little','metacarpal','hand_center','arm_radius','arm_ulna')) and 'metatarsal' not in o.name]
for o in L: mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw; o.location.x-=off; o.name='xb_'+o.name[14:]; keep.add(o)
os.makedirs(H+'/lib',exist_ok=True); bpy.data.libraries.write(H+'/lib/people.blend',keep,compress=True); print('LIB',os.path.getsize(H+'/lib/people.blend'),len(L))
