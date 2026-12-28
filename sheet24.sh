# bash sheet.sh <dir of comp jpgs> <prefix> [cols] : contact sheets, 15 per sheet
python - "$1" "$2" <<'P'
import sys,glob
from PIL import Image,ImageDraw
F=sorted(glob.glob(sys.argv[1]+"/*.jpg"))[::12]
for n in range(0,len(F),15):
    S=Image.new('RGB',(5*330,3*590),'#111'); d=ImageDraw.Draw(S)
    for i,p in enumerate(F[n:n+15]):
        S.paste(Image.open(p).resize((326,580)),((i%5)*330,(i//5)*590)); d.text(((i%5)*330+6,(i//5)*590+4),f'{int(p[-9:-4])/24:.2f}',fill='yellow')
    S.save(f'{sys.argv[2]}_{n//15+1}.jpg',quality=86)
print(len(F))
P
