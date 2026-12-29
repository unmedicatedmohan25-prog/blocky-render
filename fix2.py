s=open('fall.py',encoding='utf8').read()
def r(a,b):
    global s
    assert a in s,a[:70]; s=s.replace(a,b)
r("SL = [box((.17,","HP_ = box((.46, .28, .60), (0, -.14, -.70), suit, bev=.06, seg=5, par=C, sub=20); wrinkle(HP_, .014, .09, 4, lv=1, seed=8); SL = [box((.17,")
r("k.rotation_euler = (rad(10 + 5 * wob(t, .8, s)), 0, 0)","k.rotation_euler = (rad(48 + 5 * wob(t, .8, s) - 14 * fl(t)), 0, 0)")
r("q17=4200","q17=11000")
r("o.location = (rnd.uniform(*span[:2]), rnd.uniform(*span[2:]), .015)","o.location = (rnd.uniform(*span[:2]), rnd.uniform(*span[2:]), .015) if SHOT != 'q17' else (rnd.gauss(0, 6.5), 3 + 38 * rnd.random() ** 1.5, .015)")
r("((.13, .25, .03), (.24, .27, .06), (.08, .18, .02))","((.19, .34, .045), (.32, .35, .08), (.13, .27, .03))")
r(".15 - 2.95 * s_",".15 - 2.40 * s_")
r("(.15 + .55 * x + .15 * r, 0,","(.10 + .75 * x + .15 * r, 0,")
open('fall.py','w',encoding='utf8').write(s)
