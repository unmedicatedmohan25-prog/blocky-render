from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
import numpy as np,os,random
W,H=1080,1920; G='C:/Windows/Fonts/georgiab.ttf'; A='C:/Windows/Fonts/arialbd.ttf'
S=[(1,'01_hook2','The US government|needed *dead babies.*',0),(2,'02_tag','So it went|and *got them.*',1),(3,'03_corridor','From *hospitals.*',0),(4,'04_globe','*Around the world.*',0),(5,'6_dress','*Nobody told*|the parents.',0),
(6,'2_cloud',"America is testing|*nuclear bombs.*",0),(7,'07_grass','Cows eat *the grass.*',0),(8,'3_milk','Children|*drink the milk.*',0),(9,'09_xray','It goes into|*the bones.*',0),(10,'10_archive','They needed|*skeletons.*',0),(11,'19_babyshadow','*Young ones.*',0),
(12,'4_table','1955. Behind|*closed doors.*',0),(13,'12_page','',1),(14,'13_wall',"He *wasn't joking.*",0),(15,'14_rise2','More than|*fifteen hundred* bodies.',0),(16,'20_doll','Many of them|were *babies.*',1),(17,'15_dress2','The hospital *said no.*',0),(18,'21_sheet','Years later,|she *found out why.*',0),(19,'16_shoes',"They had taken|her baby's *legs.*",0),(20,'7_file','They called it',0)]
def grade(im):
    a=np.asarray(im).astype(float)/255; r,g,b=a[...,0],a[...,1],a[...,2]; m=(np.clip((r-np.maximum(g,b)-.10)/.16,0,1)*np.clip((r/(np.maximum(g,b)+.03)-1.52)/.30,0,1))[...,None]; t=np.stack([r*.93,g*.30,b*.32],-1); L=a.mean(-1,keepdims=True); o=L+(a-L)*.86; a=o*(1-m)+t*m
    y,x=np.mgrid[0:H,0:W]; v=1-.34*np.clip((((x-W/2)/(W*.72))**2+((y-H*.45)/(H*.66))**2)-.25,0,1); a=a*v[...,None]+np.random.default_rng(1).normal(0,.011,(H,W,1)); return Image.fromarray((a.clip(0,1)*255).astype('uint8'))
def phone(im,n):
    rnd=np.random.default_rng(n); im=im.rotate([1.6,-2.2,1.2][n%3],resample=Image.BICUBIC).crop((50,90,W-50,H-90)).resize((W//2,H//2),Image.BILINEAR)
    a=np.asarray(im).astype(float); a=(a/255)**.86*255; a[...,1]*=1.03; a[...,2]*=.94; a+=rnd.normal(0,11,a.shape[:2])[...,None]+rnd.normal(0,5,a.shape); r=np.roll(a[...,0],1,1); a[...,0]=r
    im=Image.fromarray(a.clip(0,255).astype('uint8')).resize((W,H),Image.BICUBIC).filter(ImageFilter.UnsharpMask(2,70,2)); d=ImageDraw.Draw(im); w=(235,235,235)
    f=ImageFont.truetype(A,34); d.ellipse((60,150,84,174),fill=w); d.text((98,143),f'REC  00:00:0{n%9+1}',font=f,fill=w); d.rectangle((W-140,148,W-76,176),outline=w,width=4); d.rectangle((W-76,156,W-69,168),fill=w); d.rectangle((W-133,155,W-116,169),fill=w)
    for x,y,sx,sy in((60,230,1,1),(W-60,230,-1,1),(60,H-560,1,-1),(W-60,H-560,-1,-1)): d.line((x,y,x+60*sx,y),fill=w,width=4); d.line((x,y,x,y+60*sy),fill=w,width=4)
    return im
def cap(im,t,dy=0):
    if not t: return im
    L=t.split('|'); y=1400 if len(L)==1 else 1330; y+=dy; sh=Image.new('L',(W,H),0); lay=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(lay); ds=ImageDraw.Draw(sh)
    red=False
    for l in L:
        parts=[]; r=red
        for i,p in enumerate(l.split('*')):
            if p: parts.append((p,(i%2==1)))
        z=1
        while True:
            fs=[ImageFont.truetype(G,int((92 if r_ else 70)*z)) for _,r_ in parts]; w=sum(f.getlength(p) for f,(p,_) in zip(fs,parts))
            if w<920: break
            z*=.96
        x=(W-w)/2
        for f,(p,r_) in zip(fs,parts): d.text((x,y),p,font=f,fill=(226,20,28,255) if r_ else (239,230,214,255),anchor='ls',stroke_width=3,stroke_fill=(5,4,4,255)); ds.text((x,y),p,font=f,fill=255,anchor='ls',stroke_width=10); x+=f.getlength(p)
        y+=104
    im=Image.composite(Image.new('RGB',(W,H),(0,0,0)),im,sh.filter(ImageFilter.GaussianBlur(16)).point(lambda v:int(v*.75))); im.paste(lay,(0,0),lay); return im
os.makedirs('bb',exist_ok=True); T=[]
for n,f,t,ph in S:
    N={3:0,4:('look4','04_globe2'),5:('look_mother','06_dress3'),6:('look4','2_cloud2'),7:('look4','07_grass2'),8:('look4','3_milk2'),10:('look_hero','10_archive3'),12:('look_table','04_table3'),14:('look_hero','13_wall3'),15:('look_hero','14_rise3'),17:('look_mother','15_dress3'),19:('look4','16_shoes2')}.get(n)
    p=f'final/{f}.png'
    if N and os.path.exists(f'{N[0]}/{N[1]}.png'): p=f'{N[0]}/{N[1]}.png'
    print(n,p)
    if not os.path.exists(p): print('MISSING',f); continue
    q5=f'bb/{n:02d}.jpg'
    if os.path.exists(q5) and os.path.getmtime(q5)>os.path.getmtime(p) and os.path.exists(q5+'.src') and open(q5+'.src').read()==p: T.append((n,Image.open(q5).convert('RGB'))); continue
    open(q5+'.src','w').write(p)
    im=Image.open(p).convert('RGB').resize((W,H)); im=grade(im); im=phone(im,n) if ph else im; im=cap(im,t,{1:130,10:130,12:130,15:150,11:90,19:60,20:120,4:30}.get(n,0)); im.save(f'bb/{n:02d}.jpg',quality=92); T.append((n,im))
def grid(items,out,cols,w):
    h=w*16//9; g=14; r=-(-len(items)//cols); c=Image.new('RGB',(cols*(w+g)+g,r*(h+g)+g),(14,10,10)); d=ImageDraw.Draw(c); f=ImageFont.truetype(A,w//11)
    for i,(n,im) in enumerate(items): x=g+i%cols*(w+g); y=g+i//cols*(h+g); c.paste(im.resize((w,h),Image.LANCZOS),(x,y)); d.rectangle((x,y,x+w//6,y+w//7),fill=(120,8,12)); d.text((x+w//12,y+w//14),str(n),font=f,fill='white',anchor='mm')
    c.save(out,quality=90)
grid(T,'baby_bones_stills_v5.jpg',5,430); grid(T,'t/phone_size.jpg',10,190); print(len(T))
