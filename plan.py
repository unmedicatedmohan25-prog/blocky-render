# script -> captions, shot times, outline windows, job list. python plan.py [cps]
import json,sys
CPS=17.5; FPS=24
# lines -> chunks; "@name" starts a shot at that chunk; "*n" = outline n on (yellow), "!n" = red
L=[
 ['@a1 Pahaad ka dhalaan','bus ke brake fail','@a2 aur peeche 40 log','@a3 Ab bus tum rokoge!'],
 ['@b1 Purani bus hai','oil wale brake','Oil leak hua*1','@b2 toh pedal seedha*1','floor tak*1'],
 ['@c1 Pedal ko jaldi jaldi*1','pump kar*1','@c2 Kabhi kabhi pressure','wapas ban jaata hai*1'],
 ['@d1 Nahi bana?','Gear neeche*1','ek ek karke*1','@d2 Ab engine khud','pahiyon ko rok raha hai*1'],
 ['@e1 Abhi kar','Speed badh gayi*1','@e2 toh neeche wala gear*1','lagega hi nahi*1'],
 ['@f1 Neutral mat karna!1','@f2 engine band mat karna!1','@f3 Warna ye pakad','bhi gayi'],
 ['@g1 Handbrake ka button*1','daba ke rakh*1','aur dheere dheere kheench*2','@g2 Jhatke se kheencha','toh pahiye jam*1','bus phisli'],
 ['@h1 Horn daba*1','hazard light on*2','@h2 Sabko hata!'],
 ['@i1 Wo board dekh*1','Escape ramp*1','@i2 Ye sadak','brake fail gaadiyon ke liye','hi bani hai'],
 ['@j1 Seedha ghusa de!','@j2 Bajri mein','pahiye dhanse*1','bus ruk gayi'],
 ['@k1 Ramp nahi hai?','Toh chadhai wali sadak','ya khula maidan'],
 ['@l1 Ab gear mein chhod*1','handbrake laga*2','@l2 pahiye ke peeche','patthar*1'],
 ['@m1 Zinda rehne ke liye','FOLLOW kar'],
]
SCR=dict(a2='ext',f3='ext',g2='ext',h2='ext',i2='ext',j1='ext',j2='ext',kL='ext',kR='ext',l2='ext',m1='ext',b1='hydro',c2='hydro',d2='engine_film')
V={(r,k):(a,b) for r,k,a,b in json.load(open('../bus/vo/times.json'))}; O=json.load(open('edit_v1.json'))['shots']  # voice times; old shot lengths
FREE='a1 a2 a3 f3 k1 m1'.split()  # nothing has to finish in these, so they keep their real speed
caps=[]; st=[]; hi=[]
for R_,l in enumerate(L):
    for K_,c in enumerate(l):
        t,te=V[R_,K_]
        nm=None
        if c[0]=='@': nm,c=c[1:].split(' ',1)
        k=None
        for s in '*!':
            if s in c and c.split(s)[-1].isdigit(): c,k=c.split(s); k=(s=='!',int(k)); break
        
        if nm: st.append([nm,round(t-.06,3) if t>.2 else 0.])
        caps.append([round(t-.03,3),te,c])
        if k: hi.append([caps[-1][0],caps[-1][1],k[1],k[0]])
END=te+.3; N=round(END*FPS); fr=[round(a*FPS) for _,a in st]+[N]
for i,c in enumerate(caps):  # hold a caption over a short pause, never over a cut or into the next one
    nx=caps[i+1][0] if i+1<len(caps) else END; b=min(c[1]+.22,nx-.02) if nx-c[1]>.3 else nx-.02; cut=next((q/FPS for q in fr if q/FPS>c[0]+.1),END); c[1]=round(min(b,cut-.03),3)
for i,h in enumerate(hi): h[1]=next(c[1] for c in caps if c[0]==h[0])
S={n:dict(f=[fr[i],fr[i+1]],s=SCR.get(n,'cab'),k=1. if n in FREE else round((O[n][1]-O[n][0])/(fr[i+1]-fr[i]),4)) for i,(n,_) in enumerate(st)}
k=S.pop('k1'); S['kL']=dict(f=k['f'],s='ext',pre='L',k=1.); S['kR']=dict(f=k['f'],s='ext',h=960,pre='R',k=1.)
shots={n:[fr[i],fr[i+1]] for i,(n,_) in enumerate(st)}
H=[]
for a,b,n,r in hi:  # join neighbouring windows of the same outline inside one shot
    sh=next(k for k,(p,q) in shots.items() if p/FPS-.1<=a+.05<q/FPS); a=max(a,shots[sh][0]/FPS); b=min(b,shots[sh][1]/FPS)
    if H and H[-1]['s']==sh and H[-1]['n']==n and a-H[-1]['b']<.25: H[-1]['b']=b
    else: H.append(dict(s=sh,a=a,b=b,n=n,red=r))
json.dump(S,open('shots.json','w'),indent=0); json.dump(dict(fps=FPS,total=N,caps=caps,shots=shots,hi=H),open('edit.json','w'),indent=0)
print('seconds',N/FPS,'frames',N); [print(k,v['f'],round(v['f'][0]/24,2),round((v['f'][1]-v['f'][0])/24,2),v['s'],'speed',v['k']) for k,v in sorted(S.items(),key=lambda q:q[1]['f'])]
