# python mkjobs.py stills [shots..] | full [shots..]  (env PCT SPP TS BASE N)
import json,sys,os
S=json.load(open('shots.json')); m=sys.argv[1]; P=sys.argv[2:] or list(S); J=[]; g=lambda k,d:os.environ.get(k,d)
if m=='stills': K=int(g('K','4')); J=[dict(n=i,s=' '.join(P[i::K]),ts=g('TS','.2,.85'),fr='') for i in range(min(K,len(P)))]
else:
    T=int(g('N','14'))
    for s in P:
        a,b=S[s]['f']; k=max(1,round((b-a)/T)); e=[a+(b-a)*i//k for i in range(k+1)]; J+=[dict(s=s,fr=f'{e[i]}-{e[i+1]-1}',ts='') for i in range(k)]
    J=[dict(n=int(g('N0','0'))+i,**j) for i,j in enumerate(J)]
json.dump(dict(full=m=='full',pct=int(g('PCT','50' if m=='full' else '40')),spp=int(g('SPP','20' if m=='full' else '14')),base=[int(x) for x in g('BASE','').split()],jobs=J),open('jobs.json','w')); print(len(J),'jobs')
