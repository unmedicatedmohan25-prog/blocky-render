# second angles on finished sets
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
A=os.environ['SC']; F,SC,X={
 'grass':('scenes_a.py','cloud',"""
cp=bpy.data.objects['cow']; bpy.context.view_layer.update(); m=cp.matrix_world@Vector((-1.265,0,.325)); D=Vector((-.35,-1,0)).normalized()
fk=mat('flake',(1,.02,.015),.6,e=3.2)
for i in range(75):
    k=random.random(); p=m+D*(1.9*k+.15)+Vector((random.uniform(-.5,.5)*(1.1-.6*k),0,0)); ball((p.x,p.y,random.uniform(.02,.62)),random.uniform(.003,.006)*(1.1-.6*k),fk,(1,1,.35),(random.uniform(-1,1),random.uniform(-1,1),0))
spot(tuple(m+Vector((-1.6,-1.0,1.5))),tuple(m),110,40,(.65,.78,1)); point(tuple(m+Vector((-.35,-.25,.05))),2.2,(1,.04,.02),.08)
shoot('07_grass',tuple(m+D*1.75+Vector((0,0,-.06))),tuple(m+Vector((.12,0,.20))),42,1.75,2.0)"""),
 'dress2':('dress.py','dress',"spot((2.4,-.9,2.2),(.3,.3,1.3),120,40,(.7,.82,1)); shoot('15_dress2',(1.75,-1.45,1.30),(.05,.45,1.18),34,2.1,2.4)")}[A]
os.environ['SC']=SC; s=open(os.path.join(H,F)).read(); i=s.index("shoot('"+{'cloud':'2_cloud','dress':'6_dress'}[SC]+"'"); j=s.index("\n",i); s=s[:i]+"pass"+s[j:]
g={'__file__':os.path.join(H,F),'__name__':'x'}; exec(compile(s,F,'exec'),g); exec(X,g)
