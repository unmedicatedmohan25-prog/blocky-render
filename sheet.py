import sys,glob,os
from PIL import Image
# sheet.py <out> <cols> <w> files...
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); F=sys.argv[4:]; I=[Image.open(f).convert('RGB') for f in F]; h=int(w*16/9); S=Image.new('RGB',(c*(w+4),-(-len(I)//c)*(h+4)))
for i,m in enumerate(I): S.paste(m.resize((w,h)),((i%c)*(w+4),(i//c)*(h+4)))
S.save(o,quality=88)
