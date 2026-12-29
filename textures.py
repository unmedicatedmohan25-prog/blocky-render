import math,random,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
A='C:/Windows/Fonts/arialbd.ttf'; F=lambda s,f=A:ImageFont.truetype(f,s); H='C:/Windows/Fonts/Nirmala.ttc'
def dial(name,lo,hi,step,sub,unit,a0=-225,a1=45,zone=None,bg='#0d0f0d',fg='#e9e4cf',S=768,val=None,nd='#e8562a'):
    im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im); c=S/2; d.ellipse((4,4,S-4,S-4),fill=bg); P=lambda a,r:(c+r*math.cos(math.radians(a)),c+r*math.sin(math.radians(a))); an=lambda v:a0+(a1-a0)*(v-lo)/(hi-lo)
    for z0,z1,cl in zone or []: d.arc((40,40,S-40,S-40),an(z0),an(z1),fill=cl,width=34)
    v=lo
    while v<=hi+1e-6:
        big=abs((v-lo)/step-round((v-lo)/step))<1e-6; d.line([P(an(v),c-36),P(an(v),c-(92 if big else 66))],fill=fg,width=10 if big else 5)
        if big: d.text(P(an(v),c-150),str(int(round(v))),font=F(66),fill=fg,anchor='mm')
        v+=sub
    d.text((c,S*.70),unit,font=F(46),fill=fg,anchor='mm')
    if val is not None: a=an(val); q=P(a,c-84); e=P(a+180,60); s1,s2=P(a+90,13),P(a-90,13); d.polygon([q,s1,e,s2],fill=nd); d.ellipse((c-34,c-34,c+34,c+34),fill='#1a1a1a')
    im.save(f'tex/{name}.png')
dial('g_speed',0,120,20,5,'km/h',val=72); dial('g_rpm',0,30,5,1,'RPM x100',val=26,zone=[(22,30,'#b3261e')]); dial('g_oil',0,10,2,1,'OIL',val=5); dial('g_temp',40,120,20,10,'TEMP',val=104,zone=[(100,120,'#b3261e')]); dial('g_fuel',0,4,1,.5,'FUEL',val=1.2)
# altimeter: 0-12 thousand feet, red at the bottom, once round
S=1024; im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im); c=S/2; d.ellipse((2,2,S-2,S-2),fill='#efeee6'); an=lambda v:-90+30*v; P=lambda a,r:(c+r*math.cos(math.radians(a)),c+r*math.sin(math.radians(a)))
d.pieslice((60,60,S-60,S-60),an(0),an(2.5),fill='#d8261c'); d.pieslice((60,60,S-60,S-60),an(2.5),an(4),fill='#f2c21a'); d.ellipse((250,250,S-250,S-250),fill='#efeee6')
for i in range(120): a=an(i/10); L=74 if i%10==0 else 48 if i%5==0 else 28; d.line([P(a,c-16),P(a,c-16-L)],fill='#111',width=11 if i%10==0 else 6 if i%5==0 else 4)
for v in range(12): d.text(P(an(v),c-150),str(v),font=F(92),fill='#fff' if v in(1,2) else '#111',anchor='mm')
d.text((c,c+118),'ALTITUDE',font=F(38),fill='#333',anchor='mm'); d.text((c,c+160),'x 1000 FEET',font=F(34),fill='#333',anchor='mm'); im.save('tex/alti.png')
def label(name,w,h,bg,fn,rad=0): im=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(im); d.rounded_rectangle((0,0,w-1,h-1),rad,fill=bg); fn(d,w,h); im.save(f'tex/{name}.png')
label('s_nazar',1400,230,'#c3161c',lambda d,w,h:(d.rounded_rectangle((12,12,w-13,h-13),20,outline='#ffd92e',width=8),d.text((w/2,h/2),'BURI NAZAR WALE TERA MUH KALA',font=F(76),fill='#ffe04a',anchor='mm')),30)
label('s_seats',620,260,(0,0,0,0),lambda d,w,h:(d.text((w/2,80),'SEATS 40 + 1',font=F(84),fill='#f3f0e2',anchor='mm'),d.text((w/2,185),'DRIVER SE BAAT NA KAREIN',font=F(42),fill='#f3d13a',anchor='mm')))
label('s_check',700,300,'#e9e2c8',lambda d,w,h:(d.rectangle((0,0,w,80),fill='#1d4f8f'),d.text((w/2,40),'CHALNE SE PEHLE',font=F(54),fill='#fff',anchor='mm'),d.text((40,120),'BRAKE OIL   HAWA   PAANI',font=F(40),fill='#222',anchor='lm'),d.text((40,185),'NEXT SERVICE: 14 / 03',font=F(40),fill='#222',anchor='lm'),d.text((40,250),'PHASE 2  DHYAN SE',font=F(40),fill='#a22',anchor='lm')))
label('ticket',420,760,'#e7c9b0',lambda d,w,h:(d.text((w/2,60),'PAHAAD ROADWAYS',font=F(38),fill='#5a2020',anchor='mm'),[d.text((40,150+i*78),s,font=F(38),fill='#5a2020',anchor='lm') for i,s in enumerate(['TICKET 004417','ADULT  1','FARE  Rs 45','DATE  __/__','STAGE 3 - 9','NO REFUND'])],d.line((0,h-60,w,h-60),fill='#5a2020',width=3)))
label('bottle',800,300,'#1d6fc0',lambda d,w,h:(d.rectangle((0,200,w,h),fill='#e8eef4'),d.text((w/2,100),'PEENE KA PAANI',font=F(80),fill='#fff',anchor='mm'),d.text((w/2,250),'1 LITRE',font=F(60),fill='#1d6fc0',anchor='mm')))
label('p_handle',500,500,'#c8181a',lambda d,w,h:(d.text((w/2,h/2),'PULL',font=F(150),fill='#fff',anchor='mm')),60)
# farmland seen from the air: rectangles split again and again, ploughed lines, tracks, trees, villages. One tile = 3 km, repeats
random.seed(4); np.random.seed(4); S=4096; im=Image.new('RGB',(S,S),'#6d7a43'); d=ImageDraw.Draw(im); K=['#7f8a4a','#5f7238','#8f8a55','#a39a68','#6b7c3e','#4e6331','#b0a273','#8a7a4e','#77894a','#99935c','#586b35','#a8a878']
def split(x0,y0,x1,y1,n):
    w,h=x1-x0,y1-y0
    if n==0 or (min(w,h)<70 and random.random()<.7) or max(w,h)<90:
        k=random.choice(K); r=[max(0,min(255,int(k[i:i+2],16)+random.randint(-10,10))) for i in(1,3,5)]; d.rectangle((x0+2,y0+2,x1-2,y1-2),fill=tuple(r)); a=random.random()<.5; g=random.choice([6,8,11]); dk=tuple(int(c*random.uniform(.90,.97)) for c in r)
        for q in range(int(x0 if a else y0)+4,int(x1 if a else y1)-3,g): d.line((q,y0+4,q,y1-4) if a else (x0+4,q,x1-4,q),fill=dk,width=2)
        if random.random()<.35:
            for _ in range(random.randint(1,5)): s=random.randint(4,9); x,y=random.uniform(x0,x1),random.choice([y0,y1]); d.ellipse((x-s,y-s,x+s,y+s),fill='#2f4420')
        return
    t=random.uniform(.32,.68)
    if w>h*random.uniform(.8,1.25): m=x0+w*t; split(x0,y0,m,y1,n-1); split(m,y0,x1,y1,n-1)
    else: m=y0+h*t; split(x0,y0,x1,m,n-1); split(x0,m,x1,y1,n-1)
split(0,0,S,S,11)
for pts,w in (([(0,900),(900,1010),(1900,960),(3000,1200),(4096,900)],13),([(1500,0),(1420,1200),(1700,2300),(1560,3300),(1500,4096)],10),([(0,2900),(1300,2700),(2600,3000),(4096,2900)],7),([(2900,0),(3000,1200),(2700,2600),(2900,4096)],6)): d.line(pts,fill='#8d8a80' if w>9 else '#b5a47c',width=w,joint='curve')
d.line([(0,1900),(500,2050),(1000,1850),(1600,2000),(2300,2250),(3000,2100),(3600,2300),(4096,1900)],fill='#5b6a62',width=34,joint='curve')
for cx,cy,n in ((1500,1050,260),(3000,1250,200),(1680,2650,130),(800,3300,90)):
    for _ in range(n): x,y=random.gauss(cx,130),random.gauss(cy,110); a,b=random.randint(5,13),random.randint(5,13); d.rectangle((x+3,y+3,x+a+3,y+b+3),fill='#3a3a30'); d.rectangle((x,y,x+a,y+b),fill=random.choice(['#d8d0c0','#b9a898','#c98f70','#e6e2da','#9fb0b8','#a65f48']))
    for _ in range(n): x,y=random.gauss(cx,170),random.gauss(cy,150); s=random.randint(4,9); d.ellipse((x-s,y-s,x+s,y+s),fill='#334a22')
im=im.filter(ImageFilter.GaussianBlur(.8)); a=np.asarray(im).astype('f4'); lo=np.asarray(Image.fromarray((np.random.rand(24,24)*255).astype('u1')).resize((S,S),Image.BICUBIC)).astype('f4')/255; a*=(.86+.28*lo)[...,None]; a+=np.random.normal(0,4,a.shape[:2])[...,None]; Image.fromarray(a.clip(0,255).astype('u1')).save('tex/ground.jpg',quality=90); print('ok')
