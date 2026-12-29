# extra pictures for the bus film (run after textures.py): python tex_film.py
import re
src=open('textures.py').read().split("# altimeter")[0]; src=src.split("dial('g_speed'")[0]; exec(src)
dial('g_speed0',0,120,20,5,'km/h'); dial('g_rpm0',0,30,5,1,'RPM x100',zone=[(22,30,'#b3261e')])
def label(name,w,h,bg,fn,rad=0): im=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(im); d.rounded_rectangle((0,0,w-1,h-1),rad,fill=bg); fn(d,w,h); im.save(f'tex/{name}.png')
def esc(d,w,h):
    d.rounded_rectangle((16,16,w-17,h-17),36,outline='#111',width=14); d.text((w/2,140),'ESCAPE',font=F(190),fill='#111',anchor='mm'); d.text((w/2,330),'RAMP',font=F(190),fill='#111',anchor='mm'); d.text((w/2,490),'BRAKE FAIL HO TO',font=F(78),fill='#b3140f',anchor='mm'); d.text((w/2,580),'YAHAN MUDEIN',font=F(78),fill='#b3140f',anchor='mm'); d.polygon([(w/2-90,820),(w/2+20,820),(w/2-60,740),(w/2-150,640),(w/2-240,740),(w/2-190,740),(w/2-120,870)][:0] or [(120,760),(300,650),(300,715),(w-140,715),(w-140,805),(300,805),(300,870)],fill='#111')
label('s_escape',900,920,'#ffc814',esc,50)
label('s_route',1100,200,'#111',lambda d,w,h:(d.text((w/2,h/2),'PAHAAD ROADWAYS',font=F(108),fill='#ffd92e',anchor='mm')),16)
label('s_horn',1400,240,(0,0,0,0),lambda d,w,h:(d.text((w/2,h/2),'HORN OK PLEASE',font=F(140),fill='#ffe04a',anchor='mm',stroke_width=8,stroke_fill='#8c0f12')))
label('s_side',1800,240,(0,0,0,0),lambda d,w,h:(d.text((w/2,h/2),'PAHAAD ROADWAYS',font=F(170),fill='#fff3d0',anchor='mm',stroke_width=8,stroke_fill='#8c0f12')))
label('s_plate',620,170,'#ffd21a',lambda d,w,h:(d.rectangle((8,8,w-9,h-9),outline='#111',width=6),d.text((w/2,h/2),'PB 00 4170',font=F(100),fill='#111',anchor='mm')))
label('s_haz',300,300,'#b3140f',lambda d,w,h:(d.polygon([(150,40),(270,250),(30,250)],outline='#fff',width=22),d.polygon([(150,115),(205,215),(95,215)],outline='#fff',width=14)),40)
label('s_key',700,700,(0,0,0,0),lambda d,w,h:(d.text((w/2,90),'ON',font=F(110),fill='#fff',anchor='mm'),d.text((95,h/2),'OFF',font=F(90),fill='#ff5a4a',anchor='mm'),d.text((w-90,h/2),'ST',font=F(90),fill='#fff',anchor='mm')))
