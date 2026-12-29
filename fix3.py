s=open('fall.py',encoding='utf8').read()
def r(a,b):
    global s
    assert a in s,a[:70]; s=s.replace(a,b)
r("rod(tp, tp + (V((s * .20, .055, .43)) - tp) * 1., .0024, wht, par=G_)","LN.append((rod(tp, V((s * .20, .055, .43)), .0024, wht, par=RIG if not up else G_), G_, tp, V((s * .20, .055, .43)))); dyn.append(LN[-1][0])")
r(".0014); TG = []",".0014); TG = []; LN = []")
r("sun.data.energy = 9.5 if not GROUND else 6.5","""if SHOT in ('q15', 'q17'):  # the steering line always runs from the ring to the handle
    tick0 = tick
    def tick(t):
        tick0(t)
        for o, g, tp, rg in LN: a = tp + g.location; d = rg - a; o.matrix_basis = Matrix.LocRotScale((a + rg) / 2, d.to_track_quat('Z', 'Y'), V((1, 1, d.length / (rg - tp).length)))
if SHOT == 'q11': [setattr(o, 'hide_render', True) for o in HR_.children_recursive]  # already pulled and thrown away
sun.data.energy = 9.5 if not GROUND else 6.5""")
r("dyn.append(CAM); ex = -.25; hd =","dyn.append(CAM); ex = .05; hd =")
r("(.10 + .75 * x + .15 * r, 0,","(.10 + .75 * x - .16 * r, 0,")
r("look((-.02 - .3 * z, -.50 + z, .035), (-.002 - .50 * z, 0, .004)","look((-.02 - .3 * z + .030 * ease((t - tf) / .3), -.50 + z - .05 * ease((t - tf) / .3), .035), (-.002 - .50 * z + .030 * ease((t - tf) / .3), 0, .004)")
open('fall.py','w',encoding='utf8').write(s)
p=open('plan.py',encoding='utf8').read(); a='@q11 Turant reserve kheench*1'; assert a in p; open('plan.py','w',encoding='utf8').write(p.replace(a,a[:-1]+'2'))
