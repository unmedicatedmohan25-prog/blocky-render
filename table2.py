# secret 1955 meeting, real people. scenes: table, whisper, hands, one/face (suit check)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from suit import *
N=os.environ['SC']
if N in('one','face'):
    world((.35,.37,.42),.25); box((0,0,-.05),(8,8,.1),mat('gf',(.12,.12,.12),.8),0)
    def pz(p):
        if N=='one': p.turn('spine',(1,0,0),3); p.reach('L',(.20,-.26,1.02),None,(-.5,-.8,-.1),(-.3,0,-1)); p.curl('L',30,30); p.reach('R',(-.25,-.03,.86)); p.curl('R',28,20); look(p,(-.5,-2,1.5))
        else: p.sit(.46,8); arm(p,'L',(.13,-.40)); arm(p,'R',(-.15,-.42)); p.curl('L',22,15); p.curl('R',30,20); look(p,(.1,-1.5,.9))
    m=suitman('a',pz,(.035,.036,.045),None,'side',.6,stubble=.6,full=N=='one',hi=N=='face',table=None if N=='one' else .76,face=dict(jaw=.4,nose=.5,brow=.6,chin=.4),bulk=.15); m.place((0,0,0),0)
    if N=='face': box((0,-.24*m.sc-.6,.74),(1.6,1.2,.04),mat('tb',(.10,.05,.025),.4))
    spot((1.0,-1.6,2.6),(0,0,1.2),170,50,(1,.86,.68),.8,.06); spot((-1.5,1.6,2.4),(0,0,1.3),120,50,(.7,.82,1),.8,.1)
    if N=='one': shoot('s_one',(.5,-3.3,1.25),(0,0,.90),50)
    else: shoot('s_face',(.45,-1.75,1.32),(0,-.12,1.10),56)
