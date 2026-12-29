s=open('comp.py',encoding='utf8').read()
def r(a,b):
    global s
    assert a in s,a[:60]; s=s.replace(a,b)
r("constant_values=255));","constant_values=255)).copy();")
r("[.13, .085, .045]","[.115, .090, .070]"); r("[.80, .84, .90]","[.83, .86, .88]")
r("; m = (solid(m) if sh in ('q02', 'q03', 'q04', 'q12', 'q13', 'q16', 'q20') else m)","; m = solid(m) if sh in ('q02', 'q03', 'q04', 'q12', 'q13', 'q16', 'q20') else m; m = m.filter(ImageFilter.GaussianBlur(11)).point(lambda v: 255 if v > 128 else 0) if sh in ('q03', 'q13') else m; m = m")
open('comp.py','w',encoding='utf8').write(s)
