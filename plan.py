# parachute film: lines -> captions, shot times, outline windows. Uses the voice times when ../parachute/vo/times.json exists.
import json,os
FPS=24; CPS=16.5
L=[
 ['@q01 Tere gaand ka keeda','13,000 foot se','kood gaya','@q02 magar usne parachute','kholte hue','uljha diya!1'],
 ['@q03 Ab apna altimeter dekh*1','2,500 foot se pehle*1','faisla karna hai*1'],
 ['@q04 Ab upar dekh','Chaukor hai?*1','Seedha ud raha hai?*1','Mud raha hai?*1','Teeno nahi!1','@q05 Ye tujhe zinda','nahi utaarega'],
 ['@q06 Seene par','do handle hain','Ek cutaway*1','ek reserve*2'],
 ['@q07 Pehle cutaway*1','@q08 Poora kheench*1','@q09 Uljha parachute gaya'],
 ['@q10 Haan, ab tu phir se','gir raha hai','Ruk mat!'],
 ['@q11 Turant reserve kheench*2','@q12 Doosra parachute khula*1'],
 ['@q13 Par 1,000 foot se neeche!1','@q14 toh cutaway mat kariyo!1','varna marega!1','Seedha reserve*2'],
 ['@q15 Ab dono toggle pakad*1','Right kheencha','right muda','Left kheencha','left'],
 ['@q16 Hawa kis taraf se','aa rahi hai?*1','Muh usi taraf','Speed kam ho jaayegi'],
 ['@q17 Zameen paas aayi','dono toggle*1','poore neeche kar*1','@q18 Isko FLARE kehte hain'],
 ['@q19 Pair jod','ghutne mod','aur ludhak ja','Khade rehne ki','koshish mat kar'],
 ['@q20 Agar tu fattu nikla','toh ye dabba*1','750 foot par*1','reserve khud khol dega'],
 ['@q21 Phir se dekh','tujhe ek baari mein','samajh nahi aayega','Aur follow kar','teri jaan bachayi hai'],
]
TJ='../parachute/vo/times.json'; V={}
if os.path.exists(TJ): V={(r,k):(a,b) for r,k,a,b in json.load(open(TJ))}
else:
    t=.12
    for r,l in enumerate(L):
        for k,c in enumerate(l): n=len(c.split(' ',1)[1] if c[0]=='@' else c); d=max(.5,n/CPS); V[r,k]=(t,t+d-.05); t+=d+.02
        t+=.28
caps=[]; st=[]; hi=[]
for r,l in enumerate(L):
    for k,c in enumerate(l):
        t,te=V[r,k]; nm=None; q=None
        if c[0]=='@': nm,c=c[1:].split(' ',1)
        for s in '*!':
            if len(c)>2 and c[-2]==s and c[-1].isdigit(): q=(s=='!',int(c[-1])); c=c[:-2]; break
        if nm: st.append([nm,round(t-.06,3) if t>.2 else 0.])
        caps.append([round(t-.03,3),te,c])
        if q: hi.append([caps[-1][0],0,q[1],q[0]])
END=te+.22; N=round(END*FPS); fr=[round(a*FPS) for _,a in st]+[N]
for i,c in enumerate(caps):
    nx=caps[i+1][0] if i+1<len(caps) else END; b=min(c[1]+.22,nx-.02) if nx-c[1]>.3 else nx-.02; cut=next((q/FPS for q in fr if q/FPS>c[0]+.1),END); c[1]=round(min(b,cut-.03),3)
for h in hi: h[1]=next(c[1] for c in caps if c[0]==h[0])
shots={n:[fr[i],fr[i+1]] for i,(n,_) in enumerate(st)}; S={n:dict(f=v,s='fall',k=1.) for n,v in shots.items()}; H=[]
for a,b,n,r in hi:
    sh=next(k for k,(p,q) in shots.items() if p/FPS-.1<=a+.05<q/FPS); a=max(a,shots[sh][0]/FPS); b=min(b,shots[sh][1]/FPS)
    if H and H[-1]['s']==sh and H[-1]['n']==n and H[-1]['red']==r and a-H[-1]['b']<.25: H[-1]['b']=b
    else: H.append(dict(s=sh,a=a,b=b,n=n,red=r))
json.dump(S,open('shots.json','w'),indent=0); json.dump(dict(fps=FPS,total=N,caps=caps,shots=shots,hi=H),open('edit.json','w'),indent=0)
print('seconds',round(N/FPS,2),'frames',N,{k:round((b-a)/24,2) for k,(a,b) in shots.items()})
