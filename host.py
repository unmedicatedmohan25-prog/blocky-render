from kit import *
import bmesh; from mathutils import Matrix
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
    pts.append(P[-1]);rad.append(Rr[-1]); bm=bmesh.new(); prev=None; g=(P[-1]-P[0]).normalized(); up=Vector((1,.01,0)) if abs(g.y)>.75 else Vector((0,1,.01))
    for i,q in enumerate(pts):
        T=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); u=T.cross(up).normalized(); v=T.cross(u); r=rad[i]+crease*math.sin(i*1.9)
        ring=[bm.verts.new(q+(u*math.cos(a)+v*math.sin(a))*r) for a in[j/n*6.28319 for j in range(n)]]
        if prev: [bm.faces.new((prev[j],prev[(j+1)%n],ring[(j+1)%n],ring[j])) for j in range(n)]
        else: bm.faces.new(ring)
        prev=ring
    bm.faces.new(prev); return mesh(bm,m,'tube',p)
def par(o,p): o.parent=p; return o
def fab(n,c,r=.75,weave=1):
    "cloth: soft wrinkles plus a fine weave bump"
    M=mat(n,c,r,noise=9); nt=M.node_tree; N=nt.nodes; L=nt.links; g=N.new('ShaderNodeTexCoord'); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=13; t.inputs['Detail'].default_value=3
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.35; b.inputs['Distance'].default_value=.012; L.new(g.outputs['Object'],t.inputs['Vector']); L.new(t.outputs['Fac'],b.inputs['Height']); last=b
    if weave:
        for ax in('X','Z'):
            w=N.new('ShaderNodeTexWave'); w.bands_direction=ax; w.inputs['Scale'].default_value=95; L.new(g.outputs['Object'],w.inputs['Vector']); d=N.new('ShaderNodeBump'); d.inputs['Strength'].default_value=.25; d.inputs['Distance'].default_value=.0012; L.new(w.outputs['Fac'],d.inputs['Height']); L.new(last.outputs[0],d.inputs['Normal']); last=d
    q=N['Principled BSDF']; L.new(last.outputs[0],q.inputs['Normal']); q.inputs['Sheen Weight'].default_value=.25; return M
def dens(R,k=5):
    "smooth extra rows between loft rows"
    R=[tuple(r)+(0,0)*(len(r)<5) for r in R]; o=[]
    for i in range(len(R)-1):
        a,b,c,d=R[max(i-1,0)],R[i],R[i+1],R[min(i+2,len(R)-1)]
        for j in range(k): t=j/k; o.append(tuple(.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3) for q in range(6)))
    return o+[R[-1]]
def at(R,z):
    for a,b in zip(R,R[1:]):
        if a[0]>=z>=b[0]: t=(a[0]-z)/max(a[0]-b[0],1e-6); return [a[q]+(b[q]-a[q])*t for q in range(6)]
    return R[0] if z>R[0][0] else R[-1]
def fr(R,x,z,off=.006):
    "point on the front of a loft"
    _,rx,ry,f,dx,dy=at(R,z); return Vector((x,dy-(ry+off+f)*math.sqrt(max(0,1-((x-dx)/(rx+off))**2)),z))
def stitch(P,m,p,step=.013,ln=.008,r=.0011):
    "dashed thread along a polyline"
    P=[Vector(q) for q in P]; bm=bmesh.new(); carry=0
    for a,b in zip(P,P[1:]):
        d=b-a; l=d.length
        if l<1e-6: continue
        d/=l; u=d.cross(Vector((.3,.2,.93))).normalized(); v=d.cross(u); s=carry
        while s<l:
            e=[[bm.verts.new(a+d*q+(u*math.cos(h)+v*math.sin(h))*r) for h in(0,2.09,4.19)] for q in(s,s+ln)]; [bm.faces.new((e[0][i],e[0][(i+1)%3],e[1][(i+1)%3],e[1][i])) for i in range(3)]; bm.faces.new(e[0]); bm.faces.new(e[1]); s+=step
        carry=s-l
    return mesh(bm,m,'stitch',p,smooth=False)
def sheet(G,m,p,solid=.006):
    "grid of points to a cloth sheet"
    bm=bmesh.new(); V=[[bm.verts.new(q) for q in r] for r in G]
    for a,b in zip(V,V[1:]): [bm.faces.new((a[i],a[i+1],b[i+1],b[i])) for i in range(len(a)-1)]
    return mesh(bm,m,'sheet',p,solid)
def sleeve(a,e,w,R,m,p,seed=0):
    "arm with creases bunched at the elbow and cuff"
    a,e,w=Vector(a),Vector(e),Vector(w); P=[];Q=[]; n=30; e2=e*1.7-(a+w)*.35
    for i in range(n+1):
        t=i/n; P.append(a*(1-t)**2+e2*2*t*(1-t)+w*t*t); r=R[0]*(1-t)+R[1]*t+.005*math.sin(math.pi*t)
        Q.append(r+(.0042*math.exp(-((t-.52)/.13)**2)+.0025*math.exp(-((t-.88)/.10)**2)+.0009)*math.sin(i*2.15+seed))
    return tube(P,Q,m,p,n=28,sub=2)
def hand(w,d,up,m,p,curl=.35,thumb=1,spread=.1):
    "gloved hand with fingers; d = pointing direction, up = back of the hand"
    w,d,up=Vector(w),Vector(d).normalized(),Vector(up).normalized(); sd=d.cross(up).normalized()
    for k in(-1,0,1): tube([w+sd*k*.012-d*.01,w+d*.045+sd*k*.019,w+d*.088+sd*k*.021],(.024,.022,.015),m,p,n=14,sub=4)
    for i in range(4):
        q=w+d*(.082-.004*abs(i-1.3))+sd*(i-1.5)*.0195; P=[q]; h=(d+sd*(i-1.5)*spread).normalized()
        for k,l in enumerate((.038,.028,.022)): g=curl*(k+.7); q=q+(h*math.cos(g)-up*math.sin(g))*l*(1 if i in(1,2) else .85); P.append(q)
        tube(P,(.0115,.0110,.0100,.0072),m,p,n=12,sub=4); par(ball(P[-1],.0074,m),p)
    q=w+d*.022+sd*thumb*.026; tube([q,q+d*.030+sd*thumb*.026-up*.006,q+d*.062+sd*thumb*.030-up*.014],(.015,.0125,.0085),m,p,n=12,sub=4); par(ball(q+d*.062+sd*thumb*.030-up*.014,.0088,m),p)
def hairmat():
    M=mat('hair',(.020,.013,.010),.30); b=M.node_tree.nodes['Principled BSDF']; b.inputs['Specular IOR Level'].default_value=.8; b.inputs['Coat Weight'].default_value=.35; b.inputs['Coat Roughness'].default_value=.18; return M
def strands(T,m,p,sides=5):
    "many tapered strands in one mesh; T = [(points,radius)]"
    bm=bmesh.new()
    for P,r0 in T:
        prev=None; n=len(P)
        for i,q in enumerate(P):
            t=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); u=t.cross(Vector((.9,.1,.35))).normalized(); v=t.cross(u); f=i/(n-1); r=r0*(.55+.45*min(1,f*5))*(1-f**2.2)+.00015
            ring=[bm.verts.new(q+(u*math.cos(a)+v*math.sin(a))*r) for a in[k/sides*6.28319 for k in range(sides)]]
            if prev: [bm.faces.new((prev[k],prev[(k+1)%sides],ring[(k+1)%sides],ring[k])) for k in range(sides)]
            prev=ring
    return mesh(bm,m,'hair',p)
def quiff(p,m,wind=0):
    "thick swept-back hair: locks run from the forehead over the skull to the nape"
    rg=random.Random(11); C=Vector((0,.006,1.80)); tl=.42; a=Vector((0,-math.cos(tl),math.sin(tl))); b=Vector((0,math.sin(tl),math.cos(tl)))
    t0=lambda f:.28+.55*min(abs(f),1.25)
    def pt(t,f,ex=0,k=1):
        d=a*math.cos(t)+(b*math.cos(f)+Vector((1,0,0))*math.sin(f))*math.sin(t); s=t-t0(f); c=math.cos(min(1.57,abs(f-.22)*.86))**2
        h=(.004+.008*min(1,max(0,s)/.2)+.078*math.exp(-((s-.46)/.44)**2)*(.14+.86*c)+.010*math.exp(-((s-1.4)/.5)**2)*c)*k+ex
        return C+Vector((d.x*(.081+h),d.y*(.099+h),d.z*(.100+h)))
    sheet([[pt(t0(f)+.05+(2.65-t0(f))*i/26,f,-.004,.80) for f in[-1.62+3.24*j/40 for j in range(41)]] for i in range(27)],m,p,.002)
    T=[]; K=[(-1.6+3.2*(i+.5)/40+rg.uniform(-.03,.03),0) for i in range(40)]+[(rg.uniform(-1.6,1.6),rg.uniform(.12,1.35)) for i in range(120)]
    for f0,s0 in K:
        ln=rg.uniform(1.05,1.65); ph=rg.uniform(0,6.28); am=rg.uniform(.04,.11); lift=rg.uniform(-.004,.019)
        for j in range(15):
            df=rg.gauss(0,.034); ds=rg.uniform(-.05,.06); e=rg.uniform(-.003,.005); P=[]; L=ln*rg.uniform(.82,1.05)
            for i in range(17):
                u=i/16; t=t0(f0)+s0+ds*(1-u)+L*u; f=f0+df*(1-.7*u)+.10*u+am*(1-.6*min(1,abs(f0)/1.3))*math.sin(3.0*u+ph)*u
                P.append(pt(min(t,2.75),f,(lift+e)*math.sin(math.pi*min(1,u*1.15+.05))+wind*.02*u*u))
            T.append((P,rg.uniform(.0013,.0023)))
    # a few loose strands over the brow and flying off the crown
    for x,l,sw in((.022,.085,.030),(.028,.070,.040),(.016,.062,.018),(-.030,.050,-.022),(.034,.095,.046)):
        o=pt(t0(0)+.10,x*7,.004); T.append(([o+Vector((sw*u+.006*math.sin(4*u),-.040*math.sin(2.2*u),.018*math.sin(3.1*u)-l*u*u)) for u in[i/14 for i in range(15)]],.0013))
    for i in range(26):
        f=rg.uniform(-1.3,1.3); s=rg.uniform(.3,1.3); w=rg.uniform(.012,.03); T.append(([pt(t0(f)+s+.6*u,f+.2*u*rg.choice((-1,1))*0+.12*u,w*u*u+.003) for u in[i/12 for i in range(13)]],.0008))
    return strands(T,m,p)
def host(loc=(0,0,0),rz=0,scale=1,pose='stand',file=True,legs=True):
    "faceless fugitive: swept-back hair, high collar, fitted belted trenchcoat, gloves, red file. Faces -y, about 1.93 tall"
    p=bpy.data.objects.new('host',None); S.collection.objects.link(p); run=pose in('run','walk')
    ct=fab('trench',(.046,.048,.057),.62); dk=fab('lining',(.014,.014,.017),.8,0); tr=fab('trouser',(.020,.021,.025),.8); gv=mat('glove',(.017,.016,.016),.5,noise=60); th=mat('thread',(.13,.135,.155),.7); vo=mat('void',(.004,.004,.005),.62); sh=mat('shoe',(.012,.012,.013),.16); hr=hairmat(); vo.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.22
    T=[(1.590,.062,.062,0),(1.572,.115,.078,0),(1.548,.180,.095,0),(1.515,.222,.108,0),(1.45,.228,.122,.001),(1.36,.212,.126,.0015),(1.27,.180,.116,.002),(1.215,.163,.106,.0045),(1.185,.163,.107,.0045)]
    if run: K=[(1.185,.163,.107,.0045),(1.10,.185,.130,.006,0,.012),(.98,.225,.175,.011,0,.050),(.84,.275,.225,.017,.01,.115),(.70,.325,.270,.023,.02,.200),(.60,.365,.300,.030,.03,.275)]
    else: K=[(1.185,.163,.107,.0045),(1.12,.180,.124,.004),(1.02,.198,.143,.006),(.88,.216,.163,.010),(.72,.236,.185,.014),(.58,.258,.207,.018)]
    T=dens(T); K=dens(K,7); rings(T,ct,p,n=128)
    if run: a0,a1=-1.12,4.12
    else: a0,a1=-1.50,4.78
    rings(K,ct,p,n=170,a0=a0,a1=a1,name='skirt'); sk=lambda z,a,o=.006:(lambda r,k:Vector((r[4]+(r[1]+k+o)*math.cos(a),r[5]+(r[2]+k+o)*math.sin(a),z)))(at(K,z),at(K,z)[3]*(math.sin(7*a)+.6*math.sin(13*a+1.7)+.4*math.sin(19*a+z*3)))
    zb=K[-1][0]
    for dz in(.022,.030): stitch([sk(zb+dz,a0+(a1-a0)*i/200) for i in range(201)],th,p)
    for a in(a0+.03,a1-.03): stitch([sk(1.16-(1.16-zb)*i/30,a) for i in range(31)],th,p)
    for a in(0.15,2.99): tube([sk(1.15-(1.15-zb)*i/10,a,.004) for i in range(11)],[.0022]*11,dk,p,n=6,sub=2)
    # front edge of the overlapping panel, down the body
    e=[fr(T,.052,1.31-.12*i/8,.007) for i in range(9)]; tube(e,[.0045]*9,ct,p,n=8,sub=2); stitch([q+Vector((-.010,-.002,0)) for q in e],th,p)
    # dark shirt in the V, then peaked lapels with stitched edges
    sheet([[fr(T,k/4*(.085*(1-t)+.004),1.575-.29*t,.004) for k in range(-4,5)] for t in[i/12 for i in range(13)]],vo,p,.002)
    for s in(-1,1):
        def out(t): return .088+.062*min(1,t/.30) if t<.30 else .150-.138*((t-.30)/.70)**1.15
        G=[[fr(T,s*((.070*(1-t)+.004)*(1-k/6)+out(t)*k/6),1.578-.30*t+(.018*(k/6) if .18<t<.34 else 0),.010+.010*math.sin(math.pi*k/6)) for k in range(7)] for t in[i/22 for i in range(23)]]
        sheet(G,ct,p,.007); stitch([r[6].lerp(r[4],.35)+Vector((0,-.0055,0)) for r in G[1:]],th,p); stitch([r[0].lerp(r[1],.5)+Vector((0,-.0055,0)) for r in G[2:]],th,p)
        # shoulder seam, epaulette with button
        c=[Vector((s*x,0,z)) for x,z in((.090,1.592),(.135,1.577),(.180,1.560),(.214,1.533))]
        sheet([[q+Vector((0,y,-abs(y)*.10)) for y in(-.026,-.013,0,.013,.026)] for q in c],ct,p,.007); [stitch([q+Vector((0,y,.004)) for q in c],th,p) for y in(-.021,.021)]; par(ball(c[0]+Vector((s*.016,0,.004)),.0085,iron,(1,1,.5)),p)
        # buttons, slanted pocket welts
        for z in(1.315,1.255,1.10,1.00): 
            q=fr(T if z>1.19 else K,s*.066,z,.010); 
            if not(run and z<1.15): par(ball(q,.0115,mat('btn',(.10,.10,.11),.25,.3),(1,.5,1)),p); par(ball(q+Vector((0,-.005,0)),.0035,black),p)
        if not run:
            W=[[fr(K,s*(.105+.030*u+.040*v),1.105-.150*u+.012*v,.010) for v in(0,.5,1)] for u in[i/8 for i in range(9)]]; sheet(W,ct,p,.008); [stitch([r[k]+Vector((0,-.0055,0)) for r in W],th,p) for k in(0,2)]
        # armhole seam
    # storm yoke across the back, belt, loops, buckle, hanging end
    R=[(z,at(T,z)[1]+o,at(T,z)[2]+o,0) for z,o in((1.222,.006),(1.218,.011),(1.182,.011),(1.178,.006))]; rings(R,dk if 0 else ct,p,solid=.006,name='belt')
    for z in(1.215,1.186): stitch([Vector((.1785*math.cos(a),.1205*math.sin(a),z)) for a in[i/120*6.28319 for i in range(121)]],th,p)
    bx,by=-.035,-.128; br=mat('brass',(.42,.40,.36),.28,.9)
    for q in(((bx-.028,by,1.176),(bx-.028,by,1.226)),((bx+.028,by,1.176),(bx+.028,by,1.226)),((bx-.028,by,1.176),(bx+.028,by,1.176)),((bx-.028,by,1.226),(bx+.028,by,1.226)),((bx+.028,by-.003,1.201),(bx-.024,by-.004,1.201))): par(rod(*q,.0038,br),p)
    for s in(-1,1): par(box((s*.125,-.090,1.20),(.012,.010,.062),ct,.003,(0,0,s*.6)),p)
    fl=.10 if run else 0; B=[[Vector((-.085-.020*u-fl*u+w,-.122-.026*u+fl*1.2*u*u,1.205-.21*u+fl*.6*u)) for w in(-.017,0,.017)] for u in[i/10 for i in range(11)]]; sheet(B,ct,p,.006); [stitch([r[k]+Vector((0,-.0045,0)) for r in B],th,p) for k in(0,2)]
    # high upturned collar: tips rise beside the jaw, open at the front
    G=[]; n=44
    for j in range(8):
        v=j/7; row=[]
        for i in range(n+1):
            a=-1.20+(4.34+1.20)*i/n; f=max(0,-math.sin(a)); r=.072+.036*v**1.4+.022*v*f; row.append(Vector((r*1.10*math.cos(a),r*1.05*math.sin(a)+.004,1.560+v*(.128+.034*f**3))))
        G.append(row)
    sheet(G,ct,p,.008); stitch([q*1 +Vector((q.x*.06,q.y*.06,-.008)) for q in G[-1]],th,p)
    # featureless head in shadow: only its edge can catch light
    rings([(1.655,.056,.058,0),(1.62,.060,.062,.001),(1.59,.070,.070,.001),(1.565,.100,.086,0),(1.52,.150,.116,0)],vo,p,n=48,name='neck')
    rings(dens([(1.897,.010,.012,0,0,.006),(1.885,.045,.055,0,0,.006),(1.85,.070,.088,0,0,.005),(1.80,.0775,.097,0,0,.004),(1.755,.074,.092,0,0,.001),(1.715,.066,.082,0,0,-.004),(1.688,.054,.066,0,0,-.013),(1.670,.036,.044,0,0,-.027),(1.664,.008,.010,0,0,-.034)],4),vo,p,n=48,solid=0,name='head')
    for s in(-1,1): par(ball((s*.077,.010,1.775),.024,vo,(.35,.75,1.25)),p)
    quiff(p,hr,1 if run else 0)
    if legs:
        L={'stand':[((-.085,0,.95),(-.098,-.030,.50),(-.108,-.030,.10)),((.085,0,.95),(.100,.005,.50),(.118,.030,.10))],
           'run':[((-.085,0,.95),(-.095,-.40,.80),(-.095,-.47,.37)),((.085,0,.95),(.095,.10,.51),(.10,.47,.20))],'walk':[((-.085,0,.95),(-.095,-.18,.52),(-.10,-.24,.10)),((.085,0,.95),(.095,.05,.50),(.10,.32,.14))]}[pose]
        for k,l in enumerate(L):
            sleeve(l[0],l[1],l[2],(.088,.050),tr,p,k); q=Vector(l[2]); tilt=(1.0 if k else -.45) if run else 0; e=bpy.data.objects.new('sh',None); S.collection.objects.link(e); e.location=q; e.rotation_euler=(tilt,0,(.16 if k else -.16) if not run else 0); e.parent=p
            tube([(0,.045,-.030),(0,-.01,-.030),(0,-.09,-.052),(0,-.165,-.066),(0,-.195,-.072)],(.034,.042,.038,.030,.012),sh,e,n=20); par(box((0,-.085,-.090),(.074,.215,.010),black,.004),e); par(box((0,.035,-.088),(.062,.060,.024),black,.004),e); [par(rod((-.018,-.045-.017*i,-.005-.010*i),(.018,-.045-.017*i,-.005-.010*i),.0022,th),e) for i in range(4)]
    from mathutils import Euler
    F=Vector((.275,-.245,1.14)) if pose=='stand' else Vector((.265,-.335,1.30)); Rm=Euler((.08,.10,.16) if pose=='stand' else (.12,.14,.10)); g=lambda v:F+Rm.to_matrix()@Vector(v)
    W=g((.050,.080,-.055))
    A={'stand':[((-.198,0,1.500),(-.318,.070,1.225),(-.160,-.095,1.045)),((.198,0,1.500),(.345,.075,1.200),W)],
       'run':[((-.198,0,1.500),(-.315,.230,1.270),(-.330,.010,1.110)),((.198,0,1.500),(.345,-.040,1.215),W)],
       'desk':[((-.198,0,1.500),(-.350,-.110,1.215),(-.345,-.350,1.058)),((.198,0,1.500),(.350,-.110,1.215),(.345,-.350,1.058))]}; A['walk']=A['run']
    for k,(a,e,w) in enumerate(A[pose]):
        s=1 if k else -1; a,e,w=Vector(a),Vector(e),Vector(w); sleeve(a-Vector((s*.045,0,-.004)),e,w,(.061,.043),ct,p,k*2); par(ball((s*.176,0,1.492),.056,ct,(1.10,1.12,.90)),p)
        v=(w-e).normalized(); tube([w-v*.052,w-v*.022],(.0500,.0495),ct,p,n=24,sub=3); par(ball(w-v*.037+Vector((0,-.050,.012)),.007,iron),p)
        if file and k and pose!='desk': continue
        if pose=='desk': hand(w+Vector((0,0,-.002)),(-s*.34,-1,-.10),(0,-.1,1),gv,p,.16,-s*-1)
        elif run: hand(w,v,(-1,0,.3),gv,p,.95,1)
    if file and pose!='desk':
        fe=bpy.data.objects.new('file',None); S.collection.objects.link(fe); fe.location=F; fe.rotation_euler=Rm; fe.parent=p; f=mat('rf',(.62,.003,.006),.55,e=.10)
        for y in(-.013,.013): par(box((-.125,y,0),(.250,.004,.340),f,.002),fe)
        par(box((-.252,0,0),(.005,.030,.340),f,.002),fe); par(box((-.070,.013,.180),(.09,.003,.034),f,.002),fe); [par(box((-.120+random.uniform(-.004,.006),-.008+.005*i,.004+random.uniform(-.002,.008)),(.236,.0015,.336),paper,0,(0,random.uniform(-.015,.015),0)),fe) for i in range(4)]
        for z in(.125,.105): par(box((-.135,-.0155,z),(.15,.001,.006),ink,0),fe)
        tube([(.050,.085,-.060),(.036,.045,-.045),(.022,.012,-.040)],(.029,.031,.024),gv,fe,n=18)
        for i in range(4): z=-.078+i*.0205; l=(.80,.96,1,.92)[i]; tube([(.024,.020,z),(.017,-.017,z),(-.018*l,-.0275,z+.003),(-.050*l,-.0265,z+.006),(-.070*l,-.0235,z+.007)],(.0125,.0122,.0112,.0102,.0075),gv,fe,n=14); par(ball((-.070*l,-.0235,z+.007),.0076,gv),fe)
        tube([(.034,.050,-.025),(.000,.032,.005),(-.040,.026,.018)],(.015,.013,.009),gv,fe,n=12)
    p.location=loc; p.rotation_euler=(.17 if pose=='run' else 0,0,rz); p.scale=(scale,)*3; return p
def hatman(x,y,rz=0,scale=1):
    p=bpy.data.objects.new('gov',None); S.collection.objects.link(p)
    rings([(1.53,.06,.06,0),(1.50,.15,.09,0),(1.44,.215,.12,0),(1.2,.215,.135,.002),(1.0,.21,.14,.004),(.6,.25,.18,.008),(.42,.265,.19,.010)],coat,p)
    for s in(-1,1): tube([(s*.2,0,1.42),(s*.29,.02,1.16),(s*.25,-.08,.93)],(.08,.066,.05),coat,p); tube([(s*.09,0,.5),(s*.1,0,.08)],(.08,.055),black,p); par(ball((s*.1,-.05,.05),.055,black,(.9,1.8,.8)),p)
    par(rod((0,0,1.5),(0,0,1.6),.06,black),p); par(ball((0,0,1.68),.11,black,(.92,.98,1.2)),p); par(rod((0,0,1.745),(0,0,1.76),.20,black),p); par(rod((0,0,1.76),(0,0,1.88),.125,black,.105),p); p.location=(x,y,0); p.rotation_euler=(0,0,rz); p.scale=(scale,)*3
def brick(l,s,c=(.12,.075,.06)):
    "worn brick: chipped edges, soot, damp"
    M=mat('brick',c,.75); nt=M.node_tree; N=nt.nodes; L=nt.links; b=N['Principled BSDF']; g=N.new('ShaderNodeTexCoord'); m=N.new('ShaderNodeSeparateXYZ'); k=N.new('ShaderNodeCombineXYZ'); ad=N.new('ShaderNodeMath')
    L.new(g.outputs['Object'],m.inputs[0]); L.new(m.outputs[0],ad.inputs[0]); L.new(m.outputs[1],ad.inputs[1]); L.new(ad.outputs[0],k.inputs[0]); L.new(m.outputs[2],k.inputs[1])
    def ns(sc,d=6): t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=d; L.new(g.outputs['Object'],t.inputs['Vector']); return t
    w=ns(26,4); wa=N.new('ShaderNodeVectorMath'); wa.operation='SCALE'; wa.inputs['Scale'].default_value=.014; L.new(w.outputs['Color'],wa.inputs[0]); wb=N.new('ShaderNodeVectorMath'); L.new(k.outputs[0],wb.inputs[0]); L.new(wa.outputs[0],wb.inputs[1])
    t=N.new('ShaderNodeTexBrick'); L.new(wb.outputs[0],t.inputs['Vector']); t.inputs['Scale'].default_value=2.4; t.inputs['Mortar Size'].default_value=.016; t.inputs['Color1'].default_value=(*c,1); t.inputs['Color2'].default_value=(*[x*.45 for x in c],1); t.inputs['Mortar'].default_value=(.035,.034,.032,1)
    so=ns(1.6); mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.35; mr.inputs['From Max'].default_value=.65; mr.inputs['To Min'].default_value=.35; mr.inputs['To Max'].default_value=1.35; L.new(so.outputs['Fac'],mr.inputs[0]); mu=N.new('ShaderNodeVectorMath'); mu.operation='SCALE'; L.new(t.outputs['Color'],mu.inputs[0]); L.new(mr.outputs[0],mu.inputs['Scale']); L.new(mu.outputs[0],b.inputs['Base Color'])
    u=N.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.9; u.inputs['Distance'].default_value=.02; u.invert=True; L.new(t.outputs['Fac'],u.inputs['Height']); ch=ns(34,8); u2=N.new('ShaderNodeBump'); u2.inputs['Strength'].default_value=.55; u2.inputs['Distance'].default_value=.015; L.new(ch.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal'])
    L.new(mr.outputs[0],b.inputs['Roughness']); b.inputs['Roughness'].default_value=.6; return box(l,s,M,0)
def wet():
    "asphalt with mirror puddles"
    M=mat('wet',(.030,.032,.036),.1); nt=M.node_tree; N=nt.nodes; L=nt.links; g=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.5; n.inputs['Detail'].default_value=4; L.new(g.outputs['Object'],n.inputs['Vector']); k=N.new('ShaderNodeMapRange'); k.inputs['From Min'].default_value=.47; k.inputs['From Max'].default_value=.56; k.inputs['To Min'].default_value=.03; k.inputs['To Max'].default_value=.55; L.new(n.outputs['Fac'],k.inputs[0]); L.new(k.outputs[0],N['Principled BSDF'].inputs['Roughness'])
    f=N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=55; f.inputs['Detail'].default_value=6; L.new(g.outputs['Object'],f.inputs['Vector']); u=N.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.02; L.new(f.outputs['Fac'],u.inputs['Height']); L.new(k.outputs[0],u.inputs['Strength']); L.new(u.outputs[0],N['Principled BSDF'].inputs['Normal']); return M
def crate(x,y,z,s=.42,r=0):
    e=bpy.data.objects.new('crate',None); S.collection.objects.link(e); w=mat('cr',(.11,.070,.042),.8,noise=6); par(box((0,0,0),(s*.94,s*.94,s*.94),black,0),e)
    for a in range(4):
        c,q=math.cos(a*1.5708),math.sin(a*1.5708)
        for i in range(4): par(box((-q*s*.49,-c*s*.49,(i-1.5)*s*.25),(s,.018,s*.22),w,.004,(0,random.uniform(-.012,.012),-a*1.5708)),e)
        for k in(-1,1): par(box((-q*s*.51+c*k*s*.43,-c*s*.51-q*k*s*.43,0),(s*.12,.018,s),w,.004,(0,0,-a*1.5708)),e)
    for i in range(4): par(box((0,(i-1.5)*s*.25,s*.49),(s,s*.22,.018),w,.004),e)
    e.location=(x,y,z+s*.5); e.rotation_euler=(0,0,r)
def binn(x,y,lid=.0):
    m=mat('binm',(.16,.17,.18),.38,.75,noise=7); rod((x,y,.02),(x,y,.74),.215,m,.255); [rod((x,y,z),(x,y,z+.018),.228+.04*z,m) for z in(.10,.40,.66)]
    for i in range(20): a=i/20*6.283; rod((x+.219*math.cos(a),y+.219*math.sin(a),.05),(x+.256*math.cos(a),y+.256*math.sin(a),.70),.009,m)
    ball((x+lid*.3,y,.75),.268,m,(1,1,.26),(0,lid,0)); rod((x-.05+lid*.3,y,.835),(x+.05+lid*.3,y,.835),.011,m)
def alley(hw=1.95,bg=1):
    world((.015,.022,.035),.5); box((0,8,-.05),(8,30,.1),wet(),0); rg=random.Random(5); pm=mat('pipe',(.13,.12,.11),.42,.6,noise=9)
    for s in(-1,1): brick((s*hw,8,3),(.2,28,7)); box((s*(hw-.16),8,.05),(.14,28,.10),mat('kerb',(.10,.10,.10),.6,noise=5),.01)
    for y,z in((3.2,3.1),(6.5,3.4)): box((-hw+.23,y,z),(.36,1.5,.05),iron,0); [rod((-hw+.40,y-.7+i*.2,z),(-hw+.40,y-.7+i*.2,z+.55),.012,iron) for i in range(8)]
    for x,y,r in((hw-.17,1.6,.05),(hw-.15,4.4,.04),(-hw+.16,4.9,.055)): rod((x,y,0),(x,y,7),r,pm); [rod((x,y,z),(x,y,z+.06),r*1.35,pm) for z in(.5,1.7,2.9,4.1)]
    for i in range(5): y=1.2+i*1.9; z=2.75+.3*(i%3); tube([(-hw+.1,y,z+.5),(-hw*.4,y+.2,z+.12),(hw*.35,y+.3,z+.1),(hw-.1,y+.5,z+.6)],[.011]*4,black,None,n=8)
    for i in range(34):
        x=rg.uniform(-hw+.25,hw-.25); y=rg.uniform(-.8,7); a=rg.uniform(.05,.11)
        sheet([[Vector((x+(u-1.5)*a*.5+rg.uniform(-.01,.01),y+(v-1.5)*a*.7,.006+abs(rg.gauss(0,.009)))) for u in range(4)] for v in range(4)],paper,None,.001)
def pier(s,y,w=.66,hw=1.2): brick((s*(hw-w/2),y+.2,3),(w,.4,7)); box((s*(hw-w/2),y+.17,.09),(w+.05,.46,.18),mat('kerb',(.10,.10,.10),.6,noise=5),.015)
def poster(y,s,z=1.5,rx=0,x=None,hw=1.95,sc=1):
    "WANTED sheet with a blank black head, swept-back hair and collar. x given: faces the camera"
    e=bpy.data.objects.new('poster',None); S.collection.objects.link(e); pp=mat('pp',(.60,.55,.44),.9,noise=5); rg=random.Random(int(y*100)+s)
    G=[[Vector((-.23+.46*i/12,-.006-(.022*max(0,(i-9)/3)**2*(j>8) ),-.32+.64*j/12)) for i in range(13)] for j in range(13)]; sheet(G,pp,e,.001)
    t=text('WANTED',(0,-.012,.252),.108,ink,(1.5708,0,0),'arialbd.ttf'); t.parent=e; box_=lambda l,q,m:par(box(l,q,m,0),e); box_((0,-.009,-.015),(.37,.002,.40),mat('pbg',(.30,.27,.22),.9))
    D=lambda P,m,yy:(lambda bm:(bm.faces.new([bm.verts.new((a,yy,b)) for a,b in P]),mesh(bm,m,'d',e,smooth=False)))(bmesh.new())
    hd=[(.072*math.cos(a)*(1-.22*max(0,-math.sin(a))),.045+.100*math.sin(a)) for a in[i/28*6.283 for i in range(28)]]; D(hd,black,-.0125)
    D([(-.080,.055),(-.090,.105),(-.076,.150),(-.030,.176),(.030,.182),(.078,.160),(.100,.118),(.086,.050),(.070,.088),(.030,.100),(-.030,.092),(-.066,.090)],black,-.0135)
    for i in range(9): u=i/8; tube([(-.055+.10*u,-.0145,.092+.006*math.sin(3*u)),(-.050+.115*u,-.0155,.150-.01*abs(u-.5)),(.010+.085*u,-.0145,.172-.050*u)],(.0012,.0014,.0006),mat('hl',(.42,.38,.31),.8),e,n=5,sub=5)
    D([(-.180,-.213),(-.170,-.125),(-.095,-.085),(-.100,.000),(-.030,-.105),(.030,-.105),(.100,.000),(.095,-.085),(.170,-.125),(.180,-.213)],black,-.0130)
    box_((0,-.009,-.268),(.34,.003,.030),red); [box_((0,-.009,-.292-.010*i),(.24-.05*i,.002,.004),ink) for i in range(2)]; [par(ball((a*.215,-.010,b*.305),.006,iron),e) for a in(-1,1) for b in(-1,1) if(a,b)!=(1,1)]
    e.location=(x,y,z) if x is not None else (s*(hw-.106),y,z); e.rotation_euler=(0,rx,0 if x is not None else s*-1.5708); e.scale=(sc,)*3
