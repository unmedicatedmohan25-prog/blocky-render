from PIL import Image; import sys
f=sys.argv[2:]; c=Image.new('RGB',(400*len(f),711))
for i,n in enumerate(f):
    try: c.paste(Image.open(n).convert('RGB').resize((400,711)),(i*400,0))
    except Exception as e: print(e)
c.save(sys.argv[1])
