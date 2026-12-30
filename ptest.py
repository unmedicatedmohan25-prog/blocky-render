import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from people import *
N=os.environ['SC']; world((.35,.37,.42),.5); box((0,0,-.05),(8,8,.1),mat('gf',(.12,.12,.12),.8),0)
import time; t0=time.time()
p=Person('male','man'); p.scalpdata(); print(':: ZRANGE',p.hz,'hz',time.time()-t0)
p.turn('spine',(1,0,0),4); p.turn('head',(1,0,0),10); p.reach('L',(.16,-.36,1.10),None,(-.5,-.8,.0),(0,0,-1)); p.curl('L',35,30); p.reach('R',(-.24,-.02,.86)); p.curl('R',25,20)
wl=fabric('suit',(.055,.055,.062),stripe=22); sh=fabric('shirt',(.62,.60,.55),'cotton')
TR=['hips','spine','chest','clav.L','clav.R','uarm.L','uarm.R','farm.L','farm.R','thigh.L','thigh.R','neck']
wr=p.J['hand.L'][0]
def notwrist(c): return not(abs(c.x)>.35 and c.z<wr.z+.022) and c.z<1.51 and c.z>.80
V=lambda z:max(0,.105*(z-1.13)/.36)       # half width of the open V
j=p.garment('jacket',wl,TR,lambda c:notwrist(c) and not(abs(c.x)<.30 and c.z<.86),ease=lambda c:.016 if abs(c.x)<.2 else .013,smooth=26,cuts=[((.0,0,1.13),(.96,0,-.28)),((0,0,1.13),(-.96,0,-.28)),((0,0,.88),(0,0,1))],hole=lambda c:c.y<0 and c.z>1.13 and abs(c.x)<V(c.z)*1.0,mass=.5,bend=2.5,thick=.0045)
print(':: g',len(j['o'].data.vertices),time.time()-t0)
p.simulate(18,14,pins=lambda g,c:1 if c.z>1.47 else 0); print(':: sim',time.time()-t0)
p.finish(skin('sk'),None,())
p.hair(lambda c:1 if (c.z>1.675 or(c.y>-.01 and c.z>1.60)) and c.y>-.085 else 0,lambda r,q,t:(.3,1,-.2-.5*t),lambda r:.06,lambda r,t:.4*(1-t),hairm('h'),n=9000); print(':: hair',time.time()-t0)
spot((1.6,-2,2.6),(0,0,1.2),160,50,(1,.92,.82),.8,.1); spot((-1.5,1.6,2.4),(0,0,1.3),160,50,(.7,.82,1),.8,.1)
if N=='full': shoot('p_full',(.3,-3.4,1.2),(0,0,.95),45)
else: shoot('p_top',(.5,-1.5,1.45),(0,-.05,1.36),45)
