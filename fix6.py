s=open('fall.py',encoding='utf8').read(); a=s.index("elif SHOT == 'q20':"); b=s.index("    LV.append(lv)",a)+len("    LV.append(lv)"); q=s[a:b]
def r(x,y):
    global q
    assert x in q,x[:80]; q=q.replace(x,y)
L=q.split('\n')
# whole mechanism now hangs on the jumper's own backpack
L[1]=L[1].replace("CAM = cam((0, 0, 0), (0, 1, 0), 52, 8., .46); dyn.append(CAM); pnl = box((.60, .06, .60), (0, .055, 0), blackc, bev=.03, sub=20); wrinkle(pnl, .008, .06, 4, lv=1, seed=2); ","""m = Man(None, True); CAM = cam((0, 0, 0), (0, 1, 0), 52); dyn.append(CAM); [setattr(o, 'hide_render', True) for o in m.root.children if abs(o.location.y + .335) < .001 and abs(o.location.z - .14) < .001]
    PKG = grp('pack'); PK = PKG.__enter__(); box((.315, .006, .305), (0, .020, 0), cloth('lining', (.16, .17, .18), (.10, .11, .12), 600), bev=.002, sub=8); [web(p_, .016, .003, strapG, sd_) for p_, sd_ in (([(-.16, .016, .155), (0, .014, .155), (.16, .016, .155)], (0, 0, 1)), ([(-.16, .016, -.155), (0, .014, -.155), (.16, .016, -.155)], (0, 0, 1)), ([(-.16, .016, -.155), (-.16, .014, 0), (-.16, .016, .155)], (1, 0, 0)), ([(.16, .016, -.155), (.16, .014, 0), (.16, .016, .155)], (1, 0, 0)))]
    """)
q='\n'.join(L)
i=q.index("    light('AREA', (-.35"); j=q.index("    def lv(t):")
q=q[:i]+"""    PKG.__exit__(); PK.parent = m.root; PK.location = (0, -.352, .055); KE = empty(None); rm = Ram(KE, 3.1, 0, (.17, -.06, .26), .006); ex = -.70
    def tick(t):
        u = max(0, t - tf); k = ease(u / .16); FA.rotation_euler = (rad(-128) * k, 0, 0); FB.rotation_euler = (rad(128) * k, 0, 0); LA.location = V((.02, -.10, .22)) * (u * 5) ** 1.3; LC.location = V((-.01, -.08, -.18)) * (u * 5) ** 1.3; s = (.02 + .98 * ease((u - .03) / .16)) * (1 - ease((u - .50) / .12)) + .001; sp.scale = (s, s, s); sp.location = V((.065, .035 - .09 * ease((u - .03) / .18) - 14 * max(0, u - .22) ** 2, .5 * max(0, u - .22))); sk_.scale = (max(.001, 1.6 * (1 - u / .10)) if 0 < u < .10 else .001,) * 3
        up_ = ease((u - .42) / .55); m.root.matrix_basis = RZ_(rad(5 * wob(t, .4) * (1 - up_))) @ RX(rad(-62 + 56 * up_)) @ RY(rad(5 * wob(t, .45, 1))); w_ = 1 - .6 * up_
        m.pose((138 + 6 * wob(t, 1.6), 136 + 6 * wob(t, 1.7, 1)), (92, 94), (-8, -8), ((-20 * w_ + 9 * wob(t, 1.3), 12), (-22 * w_ + 9 * wob(t, 1.2, 2), 12)), (54 * w_ + 10 * wob(t, 1.4), 50 * w_ + 10 * wob(t, 1.3, 1)), 14, 0)
        i_ = ease((t - .42) / .95); d_ = ease((t - 1.3) / 1.6) * (1 - ease((t - tf + .28) / .28)); P_ = V((.75, -3.15, -1.05)).lerp(V((0, -1.00, .045)), i_).lerp(V((-.045, -.86, .058)), d_); Q_ = V((0, -.15, .05)).lerp(V((0, -.35, .055)), i_).lerp(V((-.040, -.35, .062)), d_); M_ = m.root.matrix_basis; o_ = ease((u - .24) / .62)
        CAM.matrix_basis = look((M_ @ P_).lerp(V((3.3, -5.4, 1.9)), o_), (M_ @ Q_).lerp(V((0, 0, 1.05)), o_), 2 * wob(t, .3)); c_ = .85 * ease((u - .30) / .42) + .001; KE.scale = (c_, c_, c_); GR.location = (0, 0, -ALT0 + 45 * min(t, tf) + 14 * u)
    LV.append(lambda t: rm.set(max(.04, ease((t - tf - .40) / .50)), 0, 0, t))
"""+q[j:]
s=s[:a]+q+s[b:]
s=s.replace("ALT0 = dict(q13=300,","ALT0 = dict(q20=345, q13=300,")
open('fall.py','w',encoding='utf8').write(s)
