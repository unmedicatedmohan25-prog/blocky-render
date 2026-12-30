# photoreal cow close-up and night bomb cloud. Shapes are distance fields turned into meshes, coat is real strands
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from worn import *
import openvdb as vdb
N=os.environ.get('SC','')
# ---------- distance field kit ----------
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r,R=None):
    x,y,z=[p[i]-c[i] for i in range(3)]
    if R is not None: x,y,z=[R[0][i]*x+R[1][i]*y+R[2][i]*z for i in range(3)]
    a=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); b=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-9; return a*(a-1)/b
def cap(p,a,b,ra,rb):
    d=[b[i]-a[i] for i in range(3)]; q=[p[i]-a[i] for i in range(3)]; h=np.clip((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/sum(v*v for v in d),0,1); return np.sqrt(sum((q[i]-h*d[i])**2 for i in range(3)))-(ra+(rb-ra)*h)
def tab(xs,ys,s=.012):
    X=np.linspace(xs[0]-.1,xs[-1]+.1,1200); Y=np.interp(X,xs,ys); k=np.exp(-.5*((np.arange(-150,151)*(X[1]-X[0]))/s)**2); k/=k.sum(); Y=np.convolve(np.pad(Y,150,'edge'),k,'valid'); return lambda x: np.interp(x,X,Y).astype('f')
_T=np.random.default_rng(11).random((64,64,64)).astype('f')*2-1
def vn(x,y,z):
    x,y,z=np.broadcast_arrays(x,y,z); I=[np.floor(v).astype(np.int32) for v in(x,y,z)]; F=[(v-i).astype('f') for v,i in zip((x,y,z),I)]; F=[f*f*(3-2*f) for f in F]; o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): o=o+_T[(I[0]+a)&63,(I[1]+b)&63,(I[2]+c)&63]*(F[0] if a else 1-F[0])*(F[1] if b else 1-F[1])*(F[2] if c else 1-F[2])
    return o
def fbm(x,y,z,s,o=4,g=.5): return sum(vn(x*s*2**i+17*i,y*s*2**i+5*i,z*s*2**i+9*i)*g**i for i in range(o))
def poly(f,lo,hi,h,m,name='sdf',sym=False):
    "f(p)->distance on broadcast axes, returns smooth mesh object"
    ax=[np.arange(lo[i],hi[i]+h,h,dtype='f') for i in range(3)]
    if sym: ax[1]=np.arange(0,hi[1]+h,h,dtype='f')
    p=(ax[0][:,None,None],ax[1][None,:,None],ax[2][None,None,:]); a=np.broadcast_to(f(p),[len(v) for v in ax]).astype('f').copy()
    if sym: a=np.concatenate((a[:,:0:-1],a),1)
    g=vdb.FloatGrid(1.0); g.copyFromArray(a); P,T,Q=g.convertToPolygons(0.0,0.0); P=P*h+np.array((ax[0][0],-ax[1][-1] if sym else ax[1][0],ax[2][0]))
    print(name,a.shape,len(P)); return qmesh(P,Q,m,name,a,h,(ax[0][0],-ax[1][-1] if sym else ax[1][0],ax[2][0]))
def qmesh(P,Q,m,name,a=None,h=1,o0=None):
    me=bpy.data.meshes.new(name); P=np.asarray(P,dtype='f'); Q=np.asarray(Q,dtype=np.int32)
    if a is not None:
        c=P[Q].mean(1); n=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-12; s=0
        for e in(1,-1): i=np.clip(np.round((c+n*h*1.5*e-np.array(o0))/h).astype(int),0,np.array(a.shape)-1); s+=e*np.sign(a[i[:,0],i[:,1],i[:,2]]).sum()
        if s<0: Q=Q[:,::-1]
    me.vertices.add(len(P)); me.vertices.foreach_set('co',P.ravel()); k=Q.shape[1]; me.loops.add(Q.size); me.loops.foreach_set('vertex_index',Q.ravel()); me.polygons.add(len(Q)); me.polygons.foreach_set('loop_start',np.arange(0,Q.size,k,dtype=np.int32)); me.update(calc_edges=True); me.validate(); me.shade_smooth()
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m); return o
def vco(o): a=np.empty(len(o.data.vertices)*3,'f'); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def vno(o): a=np.empty(len(o.data.vertices)*3,'f'); o.data.vertex_normals.foreach_get('vector',a); return a.reshape(-1,3)
def attr(d,name,v,dom='POINT'):
    v=np.asarray(v,'f'); c=v.ndim>1; a=d.attributes.new(name,'FLOAT_COLOR' if c else 'FLOAT',dom); a.data.foreach_set('color' if c else 'value',(np.c_[v,np.ones(len(v),'f')] if c else v).ravel())
def A_(M,n): return N_(M,'ShaderNodeAttribute',attribute_name=n)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def nrm(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def hairs(name,Q,col,rad,m,tip=.25):
    "Q: strands x points x 3"
    n,k=Q.shape[:2]; h=bpy.data.hair_curves.new(name); h.add_curves([k]*n); h.attributes['position'].data.foreach_set('vector',Q.astype('f').ravel()); t=np.linspace(0,1,k); r=(np.asarray(rad).reshape(-1,1)*np.ones((n,1)))*(1-(1-tip)*t**2)[None]
    ra=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',r.astype('f').ravel()); attr(h,'col',col,'CURVE'); h.materials.append(m); o=bpy.data.objects.new(name,h); S.collection.objects.link(o); return o
def sample(o,n,seed=1):
    me=o.data; me.calc_loop_triangles(); t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3); P=vco(o); G=vno(o); a,b,c=P[t[:,0]],P[t[:,1]],P[t[:,2]]; A=np.linalg.norm(np.cross(b-a,c-a),axis=1); r=np.random.default_rng(seed); i=r.choice(len(t),n,p=A/A.sum()); u=np.sqrt(r.random(n)); v=r.random(n); w=np.c_[1-u,u*(1-v),u*v]
    return (P[t[i]]*w[:,:,None]).sum(1),nrm((G[t[i]]*w[:,:,None]).sum(1))
def coat(name,o,n,dirf,lenf,colf,keep,rad,m,cam=None,lift=.35,k=6,seed=1,rough=.35):
    p,g=sample(o,n,seed); ok=keep(p,g)
    if cam is not None: ok&=((nrm(np.array(cam)-p)*g).sum(1)>-.25)
    p,g=p[ok],g[ok]; r=np.random.default_rng(seed+5); q=(p[:,0],p[:,1],p[:,2]); nv=np.stack([fbm(*q,s,2) for s in(55.,57.,59.)],1)+.75*np.stack([vn(q[0]*s,q[1]*s,q[2]*s) for s in(190.,194.,198.)],1); d=dirf(p,g)+rough*nv+r.normal(size=p.shape)*.10; d=nrm(d-g*(d*g).sum(1)[:,None]); L=lenf(p)*(.65+.6*r.random(len(p))); lf=(lift*(1+.7*vn(q[0]*70,q[1]*70,q[2]*70))+r.normal(size=len(p))*.06)[:,None]; t=np.linspace(0,1,k)[None,:,None]
    side=np.cross(d,g); cv=(r.normal(size=len(p))*.12)[:,None,None]; Q=p[:,None]-g[:,None]*.0008+L[:,None,None]*(d[:,None]*t+g[:,None]*lf[:,None]*(t-.62*t*t)*1.5+side[:,None]*cv*t*t); print(name,len(p)); return hairs(name,Q,colf(p)*(.75+.5*r.random(len(p)))[:,None],rad*(.8+.4*r.random(len(p))),m),p,g
# ---------- cow: x forward, y side, z up, ground 0 ----------
HX=np.array((.30,0,-.954)); HY=np.array((0,1.,0)); HZ=np.array((.954,0,.30)); H0=np.array((.70,0,.735))
def toh(p): q=[p[i]-H0[i] for i in range(3)]; return [q[0]*A[0]+q[1]*A[1]+q[2]*A[2] for A in(HX,HY,HZ)]
def fromh(v): v=np.asarray(v,float); return H0+v[...,0:1]*HX+v[...,1:2]*HY+v[...,2:3]*HZ
_x=(-.06,0,.05,.10,.15,.20,.26,.32,.37,.42,.46,.49,.51); Ht=tab(_x,(.02,.045,.066,.076,.075,.065,.053,.044,.040,.036,.020,-.008,-.040)); Hb=tab(_x,(-.10,-.125,-.150,-.166,-.162,-.144,-.118,-.100,-.093,-.095,-.092,-.078,-.055)); Hw=tab(_x,(.078,.106,.124,.133,.131,.117,.101,.089,.085,.089,.092,.085,.064)); _w=tab((0,.15,.35,.6,.8,1),(.50,.68,.88,1,.93,.70),.05)
EN=nrm(np.array((.10,.84,.50))); EC=np.array((.152,.0855,.0275)); EU=nrm(np.array((1,-.10,-.16))-EN*np.dot((1,-.10,-.16),EN)); EV=np.cross(EN,EU); EV=EV*np.sign(EV[2])
_n=nrm(np.array((.62,.38,.68))); _u=nrm(np.cross(_n,(0,0,1.))); NR=np.stack((np.cross(_u,_n),_u,_n))
def headf(q):
    x,y,z=q; y=np.abs(y); q=(x,y,z); t,b=Ht(x),Hb(x); s=np.clip((z-b)/(t-b),0,1); w=Hw(x)*_w(s); c,h=(t+b)/2,(t-b)/2; f=(((y/w)**2.4+(np.abs(z-c)/h)**2.4)**(1/2.4)-1)*np.minimum(w,h)*.9; f=smax(smax(f,x-.508,.03),-.05-x,.04)
    f=smin(f,ell(q,(.125,.070,-.080),(.085,.036,.066)),.05); f=smin(f,ell(q,(.142,.080,.050),(.050,.024,.018)),.04); f=smin(f,cap(q,(.19,.092,-.012),(.33,.066,-.030),.012,.008),.035); f=smin(f,ell(q,(.30,0,.036),(.16,.034,.020)),.04); f=smin(f,ell(q,(0,0,.035),(.05,.070,.042)),.05)
    f=smax(f,-ell(q,(.082,.114,.034),(.026,.012,.022)),.03); f=smax(f,-ell(q,(.265,.102,.018),(.070,.017,.016)),.04); f=smin(f,ell(q,(.27,.050,-.070),(.10,.034,.040)),.06)
    f=smin(f,ell(q,(.455,.020,-.022),(.050,.080,.048)),.03); f=smin(f,ell(q,(.458,.058,.004),(.030,.029,.024)),.022); f=smin(f,ell(q,(.466,.036,-.052),(.042,.042,.022)),.025); f=smin(f,ell(q,(.432,0,-.088),(.054,.062,.022)),.035)
    f=smax(f,-ell(q,(.481,.055,.016),(.0125,.0120,.022),NR),.007); f=smax(f,-cap(q,(.476,.067,.018),(.452,.086,.012),.0060,.0022),.007); f=smax(f,-(cap(q,(.512,0,-.012),(.518,0,-.065),.0045,.0025)),.010)
    mz=-.0640+.022*np.clip((x-.36)/.15,0,1)**2*0-.010*np.clip((.47-x)/.1,0,1); gp=.0016+.0040*ss(.45,.51,x); cut=np.maximum(np.abs(z-mz)-gp,.375-x); f=smax(f,-cut,.010)
    f=smin(f,cap(q,(.045,.080,.012),(.055,.108,.002),.030,.017),.04)
    e=[x-EC[0],y-EC[1],z-EC[2]]; pu,pv,pn=[e[0]*A[0]+e[1]*A[1]+e[2]*A[2] for A in(EU,EV,EN)]; r=np.sqrt(e[0]**2+e[1]**2+e[2]**2); f=smin(f,r-.0282,.026); al=np.maximum(np.sqrt(pu**2+(pv+.0140)**2)-.0265,np.sqrt(pu**2+(pv-.0085)**2)-.0250); al=np.maximum(al,-pn); f=smax(f,-al,.004)
    return f
_b=(-1.44,-1.36,-1.2,-.9,-.5,-.1,.05,.2,.30); Bt=tab(_b,(1.14,1.30,1.355,1.335,1.315,1.375,1.33,1.16,1.02),.05); Bb=tab(_b,(1.02,.80,.64,.52,.49,.54,.60,.72,.90),.05); Bw=tab(_b,(.05,.16,.235,.275,.305,.225,.18,.13,.06),.05)
def bodyf(p,stride=0):
    x,y0,z=p; y=np.abs(y0); t,b=Bt(x),Bb(x); w=Bw(x); c,h=(t+b)/2,(t-b)/2; f=(((y/w)**2.3+(np.abs(z-c)/h)**2.3)**(1/2.3)-1)*np.minimum(w,h)*.85; f=smax(smax(f,x-.29,.05),-1.43-x,.05); q=(x,y,z)
    f=smin(f,ell(q,(-1.10,.195,1.27),(.07,.035,.04)),.06); f=smin(f,cap(q,(-1.40,0,1.30),(-1.0,0,1.345),.03,.02),.05); f=smin(f,ell(q,(.02,.14,.93),(.13,.085,.26)),.08); f=smin(f,ell(q,(-1.17,.15,.90),(.21,.11,.29)),.08)
    f=smin(f,cap(q,(.04,0,1.19),(.66,0,.765),.125,.075),.10); f=smin(f,cap(q,(.08,0,.93),(.66,0,.640),.155,.080),.10); f=smin(f,cap(q,(.20,0,.76),(.60,0,.60),.035,.03),.08); f=smin(f,ell(q,(-.93,0,.58),(.18,.13,.13)),.04)
    sg=np.sign(y0)*stride if stride else 0; q=(x-sg*np.clip((.75-z)/.7,0,1)*.13,y,z)
    for P,R in((((.01,.155,.74),(.035,.150,.42),(.030,.150,.13)),(.090,.054,.037)),(((-1.08,.165,.74),(-1.30,.150,.50),(-1.23,.150,.13)),(.120,.053,.037))):
        f=smin(f,cap(q,P[0],P[1],R[0],R[1]),.06); f=smin(f,cap(q,P[1],P[2],R[1]*.86,R[2]),.03); f=smin(f,ell(q,P[1],(.056,.052,.062)),.03); f=smin(f,ell(q,P[2],(.047,.045,.050)),.025); X=P[2][0]; f=smin(f,smax(cap(q,(X+.02,.150,.075),(X+.055,.150,.0),.036,.056),-z+.0,.01),.015)
    for a,b_,r1,r2 in(((-1.41,0,1.29),(-1.49,0,1.05),.028,.020),((-1.49,0,1.05),(-1.47,0,.62),.020,.014)): f=smin(f,cap(p,a,b_,r1,r2),.02)
    return smin(f,ell(p,(-1.47,0,.50),(.035,.03,.13)),.03)
def cowf(p,stride=0): return smin(bodyf(p,stride),headf(toh(p)),.05)
def patt(P):
    "black and white hide, 1 = white"
    q=np.stack(toh((P[:,0],P[:,1],P[:,2])),1); n=fbm(P[:,0],P[:,1],P[:,2],14,4)*.016; m=fbm(P[:,0]+3,P[:,1]*1.0+7,P[:,2],3.1,3); body=ss(.10,.14,m)*(1-ss(.30,.42,P[:,0])); bl=np.interp(q[:,0],(-.05,.03,.08,.15,.25,.33,.38,.42),(.0,.012,.034,.026,.032,.050,.085,.2)); hd=ss(.004,-.004,np.abs(q[:,1]+.004)-bl+n)*(q[:,2]>-.045+.25*np.clip(q[:,0]-.34,0,1)*-3); hd=np.maximum(hd,ss(.355,.372,q[:,0]+n*1.4)); near=ss(.004,-.004,q[:,1]+n)*ss(.004,-.004,.222+.10*np.clip(-q[:,2]-.02,0,1)-q[:,0]+n*1.8+.035*vn(P[:,0]*13+4,P[:,1]*13,P[:,2]*13)); hd=np.maximum(hd,near); return np.where((q[:,0]>-.05)&(P[:,0]>.55),hd,body)
WHITE=np.array((.62,.56,.47)); BLACK=np.array((.022,.017,.014))
def hide(P):
    w=patt(P)[:,None]; g=fbm(P[:,0],P[:,1],P[:,2],9,4)[:,None]; c=WHITE*(1-.30*ss(-.1,.7,g))*w+BLACK*(1+.5*g)*(1-w); low=ss(.30,.18,P[:,2])[:,None]*.35; return c*(1-low)+np.array((.16,.12,.075))*low*w+c*low*(1-w)
def hairmat(name='coat_h',r=.42):
    M,L,b=base(name,(.5,.5,.5),r,Specular_IOR_Level=.34); L.new(A_(M,'col').outputs['Color'],b.inputs['Base Color']); return M
def skinmat():
    M,L,b=base('skin',(.3,.2,.2),.5,Coat_Roughness=.10,Subsurface_Weight=.08,Subsurface_Scale=.004); w=A_(M,'wet').outputs['Fac']; L.new(A_(M,'col').outputs['Color'],b.inputs['Base Color']); P=N_(M,'ShaderNodeNewGeometry').outputs['Position']; v=N_(M,'ShaderNodeTexVoronoi',Scale=330,Randomness=.9); L.new(P,v.inputs['Vector']); n=N_(M,'ShaderNodeTexNoise',Scale=60,Detail=8); L.new(P,n.inputs['Vector'])
    rr=mix(M,w,(.62,)*3,mix(M,n.outputs['Fac'],(.12,)*3,(.42,)*3)); L.new(rr,b.inputs['Roughness']); cw=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(w,cw.inputs[0]); cw.inputs[1].default_value=.55; L.new(cw.outputs[0],b.inputs['Coat Weight'])
    st=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(w,st.inputs[0]); st.inputs[1].default_value=.75; u=N_(M,'ShaderNodeBump',Distance=.0011,invert=True); L.new(st.outputs[0],u.inputs['Strength']); L.new(v.outputs['Distance'],u.inputs['Height']); u2=N_(M,'ShaderNodeBump',Strength=.30,Distance=.002); L.new(n.outputs['Fac'],u2.inputs['Height']); L.new(u.outputs[0],u2.inputs['Normal']); L.new(u2.outputs[0],b.inputs['Normal']); return M
def ear(sd,hm,sk,cam,n=16000,tag=False):
    nu,nv=46,25; U,V=np.meshgrid(np.linspace(0,1,nu),np.linspace(-1,1,nv),indexing='ij'); D=nrm(np.array((.40,1,-.16))); F=nrm(np.array((.22,.10,1.))-D*np.dot((.22,.10,1.),D)); W=np.cross(D,F)
    def srf(u,v):
        u=np.clip(u,0,1); w=.045*np.sin(np.pi*(.22+.76*u**.8))**.8; k=(2.75*(1-u)**2.2+.80)/w; a_=k*v*w; x_=np.sin(a_)/k; z_=(1-np.cos(a_))/k-(1-u)**2/k-.006*np.sin(np.pi*u); p=np.array((.056,.102,.000))+D*(u[...,None]*.205)+W*x_[...,None]+F*z_[...,None]+np.array((1,0,0))*(.032*u[...,None]**2)+F*(.004*np.sin(u*9+v*2))[...,None]; return fromh(p*np.array((1,sd,1)))
    P=srf(U,V).reshape(-1,3); I=np.arange(nu*nv).reshape(nu,nv); Q=np.stack((I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]),-1).reshape(-1,4); o=qmesh(P,Q,sk,'ear'); inn=np.abs(V.ravel()); c=np.array((.10,.050,.042))*(1-.5*inn[:,None]); attr(o.data,'col',c); attr(o.data,'wet',np.zeros(len(P))); o.modifiers.new('s','SOLIDIFY').thickness=.002
    r=np.random.default_rng(8+sd); u=r.random(n)**.9*.985; edge=r.random(n)<.34; v=np.where(edge,np.sign(r.random(n)-.5)*(1-r.random(n)**2*.10),r.random(n)*2-1); p=srf(u,v); du=nrm(srf(np.minimum(u+.02,1),v)-p); dv=nrm(srf(u,np.clip(v+.02,-1,1))-srf(u,np.clip(v-.02,-1,1))); nn=np.cross(du,dv); fw=(HZ)[None]; nn*=np.sign((nn*fw).sum()); front=np.where(r.random(n)<.45,1.,-1.); g=nn*front[:,None]
    d=nrm(du*.8+dv*(np.sign(v)*np.where(edge,1.1,.35))[:,None]+r.normal(size=p.shape)*.22+np.array((0,0,-.25))); L=np.where(edge,.021,np.where(front>0,.020,.008))*(.5+.8*r.random(n)); t=np.linspace(0,1,6)[None,:,None]; Q=p[:,None]+g[:,None]*.0018+L[:,None,None]*(d[:,None]*t+g[:,None]*(.40*(t-.6*t*t))+np.array((0,0,-.18))*t*t); cl=np.where((front>0)[:,None]&(~edge)[:,None],np.array((.30,.25,.20)),BLACK*1.5)*(.6+.8*r.random(n))[:,None]; hairs('earh',Q,cl,.00011,hm)
    if tag:
        c=fromh(np.array((0,0,0.)))*0+srf(np.array([.52]),np.array([.10]))[0]; f=srf(np.array([.5]),np.array([0.]))[0]; X=Vector(nrm(srf(np.array([.6]),np.array([0.]))[0]-f)); nz_=Vector(nrm(np.array(cam)-c)); nz_=(nz_*.55+Vector(HZ)*.6).normalized(); X=(X-nz_*X.dot(nz_)).normalized(); Y=nz_.cross(X)
        if Y.z<0: Y=-Y; X=-X
        R=Matrix((X,Y,nz_)).transposed().to_4x4(); tm=leather('tagm',(.42,.33,.13),(.60,.52,.30),.42,2.2); q=[box((0,-.018,0),(.040,.046,.0022),tm,.004),rod((0,0,-.006),(0,0,.0045),.0058,tm),ball((0,0,.0045),.0050,iron,(1,1,.4)),text('417',(0,-.024,.0013),.019,ink,(0,0,0),'arialbd.ttf')]
        for a in q: a.matrix_world=Matrix.Translation(Vector(c)+nz_*.012)@R@Matrix.Rotation(.10,4,'Z')@a.matrix_basis
def eyes():
    M,L,b=base('eye',(.02,.01,.006),.02,Coat_Weight=1,Coat_Roughness=.01); tc=N_(M,'ShaderNodeTexCoord').outputs['Object']; s=N_(M,'ShaderNodeSeparateXYZ'); L.new(tc,s.inputs[0]); cm=N_(M,'ShaderNodeCombineXYZ'); L.new(s.outputs[0],cm.inputs[0]); L.new(s.outputs[1],cm.inputs[1]); ln=N_(M,'ShaderNodeVectorMath',operation='LENGTH'); L.new(cm.outputs[0],ln.inputs[0]); mp=N_(M,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,2.1,1); L.new(cm.outputs[0],mp.inputs[0]); lp=N_(M,'ShaderNodeVectorMath',operation='LENGTH'); L.new(mp.outputs[0],lp.inputs[0])
    n=N_(M,'ShaderNodeTexNoise',Scale=5,Detail=8); L.new(tc,n.inputs['Vector']); ir=mix(M,n.outputs['Fac'],(.006,.003,.002),(.022,.010,.005)); k=ramp(M,.88,.95,(0,0,0),(1,1,1)); L.new(ln.outputs['Value'],k.inputs[0]); c=mix(M,k.outputs[0],ir,(.30,.22,.17)); k2=ramp(M,.52,.60,(1,1,1),(0,0,0)); L.new(lp.outputs['Value'],k2.inputs[0]); c=mix(M,k2.outputs[0],c,(.0015,.0015,.002)); L.new(c,b.inputs['Base Color'])
    for sd in(-1,1):
        m3=np.array((1,sd,1)); c=fromh(EC*m3); f=lambda v:Vector(nrm(fromh(v*m3)-H0)); u,v,n_=f(EU),f(EV),f(EN); o=ball((0,0,0),1,M,(.0246,)*3); o.data.name='eye'; bpy.ops.object.transform_apply(location=False,rotation=False,scale=False); v=n_.cross(u); o.matrix_world=Matrix.Translation(Vector(c))@Matrix((u,v,n_)).transposed().to_4x4()@Matrix.Scale(.0246,4)
def horns():
    M,L,b=base('horn',(.30,.25,.17),.42,Subsurface_Weight=.1,Subsurface_Scale=.01); a=A_(M,'t').outputs['Fac']; P=N_(M,'ShaderNodeTexCoord').outputs['Object']; n=N_(M,'ShaderNodeTexNoise',Scale=60,Detail=8); L.new(P,n.inputs['Vector']); k=ramp(M,.45,.92,(.33,.27,.18),(.022,.018,.015)); L.new(a,k.inputs[0]); L.new(mix(M,n.outputs['Fac'],mix(M,.6,k.outputs[0],(.08,.055,.035)),k.outputs[0]),b.inputs['Base Color']); w=N_(M,'ShaderNodeMath',operation='SINE'); w1=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(a,w1.inputs[0]); w1.inputs[1].default_value=95; L.new(w1.outputs[0],w.inputs[0]); w2=N_(M,'ShaderNodeMath',operation='MULTIPLY_ADD'); L.new(w.outputs[0],w2.inputs[0]); w2.inputs[1].default_value=.10; L.new(n.outputs['Fac'],w2.inputs[2]); u=N_(M,'ShaderNodeBump',Strength=.5,Distance=.0015); L.new(w2.outputs[0],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal'])
    for sd in(-1,1):
        Q=[fromh(np.array(v)*np.array((1,sd,1))) for v in((.012,.062,.040),(-.004,.092,.052),(-.028,.122,.074),(-.060,.134,.108),(-.088,.126,.140))]; o=tube(Q,(.0215,.0205,.0175,.0115,.0022),M,28,10,'horn'); n_=len(o.data.vertices)//28; attr(o.data,'t',np.repeat(np.linspace(0,1,n_),28))
def lashes(hm):
    r=np.random.default_rng(4); Q=[]
    for sd in(-1,1):
        m3=np.array((1,sd,1))
        for up,n,l in((1,150,.026),(-1,60,.012)):
            for i in range(n):
                a=r.uniform(-.0205,.0205); cv=math.sqrt(max(0,(.0265 if up>0 else .0250)**2-a*a))-(.0140 if up>0 else .0085); h=np.array(EC)+EU*a+EV*(up*cv); h=EC+nrm(h+EN*math.sqrt(max(1e-6,.0288**2-a*a-cv*cv))-EC)*.0291; d=nrm(EN*1.0+EV*up*.30+EU*(a*28+.20)+r.normal(size=3)*.09); t=np.linspace(0,1,7)[:,None]; q=h+l*r.uniform(.7,1.1)*(d*t+EV*up*(.42*t*t)-EN*(.10*t*t)); Q.append(fromh(q*m3))
    hairs('lash',np.array(Q),np.tile((.010,.007,.006),(len(Q),1)),.00022,hm,.15)
# ---------- grass, flakes ----------
def grassmat(name='blade',c=(.030,.040,.016),dry=(.125,.098,.050)):
    M,L,b=base(name,c,.42,Specular_IOR_Level=.4); o=N_(M,'ShaderNodeObjectInfo').outputs['Random']; a=A_(M,'dry').outputs['Fac']; col=mix(M,a,c,dry); n=N_(M,'ShaderNodeTexNoise',Scale=30,Detail=4); L.new(N_(M,'ShaderNodeNewGeometry').outputs['Position'],n.inputs['Vector']); col=mix(M,n.outputs['Fac'],mix(M,.5,col,(.012,.014,.006)),col); L.new(col,b.inputs['Base Color']); t=N_(M,'ShaderNodeBsdfTranslucent'); L.new(col,t.inputs[0]); mx=N_(M,'ShaderNodeMixShader'); mx.inputs[0].default_value=.35; L.new(b.outputs[0],mx.inputs[1]); L.new(t.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],M.node_tree.nodes['Material Output'].inputs[0]); return M
def blades(n,h,w,spread,seed,m,bend=.5,root=None,dirs=None,seg=7):
    r=np.random.default_rng(seed); a=r.random(n)*6.283; R=np.c_[np.cos(a),np.sin(a),np.zeros(n)]*(np.sqrt(r.random(n))*spread)[:,None] if root is None else root; H=h*(.35+.75*r.random(n)); th=r.random(n)*6.283; dr=np.c_[np.cos(th),np.sin(th),np.zeros(n)] if dirs is None else dirs; sd=np.c_[-dr[:,1],dr[:,0],np.zeros(n)]; bd=bend*(.3+1.1*r.random(n)); t=np.linspace(0,1,seg+1); Ps=[]
    for v in(-1,0,1):
        W=w*(.6+.7*r.random(n))[:,None]*(1-t[None]**2.2)*.5; ph=bd[:,None]*t[None]*1.5; ln=H[:,None]*np.sin(ph)/np.maximum(bd[:,None]*1.5,.01); fo=H[:,None]*(1-np.cos(ph))/np.maximum(bd[:,None]*1.5,.01); q=R[:,None]+dr[:,None]*fo[:,:,None]+np.array((0,0,1))*ln[:,:,None]+sd[:,None]*(W*v)[:,:,None]+np.array((0,0,1))*(abs(v)*W*.35)[:,:,None]; Ps.append(q)
    P=np.stack(Ps,2).reshape(-1,3); k=(seg+1)*3; I=(np.arange(n)[:,None,None]*k+np.arange(seg)[None,:,None]*3+np.arange(2)[None,None]).reshape(-1); Q=np.stack((I,I+1,I+4,I+3),1); o=qmesh(P,Q,m,'tuft'); attr(o.data,'dry',np.repeat((r.random(n)<.35)*r.random(n)+.10*r.random(n),k)); return o,P.reshape(n,seg+1,3,3)
def scatter(srcs,pts,rs,rot=True,seed=2):
    r=random.Random(seed); 
    for i,p in enumerate(pts): o=srcs[i%len(srcs)].copy(); S.collection.objects.link(o); o.location=p; o.scale=(rs*r.uniform(.7,1.3),)*3; o.rotation_euler=(r.uniform(-.12,.12),r.uniform(-.12,.12),r.uniform(0,6.28)) if rot else (r.uniform(0,6.28),r.uniform(0,6.28),r.uniform(0,6.28))
    for o in srcs: o.location=(0,0,-90)
def flakemat(e=5):
    M,L,b=base('ash',(.30,.006,.004),.9); P=N_(M,'ShaderNodeTexCoord').outputs['Object']; n=N_(M,'ShaderNodeTexNoise',Scale=2.2,Detail=5); L.new(P,n.inputs['Vector']); k=ramp(M,.40,.62,(0,0,0),(1,1,1)); L.new(n.outputs['Fac'],k.inputs[0]); L.new(mix(M,k.outputs[0],(.05,.0004,.0004),(1,.020,.008)),b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=e; return M
def flakes(m,n=5):
    out=[]
    for i in range(n):
        r=random.Random(i+3); bm=bmesh.new(); c=bm.verts.new((0,0,.1)); K=17; R1=[];R2=[]
        for j in range(K): a=j/K*6.283; q=.55+.35*nz.noise(Vector((math.cos(a)*1.4+i*7,math.sin(a)*1.4,0)))+r.uniform(-.10,.10); bz=lambda s:.45*nz.noise(Vector((math.cos(a)*q*s*1.8,math.sin(a)*q*s*1.8,i*3.))); R1.append(bm.verts.new((math.cos(a)*q*.5,math.sin(a)*q*.5,bz(.5)))); R2.append(bm.verts.new((math.cos(a)*q,math.sin(a)*q*(.6+.08*i),bz(1)*1.4)))
        for j in range(K): bm.faces.new((c,R1[j],R1[(j+1)%K])); bm.faces.new((R1[j],R2[j],R2[(j+1)%K],R1[(j+1)%K]))
        o=M_(bm,m,'flake'); out.append(o)
    return out
def put(srcs,pts,sizes,seed=5):
    r=random.Random(seed)
    for i,(p,s) in enumerate(zip(pts,sizes)): o=srcs[i%len(srcs)].copy(); S.collection.objects.link(o); o.location=p; o.scale=(s,)*3; o.rotation_euler=(r.uniform(0,6.28),r.uniform(0,6.28),r.uniform(0,6.28))
    for o in srcs: o.location=(0,0,-90)
def sky(top,hor,k=6,red=(0,0,0),rk=14,az=None,s=1):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; T=w.node_tree; L=T.links; b=T.nodes['Background']; g=T.nodes.new('ShaderNodeTexCoord'); x=T.nodes.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Generated'],x.inputs[0])
    def mt(op,a,b_): m=T.nodes.new('ShaderNodeMath'); m.operation=op; [L.new(v,m.inputs[i]) if not isinstance(v,(int,float)) else setattr(m.inputs[i],'default_value',v) for i,v in enumerate((a,b_))]; return m.outputs[0]
    z=mt('ABSOLUTE',x.outputs[2],0); e1=mt('POWER',2.718,mt('MULTIPLY',z,-k)); e2=mt('POWER',2.718,mt('MULTIPLY',z,-rk))
    if az: d=T.nodes.new('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; L.new(g.outputs['Generated'],d.inputs[0]); d.inputs[1].default_value=az; e2=mt('MULTIPLY',e2,mt('POWER',mt('MAXIMUM',d.outputs['Value'],0),6))
    def mx(f,a,b_,mode='MIX'):
        m=T.nodes.new('ShaderNodeMix'); m.data_type='RGBA'; m.blend_type=mode; [L.new(v,m.inputs[i]) if not isinstance(v,(int,float,tuple)) else setattr(m.inputs[i],'default_value',(*v,1) if isinstance(v,tuple) else v) for i,v in((0,f),(6,a),(7,b_))]; return m.outputs[2]
    c=mx(1.0,mx(e1,top,hor),mx(e2,(0,0,0),red),'ADD'); L.new(c,b.inputs[0]); b.inputs[1].default_value=s
def ground(m,sz,n,amp):
    a=np.linspace(-sz,sz,n); X,Y=np.meshgrid(a,a,indexing='ij'); Z=fbm(X,Y,X*0,.35,4)*amp; I=np.arange(n*n).reshape(n,n); return qmesh(np.stack((X,Y,Z),-1).reshape(-1,3),np.stack((I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]),-1).reshape(-1,4),m,'ground')
if N in('grass','clay'):
    CL=N=='clay'; az=math.radians(-47); C0=np.array((.755,-.015,.405)); CAM=C0+np.array((math.cos(az)*1.52,math.sin(az)*1.52,-.02)); sk=skinmat(); hm=hairmat()
    o=poly(cowf,(.26,0,.13),(.93,.21,1.02),.002 if not CL else .003,sk,'head',True); P=vco(o); q=np.stack(toh((P[:,0],P[:,1],P[:,2])),1); dn=fbm(P[:,0],P[:,1],P[:,2],26,3)*.0016; G=vno(o); er=np.linalg.norm(q*np.array((1,1,1))-EC*np.c_[np.ones(len(q)),np.sign(q[:,1]),np.ones(len(q))],axis=1)
    fold=.0008*np.sin((q[:,0]*.75-q[:,2]*.5)*210+4*vn(P[:,0]*14,P[:,1]*14,P[:,2]*14))*ss(.02,-.10,q[:,0])*ss(.06,-.05,q[:,2]); lid=.0009*np.sin(er*1500)*ss(.031,.035,er)*ss(.052,.038,er); P2=P+G*(dn*ss(.034,.055,er)+fold+lid)[:,None]; o.data.vertices.foreach_set('co',P2.astype('f').ravel()); o.data.update()
    bare=ss(.436,.452,q[:,0]+.010*fbm(P[:,0],P[:,1],P[:,2],30,2)+.10*np.clip(q[:,2]+.02,-.08,.03)); lidm=ss(.0350,.0310,er); inm=ss(.002,-.004,headf([q[:,0],q[:,1],q[:,2]])+0)*0
    n1=fbm(P[:,0],P[:,1],P[:,2],24,4)[:,None]; pig=ss(-.05,.25,fbm(P[:,0]+5,P[:,1],P[:,2]+2,17,3))[:,None]; nose=np.array((.30,.165,.145))*(1-pig)+np.array((.055,.045,.046))*pig; nose=nose*(1+.25*n1); under=hide(P2)*.42; c=under*(1-bare[:,None])+nose*bare[:,None]; c=c*(1-lidm[:,None])+np.array((.016,.012,.011))*lidm[:,None]; inn=ss(.008,.0,np.minimum(np.linalg.norm((np.abs(q)*np.array((1,1,0))+q*np.array((0,0,1))-np.array((.478,.057,.014)))/np.array((1,.9,1)),axis=1)-.011,1))[:,None]; ml=(ss(.0045,.0015,np.abs(q[:,2]+.0640))*ss(.365,.385,q[:,0])*(q[:,2]<-.04))[:,None]; c=c*(1-.88*ml); c=c*(1-.75*inn); attr(o.data,'col',np.clip(c,0,1)); attr(o.data,'wet',np.maximum(bare,lidm*.8))
    bd=poly(lambda p:bodyf(p)+.006,(-1.6,0,-.02),(.75,.36,1.5),.012,sk2:=mat('hidefar',(.5,.5,.5),.8),'body',True); BP=vco(bd); attr(bd.data,'col',hide(BP)); sk2.node_tree.links.new(A_(sk2,'col').outputs['Color'],sk2.node_tree.nodes['Principled BSDF'].inputs['Base Color']); eyes()
    if CL:
        world((.05,.05,.05),1); gr=mat('clay',(.45,.42,.40),.5); o.data.materials.clear(); o.data.materials.append(gr); bd.data.materials.clear(); bd.data.materials.append(gr); [ear(s,hm,gr,CAM,10) for s in(-1,1)]; horns(); area((2.2,-1.6,1.4),(.76,0,.5),30,.4); area((.3,2,1),(.76,0,.5),15,.5); shoot('clay34',tuple(CAM+np.array((0,0,.12))),(.745,0,.47),50); shoot('clayside',(.76,-1.6,.5),(.76,0,.5),50); shoot('clayfront',(2.4,-.05,.5),(.76,0,.5),50); shoot('claybody',(-.3,-5,1.0),(-.3,0,.75),50); sys.exit(0)
    # coat
    def dirf(p,g):
        h=np.stack(toh((p[:,0],p[:,1],p[:,2])),1); s=np.clip((h[:,0]-.13)/.05,-1,1)[:,None]; d=HX*s; d=d+HY*(np.sign(h[:,1])*np.clip(.6-np.abs(h[:,0]-.13)*4,0,1)*.9)[:,None]-HZ*(.55*np.clip((np.abs(h[:,1])-.05)*18,0,1))[:,None]; nk=ss(.0,-.08,h[:,0])[:,None]; return d*(1-nk)+np.array((-.45,0,-.75))*nk
    def lenf(p):
        h=np.stack(toh((p[:,0],p[:,1],p[:,2])),1); l=np.interp(h[:,0],(-.3,-.06,.02,.09,.16,.30,.42,.46),(.009,.010,.020,.017,.0125,.0115,.0075,.004)); e=np.linalg.norm(h*np.c_[np.ones(len(h)),np.sign(h[:,1]),np.ones(len(h))]-EC,axis=1); return (l+.007*ss(-.06,-.13,h[:,2])*(h[:,0]>.05))*(.40+.60*ss(.034,.062,e))
    def keep(p,g):
        h=np.stack(toh((p[:,0],p[:,1],p[:,2])),1); e=np.linalg.norm(h*np.c_[np.ones(len(h)),np.sign(h[:,1]),np.ones(len(h))]-EC,axis=1); b=ss(.436,.452,h[:,0]+.010*fbm(p[:,0],p[:,1],p[:,2],30,2)+.10*np.clip(h[:,2]+.02,-.08,.03)); return ((np.abs(h[:,2]+.0640)>.0035)|(h[:,0]<.372)|(h[:,2]>-.03))&(e>.0325+.0012*vn(p[:,0]*300,p[:,1]*300,p[:,2]*300))&(np.random.default_rng(2).random(len(p))>b*1.02)
    coat('coat',o,900000,dirf,lenf,lambda p:hide(p)*1.0,keep,.000135,hm,CAM,.42)
    coat('poll',o,260000,lambda p,g:dirf(p,g)+np.stack([vn(p[:,0]*s,p[:,1]*s,p[:,2]*s) for s in(38,40,42)],1)*1.8,lambda p:np.full(len(p),.027),lambda p:hide(p)*.95,lambda p,g:(lambda h:(np.abs(h[:,1])<.075+.02*vn(p[:,0]*40,p[:,1]*40,p[:,2]*40))&(h[:,0]<.065)&(h[:,0]>-.05)&(h[:,2]>.02))(np.stack(toh((p[:,0],p[:,1],p[:,2])),1)),.00012,hm,CAM,.75,9,7,.8)
    # whiskers
    coat('whisk',o,9000,lambda p,g:g*0+HX*.3+HY*np.sign(p[:,1])[:,None]*.5,lambda p:np.full(len(p),.034),lambda p:np.tile((.40,.36,.30),(len(p),1)),lambda p,g:(lambda h:(h[:,0]>.40)&(h[:,2]<-.03)&(np.random.default_rng(3).random(len(p))<.30))(np.stack(toh((p[:,0],p[:,1],p[:,2])),1)),.00013,hm,CAM,1.3,7,9,.2)
    ear(-1,hm,sk,CAM,22000,True); ear(1,hm,sk,CAM,22000); lashes(hm); horns()
    # wet drops on the nose, spit thread
    wt,_,wb=base('drop',(1,1,1),.0,Transmission_Weight=1,IOR=1.33); p,g=sample(o,60000,21); h=np.stack(toh((p[:,0],p[:,1],p[:,2])),1); k=(h[:,0]>.455)&(h[:,2]>-.055)&((nrm(CAM-p)*g).sum(1)>.1); p,g=p[k][:420],g[k][:420]; ico=ball((0,0,-90),1,wt,(1,1,1)); put([ico],p+g*.0001,np.random.default_rng(3).random(len(p))**3*.0007+.00022)
    # grass
    gm=grassmat(); T=[blades(46,.235,.0052,.075,i,gm,.55)[0] for i in range(9)]+[blades(16,.34,.0036,.05,40+i,gm,.35)[0] for i in range(3)]; r=np.random.default_rng(6); pts=[]
    while len(pts)<5200:
        x,y=r.uniform(-4.5,2.0),r.uniform(-3,3); d=math.hypot(x-CAM[0],y-CAM[1]); 
        if d<.55 or (d<1.15 and r.random()<.45) or (x<-1 and r.random()<.4): continue
        z=0
        v=(x-.86)*math.cos(az)+(y)*math.sin(az); w_=abs((x-.86)*math.sin(az)-y*math.cos(az)); z=-.085 if v>-.25 and w_<.16 and v<.55 else (-.03 if v>0 else 0)
        pts.append((x,y,z))
    scatter(T,pts,1.0); soil=mat('soil',(.030,.024,.016),.95,noise=14); ground(soil,30,260,.02)
    # chewing: blades held between the lips, on the camera side
    r=np.random.default_rng(12); 
    for i in range(38):
        sg_=-1 if i%4 else 1; a=fromh(np.array((r.uniform(.425,.485),sg_*r.uniform(.045,.066),-.064+r.uniform(-.004,.004)))); out=nrm(HX*r.uniform(-.1,.5)+HY*sg_*1.0+HZ*r.uniform(-.1,.9)+r.normal(size=3)*.22); l=r.uniform(.06,.17); w=r.uniform(.0028,.0050); K=9; Pq=[]
        sd=nrm(np.cross(out,(0,0,1.))+r.normal(size=3)*.3)
        for j in range(K+1): t=j/K; c_=a+out*l*t+np.array((0,0,-1.))*l*.75*t*t*r.uniform(.9,1.1); Pq+=[c_-sd*w*(1-t**3)*.5,c_+sd*w*(1-t**3)*.5]
        g_=qmesh(np.array(Pq),np.array([(2*j,2*j+1,2*j+3,2*j+2) for j in range(K)]),gm,'chew'); attr(g_.data,'dry',np.full(len(Pq),.25+r.random()*.75))
    # dew
    dw=[]; 
    for s in range(2200): x,y=r.uniform(.2,1.55),r.uniform(-.8,.6); dw.append((x,y,r.uniform(.06,.20)))
    # dew sits on real blades: rebuild a few close tufts as single objects
    for i in range(46):
        x,y=.98+r.uniform(-.30,.34),-.10+r.uniform(-.42,.30); t,BP_=blades(20,.24,.0058,.05,300+i,gm,.6); t.location=(x,y,0); k=BP_[r.integers(0,20,26),r.integers(3,8,26),1]; put([ico],k+np.array((x,y,.0008)),r.random(26)**2*.0016+.0006,i); ico.location=(0,0,-90)
    # red ash
    fm=flakemat(6); F=flakes(fm); n=330; X=np.c_[r.uniform(-1.6,1.75,n),r.uniform(-1.1,1.0,n),r.uniform(.05,1.15,n)]; d=np.linalg.norm(X-CAM,axis=1); ok=d>.38; put(F,X[ok],(r.random(n)**2.4*.0050+.0012)[ok]); p,g=sample(o,4000,31); k=(g[:,2]>.05)&((nrm(CAM-p)*g).sum(1)>0); p,g=p[k][:34],g[k][:34]; put(F,p+g*.008,r.random(len(p))**2*.0032+.0012,8)
    put(F,np.c_[r.uniform(.6,1.4,90),r.uniform(-.6,.4,90),r.uniform(.12,.20,90)],r.random(90)**2*.003+.0015,9)
    # breath
    bx=box(tuple(fromh((.505,-.04,.10))+np.array((.05,-.02,.0))),(.34,.30,.26),bm_:=bpy.data.materials.new('breath'),0); bm_.use_nodes=True; T_=bm_.node_tree; T_.nodes.clear(); ou=T_.nodes.new('ShaderNodeOutputMaterial'); sc=T_.nodes.new('ShaderNodeVolumeScatter'); T_.links.new(sc.outputs[0],ou.inputs['Volume']); sc.inputs['Color'].default_value=(.85,.9,1,1); sc.inputs['Anisotropy'].default_value=.35
    tc=T_.nodes.new('ShaderNodeTexCoord'); sp=N_(bm_,'ShaderNodeTexNoise',Scale=13,Detail=6,Distortion=1.6); T_.links.new(tc.outputs['Object'],sp.inputs['Vector']); vl=N_(bm_,'ShaderNodeVectorMath',operation='LENGTH'); T_.links.new(tc.outputs['Object'],vl.inputs[0]); fa=ramp(bm_,.02,.13,(1,1,1),(0,0,0)); T_.links.new(vl.outputs['Value'],fa.inputs[0]); nk=ramp(bm_,.45,.75,(0,0,0),(1,1,1)); T_.links.new(sp.outputs['Fac'],nk.inputs[0]); mu=mix(bm_,1.0,fa.outputs[0],nk.outputs[0],'MULTIPLY'); dd=N_(bm_,'ShaderNodeMath',operation='MULTIPLY'); T_.links.new(mu,dd.inputs[0]); dd.inputs[1].default_value=4; T_.links.new(dd.outputs[0],sc.inputs['Density'])
    # fence and trees far behind
    wd=leather('post',(.045,.037,.030),(.10,.09,.075),.85,.3); [tube([(-4.4+.15*i,-3.2+i*1.5,-.1),(-4.4+.15*i+.03,-3.2+i*1.5,.6),(-4.4+.15*i,-3.2+i*1.5,1.18)],(.055,.05,.045),wd,14,4) for i in range(6)]; [tube([(-4.4,-3.2,z),(-4.0,.5,z-.03),(-3.6,4.3,z)],(.004,)*3,iron,6,20) for z in(.45,.75,1.05)]
    sky((.0045,.0070,.0125),(.011,.014,.020),5,(.15,.008,.003),24,tuple(nrm(np.array((-.8,.25,0)))),1); area((1.05,-1.95,1.30),(.80,0,.48),82,.30,(1,.92,.82)); area((2.3,.2,.9),(1.0,-.1,.1),2,.5,(.62,.76,1)); spot((-.9,1.7,1.55),(.75,0,.5),95,34,(.55,.70,1),.6,.10); spot((-1.6,-1.2,1.3),(.7,0,.6),26,40,(.55,.70,1),.7,.12); spot((-2.6,2.4,.35),(.8,0,.3),60,40,(1,.05,.02),.8,.3)
    S.cycles.volume_bounces=0; S.render.hair_type='STRIP' if hasattr(S.render,'hair_type') else None; shoot('07_grass2',tuple(CAM),tuple(C0),50,1.42,3.2,6)
if N=='cloud':
    # volume cloud written as a real density grid
    Hc=178.; vx=.0036; ax=[np.arange(-.44,.44,vx,dtype='f'),np.arange(-.44,.44,vx,dtype='f'),np.arange(-.012,1.03,vx,dtype='f')]; X,Y,Z=ax[0][:,None,None],ax[1][None,:,None],ax[2][None,None,:]; wx=.020*np.sin(Z*7+1); wy=.016*np.sin(Z*6); r=np.sqrt((X-wx)**2+(Y-wy)**2); p=(X-wx,Y-wy,Z)
    rs=tab((0,.03,.08,.16,.30,.45,.55,.62,.70),(.150,.110,.075,.055,.050,.056,.075,.105,.12),.02)(Z); f=np.maximum(r-rs,Z-.72); f=smin(f,ell(p,(0,0,.745),(.300,.300,.140)),.05); f=smin(f,ell(p,(.02,.0,.845),(.215,.215,.130)),.06); f=smin(f,np.sqrt((r-.245)**2+((Z-.690)*1.05)**2)-.082,.04); f=smin(f,np.sqrt((r-.092)**2+(Z-.535)**2)-.022,.02); f=smin(f,ell(p,(0,0,.0),(.34,.34,.045)),.03); f=np.broadcast_to(f,(len(ax[0]),len(ax[1]),len(ax[2]))).copy()
    J=np.random.default_rng(5).random((32,32,32,3)).astype('f'); idx=np.nonzero(np.abs(f)<.13); px=np.stack([ax[i][idx[i]] for i in range(3)],1); px+=np.stack([vn(px[:,0]*9+k*9,px[:,1]*9,px[:,2]*9)*.022 for k in range(3)],1); print('band',len(px))
    def f1(q):
        I=np.floor(q).astype(np.int32); F=q-I; m=np.full(len(q),9.,'f')
        for a in(-1,0,1):
            for b in(-1,0,1):
                for c in(-1,0,1): j=J[(I[:,0]+a)&31,(I[:,1]+b)&31,(I[:,2]+c)&31]; m=np.minimum(m,((j+np.array((a,b,c),'f')-F)**2).sum(1))
        return np.sqrt(m)
    zz=px[:,2]; big=ss(.50,.66,zz); amp=.40+.60*big; a0=1-f1(px*8.); a1=1-f1(px*17.+3); a2=1-f1(px*36.+7); a3=1-f1(px*74.+11); ds=amp*(.085*(a0-.45)+.042*(a1-.45)+.021*(a2-.45)+.010*(a3-.45)); fv=f[idx]-ds; f[idx]=fv
    den=np.clip(-f/.007,0,1); cr=np.zeros_like(f); hot=np.interp(zz,(0,.03,.10,.30,.50,.60,.70,.78,.88),(.7,.5,.55,.75,1.05,1.1,.80,.30,.0)); lo=.55*(.62-a0)+.45*(.62-a1); g=ss(.055,.30,lo+.13*(hot-.8))*hot*ss(.004,-.012,fv); cr[idx]=g; print('den',den.mean(),'glow',cr.max(),cr.mean())
    xf=vdb.createLinearTransform(vx*Hc); gs=[]
    for nm,a in(('density',den),('glow',cr*den)): g=vdb.FloatGrid(0.0); g.copyFromArray(a.astype('f'),tolerance=.002); g.name=nm; g.transform=xf; g.gridClass=vdb.GridClass.FOG_VOLUME if hasattr(vdb,'GridClass') else 'fog volume'; gs.append(g)
    fp=os.path.join(OUT,'raw','c.vdb'); os.makedirs(os.path.dirname(fp),exist_ok=True); vdb.write(fp,grids=gs); V=bpy.data.volumes.new('cloud'); V.filepath=fp; vo=bpy.data.objects.new('cloud',V); S.collection.objects.link(vo); CD=300.; CX=-14.; vo.location=(CX-.44*Hc,CD-.44*Hc,-.012*Hc)
    M=bpy.data.materials.new('vc'); M.use_nodes=True; T=M.node_tree; T.nodes.clear(); L=T.links; ou=T.nodes.new('ShaderNodeOutputMaterial'); pv=T.nodes.new('ShaderNodeVolumePrincipled'); L.new(pv.outputs[0],ou.inputs['Volume']); pv.inputs['Color'].default_value=(.42,.36,.34,1); pv.inputs['Density Attribute'].default_value=''; pv.inputs['Anisotropy'].default_value=.25; md=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(A_(M,'density').outputs['Fac'],md.inputs[0]); md.inputs[1].default_value=.55; L.new(md.outputs[0],pv.inputs['Density']); g_=A_(M,'glow').outputs['Fac']; k=ramp(M,.05,1.0,(.75,.006,.003),(1,.16,.035)); k.color_ramp.elements.new(.6).color=(1,.030,.010,1); L.new(g_,k.inputs[0]); L.new(k.outputs[0],pv.inputs['Emission Color']); me_=N_(M,'ShaderNodeMath',operation='MULTIPLY'); L.new(g_,me_.inputs[0]); me_.inputs[1].default_value=.42; L.new(me_.outputs[0],pv.inputs['Emission Strength']); V.materials.append(M)
    for i in range(7): a=i/7*6.283+.3; point((CX+math.cos(a)*.17*Hc,CD+math.sin(a)*.17*Hc,.50*Hc),30000,(1,.045,.018),4)
    for i in range(5): a=i/5*6.283+.9; point((CX+math.cos(a)*.13*Hc,CD+math.sin(a)*.13*Hc,.20*Hc),12000,(1,.045,.018),3)
    d=bpy.data.lights.new('m','SUN'); d.energy=1.3; d.color=(.55,.68,1); d.angle=.02; o=bpy.data.objects.new('m',d); o.rotation_euler=(Vector((0,0,0))-Vector((-.9,.35,.75))).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
    # cow, side on and grazing
    ck=mat('hide2',(.5,.5,.5),.62); CS=1.0; c=poly(lambda p:cowf(p,1),(-1.60,-.38,-.02),(.95,.38,1.46),.010,ck,'cow'); attr(c.data,'col',hide(vco(c))); ck.node_tree.links.new(A_(ck,'col').outputs['Color'],ck.node_tree.nodes['Principled BSDF'].inputs['Base Color']); sk=skinmat(); hm=hairmat(); pre=set(S.collection.objects); [ear(s,hm,sk,(0,-5,1),2500) for s in(-1,1)]; horns()
    h_,_,_=coat('fuzz',c,260000,lambda p,g:np.tile((-.4,0,-.8),(len(p),1)),lambda p:.020+.05*(p[:,0]<-1.42)*(p[:,2]<.62),hide,lambda p,g:p[:,2]>.07,.0004,hm,None,.4,4)
    E=bpy.data.objects.new('cowroot',None); S.collection.objects.link(E); [setattr(o,'parent',E) for o in(set(S.collection.objects)-pre)|{c} if o is not E]; E.location=(.80,9.3,0); E.rotation_euler=(0,0,math.pi+.28)
    # prairie
    soil=mat('soil',(.016,.014,.010),.95,noise=3); ground(soil,140,420,.10); gf=box((0,700,-.6),(3000,1200,1),soil,0); gm=grassmat('blade',(.030,.036,.016),(.115,.088,.044)); T_=[blades(60,.42,.0065,.17,i,gm,.6)[0] for i in range(8)]; r=np.random.default_rng(6); pts=[]
    while len(pts)<15000:
        y=1.6+42*r.random()**1.7; x=r.uniform(-1,1)*(.42*y+1.2); pts.append((x,y,-.02))
    scatter(T_,pts,.68)
    # farmhouse
    cl=plk=leather('board',(.085,.082,.076),(.05,.04,.03),.8,.05); L_=cl.node_tree.links; b=cl.node_tree.nodes['Principled BSDF']; w=N_(cl,'ShaderNodeTexWave',Scale=1.6,wave_profile='SAW'); w.bands_direction='Z'; L_.new(N_(cl,'ShaderNodeNewGeometry').outputs['Position'],w.inputs['Vector']); u=N_(cl,'ShaderNodeBump',Strength=.9,Distance=.03); L_.new(w.outputs['Fac'],u.inputs['Height']); L_.new(u.outputs[0],b.inputs['Normal'])
    rf=mat('roof',(.020,.019,.020),.8); tr=mat('trim',(.13,.125,.115),.7); wg=mat('winglow',(1,.62,.27),.5,e=5); pre=set(S.collection.objects)
    box((0,0,2.7),(6.2,5,5.4),cl,0)
    bm=bmesh.new(); v=[bm.verts.new(q) for q in((-3.1,-2.5,5.4),(3.1,-2.5,5.4),(0,-2.5,7.9),(-3.1,2.5,5.4),(3.1,2.5,5.4),(0,2.5,7.9))]; [bm.faces.new([v[i] for i in q]) for q in((0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2))]; M_(bm,cl,'gable',0,False)
    for s in(-1,1): a=math.atan2(2.5,3.1); o=box((s*1.68,0,6.62),(4.35,5.8,.14),rf,0,(0,s*a,0))
    box((1.4,.8,8.0),(.6,.6,1.7),mat('brick',(.05,.03,.026),.9,noise=6),.02)
    for x,z,lit in((-1.6,4.1,0),(1.6,4.1,0),(-1.7,1.55,1),(1.7,1.55,0),(0,6.4,0)):
        box((x,-2.53,z),(1.15,.06,1.65),tr,0); box((x,-2.57,z),(.92,.03,1.42),wg if lit else mat('dkw',(.006,.008,.012),.1),0); box((x,-2.60,z),(.05,.04,1.42),tr,0); box((x,-2.60,z),(.92,.04,.05),tr,0)
        if lit: box((x-.34,-2.59,z),(.20,.01,1.40),mat('curt',(.55,.32,.14),.9,e=.6),0); box((x+.36,-2.59,z),(.16,.01,1.40),bpy.data.materials['curt'],0)
    box((0,-3.6,.25),(6.0,2.2,.3),tr,0); box((0,-3.6,2.95),(6.4,2.4,.14),rf,0,(.12,0,0)); [box((x,-4.55,1.6),(.14,.14,2.6),tr,0) for x in(-2.9,-1,1,2.9)]; box((0,-2.55,1.4),(1.0,.08,2.1),mat('door',(.03,.026,.022),.6),0)
    E2=bpy.data.objects.new('hr',None); S.collection.objects.link(E2); [setattr(o,'parent',E2) for o in set(S.collection.objects)-pre if o is not E2]; E2.location=(-9.6,41,0); E2.rotation_euler=(0,0,.30); point((-10.2,36.5,1.6),45,(1,.60,.27),.4)
    # wind pump
    wx_,wy_=-3.4,47; mt=mat('steel',(.05,.05,.052),.5,.6); [rod((wx_+sx*1.1,wy_+sy*1.1,0),(wx_+sx*.12,wy_+sy*.12,9.4),.05,mt) for sx in(-1,1) for sy in(-1,1)]
    for j in range(1,6):
        z=j*1.55; k=1.1-.98*z/9.4; [rod((wx_+a*k,wy_+b*k,z),(wx_+c_*k,wy_+d_*k,z),.022,mt) for a,b,c_,d_ in((-1,-1,1,-1),(1,-1,1,1),(1,1,-1,1),(-1,1,-1,-1))]; k2=1.1-.98*(z-1.55)/9.4; rod((wx_-k2,wy_-k2,z-1.55),(wx_+k,wy_-k,z),.016,mt)
    for i in range(16): a=i/16*6.283; box((wx_+math.cos(a)*.85,wy_-.35,9.6+math.sin(a)*.85),(1.0,.02,.22),mt,0,(.5*0,-a,0))
    box((wx_+.1,wy_+1.0,9.6),(.03,1.4,.7),mt,0); rod((wx_,wy_-.4,9.6),(wx_,wy_+1,9.6),.05,mt)
    # fence
    wd=leather('post',(.040,.034,.028),(.09,.08,.07),.85,.3); ps=[(-3.4+i*1.25+.02*i*i,12.5+i*1.0,0) for i in range(-3,14)]
    for i,q in enumerate(ps): t=random.uniform(-.05,.05); tube([(q[0],q[1],-.1),(q[0]+t,q[1],1.22+random.uniform(-.08,.08))],(.055,.047),wd,10,2)
    for z in(.45,.78,1.08): tube([(q[0],q[1]-.05,z+random.uniform(-.02,.02)) for q in ps],[.0045]*len(ps),iron,5,3)
    fm=flakemat(9); F=flakes(fm); n=150; Y_=r.uniform(1.2,14,n); put(F,np.c_[r.uniform(-1,1,n)*.36*Y_,Y_,1.1+r.uniform(-.25,.60,n)*Y_],(r.random(n)**2*.0045+.0016)*np.sqrt(Y_)*.8)
    area((-3,-3,5),(0,7,0),900,3,(.6,.74,1)); sky((.0035,.006,.013),(.012,.015,.024),5,(.17,.009,.003),13,tuple(nrm(np.array((CX/CD,1,0)))),1); spot((-6,2.0,5.5),(1.6,9.6,.7),650,22,(.62,.74,1),.8,.5); spot((-2.5,26,7.5),(1.6,9.6,.8),24000,16,(1,.05,.022),.8,1.0); area((0,60,30),(0,8,0),5000,14,(1,.05,.022))
    S.cycles.volume_bounces=1; S.render.use_motion_blur=False; spot((-32,18,16),(-9.6,41,4),26000,26,(.55,.70,1),.8,1.0); shoot('2_cloud2',(0,0,1.12),(0,100,1.12+11.5),32,10.5,8,5); os.remove(fp)
