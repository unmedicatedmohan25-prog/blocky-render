from PIL import Image; import glob,sys
f=sorted(glob.glob(sys.argv[1])); w,h=300,533; c=Image.new('RGB',(w*len(f),h))
for i,p in enumerate(f): c.paste(Image.open(p).convert('RGB').resize((w,h)),(i*w,0)); print(p)
c.save('test.jpg')
