# bash get.sh <run id> <folder>  -> downloads stills and makes check sheets (light)
rm -rf "$2"; mkdir -p "$2"; gh run download $1 -R unmedicatedmohan25-prog/blocky-render -D "$2/dl"; mv "$2"/dl/*/*.jpg "$2"/; rm -r "$2/dl"
python - "$2" <<'P'
import sys,glob
from PIL import Image
F=sorted(glob.glob(sys.argv[1]+'/707_*.jpg'),key=lambda p:int(p.split('_')[-1][:-4]))
for n in range(0,len(F),6):
    S=Image.new('RGB',(1640,1940),'#111')
    for i,p in enumerate(F[n:n+6]): S.paste(Image.open(p).convert('RGB').resize((540,960)),((i%3)*550,(i//3)*970))
    S.save(f'{sys.argv[1]}/sheet_{n//6+1}.jpg',quality=88)
print(len(F),'stills')
P
