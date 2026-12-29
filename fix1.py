s=open('fall.py',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,(a[:70]); s=s.replace(a,b)
# --- haze thinner on the outside shots, brighter
r("exec(head_); GR","head_ = head_.replace('-1 / 15000.', '-1 / 42000.' if SHOT in ('q01', 'q21', 'q05', 'q10') else '-1 / 19000.')\nexec(head_); GR")
# --- chest: tighter framing, sleeves at both sides, ring turned to the camera, more light
r("box((.42, .20, .62), (0, -.40, .02), blackc, bev=.07, par=C)\n","box((.42, .20, .62), (0, -.40, .02), blackc, bev=.07, par=C)\n    wrinkle(bpy.data.objects[-2], .020, .10, 4, lv=1, seed=3); light('AREA', (-.5, 1.1, .75), (0, 0, 0), 9., .6, (1, .95, .88), par=C)\n    for x in (-1, 1): u_ = box((.17, .19, .42), (x * .335, -.10, .05), suit, (0, x * rad(-16), 0), .05, par=C, sub=16); wrinkle(u_, .018, .08, 4, lv=1, seed=5 + x)\n") if False else None
s=s.replace("suit, bev=.06, seg=5, par=C, sub=22); wrinkle(bpy.data.objects[-1], .014, .07, 4, lv=1, seed=3) if False else None; box(","suit, bev=.06, seg=5, par=C, sub=22); wrinkle(bpy.data.objects['CHESTBODY'], .010, .10, 4, lv=1, seed=3); SL = [box((.17, .20, .46), (x * .335, -.10, .02), suit, (0, x * rad(-14), 0), .05, 5, C, sub=16) for x in (-1, 1)]; [wrinkle(o_, .018, .08, 4, lv=1, seed=5 + i_) for i_, o_ in enumerate(SL)]; box(").replace("dyn.append(C); box((.50, .30, .74)","dyn.append(C); CB_ = box((.50, .30, .74)").replace("wrinkle(bpy.data.objects['CHESTBODY'],","wrinkle(CB_,")
r("L_, hi=2, cyc=True); tube([(-.146, .036, .030)","L_, hi=2, cyc=True); L_.children[0].rotation_euler = (0, 0, 0); tube([(-.146, .036, .030)")
r("D = [(-.146, .036, .030), (-.146, .078, .022), (-.146, .086, -.045), (-.146, .078, -.112), (-.146, .036, -.120)]","D = [(-.150, .044, .036), (-.182, .058, .026), (-.192, .064, -.045), (-.182, .058, -.116), (-.150, .044, -.126), (-.140, .040, -.045)]")
# hand on the ring: follow its new outer bar
r("grip((side * .150, .056 if side > 0 else .080, -.045)","grip((side * (.150 if side > 0 else .188), .056 if side > 0 else .064, -.045)")
r("CAM.matrix_basis = look((fx[0] * .6, 1.02 - .05 * t, .06","CAM.matrix_basis = look((fx[0] * .6, .92 - .05 * t, .06")
r("46, 6.3, 1.0); dyn.append(CAM); hd =","46, 6.3, .88); dyn.append(CAM); ex = -.15; hd =")
r("q14=1","q14=1") if "q14=1" in s else None
r("fx = dict(q07=(.10, -.06), q11=(-.10, -.06)).get(SHOT, (0, -.03))","fx = dict(q07=(.13, -.06), q11=(-.16, -.06)).get(SHOT, (0, -.03)); fx = (-.13 * ease((t - app + .5) / .5), -.05) if SHOT == 'q14' else fx")
# --- three rings: brighter
r("CAM = cam((0, 0, 0), (0, 1, 0), 50, 5.6, .15); dyn += [CAM, RS, MD, SM, LP, CB]; ex = -.8; light('AREA', (-.3, -.4, .2), (0, 0, 0), .8,","CAM = cam((0, 0, 0), (0, 1, 0), 50, 5.6, .15); dyn += [CAM, RS, MD, SM, LP, CB]; ex = -.25; light('AREA', (-.3, -.4, .2), (0, 0, 0), 1.6,")
# --- free fall: arms well inside the picture, tumbling
r("hand_open(RIG, (s * .34, .52, -.02), (s * .35, .9, .25), (0, -.5, 1), s, (s * .52, .12, -.30))","hand_open(RIG, (s * .205, .50, -.03), (s * .25, .9, .30), (0, -.5, 1), s, (s * .40, .14, -.30))")
r("RIG.rotation_euler = (rad(-6 + 5 * wob(t, .45)), rad(9 * wob(t, .5, 1)), 0); P2.rotation_euler = (0, 0, rad(24 * t))","RIG.rotation_euler = (rad(-6 + 9 * wob(t, .45)), rad(20 * wob(t, .42, 1)), 0); P2.rotation_euler = (0, 0, rad(38 * t))")
# --- steering lines: hands inside the frame
r("hz_ = .30 if not SHOT == 'q17' else .22; hp = V((s * .30, .30, hz_))","hz_ = .30 if not SHOT == 'q17' else .22; hw = .30 if up else .185; hp = V((s * hw, .34, hz_))")
r("tp = V((s * .285, .27, hz_ + .15))","tp = V((s * (hw - .012), .31, hz_ + .15))")
# --- wind sock: jumper clear of it, below and to the right
r("J.matrix_basis = TR(6.0 - 1.35 * t + .25 * t * t * .5, 11.5, 7.9 - .75 * t)","J.matrix_basis = TR(4.9 - .95 * t, 8.0, 3.05 - .42 * t)")
r("(1.3 + .4 * q, 0, 4.15 + .5 * q)","(1.35 + .2 * q, 0, 2.55 + .15 * q)")
r("(x * .8 + .25, 0, 2.55)","(x * .8 - .25, 0, 2.60)")
# --- automatic box: whole mechanism in frame, bright, slower spring
r("CAM = cam((0, 0, 0), (0, 1, 0), 46, 7.1, .40)","CAM = cam((0, 0, 0), (0, 1, 0), 52, 8., .46)")
r("light('AREA', (-.35, -.5, .35), (0, 0, 0), 2.2, .3, (1, .95, .88)); ex = -.55","light('AREA', (-.35, -.5, .35), (0, 0, 0), 5.5, .3, (1, .95, .88)); ex = -.1")
r("look((-.02 - .3 * z, -.44 + z, .035), (.004 - .55 * z, 0, .004)","look((-.02 - .3 * z, -.50 + z, .035), (-.002 - .50 * z, 0, .004)")
r(".035 - .10 * ease((u - .03) / .25) - .9 * max(0, u - .28) ** 2, .8 * max(0, u - .28) ** 2",".035 - .08 * ease((u - .03) / .25) - .10 * max(0, u - .30) ** 2, .06 * max(0, u - .30)")
open('fall.py','w',encoding='utf8').write(s)
k=open('kit3d.py',encoding='utf8').read(); a="b.f('MULTIPLY', b.f('POWER', b.f('MAXIMUM', c, 0.), 24.), .55)"; assert a in k
k=k.replace(a,"b.f('ADD', b.f('MULTIPLY', b.f('POWER', b.f('MAXIMUM', c, 0.), 14.), .16), b.f('MULTIPLY', b.f('POWER', b.f('MAXIMUM', c, 0.), 260.), .60))"); open('kit3d.py','w',encoding='utf8').write(k)
