s=open('sheetbb.py',encoding='utf-8').read(); s=s[:s.index("os.makedirs")]
exec(s); g=16; N=('H_full','H_close','H_hand','H_back','10_archive'); c=Image.new('RGB',(len(N)*620+(len(N)+1)*g,1102+2*g),(14,10,10))
for i,n in enumerate(N): c.paste(grade(Image.open(f'final/{n}.png').convert('RGB').resize((W,H))).resize((620,1102),Image.LANCZOS),(g+i*(620+g),g))
c.save('main_character_v3.jpg',quality=91)
