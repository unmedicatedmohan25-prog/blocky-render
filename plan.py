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
t=.15; caps=[]; st=[]; hi=[]
for l in L:
    for c in l:
        nm=None
        if c[0]=='@': nm,c=c[1:].split(' ',1)
        k=None
        for s in '*!':
            if s in c and c.split(s)[-1].isdigit(): c,k=c.split(s); k=(s=='!',int(k)); break
        d=max(.62,len(c)/CPS+.10); 
        if nm: st.append([nm,round(t-.08,3) if t>.2 else 0.])
        caps.append([round(t,3),round(t+d-.04,3),c])
        if k: hi.append([caps[-1][0],caps[-1][1],k[1],k[0]])
        t+=d
    t+=.30
END=round(t+.35,3); N=int(END*FPS); fr=[round(a*FPS) for _,a in st]+[N]
S={n:dict(f=[fr[i],fr[i+1]],s=SCR.get(n,'cab')) for i,(n,_) in enumerate(st)}
k=S.pop('k1'); S['kL']=dict(f=k['f'],s='ext',pre='L'); S['kR']=dict(f=k['f'],s='ext',h=960,pre='R')
shots={n:[fr[i],fr[i+1]] for i,(n,_) in enumerate(st)}
H=[]
for a,b,n,r in hi:  # join neighbouring windows of the same outline inside one shot
    sh=next(k for k,(p,q) in shots.items() if p/FPS-.1<=a+.05<q/FPS); a=max(a,shots[sh][0]/FPS); b=min(b,shots[sh][1]/FPS)
    if H and H[-1]['s']==sh and H[-1]['n']==n and a-H[-1]['b']<.25: H[-1]['b']=b
    else: H.append(dict(s=sh,a=a,b=b,n=n,red=r))
json.dump(S,open('shots.json','w'),indent=0); json.dump(dict(fps=FPS,total=N,caps=caps,shots=shots,hi=H),open('edit.json','w'),indent=0)
print('seconds',N/FPS,'frames',N); [print(k,v['f'],round(v['f'][0]/24,2),round((v['f'][1]-v['f'][0])/24,2),v['s']) for k,v in sorted(S.items(),key=lambda q:q[1]['f'])]
