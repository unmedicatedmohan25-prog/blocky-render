# empty sets, video 15. Each set is a function; run directly with env SC=<view> to render one still. Units metres, +z up.
# Truck along y (cab at +y, tail at -y). Crate 6.1 long, 3.35 wide, 4.27 high (20 x 11 x 14 ft), its floor on the truck bed at BED.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','slides'))
from worn import *
from v06_sets import *
BED=1.12; CL,CW,CHT=6.10,3.35,4.27; AX=1.86   # AX = height of the spacecraft axis above the crate floor
RY=Matrix.Rotation(-math.pi/2,4,'X')          # turns a lathe's z axis to +y
@once
def alum(name,c=(.50,.51,.52),ro=.24,k=1.):
    "handled aluminium: brushed, smeared, finger marks"
    M,L,b=base(name,c,ro); p=co(M,True); n=noi(M,p,2.4*k,10,.7); f=noi(M,p,26*k,8,.72); g=noi(M,p,60*k,4,.6,(1,.03,1)); r=rnd(M); col=mix(M,mix(M,.35,r,n),tuple(x*.66 for x in c),tuple(min(1,x*1.18) for x in c)); col=mix(M,rmp(M,f,.60,.74,(0,0,0),(.32,.32,.32)),col,(.22,.20,.17)); L.new(col,b.inputs['Base Color']); b.inputs['Metallic'].default_value=.90
    rr=mix(M,rmp(M,n,.36,.64),(ro*.62,)*3,(min(1,ro*1.65),)*3); rr=mix(M,rmp(M,f,.54,.74,(0,0,0),(.5,.5,.5)),rr,(.46,.46,.46)); L.new(rr,b.inputs['Roughness']); bmp(M,b,[(g,.10,.0006),(n,.18,.010/k),(f,.10,.0012)]); return M
def crate15(z0=BED,roof='on',near=True,far=True,marks=True,red=False):
    """the big crate. roof: 'on', 'pried' (planks 8..19 of 30 lifted off, light can escape), 'off' (planks stacked on the ground, +x side). dict key 'planks' = the 30 roof planks in order from the tail. near = end wall at -y, far = end wall at +y.
    returns dict of lists: near, far, roof, sides (animate or hide)"""
    A=plankm('crA',(.235,.165,.098),1,.42,1); B=plankm('crB',(.235,.165,.098),0,.42,1); C=plankm('crC',(.20,.138,.082),2,.40,1); st=metalm('strap',(.10,.10,.10),.55,.5,.6,0,3); r=random.Random(11); L,W,H=CL,CW,CHT; O=dict(near=[],far=[],roof=[],sides=[]); t=.028
    def hs(n,h): e=[0]+[ (i+r.uniform(-.10,.10))/n*h for i in range(1,n)]+[h]; return [((a+b)/2,b-a-r.uniform(.004,.013)) for a,b in zip(e,e[1:])]
    for s in(-1,1):
        I=[]
        for z,h in hs(21,H-.16):
            y0=-L/2
            while y0<L/2-.01:
                l=min(L/2-y0,r.choice((2.03,3.05,4.07,6.1)))
                if L/2-y0-l<.9: l=L/2-y0
                I.append(((s*(W/2-t/2+r.uniform(-.002,.003)),y0+l/2,z0+.08+z),(t,l-.004,h),(0,0,r.uniform(-.0005,.0005)))); y0+=l
        O['sides'].append(boxes(I,A,.002)); O['sides'].append(boxes([((s*(W/2+.035),y,z0+H/2),(.07,.115,H-.02)) for y in np.linspace(-L/2+.06,L/2-.06,7)],C,.004)); O['sides'].append(boxes([((s*(W/2+.040),0,z0+z),(.080,L,.135)) for z in(.07,H*.5,H-.07)],A,.004))
        I=[]; ys=np.linspace(-L/2+.06,L/2-.06,7)
        for i in range(6): y=(ys[i]+ys[i+1])/2; a=math.atan2(H/2-.15,1.0-.115)*(1 if i<3 else -1); [I.append(((s*(W/2+.018),y,z0+H*q),(.032,math.hypot(H/2-.17,.88),.095),(a,0,0))) for q in(.265,.735)]
        O['sides'].append(boxes(I,A,.003))
    for nm,s,on in(('near',-1,near),('far',1,far)):
        if not on: continue
        O[nm].append(boxes([((r.uniform(-.004,.004),s*(L/2-t/2+r.uniform(-.002,.003)),z0+.08+z),(W-.06,t,h)) for z,h in hs(21,H-.16)],B,.002)); xs=np.linspace(-W/2+.06,W/2-.06,4); O[nm].append(boxes([((x,s*(L/2+.035),z0+H/2),(.115,.07,H-.02)) for x in xs],C,.004)); O[nm].append(boxes([((0,s*(L/2+.040),z0+z),(W+.15,.080,.135)) for z in(.07,H*.5,H-.07)],B,.004))
        I=[]; 
        for i in range(3): x=(xs[i]+xs[i+1])/2; a=-math.atan2(H/2-.15,.96)*(1 if i<1 else -1); 
        O[nm].append(boxes([((sx*(W/2+.012),s*(L/2+.012),z0+z),(.10,.155,.16)) for sx in(-1,1) for z in(.10,H*.5,H-.10)],st,.002)); O[nm].append(boxes([((sx*(W/2-.03),s*(L/2+.083),z0+z),(.22,.006,.16)) for sx in(-1,1) for z in(.10,H*.5,H-.10)],st,.001))
        bo=proto(lathe([(0,0),(.020,0),(.020,.010),(.016,.013),(0,.013)],st,6,(0,0,-70))); [O[nm].append(pinst(bo,(sx*(W/2-.03+q),s*(L/2+.086),z0+z+w),(math.pi/2*(1 if s<0 else -1),0,.3))) for sx in(-1,1) for z in(.10,H*.5,H-.10) for q in(-.08,.05) for w in(-.05,.05)]
    # floor and roof
    O['floor']=boxes([((x,0,z0+.055),(W/15-.005,L-.02,.05)) for x in np.linspace(-W/2+W/30,W/2-W/30,15)]+[((x,0,z0-.0),(.16,L,.10)) for x in(-1.2,0,1.2)],A,.003)
    zr=z0+H; PL=[]; nl=metalm('nail',(.12,.10,.08),.7,.5,.6,0,8)
    for i,y in enumerate(np.linspace(-L/2+L/60,L/2-L/60,30)):
        o=boxes([((0,0,0),(W+.12,L/30-r.uniform(.004,.010),.032))],B,.002); nn=boxes([((x+r.uniform(-.008,.008),q*.055,.0175),(.011,.011,.005)) for x in(-W/2+.09,-.55,.55,W/2-.09) for q in(-1,1)],nl,.001); M=Matrix.Translation((r.uniform(-.01,.01),y,zr+.06))@Matrix.Rotation(r.uniform(-.003,.003),4,'Z')
        if (roof=='pried' and 7<i<20) or roof=='off':
            k=i-8 if roof=='pried' else i; M=Matrix.Translation((3.05+r.uniform(-.10,.10)+.30*(k%2),-1.6+r.uniform(-.12,.12)+.25*(k%3),.10+.036*(k//2 if roof=='pried' else k//3)))@Matrix.Rotation(math.pi/2+r.uniform(-.09,.09),4,'Z')
            if roof=='pried' and k in(4,9): M=Matrix.Translation((-W/2-.45-.06*k,-.6+.10*k,1.62))@Matrix.Rotation(.10*(k-6),4,'X')@Matrix.Rotation(-1.27,4,'Y')
        for q in(o,nn): q.matrix_world=M
        PL.append((o,nn))
    q=[x for k in PL for x in k]+[boxes([((x,0,zr+.015),(.09,L-.1,.06)) for x in(-W/2+.09,-.55,.55,W/2-.09)],A,.003)]; O['planks']=PL
    O['roof']=q
    if marks:
        k=stencilm('stenk',(.022,.020,.018),.56); rd=stencilm('stenr',(.40,.006,.010),.60) if red else k; f=-L/2-.078
        def on(s,l,sz,m,side):
            "side 0 = near end, -1 / 1 = long sides"
            o=sten(s,l,sz,m,(math.pi/2,0,0) if side==0 else (math.pi/2,0,-math.pi/2 if side<0 else math.pi/2),.0003); O['near' if side==0 else 'sides'].append(o); return o
        O['marks']=[]
        if near: on('ВЕРХ',(0,-L/2-.0065,z0+3.34),.40,rd,0); on('НЕ КАНТОВАТЬ',(0,-L/2-.0065,z0+1.62),.118,k,0); on('ОСТОРОЖНО',(0,-L/2-.0065,z0+1.42),.105,k,0); [ (lambda bm:( [bm.faces.new([bm.verts.new((x+a*.20,-L/2-.0065,z0+2.62+b_*.20)) for a,b_ in P]) for P in(((-.22,-1.4),(.22,-1.4),(.22,.2),(-.22,.2)),((-.75,.2),(.75,.2),(0,1.5)))],O['near'].append(M_(bm,rd,'arrow',0,False))))(bmesh.new()) for x in(-.30,.30)]
        for s in(-1,1): on('ВЕРХ',(s*(W/2+.004),s*1.55,z0+3.3),.34,rd,s); on('НЕ КАНТОВАТЬ',(s*(W/2+.004),-s*1.52,z0+2.75),.105,k,s)
    return O
def lunik(z0=BED,open_=True,cradle=True,nose=False,star=False):
    """spacecraft stage lying on its side along y, axis at (0,z0+AX); nose tip y 2.72, engine end y -2.35; body 2.4 across.
    open_: base cover off, engine removed: tanks, brackets and pipes show. nose: the top window of the cone is off (hole .40 x .42 at y 1.28), instrument ball in its basket inside. star: small red star on the flank. returns dict (flange, bolts)"""
    al=alum('alu',(.66,.67,.68),.27); a2=alum('alu2',(.52,.53,.53),.36); dk=metalm('dkgrey',(.055,.062,.064),.22,.42,.2,1,3); cu=metalm('copper',(.36,.17,.085),.15,.3,.9,1,4); bl=mat('void',(.004,.004,.005),.9); T=Matrix.Translation((0,0,z0+AX)); O=[]; D=dict()
    def L_(prof,m,n=144,ang=.35): o=lathe([(r,y) for r,y in prof],m,n,T@RY,'hull',ang); o.data.materials[0]=m; return o
    R=1.2; Y0=-2.35
    def cut(o,y0,w=.205,l=.21):
        bm=bmesh.new(); bm.from_mesh(o.data); K=[]
        for f_ in bm.faces:
            q=f_.calc_center_median(); K.append(f_) if (q.x/w)**2+((q.z-y0)/l)**2<1 and q.y<0 else None
        bmesh.ops.delete(bm,geom=K,context='FACES'); bm.to_mesh(o.data); bm.free()
    # skins as separate rings with real gaps
    for a,b in((Y0+.07,-1.32),(-1.31,-.42),(-.41,.30)): L_([(R-.006,a),(R,a+.004),(R,b-.004),(R-.006,b)],al)
    L_([(R-.02,Y0+.05),(R-.02,.31)],bl); cone=lambda y:(R+.0-(y-.31)/(2.18-.31)*(R-.36)); 
    for a,b in((.33,.95),(.96,1.60),(1.61,2.18)):
        q=L_([(cone(a)-.006,a)]+[(cone(y),y) for y in np.linspace(a+.004,b-.004,24 if nose and a==.96 else 2)]+[(cone(b)-.006,b)],a2 if a==.96 else al,288 if nose and a==.96 else 144)
        if nose and a==.96: cut(q,1.28)
    if nose:
        q=L_([(cone(y)-.02,y) for y in np.linspace(.31,2.18,70)],a2,288); cut(q,1.28)
        for y in(.45,.90,1.66,2.0): L_([(cone(y)-.02,y-.014),(cone(y)-.055,y-.012),(cone(y)-.055,y+.012),(cone(y)-.02,y+.014)],dk)
        tk=alum('ballm',(.74,.74,.72),.30); c0=V((0,1.34,z0+AX-.10)); ball(c0,.37,tk); [lathe([(.371,-.010),(.378,-.008),(.378,.008),(.371,.010)],a2,90,Matrix.Translation(c0)@e) for e in(RY,Matrix.Identity(4))]
        for k in range(6): a_=k/6*6.28319+.3; d=V((math.cos(a_),0,math.sin(a_))); tube([c0+V((0,-.62,0))+d*.30,c0+V((0,-.35,0))+d*.40,c0+d*.415,c0+V((0,.30,0))+d*.34],(.012,)*4,dk,10,8); rod(c0+V((0,-.62,0))+d*.30,c0+V((0,-.64,0))+d*.92,.012,dk)
        [lathe([(q-.012,y_-.010),(q+.012,y_-.010),(q+.012,y_+.010),(q-.012,y_+.010),(q-.012,y_-.010)],dk,72,Matrix.Translation(c0)@RY) for q,y_ in((.30,-.62),(.415,0.),(.345,.30))]
        for a_ in(.9,1.35,1.9,2.35): d=V((math.cos(a_),0,math.sin(a_))); lathe([(0,0),(.030,0),(.030,.018),(.012,.022),(.010,.07),(0,.07)],mat('ivory15',(.40,.36,.26),.45),28,Matrix.Translation(c0+(d+V((0,-.55,0))).normalized()*.365)@(d+V((0,-.55,0))).normalized().to_track_quat('Z','Y').to_matrix().to_4x4()); cable([c0+(d+V((0,-.55,0))).normalized()*.43,c0+d*.52+V((0,-.34,0)),c0+d*.50+V((0,-.55,0)),c0+d*.32+V((0,-.62,0))],mat('w9%d'%int(a_*10),((.16,.13,.09),(.05,.055,.05))[int(a_*10)%2],.5),.006)
        boxes([((.22*s_,.72,z0+AX+.34),(.20,.16,.13)) for s_ in(-1,1)],dk,.008); boxes([((.22*s_,.638,z0+AX+.34),(.11,.003,.03)) for s_ in(-1,1)],mat('plt',(.40,.38,.32),.5),.001)
    else: L_([(cone(y)-.02,y) for y in(.31,2.18)],bl)
    L_([(.36*math.cos(t)**.9 if t<1.57 else 0,2.19+.53*math.sin(t)) for t in np.linspace(0,1.5708,22)],al); L_([(R,.295),(R+.016,.300),(R+.016,.322),(R-.01,.335)],a2); L_([(.368,2.165),(.378,2.17),(.378,2.195),(.36,2.20)],a2); [L_([(R,y-.014),(R+.007,y-.012),(R+.007,y+.012),(R,y+.014)],a2) for y in(-1.315,-.415)]
    if star:
        bm=bmesh.new(); Q=[]; 
        for k in range(10): a_=k/10*6.28319+1.5708; q=.17 if k%2==0 else .068; y_=-.86+q*math.cos(a_); t_=2.58-q*math.sin(a_)/R; Q.append(bm.verts.new((R*1.0015*math.cos(t_),y_,z0+AX+R*1.0015*math.sin(t_))))
        c_=bm.verts.new((R*1.0035*math.cos(2.58),-.86,z0+AX+R*1.0035*math.sin(2.58))); [bm.faces.new((c_,Q[k],Q[(k+1)%10])) for k in range(10)]; M_(bm,metalm('starred',(.50,.004,.010),.30,.40,0,0,3),'star',.002,False)
    rv=proto(ball((0,0,-77),.0062,a2,(1,1,.45))); r=random.Random(5)
    def on(y,a,h=0):
        q=R if y<.31 else cone(y); n=V((math.cos(a),0 if y<.31 else .43,math.sin(a))).normalized(); return V((q*math.cos(a),y,z0+AX+q*math.sin(a)))+n*h,n
    def riv(y,a):
        p,n=on(y,a); o=rv.copy(); o.location=p; o.rotation_mode='QUATERNION'; o.rotation_quaternion=n.to_track_quat('Z','Y'); o.hide_render=o.hide_viewport=False; S.collection.objects.link(o)
    for y in(Y0+.10,-1.345,-1.285,-.445,-.385,.27,.355,.925,.985,1.575,1.635,2.15):
        n=int((R if y<.31 else cone(y))*6.28/.055); [riv(y,k/n*6.28319) for k in range(n)]
    for k in range(8):
        a=k/8*6.28319+.2
        for y in np.arange(Y0+.16,2.12,.055): nose and abs(a-1.5708)<.34 and abs(y-1.28)<.25 or (riv(y,a-.014),riv(y,a+.014))
        for a_,b_ in((Y0+.08,-1.33),(-1.30,-.43),(-.40,.29))+(((.34,1.06),(1.50,2.16)) if nose and abs(a-1.5708)<.34 else ((.34,2.16),)): P=[on(a_+(b_-a_)*q,a,.0012)[0] for q in(0,.5,1)]; tube(P,(.0024,)*3,bl,6,2)
    def patch(y,a,ly,la,m,h=.006,scr=1,rnd_=5):
        "curved access plate bolted on the skin"
        def f(u,v):
            U,Vv=2*u-1,2*v-1; ang=math.atan2(Vv,U); rr=max(abs(U),abs(Vv)); c,s=math.cos(ang),math.sin(ang); k=(abs(c)**rnd_+abs(s)**rnd_)**(-1/rnd_); return on(y+c*k*rr*ly/2,a+s*k*rr*la/2,h*(1 if rr<.97 else -.2))[0]
        sheet(f,41,41,m); 
        if scr:
            for k in range(scr): t=k/scr*6.28319; c,s=math.cos(t),math.sin(t); q=(abs(c)**rnd_+abs(s)**rnd_)**(-1/rnd_); p,n=on(y+c*q*ly*.44,a+s*q*la*.44,h); o=pinst(rv,p); o.rotation_mode='QUATERNION'; o.rotation_quaternion=n.to_track_quat('Z','Y'); o.scale=(1.3,1.3,1.1)
    for y,a,ly,la in((-1.85,2.45,.42,.34),(-1.80,.62,.34,.30),(-.86,1.35,.50,.40),(-.05,2.7,.34,.28),(.66,.75,.30,.30),(-.05,.35,.30,.26)): patch(y,a,ly,la,a2,.006,16)
    sq_=proto(boxes([((0,0,0),(.016,.016,.012))],a2,.001)); gl=mat('port',(.006,.008,.010),.05); 
    for a in(.55,1.5708,2.59,3.61,4.71,5.81):
        if nose and abs(a-1.57)<.01:
            q=[on(1.28+.215*math.cos(t),1.5708+.21/cone(1.28)*math.sin(t),.004)[0] for t in np.linspace(0,6.28319,49)]; tube(q,(.015,)*49,a2,10,2,close=False); [pinst(rv,on(1.28+.250*math.cos(t),1.5708+.245/cone(1.28)*math.sin(t),.001)[0],(-.41,0,0),1.25) for t in np.linspace(0,6.1,20)]; continue
        patch(1.28,a,.40,.42,dk,.016,20,2.6); patch(1.28,a,.29,.30,gl,.020,0,2.6)
    for a in(.95,2.15): P=[on(y,a,.022)[0] for y in np.linspace(Y0+.2,.24,14)]; tube(P,(.016,)*14,a2,12,3); [boxes([(on(y,a,.022)[0],(.075,.030,.012),(0,math.pi/2-a,0))],dk,.002) for y in np.linspace(Y0+.35,.1,7)]
    # engine end
    fl=L_([(R-.24,Y0+.06),(R-.24,Y0),(R+.045,Y0),(R+.045,Y0+.022),(R+.004,Y0+.03),(R+.004,Y0+.07)],a2,180,.3); D['flange']=fl
    sq=proto(boxes([((0,0,.009),(.021,.021,.016)),((0,0,.001),(.031,.031,.003))],metalm('boltst',(.42,.41,.38),.28,.36,.75,1,18),.0022)); D['bolts']=[]
    for k in range(130):
        a=k/130*6.28319; D['bolts'].append(pinst(sq,(1.158*math.cos(a),Y0-.001,z0+AX+1.158*math.sin(a)),(math.pi/2,-a+r.uniform(-.35,.35),0)))
    L_([(R-.24,Y0+.03),(R-.245,Y0+1.25),(R-.5,Y0+1.35)],a2); L_([(R-.24,Y0+1.3),(0,Y0+1.32)],bl)
    for y in(.30,.62,.94): L_([(R-.245,Y0+y-.02),(R-.285,Y0+y-.018),(R-.285,Y0+y+.018),(R-.245,Y0+y+.02)],a2)
    if open_:
        tk=alum('tank15',(.46,.46,.44),.20); L_([(.60*math.sin(t),Y0+.98-.60*math.cos(t)) for t in np.linspace(0.02,1.9,30)],tk); L_([(.598,Y0+.955),(.612,Y0+.965),(.612,Y0+.985),(.598,Y0+.995)],a2); L_([(0,Y0+.30),(.085,Y0+.30),(.095,Y0+.31),(.095,Y0+.345),(.055,Y0+.35),(.05,Y0+.42)],cu); [pinst(rv,(.075*math.cos(a),Y0+.298,z0+AX+.075*math.sin(a)),(math.pi/2,0,0),1.6) for a in np.linspace(0,5.5,8)]
        for k in range(4):
            a=k/4*6.28319+.42; c,s=math.cos(a),math.sin(a); p0=V((.93*c,Y0+.10,z0+AX+.93*s)); p1=V((.46*c,Y0+.22,z0+AX+.46*s)); rod(p0,p1,.026,dk); rod(V((.93*c,Y0+.72,z0+AX+.93*s)),p1,.020,dk); q=boxes([((0,0,0),(.13,.05,.16)),((-.06,.035,0),(.012,.12,.15))],dk,.006); q.matrix_world=Matrix.Translation(p1)@Matrix.Rotation(-a,4,'Y'); [pinst(sq,p1+V((u*c-w*s,-.026,u*s+w*c)),(math.pi/2,-a,0),.8) for u in(-.035,.035) for w in(-.05,.05)]
        for k,(a,rr,m) in enumerate(((.95,.012,cu),(1.25,.016,a2),(2.3,.012,cu),(3.0,.018,a2),(4.0,.012,cu),(5.2,.016,a2),(5.55,.010,cu),(4.5,.020,dk))):
            c,s=math.cos(a),math.sin(a); d=.35 if k%2 else -.4; P=[V((q*math.cos(a+w),Y0+y,z0+AX+q*math.sin(a+w))) for q,w,y in((.10,0,.33),(.26,.06*d,.20),(.52,.25*d,.22),(.74,.6*d,.30),(.88,.95*d,.46),(.90,1.2*d,.9))]; tube(P,(rr,)*6,m,14,8); j=P[2]; ball(j,rr*1.7,dk)
        cb=mat('wirecol',(.16,.13,.09),.7)
        for j in range(7): a0=3.5+j*.012; P=[V(((.90-.012*(j%3))*math.cos(a0+t),Y0+.17+.012*(j//3)+.012*math.sin(t*9+j),z0+AX+(.90-.012*(j%3))*math.sin(a0+t))) for t in np.linspace(0,2.4,16)]; tube(P,(.0055,)*16,cb if j%3 else mat('w%d'%j,(.05,.055,.05),.5),8,4)
        for t in np.linspace(.15,2.3,8): p=V((.89*math.cos(3.5+t),Y0+.18,z0+AX+.89*math.sin(3.5+t))); q=box((0,0,0),(.055,.060,.012),dk,.003); q.matrix_world=Matrix.Translation(p)@Matrix.Rotation(-(3.5+t),4,'Y')
        for a in(.2,2.0,3.35): p=V((.80*math.cos(a),Y0+.55,z0+AX+.80*math.sin(a))); q=lathe([(0,-.10),(.055,-.10),(.075,-.07),(.075,.07),(.055,.10),(0,.10)],tk,40,Matrix.Translation(p)@Matrix.Rotation(-a,4,'Y')@RY)
    if cradle:
        wd=plankm('cradle',(.15,.105,.065),0,.3,1); ft=wool('felt',(.050,.048,.044),False) if 'felt' not in bpy.data.materials else bpy.data.materials['felt']
        for y in(-1.72,.02):
            bm=bmesh.new(); n=40; A=[];
            for s in(-1,1):
                q=[bm.verts.new((x,y+s*.09,z0+.08)) for x in np.linspace(-1.35,1.35,n)]; t=[bm.verts.new((x,y+s*.09,z0+AX-math.sqrt(max(0,1.225**2-x*x)) if abs(x)<1.08 else z0+AX-.578)) for x in np.linspace(-1.35,1.35,n)]; A.append((q,t))
            for (q,t) in A: [bm.faces.new((q[i],q[i+1],t[i+1],t[i])) for i in range(n-1)]
            [bm.faces.new((A[0][1][i],A[0][1][i+1],A[1][1][i+1],A[1][1][i])) for i in range(n-1)]; [bm.faces.new((A[0][0][e],A[0][1][e],A[1][1][e],A[1][0][e])) for e in(0,-1)]; M_(bm,wd,'saddle',0,False)
            sheet(lambda u,v:V((1.216*math.cos(-math.pi/2+(u-.5)*2.2),y+(v-.5)*.21,z0+AX+1.216*math.sin(-math.pi/2+(u-.5)*2.2))),40,4,ft).modifiers.new('s','SOLIDIFY').thickness=.014
            stp=metalm('strap',(.10,.10,.10),.55,.5,.6,0,3); sheet(lambda u,v:V((1.209*math.cos(-.52+u*4.18),y+(v-.5)*.07,z0+AX+1.209*math.sin(-.52+u*4.18))),90,3,stp).modifiers.new('s','SOLIDIFY').thickness=.004
        boxes([((s*1.18,-.85,z0+.17),(.14,3.6,.14)) for s in(-1,1)],plankm('crA',(.235,.165,.098),1,.42,1),.005)
    return D
def shoe(m,l,rz,side=1,worn=0):
    "one lace-up shoe .30 long, toe towards -y"
    O=[]; so=mat('sole15',(.018,.014,.011),.7,noise=40); W=lambda t:(.036+.013*math.sin(min(1,t*1.35)*math.pi)**.8+.006*t)*(1 if t>.02 else .4)
    pr=[(0,.005,.022),(.03,.028,.045),(.10,.042,.056),(.22,.049,.064),(.38,.047,.082),(.52,.041,.104),(.66,.037,.112),(.82,.037,.104),(.94,.034,.108),(.99,.022,.106),(1,.004,.10)]
    def f(u,v):
        i=max(k for k in range(len(pr)-1) if pr[k][0]<=v+1e-9); a,b=pr[i],pr[i+1]; t=(v-a[0])/(b[0]-a[0]); w=a[1]+(b[1]-a[1])*t; h=a[2]+(b[2]-a[2])*t; an=u*6.28319; c,s_=math.cos(an),math.sin(an); q=(abs(c)**2.7+abs(s_)**2.7)**(-1/2.7); z=.020+(h-.02)/2+s_*q*(h-.02)/2; x=c*q*w*(1-.35*max(0,(z-.04)/.07)*min(1,v*2)); d=.0022*nz.noise(V((x*70,v*22,z*70+side)))+(-.0025*max(0,math.sin(v*70)) if .2<v<.36 and s_>.2 else 0); return V((x+side*.008*math.sin(v*3.1)+(d if c>0 else -d),v*.295,z+d))
    O.append(sheet(f,60,90,m,True,'shoe')); O.append(sheet(lambda u,v:(lambda P,t:V((P.x*1.10,P.y,.002+.020*t)))(f(u*.999,min(.985,max(.012,v))),0),4,4,so)) if 0 else None
    bm=bmesh.new(); A=[]
    for z in(0,.021):
        R1=[];n=30
        for sg in(1,-1):
            for k in range(n): v=k/(n-1) if sg>0 else 1-k/(n-1); i=max(q for q in range(len(pr)-1) if pr[q][0]<=v+1e-9); a,b=pr[i],pr[i+1]; t=(v-a[0])/(b[0]-a[0]); R1.append(bm.verts.new((sg*((a[1]+(b[1]-a[1])*t)*1.01+.001)+side*.008*math.sin(v*3.1),-.004+v*.303,z+(.010*max(0,.12-v)*6 if z==0 else .008*max(0,.12-v)*6))))
        A.append(R1)
    N=len(A[0]); [bm.faces.new((A[0][k],A[0][(k+1)%N],A[1][(k+1)%N],A[1][k])) for k in range(N)]; bm.faces.new(A[0]); bm.faces.new(A[1]); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); O.append(M_(bm,so,'sole',0,False)); O.append(box((side*.004,.262,.006),(.066,.075,.016),so,.004))
    E=[V((side*.006+.0245*math.cos(t),.222+.058*math.sin(t),.1085+.004*math.cos(2*t)-.010*max(0,-math.sin(t)))) for t in np.linspace(0,6.28319,41)]; O.append(tube(E,(.0036,)*41,m,8,2,close=False)); bm=bmesh.new(); bm.faces.new([bm.verts.new(q-V((0,0,.0005))) for q in E[:-1]]); O.append(M_(bm,mat('hole15',(.006,.005,.004),.9),'in',0,False)); la=mat('lace15',(.05,.04,.03),.9)
    for k in range(5): y=.098+k*.016; z=.076+k*.0085; O.append(tube([(side*.006-.017,y,z-.003),(side*.006,y+.003,z+.0055),(side*.006+.017,y+.002,z-.003)],(.0020,)*3,la,6,5))
    r=random.Random(int(l[0]*1000)); 
    for g in(-1,1): O.append(tube([(side*.006,.166,.1135),(side*.006+g*.022,.150,.115),(side*.006+g*.040,.150+r.uniform(-.01,.01),.085),(side*.006+g*(.050+r.uniform(0,.012)),.135,.035),(side*.006+g*(.058+r.uniform(0,.02)),.10+r.uniform(-.02,.02),.004)],(.0017,)*5,la,6,6))
    T=Matrix.Translation(l)@Matrix.Rotation(rz,4,'Z')
    for o in O: o.matrix_world=T@o.matrix_world
def shoes(y=2.72,z=BED+.082):
    "four pairs in a neat row at the nose end, toes outwards (+y)"
    M=[leather('shoe%d'%k,c,(.24,.16,.10),ro,3) for k,(c,ro) in enumerate((((.030,.017,.010),.30),((.012,.011,.011),.24),((.060,.032,.016),.38),((.018,.014,.012),.42)))]; r=random.Random(3)
    for k in range(4):
        for s_ in(-1,1): shoe(M[k],(-.62+.36*k+s_*.058+r.uniform(-.006,.006),y+.22+r.uniform(-.015,.015),z),math.pi+r.uniform(-.07,.07),s_)
def torch(l,to,e=40,sz=46,c=(1,.86,.64),fall=.012):
    "metal hand torch .20 long lying or held at l, shining at 'to'"
    m=metalm('torchm',(.20,.20,.19),.35,.28,.9,1,6); D=(V(to)-V(l)).normalized(); T=Matrix.Translation(l)@D.to_track_quat('Z','Y').to_matrix().to_4x4(); lathe([(0,-.17),(.016,-.17),(.018,-.165),(.018,-.02),(.017,-.015),(.030,.018),(.031,.030),(.028,.030),(.020,.012),(0,.006)],m,36,T,ang=.4); g=lathe([(0,.024),(.027,.024)],glow('torchg',(1,.88,.66),30),30,T); g.visible_shadow=False; spot(V(l)+D*.045,to,e,sz,c,.55,fall)
def worklamp(l,z,e,c=(1,.76,.46)):
    "caged drop light on a cable hanging from height z"
    m=metalm('cage',(.22,.20,.16),.45,.4,.8,1,5); x,y,b=l; cable([(x,y,z),(x+.03,y+.01,(z+b)/2),(x,y,b+.20)],mat('cab',(.012,.012,.012),.55),.006); lathe([(.010,.20),(.020,.19),(.022,.09),(.034,.08),(.034,.055),(.012,.05)],mat('rub',(.02,.018,.016),.6),24,(x,y,b)); [tube([(x+.034*math.cos(a),y+.034*math.sin(a),b+.06),(x+.052*math.cos(a),y+.052*math.sin(a),b),(x+.040*math.cos(a),y+.040*math.sin(a),b-.07),(x,y,b-.095)],(.0022,)*4,m,8,6) for a in np.linspace(0,5.24,6)]
    g=ball((x,y,b),.028,glow('wlamp',(1,.78,.48),30),(1,1,1.25)); g.visible_shadow=False; point((x,y,b),e,c,.03)
# ---------- yard ----------
def truck():
    "tired flatbed, cab at +y. bed top at BED, 2.45 wide, y -3.45..3.55"
    pt=metalm('trk',(.055,.085,.080),.52,.42,0,0,1.0,.45); fr=metalm('trkf',(.030,.030,.030),.45,.6,.2,0,2,.5); bw=plankm('bedw',(.105,.075,.050),1,.4,1); ty=metalm('tyre15',(.016,.016,.016),.0,.86,0,1,3,.75); rm=metalm('rim',(.16,.155,.14),.55,.5,.2,1,4,.4); gl=mat('port',(.006,.008,.010),.05) if 'port' not in bpy.data.materials else bpy.data.materials['port']; ch=metalm('chrome',(.42,.41,.38),.45,.24,.95,0,5)
    boxes([((x,.05,BED-.045),(2.45/12-.006,7.0,.05)) for x in np.linspace(-1.225+.102,1.225-.102,12)],bw,.004); boxes([((s*1.24,.05,BED-.06),(.05,7.05,.13)) for s in(-1,1)]+[((0,-3.47,BED-.06),(2.5,.05,.16))]+[((0,y,BED-.13),(2.4,.08,.12)) for y in np.linspace(-3.2,3.2,8)]+[((s*.43,1.6,BED-.28),(.085,10.6,.20)) for s in(-1,1)],fr,.004)
    R=.51; tr=[(.24,-.12),(.30,-.135),(.42,-.145),(.47,-.135),(R-.012,-.118),(R,-.10),(R,-.066),(R-.014,-.062),(R-.014,-.052),(R,-.048),(R,-.010),(R-.014,-.006),(R-.014,.006),(R,.010),(R,.048),(R-.014,.052),(R-.014,.062),(R,.066),(R,.10),(R-.012,.118),(.47,.135),(.42,.145),(.30,.135),(.24,.12)]; tp=proto(lathe(tr,ty,64,(0,0,-66),ang=.4)); rp=proto(lathe([(.25,.12),(.262,.128),(.25,.135),(.235,.10),(.225,.03),(.15,.02),(.115,.035),(.10,.11),(.07,.125),(0,.125)],rm,48,(0,0,-66),ang=.4)); lg=proto(lathe([(0,0),(.016,0),(.016,.022),(0,.024)],rm,6,(0,0,-66)))
    def wh(x,y,s): 
        r_=(0,s*math.pi/2,0); pinst(tp,(x,y,R-.03),(R_.uniform(0,6),0,0) if 0 else r_); pinst(rp,(x,y,R-.03),r_); [pinst(lg,(x+s*.02,y+.17*math.cos(a),R-.03+.17*math.sin(a)),r_) for a in np.linspace(0,5.5,8)]
    for y in(-2.35,-1.22): [(wh(s*1.06,y,s),wh(s*.76,y,s)) for s in(-1,1)]; rod((-.8,y,R-.03),(.8,y,R-.03),.075,fr); ball((0,y,R-.03),.17,fr)
    for s in(-1,1): wh(s*1.0,5.95,s); boxes([((s*.92,-3.02,.56),(.50,.012,.55),(.05,0,0))],mat('flap',(.014,.014,.014),.7),.003); boxes([((s*1.0,-3.51,BED-.20),(.24,.05,.10))],fr,.006); [lathe([(0,0),(.036,0),(.040,.006),(.030,.020),(0,.026)],mat('tail',(.10,.010,.008),.2),30,Matrix.Translation((s*1.0+q,-3.536,BED-.20))@Matrix.Rotation(math.pi/2,4,'X')) for q in(-.055,.055)]
    boxes([((0,-3.505,BED-.24),(.34,.008,.16))],metalm('plate',(.30,.28,.20),.5,.5,0,0,5),.002); boxes([((0,-3.62,.58),(2.3,.10,.13))],fr,.01); [boxes([((s*.55,-3.55,.74),(.07,.14,.32))],fr,.005) for s in(-1,1)]
    # cab, bonnet, wings
    def loft(sec,m,n=48,e=5.):
        def f(u,v):
            k=v*(len(sec)-1); i=min(int(k),len(sec)-2); t=k-i; a,b=[V(q[:4]) if 0 else q for q in(sec[i],sec[i+1])]; q=[a[j]+(b[j]-a[j])*t for j in range(6)]; y,w,zb,zt,tw,ee=q; an=u*6.28319; c,s=math.cos(an),math.sin(an); kk=(abs(c)**ee+abs(s)**ee)**(-1/ee); z=(zb+zt)/2+s*kk*(zt-zb)/2; h=(z-zb)/(zt-zb); return V((c*kk*w*(1-(1-tw)*max(0,h-.5)*2),y,z))
        return sheet(f,n*2,len(sec)*7-6,m,True)
    loft([(3.72,.90,.72,2.40,.92,8),(3.74,1.02,.68,2.52,.92,7),(4.3,1.04,.66,2.58,.90,7),(4.95,1.04,.66,2.54,.88,7),(5.30,1.03,.68,2.30,.88,7),(5.52,1.0,.70,1.72,.92,7),(5.54,.9,.8,1.6,.92,7)],pt); loft([(5.3,.80,.82,1.66,.80,4.5),(6.2,.74,.80,1.62,.78,4),(6.85,.64,.78,1.52,.76,4),(7.02,.54,.82,1.42,.8,4),(7.04,.3,.9,1.3,.8,4)],pt)
    for s in(-1,1):
        def f(u,v,s=s): t=(v-.5)*2; a=math.pi*(u*1.06-.03); q=.66*(1+.0*u); return V((s*(.66+.50*v**.9 if 0 else .68+.24+t*.24+.0),5.95-math.cos(a)*q,.52+math.sin(a)**.75*.60 if math.sin(a)>0 else .50))+V((0,0,-.10*t*t*(1 if s*t>-9 else 0)))
        o=sheet(f,50,16,pt); o.modifiers.new('s','SOLIDIFY').thickness=.02; lathe([(0,0),(.10,0),(.115,-.02),(.11,-.10),(.05,-.17),(0,-.18)],pt,36,Matrix.Translation((s*.74,6.86,1.12))@RY); lathe([(0,.012),(.05,.010),(.098,0),(.108,-.004),(.108,-.012)],ch,36,Matrix.Translation((s*.74,6.865,1.12))@RY)
        boxes([((s*1.045,4.45,1.98),(.012,.86,.52),(0,-s*.10,0))],gl,.02); boxes([((s*1.07,4.45,1.05),(.02,1.0,.03))],pt,.004); rod((s*1.04,5.1,2.05),(s*1.32,5.2,2.05),.010,fr); boxes([((s*1.34,5.2,2.05),(.16,.03,.24))],fr,.01)
    boxes([((0,5.36,2.02),(1.55,.012,.50),(-.38,0,0))],gl,.02); boxes([((0,3.715,2.05),(1.2,.012,.42))],gl,.02); boxes([((x,7.05,1.12),(.035,.02,.50)) for x in np.linspace(-.42,.42,11)]+[((0,7.18,.68),(2.1,.07,.18))],ch,.006)
def tie(z0=BED):
    "chains over the crate"
    st=metalm('strap',(.10,.10,.10),.55,.5,.6,0,3); W=CW/2+.09; H=z0+CHT+.17
    for y in(-1.95,1.95): sheet(lambda u,v:(lambda P:(lambda k:V(P[min(int(k),2)]).lerp(V(P[min(int(k),2)+1]),k-min(int(k),2)))(u*3)+V((0,(v-.5)*.07,0)))([(-1.27,y,BED-.10),(-W,y,H-.02),(W,y,H-.02),(1.27,y,BED-.10)]),61,2,st).modifiers.new('s','SOLIDIFY').thickness=.006
def carwreck(l,rz,seed=0,c=(.10,.115,.11)):
    "rusted saloon shell without wheels, 4.5 long"
    m=metalm('wreck%d'%seed,c,.92,.6,0,1,.9,.5); gl=mat('hole',(.004,.004,.005),.6) if 'hole' not in bpy.data.materials else bpy.data.materials['hole']; K=[(-2.25,.55,.35,.62),(-2.2,.78,.24,.84),(-1.7,.86,.20,.93),(-1.05,.88,.20,.98),(-.75,.88,.20,1.20),(-.25,.88,.20,1.47),(.45,.88,.20,1.50),(1.0,.88,.20,1.25),(1.25,.87,.20,1.02),(1.8,.82,.22,.96),(2.15,.72,.26,.84),(2.25,.5,.35,.62)]
    def f(u,v):
        k=v*(len(K)-1); i=min(int(k),len(K)-2); t=k-i; y,w,zb,zt=[K[i][j]+(K[i+1][j]-K[i][j])*(t*t*(3-2*t) if j else t) for j in range(4)]; a=u*6.28319; c_,s=math.cos(a),math.sin(a); e=4.5; q=(abs(c_)**e+abs(s)**e)**(-1/e); z=(zb+zt)/2+s*q*(zt-zb)/2; x=c_*q*w; x*=1-.24*max(0,(z-.92)/.55); p=V((x,y,z)); d=.05*nz.noise(p*2.1+V((seed,0,0)))+.02*nz.noise(p*6); 
        for yy in(-1.35,1.40): 
            r=math.hypot(y-yy,z-.32); x*=1-.16*max(0,1-(r/.40)**6) if r<.40 else 1
        return V((x+d*(1 if x>0 else -1),y,z+d*.6))
    o=sheet(f,130,200,m,True,'wreck'); o.data.materials.append(gl)
    for p in o.data.polygons:
        x,y,z=p.center
        if (.98<z<1.36 and abs(x)>.5 and(-.62<y<-.02 or .08<y<.78)) or (1.04<z<1.40 and abs(x)<.60 and(-.95<y<-.38 or .72<y<1.12)): p.material_index=1
        for yy in(-1.35,1.40):
            if math.hypot(y-yy,z-.32)<.37 and abs(x)>.5: p.material_index=1
    ch=metalm('chrome',(.42,.41,.38),.45,.24,.95,0,5); B=[tube([(-.85,s*2.10,.48),(-.6,s*2.33,.46),(0,s*2.38,.45),(.6,s*2.33,.46),(.85,s*2.10,.48)],(.03,.05,.055,.05,.03),ch,12,6) for s in(-1,1)]+[lathe([(0,.01),(.075,.006),(.09,-.01),(.09,-.03)],gl if s>0 else ch,30,Matrix.Translation((s*.60,2.20,.70))@RY) for s in(-1,1)]
    T=Matrix.Translation(l)@Euler((0,0,rz)).to_matrix().to_4x4()
    for q in B+[o]: q.matrix_world=T@q.matrix_world
def ground15(x,y):
    p=V((x,y,0)); d=0
    for c in(-1.0,1.0,-3.9,-2.0): q=abs(x-c-.18*math.sin(y*.33+c)); d-=.075*math.exp(-(q/.15)**2)*(.6+.7*nz.noise(V((c,y*.9,3)))); d+=.035*math.exp(-((q-.27)/.10)**2)
    return .060*nz.noise(p*.42)+.030*nz.noise(p*1.7)+.014*nz.noise(p*6)+.006*nz.noise(p*17)+d
def yard(roof='pried',near=True,mood='night',mist=.020,craft=False):
    """fenced salvage yard 19 x 27 m, truck and crate in the middle, ground z about 0 with real puddles.
    Standing: x -4.6..-1.9 along the crate's left side, y -7..4 ; behind the tail x -1.5..1.5, y -7..-4.3 ; right side x 2..5 (lifted roof planks are stacked at x 2.9..3.5). On the truck beside the crate there is no room."""
    r=random.Random(21); md=metalm('mud',(.075,.058,.042),0,.80,0,0,.7); b=md.node_tree.nodes['Principled BSDF']; g=rockm('mud2',(.040,.031,.023),1.5)
    sheet(lambda u,v:V((-14+28*u,-16+36*v,ground15(-14+28*u,-16+36*v))),420,540,g); wa=mat('water',(.006,.006,.006),.03); wa.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.33; box((0,2,-.040),(28,36,.004),wa,0); pebbles(rockm('lime2r',(.12,.11,.095),1.5),700,lambda r:(lambda x,y:(x,y,ground15(x,y)-.004))(r.uniform(-6,6),r.uniform(-11,3)),(.010,.055),4)
    fw=plankm('fence',(.120,.095,.070),2,.48,1); I=[]; 
    def fence(a,b,h=3.05):
        a,b=V(a),V(b); n=int((b-a).length/.185); d=(b-a).normalized(); z=math.atan2(d.y,d.x)
        for i in range(n):
            if r.random()<.012: continue
            q=a.lerp(b,(i+.5)/n); hh=h+r.uniform(-.09,.05); I.append(((q.x,q.y,hh/2-.02),(.178,.026,hh),(r.uniform(-.006,.006),r.uniform(-.008,.008),z+r.uniform(-.02,.02))))
        nrm=V((-d.y,d.x,0)); [I.append((tuple(a.lerp(b,(i+.5)/k)+nrm*sg*.05+V((0,0,1.55))),(.11,.10,3.2),(0,0,z))) for k in(int((b-a).length/2.6),) for i in range(k) for sg in(1,)]
        R=[((a+b)/2)+nrm*.03+V((0,0,q)) for q in(.5,2.55)]; J.extend([(tuple(q),((b-a).length,.045,.10),(0,0,z)) for q in R])
    J=[]; fence((-9.5,-12,0),(-9.5,13.5,0)); fence((-9.5,13.5,0),(9.5,13.5,0)); fence((9.5,13.5,0),(9.5,-12,0)); boxes(I,fw,.002,'fence'); boxes(J,plankm('fence2',(.120,.095,.070),0,.48,1),.003)
    wr=metalm('wire',(.10,.095,.09),.75,.5,.7,0,5); [tube([(x if x0 is None else x0,y if y0 is None else y0,3.25+.13*k+.03*math.sin((x or 0)*2.+(y or 0)*2.+k)) for x,y in [(q,q) for q in np.arange(-9.5 if y0 else -12,9.6 if y0 else 13.6,.65)]],(.003,)*len(np.arange(-9.5 if y0 else -12,9.6 if y0 else 13.6,.65)),wr,5,2) for x0,y0 in((-9.5,None),(None,13.5),(9.5,None)) for k in range(3)]
    truck(); Cr=crate15(BED,roof,near); 
    if roof=='on': tie()
    lw=plankm('ladw3',(.19,.135,.080),2,.4,1); lr=plankm('ladw2',(.19,.135,.080),0,.4,1)
    if roof!='on':
        for x,y,rz,t in((.95,-4.45,0,.225),(-3.05,.9,-math.pi/2,.235)): T=Matrix.Translation((x,y,ground15(x,y)-.03))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(-t,4,'X'); a=boxes([((s_*.21,0,2.95),(.036,.075,5.9)) for s_ in(-1,1)],lw,.004); b=boxes([((0,0,.32+.30*k),(.42,.030,.042)) for k in range(19)],lr,.003); a.matrix_world=T; b.matrix_world=T
    # scrap
    ty=metalm('tyre15',(.016,.016,.016),.0,.86,0,1,3,.75); tp=[o for o in bpy.data.objects if o.hide_render and o.type=='MESH' and o.data.materials and o.data.materials[0]==ty][0]
    def stack(x,y,n): [pinst(tp,(x+r.uniform(-.06,.06),y+r.uniform(-.06,.06),ground15(x,y)+.14+k*.272),(r.uniform(-.03,.03),r.uniform(-.03,.03),0),r.uniform(.68,.76) if 0 else .92) for k in range(n)]
    for x,y,n in((-7.9,-1.2,6),(-7.0,-.3,4),(-8.3,.1,7),(-7.5,.9,3),(7.4,-3.2,5),(8.2,-2.4,7),(7.9,5.5,6)): stack(x,y,n)
    pinst(tp,(-6.55,-1.55,.44),(1.32,0,.6),.92); dr=[proto(lathe([(0,.86),(.27,.86),(.285,.885),(.295,.885),(.295,.86),(.290,.60),(.303,.585),(.290,.57),(.290,.31),(.303,.295),(.290,.28),(.293,.01),(.285,0),(0,0)],metalm('drum%d'%i,c,.75,.5,.1,1,1.2,.4),56,(0,0,-60),wob=.008)) for i,c in enumerate(((.05,.075,.09),(.10,.09,.05),(.055,.065,.055)))]
    for x,y,k,ro in((-6.2,3.6,0,0),(-6.9,3.9,1,0),(-6.4,4.35,2,0),(-6.55,3.95,1,'t'),(5.9,-5.6,2,0),(6.6,-5.4,0,0),(6.2,1.4,1,0),(6.9,1.6,0,0)): pinst(dr[k],(x,y,ground15(x,y)+(.89 if ro=='t' else 0)),(0,0,r.uniform(0,6)))
    pinst(dr[1],(4.6,-6.9,ground15(4.6,-6.9)+.29),(math.pi/2,0,.7)); carwreck((-6.7,7.6,.02),.35,0); carwreck((6.7,8.6,.0),-.5,1,(.13,.055,.035)); carwreck((6.8,8.5,1.24),-.42,2,(.10,.10,.085)); carwreck((-7.1,-5.6,.05),1.45,3,(.075,.09,.10))
    ru=metalm('pipe',(.09,.08,.07),.9,.6,.2,1,2); [rod((8.4-.12*k,-7+r.uniform(-.4,.2),.10+.10*(k%3)),(8.5-.13*k,-1+r.uniform(-.4,.4),.12+.10*(k%3)),.05,ru) for k in range(9)]
    cg=metalm('corr',(.13,.135,.13),.7,.5,.5,0,1.1); [ (lambda o:setattr(o,'matrix_world',Matrix.Translation((x,13.0-k*.12,.0))@Matrix.Rotation(-.16-.03*k,4,'X')@Matrix.Rotation(.05*(k-1),4,'Y')))(sheet(lambda u,v:V(((u-.5)*.9,.016*math.sin(u*75),v*2.3)),150,8,cg)) for k,x in enumerate((-3.2,-2.7,2.4,3.4))]
    # pole, lamp, wires, roofs beyond the fence
    pw=plankm('postw',(.11,.080,.055),2,.5); rod((-8.9,11.2,0),(-8.85,11.2,8.2),.13,pw,.10); rod((9.9,3.0,0),(9.9,3.0,8.6),.13,pw,.10); blk=mat('cab',(.012,.012,.012),.55) if 'cab' not in bpy.data.materials else bpy.data.materials['cab']
    boxes([((-8.85,11.2,7.7),(1.9,.10,.12)),((9.9,3.0,8.1),(.10,1.9,.12))],pw,.004); [cable([V((-8.85+q,11.2,7.85)).lerp(V((9.9,3+q,8.25)),t)-V((0,0,1.1*math.sin(t*3.1416))) for t in np.linspace(0,1,12)],blk,.012,6,3) for q in(-.8,0,.8)]
    bd=rockm('adobe',(.13,.105,.085),.5,False); boxes([((x,y,h/2),(w,6,h)) for x,y,w,h in((-15,21,9,5.2),(-5,24,8,6.6),(4.5,22,7,4.8),(13,24,9,7.4),(18,8,8,6),(-18,6,8,5.6))],bd,.02); [box((x,18.9 if y>18 else y,z),(.9,.02,1.0),glow('win15',(1,.62,.30),3 if mood=='night' else .3),0) for x,y,z in((-13.4,20,4.0),(5.5,20,3.9))]
    # close to the lens: old bumper and chain on the left, rope of the roof hoist
    worklampx=(-.2,-.9,BED+3.72)
    pinst(dr[0],(-5.25,-6.75,ground15(-5.25,-6.75)),(0,0,1.)); pinst(tp,(-4.95,-7.35,ground15(-4.95,-7.35)+.40),(1.22,.10,-.35),.92); [pinst(tp,(4.42,-7.15,ground15(4.42,-7.15)+.13+.27*k),(.03*k,.02,0),.92) for k in range(2)]
    if craft: lunik()
    if mood=='flood':
        en=metalm('shade',(.030,.050,.040),.35,.3,0,1,3)
        for x,y in((-10.4,-7.5),(-10.4,2.0),(-10.4,11.0)):
            rod((x,y,0),(x,y,7.6),.085,en,.06); tube([(x,y,7.4),(x+.2,y,7.95),(x+1.2,y,8.05)],(.035,)*3,en,12,8); lathe([(0,.16),(.07,.15),(.12,.08),(.30,0),(.29,.004),(.10,.075)],en,40,(x+1.3,y,7.93)); ball((x+1.3,y,7.93),.10,glow('lampw',(1,.95,.86),90),(1,1,.8)).visible_shadow=False; spot((x+1.3,y,7.86),(x+7.5,y*.35-1.,0),8000 if y<5 else 4500,125,(1,.95,.86),.5,.05)
        spot((8.8,12.2,8.5),(1,-1,2.6),1500,60,(.48,.64,1),1,.35)
    if mood in('night','flood'):
        sky((.016,.020,.028),(.004,.006,.011),(.030,.034,.042),1.,.7); lit=mood=='night'; en=metalm('shade',(.030,.050,.040),.35,.3,0,1,3); rod((-8.7,11.1,7.2),(-7.2,9.6,7.35),.030,wr); lathe([(.03,.22),(.05,.16),(.24,.06),(.30,0),(.29,.004),(.22,.055),(.03,.15)],en,40,(-7.2,9.6,7.1)); ball((-7.2,9.6,7.10),.07,glow('lampy',(1,.80,.55),40)).visible_shadow=False; spot((-7.2,9.6,7.05),(-3.2,-2.5,0),3000 if lit else 900,112,(1,.80,.55),.8,.07)
        if roof!='on':
            for y,e in((-1.0,1700),(1.2,1700)): worklamp((.35,y,BED+3.70),BED+CHT+.05,e)
        spot((8.8,12.2,8.5),(1,-1,2.6),2600,60,(.48,.64,1),1,.35); spot((-6.5,-11.5,4.2),(0,-2.5,3.0),420,60,(.62,.74,1),1,.5)
        fog(mist,(0,2,5.4),(27,35,11))
    else:
        sky((.62,.33,.17),(.045,.085,.17),(.34,.25,.24),.62,0.,1.8); w=S.world.node_tree; sun((-.55,1,-.16),2.4,(1,.66,.42),3.); area((3,-14,7),(0,-2,2.5),1500,8,(.62,.74,1)); fog(mist,(0,2,3.5),(27,35,7),(.95,.92,.95),.6); mt=rockm('mount',(.05,.055,.075),.002,False); sheet(lambda u,v:V(((u-.5)*9000,5200+v*900,(v**1.0)*(260+1250*math.exp(-abs((u-.62)/.085)**1.25)+820*math.exp(-abs((u-.40)/.13)**1.8)+60*nz.noise(V((u*20,3,0)))+25*nz.noise(V((u*80,v*4,0)))))),300,12,mt)
    return Cr
def inside(near=True,far=True,roof='off',nose=False,star=False):
    """crate opened, spacecraft lit by hand torches and one drop light. Crate floor at z BED+.08.
    Standing (socks, single file): side aisles x +-1.45, only .45 wide, y -2.9..2.9 ; nose end y 2.75..3.0 ; engine end y -2.95..-2.45, x -1.2..1.2"""
    C=crate15(BED,'on' if roof=='on' else 'off',near,far,False); 
    if roof!='on': [setattr(o,'hide_render',True) for o in C['roof']]; shoes()
    D=lunik(nose=nose,star=star); z=BED+.08; wd=plankm('ladw',(.19,.135,.080),2,.3,1); 
    for sx,ys in((-1.36,1),(1.30,-1)):
        y=ys*2.80 if ys>0 else -2.72; T=Matrix.Translation((sx,y,z))@Matrix.Rotation(.07*ys,4,'X'); a=boxes([((s*.19,0,2.25),(.032,.065,4.5)) for s in(-1,1)],wd,.004); b=boxes([((0,0,.32+.29*k),(.38,.026,.036)) for k in range(14)],plankm('ladw2',(.19,.135,.080),0,.3,1),.003); a.matrix_world=T; b.matrix_world=T
    cable([(1.42,2.6,z+4.1),(1.52,2.4,z+2.4),(1.45,2.0,z+.6),(1.35,1.2,z+.015),(1.45,.2,z+.012),(1.38,-1.0,z+.012),(1.5,-2.2,z+.015)],mat('cab',(.012,.012,.012),.55),.007)
    sky((.012,.016,.024),(.004,.006,.011),(.022,.026,.034),1.,.6); return C,D
def seal(l,cut=False,sc=1.):
    "plastic seal on twisted wire, hung at l, facing -y. .034 wide"
    rd=leather('sealred',(.50,.004,.010),(.62,.10,.08),.30,3); w=metalm('sealw',(.42,.40,.36),.15,.25,.95,0,20); O=[lathe([(0,-.005),(.0150,-.005),(.0172,-.003),(.0172,.003),(.0150,.005),(.0132,.0052),(.0126,.0036),(0,.0036)],rd,48,Matrix.Rotation(math.pi/2,4,'X'),wob=.0010)]
    st=[(-.0068,0),(-.0034,-.0045),(.0034,-.0045),(.0068,0),(0,.0076)]; bm=bmesh.new(); P=[]
    for k in range(10): a=k/10*6.28319+1.5708; r=.0085 if k%2==0 else .0036; P.append(bm.verts.new((r*math.cos(a),-.0044,r*math.sin(a))))
    bm.faces.new(P); O.append(M_(bm,rd,'star',.0014,False)); O+=[box((x,-.0040,-.0098),(.0009,.0012,.0024),rd,.0002) for x in np.linspace(-.006,.006,6)]
    cy,cz,cr=(.045-.012)/sc,(.185-.078)/sc,.0145/sc   # the locking rod the wire is looped round
    for s in(-1,1): O.append(tube([(s*.004,0,.012),(s*.0055,.0005,.022),(-s*.0035,.002,.033),(s*.0035,.004,.044),(-s*.003,.008,.055),(0,cy-s*cr*.8,cz-cr*.75),(0,cy-s*cr,cz),(0,cy-s*cr*.7,cz+cr*.72),(0,cy,cz+cr)],(.0011,)*9,w,10,10))
    O+=[tube([(s*.004,0,-.014),(s*.007,-.002,-.028),(s*.002,-.005,-.040)],(.0011,)*3,w,10,8) for s in(-1,1)]
    T=Matrix.Translation(l)@Matrix.Rotation(.12,4,'Y')@Matrix.Scale(sc,4)
    for o in O: o.matrix_world=T@o.matrix_world
    return O
def pliers(l,rot):
    "wire cutters, jaws open towards +x (bite at +.055), .19 long; needs a hand, so no still shows them loose"
    st=metalm('plst',(.17,.17,.165),.35,.28,.92,1,14); gp=leather('grip',(.030,.026,.024),(.10,.085,.07),.55,3); O=[]
    for s in(-1,1):
        O.append(tube([(.060,s*.010,0),(.040,s*.0165,0),(.018,s*.012,0),(0,s*.002,0),(-.020,-s*.010,0)],(.0018,.0060,.0085,.0095,.0065),st,14,8)); O.append(tube([(-.018,-s*.0095,0),(-.055,-s*.020,0),(-.10,-s*.023,0),(-.132,-s*.019,0)],(.0060,.0082,.0085,.0070),gp,16,8))
    O.append(lathe([(0,-.0115),(.010,-.0115),(.0105,-.010),(.0105,.010),(.010,.0115),(0,.0115)],st,28)); T=Matrix.Translation(l)@Euler(rot).to_matrix().to_4x4()
    for o in O: o.matrix_world=T@o.matrix_world
    return O
def engine_bay():
    """close work at the engine end of the stage: open base with tanks and brackets, 130 square bolts, plastic seal on its wire, cutters.
    Face of the flange y -2.35; hands and tools come from y < -2.4. Seal hangs at SEALP"""
    C,D=inside(True,True); [setattr(o,'visible_camera',False) for o in C['near']]; a=math.radians(-118); c=V((0,-2.35,BED+AX)); B=[k for k in range(130)]; P=c+V((.87*math.cos(a),0,.87*math.sin(a))); 
    lug=metalm('dkgrey',(.055,.062,.064),.22,.42,.2,1,3); rod(P+V((-.12,.045,.185)),P+V((.16,.045,.185)),.013,lug); boxes([(P+V((s*.10+.02,.055,.185)),(.022,.09,.055)) for s in(-1,1)],lug,.004); O=seal(P+V((0,.012,.078)),sc=1.35); return P,O
def strip(l,to,e,w,h,c=(1,.80,.55)):
    "long soft source that gives the metal a clean highlight; never seen by the camera"
    d=bpy.data.lights.new('strip','AREA'); d.shape='RECTANGLE'; d.size=w; d.size_y=h; d.energy=e; d.color=c; o=bpy.data.objects.new('strip',d); o.location=l; o.rotation_euler=(V(to)-V(l)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False; return o
def eng_light():
    torch((-1.15,-3.10,BED+2.95),(.05,-1.9,BED+1.75),150,58,(1,.88,.70)); torch((.95,-2.75,BED+.13),(-.1,-1.6,BED+1.5),36,75,(1,.80,.55)); strip((-1.45,-2.95,BED+2.2),(0,-2.3,BED+1.85),26,.25,1.6); strip((1.45,-2.95,BED+3.2),(0,-2.3,BED+1.9),16,.25,1.4,(.50,.66,1)); point((.45,-1.95,BED+AX+.62),7,(1,.80,.55),.05); fog(.010,(0,0,BED+2.2),(3.2,6.3,4.0))
def v_inside():
    C,D=inside(star=True); [setattr(o,'visible_camera',False) for o in C['far']]; torch((-1.30,2.92,BED+3.0),(.05,1.6,BED+1.75),150,62); torch((1.30,1.95,BED+.13),(.65,.6,BED+1.4),60,75,(1,.80,.54)); worklamp((.95,-1.55,BED+3.55),BED+4.2,170); strip((-1.45,1.6,BED+3.7),(0,.8,BED+1.9),60,.25,2.6); strip((1.45,2.9,BED+3.0),(.2,1.0,BED+1.9),34,.25,1.8,(.50,.66,1)); fog(.018,(0,0,BED+2.2),(3.2,6.3,4.0))
def v_inside_top():
    C,D=inside(star=True); torch((-1.40,-1.9,BED+3.25),(.1,-.4,BED+2.6),130,72); worklamp((1.22,1.3,BED+3.35),BED+4.2,120); strip((-1.4,-.6,BED+3.9),(0,-.6,BED+2),70,.25,3.2); strip((1.4,-2.4,BED+4.3),(.2,-1.2,BED+2),45,.25,2.0,(.50,.66,1)); fog(.014,(0,0,BED+2.2),(3.2,6.3,4.0))
def v_nose():
    C,D=inside(nose=True); torch((-.30,1.50,BED+AX+1.50),(.05,1.24,BED+AX+.35),120,34,(1,.92,.78)); worklamp((1.0,2.5,BED+3.6),BED+4.2,30); spot((-1.4,2.9,BED+3.9),(0,1.2,BED+2.6),30,60,(.50,.66,1),1,.12); point((.30,.80,BED+AX+.38),26,(1,.85,.62),.03); fog(.016,(0,0,BED+2.2),(3.2,6.3,4.0))
def v_shoes():
    C,D=inside(nose=True); [setattr(o,'visible_camera',False) for o in C['far']]; worklamp((-.95,2.35,BED+3.3),BED+4.2,120); strip((1.45,2.9,BED+1.6),(.1,2.0,BED+1.6),30,.25,1.6); torch((1.25,3.02,BED+1.15),(-.05,2.90,BED+.05),70,70,(1,.84,.60)); spot((1.5,-1,BED+3.9),(0,1.8,BED+2.4),60,60,(.50,.66,1),1,.12); fog(.018,(0,0,BED+2.2),(3.2,6.3,4.0))
def v_engine(): P,O=engine_bay(); eng_light(); return P
def v_seal(): P,O=engine_bay(); eng_light(); spot(P+V((-.42,-.62,.42)),P+V((0,0,.05)),16,26,(1,.88,.70),.9,.015); spot(P+V((.35,-.40,.30)),P+V((.02,.3,.05)),7,60,(.50,.66,1),1,.05); return P
# ---------- exhibition hall, rail booth, forger's bench ----------
def hall(craft=True):
    "exhibition hall 18 x 30 m, floor z 0. Stand 3.6 x 6.2 m, .45 high, centre (0,0); craft nose towards -y (camera side) at y -2.7. Crowd: ring x +-3.2..6, y -7..5"
    fl=rockm('marb',(.12,.115,.105),.8,False); b=fl.node_tree.nodes['Principled BSDF']; [fl.node_tree.links.remove(l) for l in list(b.inputs['Roughness'].links)+list(b.inputs['Normal'].links)]; b.inputs['Roughness'].default_value=.12; box((0,4,-.05),(22,40,.1),fl,0); wl=plastm('hallw',(.22,.215,.19)); boxes([((0,15,6),(22,.5,12)),((-10,4,6),(.5,40,12)),((10,4,6),(.5,40,12))],wl,0)
    for s in(-1,1):
        for y in(-6,0,6,12): lathe([(.62,0),(.62,.25),(.50,.35),(.46,.6),(.42,9.4),(.60,9.7),(.60,10)],wl,40,(s*6.8,y,0))
    boxes([((0,0,.225),(3.7,6.3,.45))],plankm('standw',(.16,.145,.115),0,.2),.02); boxes([((0,0,.455),(3.6,6.2,.02))],wool('standc',(.035,.036,.042),False),.004); br=metalm('brass',(.40,.28,.11),.15,.22,.95,0,4); rp=leather('rope',(.42,.004,.010),(.50,.04,.04),.75,2) if not craft else leather('ropeg',(.10,.085,.06),(.2,.17,.12),.8,2); P=[(-2.6,-4.0),(0,-4.2),(2.6,-4.0),(2.9,0),(2.6,4),(-2.6,4),(-2.9,0),(-2.6,-4.0)]
    for x,y in P[:-1]: lathe([(0,0),(.16,0),(.16,.02),(.05,.05),(.025,.08),(.022,.92),(.045,.95),(.045,.99),(0,1.02)],br,40,(x,y,0))
    for a,c in zip(P,P[1:]): tube([V((a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,.93-.24*math.sin(t*math.pi))) for t in np.linspace(0,1,9)],(.021,)*9,rp,14,5)
    boxes([((1.25,-3.35,.85),(.46,.03,.32),(-.4,0,0)),((1.25,-3.32,.62),(.04,.04,.4))],br,.004); boxes([((1.25,-3.372,.855),(.41,.004,.27),(-.4,0,0))],mat('page',(.44,.39,.29),.9,noise=9) if 'page' not in bpy.data.materials else bpy.data.materials['page'],0)
    if craft:
        before=set(bpy.data.objects); lunik(.46,False,True,False,True); bpy.context.view_layer.update(); T=Matrix.Rotation(math.pi,4,'Z')
        for o in set(bpy.data.objects)-before: o.matrix_world=T@o.matrix_world
        bn=wool('banner',(.33,.003,.008),False); [sheet(lambda u,v,x=x:V((x+(u-.5)*1.5,14.55-.10*math.sin(u*14+v*1.3)-.05*math.sin(u*31),10.2-6.6*v)),90,20,bn) for x in(-4.6,0,4.6)]; spot((-3.8,-7.5,7.6),(0,-.8,2.2),2600,34,(1,.86,.66),.5,.12); strip((3.6,-3.5,6.0),(0,-.5,2.3),260,.5,5,(.55,.70,1)); spot((0,6,9.5),(0,14.6,6.5),1500,80,(1,.84,.62),1,.3)
    else: spot((0,-1.5,9.5),(0,0,.4),9000,34,(1,.90,.74),.35,.10); spot((-4.5,-9.5,3.2),(0,-3.5,.6),420,46,(1,.88,.70),.9,.2)
    for x in(-3.2,0,3.2) if not craft else (): box((x,14.7,6.4),(1.7,.06,4.2),glow('dawnw',(.30,.42,.62),1.4),0); boxes([((x+q,14.64,6.4),(.06,.06,4.2)) for q in(-.85,-.28,.28,.85)]+[((x,14.64,6.4+q),(1.7,.06,.06)) for q in(-2.1,-.7,.7,2.1)],mat('winb',(.02,.02,.02),.7),0)
    world((.012,.016,.024),.35); fog(.010,(0,4,5),(19,24,10))
def booth():
    "rail yard at night. Lit booth 2.3 x 2.0 at (0,2.5), window towards -y, sill z 1.02. Checker sits at (0,2.7). Standing outside: x -2..2, y -2..1"
    g=rockm('ballast',(.085,.078,.068),2.2); sheet(lambda u,v:V((-16+32*u,-8+40*v,.05*nz.noise(V((u*20,v*24,0)))+.02*nz.noise(V((u*120,v*140,0))))),240,260,g); pebbles(g,900,lambda q:(q.uniform(-4,5),q.uniform(-5,3),.0),(.012,.05),4); wd=plankm('boow',(.085,.090,.075),2,.45,1); W,D,cy=1.15,1.0,2.5
    boxes([((-W+.09*k+.045,cy-D,.50),(.086,.04,1.0)) for k in range(25)]+[((-W+.09*k+.045,cy-D,2.33),(.086,.04,.46)) for k in range(25)]+[((s*W,cy-D+.09*k+.045,1.28),(.04,.086,2.56)) for s in(-1,1) for k in range(22)],wd,.002); box((0,cy+D,1.28),(2.3,.04,2.56),plankm('booi',(.20,.15,.095),0,.2),0); boxes([((0,cy,2.62),(2.8,2.5,.10),(.05,0,0))],metalm('corr',(.13,.135,.13),.7,.5,.5,0,1.1),.01); fr=plankm('winf',(.20,.19,.155),0,.4); boxes([((0,cy-D-.02,z),(2.3,.07,.06)) for z in(1.02,2.10)]+[((x,cy-D-.02,1.56),(.05,.07,1.1)) for x in(-1.12,-.38,.38,1.12)]+[((0,cy-D+.20,1.02),(2.2,.50,.035))],fr,.004); box((0,cy,.02),(2.3,2,.04),wd,0)
    boxes([((-.14,cy-D+.10,1.055),(.23,.31,.008),(.0,0,.12))],plankm('clip',(.13,.075,.04),1,.1),.002); pg=mat('page',(.44,.39,.29),.9,noise=9) if 'page' not in bpy.data.materials else bpy.data.materials['page']; boxes([((-.14,cy-D+.09,1.0605),(.205,.27,.002),(0,0,.12))],pg,0); mug((.42,cy-D+.12,1.04),.5); wr=metalm('wire',(.10,.095,.09),.75,.5,.7,0,5); lathe([(0,0),(.20,0),(.22,.05),(.22,.62),(.16,.72),(.06,.75),(.055,1.9),(0,1.9)],metalm('stove',(.03,.03,.03),.5,.6,.3),36,(.78,cy+.55,.04)); rod((.78,cy+.55,1.9),(.78,cy+.55,3.35),.055,wr); lathe([(0,.10),(.11,.085),(.155,.012),(.19,.0),(.18,-.004),(.0,.02)],wool('hatw',(.05,.045,.038),False),48,Matrix.Translation((-.62,cy+D-.05,1.95))@Matrix.Rotation(math.pi/2,4,'X')); bulb((.0,cy-.15,2.05),2.55,85,True,.16)
    ru=metalm('rail',(.16,.15,.14),.55,.35,.8,0,2); sl=plankm('sleep',(.05,.036,.026),0,.3,1)
    for x in(-3.6,3.9,7.6): boxes([((x+q*.72,12,.17),(.07,40,.14)) for q in(-1,1)],ru,.008); boxes([((x,-7+.62*k,.05),(2.4,.24,.14)) for k in range(62)],sl,.01)
    fc=plankm('freight',(.12,.050,.032),2,.4,1)
    for x,y in((3.9,9.5),(3.9,19),(-3.6,15)): boxes([((x+s*1.4,y-4.1+.2*k,2.35),(.05,.195,2.6)) for s in(-1,1) for k in range(42)]+[((x-1.3+.2*k,y-4.15,2.35),(.195,.05,2.6)) for k in range(14)],fc,.003); boxes([((x,y,3.72),(3.0,8.5,.12)),((x,y,.98),(2.8,8.5,.16))]+[((x+q,y-4.2,2.35),(.09,.05,2.6)) for q in(-1.3,1.3)],wr,.02); [lathe([(0,-.06),(.44,-.06),(.46,.06),(0,.06)],wr,40,Matrix.Translation((x+s*.72,y+q,.62))@Matrix.Rotation(math.pi/2,4,'Y')) for s in(-1,1) for q in(-3,-2,2,3)]
    sky((.016,.020,.028),(.004,.006,.011),(.030,.034,.042),1.,.7); spot((9,16,9),(1,3,1.5),2600,60,(.48,.64,1),1,.4); spot((-7,-5,5),(0,2,1.0),900,60,(.55,.70,1),1,.3); fog(.016,(0,10,4),(30,34,8))
def forger():
    "workbench top z .80, centre (0,0). Real seal at (-.045,0), blank copy at (.045,0); stamp standing at (.13,.07). Forger sits at y < -.45"
    boxes([((0,-.4+.2*k,.78),(1.6,.196,.04)) for k in range(6)],plankm('benchw',(.11,.070,.042),0,.25,1),.003); Z=.801; box((0,0,Z+.003),(.30,.20,.006),leather('mat15',(.030,.045,.038),(.09,.11,.09),.8,1),.002)
    for x in(-.045,.045):
        before=set(bpy.data.objects); seal((0,0,0),sc=1.5); bpy.context.view_layer.update(); T=Matrix.Translation((x,-.01,Z+.014))@Matrix.Rotation(-math.pi/2,4,'X')
        for o in set(bpy.data.objects)-before: o.matrix_world=T@o.matrix_world
    st=metalm('plst',(.17,.17,.165),.35,.28,.92,1,14); hw=leather('handle',(.13,.075,.040),(.22,.15,.09),.5,2); lathe([(0,0),(.020,0),(.021,.004),(.021,.030),(.012,.036),(.012,.046)],st,40,(.145,.060,Z)); lathe([(.012,.044),(.017,.055),(.014,.075),(.020,.100),(.017,.118),(0,.122)],hw,40,(.145,.060,Z)); lathe([(.026,0),(.030,.0),(.030,.034),(.024,.040),(.026,.036)],mat('loupe',(.012,.012,.012),.3),48,(-.15,.075,Z)); lathe([(0,.022),(.026,.022)],glassm(),40,(-.15,.075,Z)); [tube([(-.06,-.085+s*.004,Z+.004),(.02,-.085+s*.0065,Z+.006),(.075,-.085+s*.0015,Z+.003)],(.0022,.0024,.0008),st,10,8) for s in(-1,1)]
    pliers((.12,-.095,Z+.012),(0,0,2.7)); q=random.Random(3); [ball((q.uniform(-.13,.13),q.uniform(-.09,.05),Z+.007),q.uniform(.0008,.002),bpy.data.materials['sealred'],(1.6,1,.5)) for _ in range(26)]; c=(.30,.36,Z); lathe([(0,-.03),(.075,-.03),(.080,0),(.074,.012),(.070,.004),(0,.004)],metalm('brass',(.40,.28,.11),.15,.22,.95,0,4),60,Matrix.Translation((c[0],c[1],Z+.085))@Matrix.Rotation(math.pi/2,4,'X')); lathe([(0,.006),(.069,.006)],mat('dial',(.46,.43,.35),.6),60,Matrix.Translation((c[0],c[1],Z+.085))@Matrix.Rotation(math.pi/2,4,'X')); boxes([((c[0]+.013,c[1]-.012,Z+.0925),(.004,.002,.034),(0,1.047,0)),((c[0],c[1]-.013,Z+.111),(.0025,.002,.052))]+[((c[0]+.058*math.sin(t),c[1]-.009,Z+.085+.058*math.cos(t)),(.0025,.001,.009),(0,t,0)) for t in np.linspace(0,5.76,12)],ink,0)
    en=metalm('shade',(.030,.050,.040),.35,.3,0,1,3); lathe([(0,.10),(.03,.10),(.09,.03),(.095,0),(.092,.002),(.028,.09)],en,50,Matrix.Translation((-.20,.22,Z+.37))@Matrix.Rotation(-.45,4,'Y')@Matrix.Rotation(.35,4,'X')); tube([(-.24,.27,Z+.46),(-.36,.34,Z+.40),(-.34,.36,Z+.2),(-.33,.36,Z)],(.009,)*4,en,12,8); spot((-.20,.21,Z+.36),(0,0,Z),20,75,(1,.80,.54),.6,.02); area((.6,-.3,Z+.7),(0,0,Z),1.0,.4,(.50,.66,1)); world((.012,.016,.024),.12)
S15=(-.4084,-2.35,BED+AX-.7682)
VIEWS15={
 'hall':(hall,('15_hall',(-3.0,-9.2,1.25),(.1,0,2.55),29,7.5,5,6,1.0)),
 'stand':(lambda:hall(False),('15_stand',(-.5,-9.4,1.35),(0,1,2.4),28,7,5,6,1.0)),
 'booth':(booth,('15_booth',(-1.5,-4.6,1.35),(.25,2.5,1.75),30,6.3,5,6,1.0)),
 'forger':(forger,('15_forger',(.02,-.42,1.22),(.02,.045,.815),42,.58,4,6,.4)),
 'yard_night':(lambda:yard('pried'),('15_yard_night',(-5.2,-9.6,1.05),(-.35,0,3.10),27,10.5,5.6,6,1.0)),
 'yard_flood':(lambda:yard('pried',mood='flood',mist=.0030),('15_yard_flood',(-5.2,-9.6,1.05),(-.35,0,3.25),28,10.5,5.6,6)),
 'nose':(v_nose,('15_nose',(.16,1.72,BED+AX+1.62),(-.02,1.24,BED+AX+.50),30,.86,5,7,.4)),
 'shoes':(v_shoes,('15_shoes',(.30,3.52,BED+.27),(-.06,2.2,BED+.86),23,.58,6,7,.7)),
 'inside':(v_inside,('15_inside',(-.66,4.85,BED+1.75),(.03,.6,BED+1.98),25,2.9,4,7,.5)),
 'inside_top':(v_inside_top,('15_inside_top',(-.5,-3.6,BED+5.7),(.05,.2,BED+1.9),25,3.6,4,7,.5)),
 'engine':(v_engine,('15_engine',(-.35,-4.55,BED+1.90),(-.02,-2.3,BED+1.80),27,2.2,4,7,.5)),
 'seal':(v_seal,('15_seal',(S15[0]-.05,-2.86,S15[2]+.13),(S15[0]+.015,-2.33,S15[2]+.115),50,.53,5,7,.5)),
 'yard_dawn':(lambda:yard('on',mood='dawn',mist=.010),('15_yard_dawn',(4.6,-9.4,.62),(.0,0,2.75),28,10.5,5.6,6,.25)),
}
if __name__=='__main__' and VIEW in VIEWS15:
    f,a=VIEWS15[VIEW]; f(); snap(*a)
