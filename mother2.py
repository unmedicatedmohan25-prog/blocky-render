# the mother: real woman, simulated wool coat, strand hair, holding a cotton baby dress up to a closed ward door
# SC=bake solves body + cloth once and writes lib/mother.blend; SC=door / side / hand light and shoot it. SC=wb... are fast clay checks.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import people; people.LIB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'lib','woman.blend')
from people import *
N=os.environ.get('SC','door'); HERE=os.path.dirname(os.path.abspath(__file__)); BLEND=HERE+'/lib/mother.blend'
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
    p.reach('L',(.235,-.475,1.395),(.55,.05,.75),(-.10,-1,.06),(-1,-.12,.0)); p.curl('L',thumb=52,each=(74,80,84,88))
    p.reach('R',(-.075,-.185,1.175),(-.62,.10,.80),(.62,.02,.75),(.10,1,.12)); p.curl('R',each=(14,17,20,26),thumb=18)
def clay(name,c,d,sc,w=600,h=900,col='MATERIAL'):
    q=bpy.data.cameras.new('c'); q.type='ORTHO'; q.ortho_scale=sc; o=bpy.data.objects.new('c',q); d=Vector(d).normalized(); o.location=Vector(c)+d*4; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); S.camera=o
    r=S.render; r.engine='BLENDER_WORKBENCH'; r.resolution_x=w; r.resolution_y=h; r.resolution_percentage=100; S.display.shading.color_type=col; S.display.shading.show_cavity=True; S.display.shading.light='STUDIO'; r.filepath=os.path.join(HERE,'look_mother','wb',name+'.png'); bpy.ops.render.render(write_still=True)
if N=='wbpose':
    p=Woman('mum'); pose(p); p.up(); H_=np.isin(p.dom,[d for d in set(p.dom) if d=='head' or any(k in d for k in('hand','index','middle','ring','little','thumb'))])
    say('posed'); c=(0,-.05,.85); p.body.hide_render=False
    clay('a',c,(.75,1,.1),1.8); clay('b',c,(1,0,0),1.8); clay('c',c,(0,-1,0),1.8); h=p.pb['middle1.L'].head; clay('d',h,(1,.6,.3),.24,900,900); clay('e',h,(-1,-.2,.2),.24,900,900); clay('f',p.pb['hand.R'].tail,(-.3,-1,.2),.3,900,900)
