"""HX-9: roller-locked 9 mm submachine gun with a stamped receiver. Invented maker and markings."""
from gunlib import *
from kr74 import dot

P = .78  # paint over steel


def build():
    g = Gun('hx9')
    # ------------------------------------------------ stamped receiver, bore on z = 0
    sec = [(-13, -17, 2), (-17.4, -11, 4), (-17.8, 2, 6), (-13.5, 13, 5), (-9.6, 19, 3), (-9.6, 27, 6), (-5, 32, 6), (5, 32, 6), (9.6, 27, 6), (9.6, 19, 3), (13.5, 13, 5), (17.8, 2, 6), (17.4, -11, 4), (13, -17, 2)]
    r = ext(sec, -214, 2, 'x', b=1, n=7)
    for s in (1, -1):
        # long pressed channels
        cut(r, ext([(-206, -7, 2.2), (-96, -7, 2.2), (-90, -1, 2.2), (-96, 2.6, 2.2), (-206, 2.6, 2.2)], s * 16.5, s * 40, b=0))
        cut(r, ext([(-14, -12, 2), (-4, -12, 2), (-4, 8, 2), (-14, 8, 2)], s * 17, s * 40, b=0))
        cut(r, turn(box(-200, -30, 11.4, 13, 14, 22, 0), 0) if s > 0 else box(-200, -30, -13, -11.4, 14, 22, 0))
    # port on the right
    cut(r, ext([(-84, -6, 3), (-36, -6, 3), (-36, 11, 3), (-84, 11, 3)], -40, -7, b=0), cyl(-190, 20, 12.4, 0, 44), box(-190, 10, -6, 6, 10, 26, 2))
    g.put(edge(r, .35), STEEL, P)
    bc = cyl(-170, -18, 12, .6, 44); cut(bc, *[box(-78 + i * 4.6, -75.8 + i * 4.6, -20, -11, -6, 9, 0) for i in range(3)], box(-46, -10, -20, -9.2, -3, 12, 1)); g.put(edge(bc, .25), BARE, .62, 'bolt'); g.info['bolt'] = 50
    # cocking tube carried over the barrel, with the folding handle in its slot
    ct = lathe([(0, 9.2), (152, 9.2), (156, 9.2), (158, 8.2), (158, 0)], 44, z=22)
    cut(ct, ext([(66, 18, 2.2), (146, 18, 2.2), (146, 24.4, 2.2), (136, 29, 2), (134, 24.4, 1), (66, 24.4, 2.2)], 4, 30, b=0), cyl(40, 150, 7, 0, 32, z=22))
    g.put(edge(ct, .3), STEEL, P)
    g.put(cyl(50, 136, 6.6, .5, 28, z=22), STEEL, .7, 'charge')
    ch = rod((130, 5, 21.4), (126, 30, 22.5), 3.1, 18, .5); g.put(ch, STEEL, .95, 'charge')
    kb = lathe([(0, 3.4), (1, 5.4), (4, 6.2), (20, 5.6), (22, 4.6), (22.6, 0)], 28); cut(kb, *[tube(4 + i * 3.4, 5.2 + i * 3.4, 9, 5.3, .01, 28) for i in range(5)])
    kb.data.transform(Matrix.Translation((127.4, 20, 22)) @ Matrix.Rotation(math.radians(98), 4, 'Z')); g.put(edge(kb, .2), POLY, .9, 'charge')
    g.info['charge'] = 62

    # ------------------------------------------------ magazine well
    mw = ext([(-24, -14, 2), (-26, -48, 2), (-31, -52, 2), (-66, -46, 2), (-63, -14, 2)], -14.4, 14.4, b=2, seg=3)
    cut(mw, ext([(-29, -10), (-31, -60), (-62.5, -60), (-60, -10)], -11.4, 11.4, b=0))
    for s in (1, -1): cut(mw, ext([(-32, -20, 2), (-58, -20, 2), (-60, -41, 2), (-34, -44, 2)], s * 13.6, s * 30, b=0))
    g.put(edge(mw, .35), STEEL, P)
    g.put(edge(ext([(-66, -26, 1), (-72, -28, 2), (-76, -50, 3), (-71, -52, 2), (-67, -44, 2)], -5, 5, b=1), .3), STEEL, 1)

    # ------------------------------------------------ polymer trigger housing with the grip built in
    th = ext([(-72, -15, 2), (-72, -24, 3), (-78, -30, 3), (-136, -31, 4), (-160, -34), (-194, -30, 12), (-212, -24, 4), (-212, -14, 1)], -14.8, 14.8, b=2.2, seg=3)
    gd = along(spline([(-77, 0, -28), (-79, 0, -44), (-86, 0, -54), (-104, 0, -58), (-128, 0, -56), (-139, 0, -46), (-142, 0, -32)], 6), outline([(-2.4, -6.5, 1.2), (2.4, -6.5, 1.2), (2.4, 6.5, 1.2), (-2.4, 6.5, 1.2)], 3)); add(th, gd)
    for s in (1, -1): cut(th, ext([(-84, -19, 2), (-134, -19, 2), (-134, -27, 2), (-84, -27, 2)], s * 14.2, s * 30, b=0))
    g.put(edge(th, .5), POLY, 1)
    grip(g, [(-162, -28, 22, 14.4, 3.2), (-163, -40, 21, 14.6, 3), (-166, -54, 20.4, 15), (-172, -72, 21.4, 15.6), (-178.5, -92, 22, 15.6), (-184, -108, 22.6, 15.4), (-187, -119, 23.4, 15.2, 3)], panel=(-110, -44, 8), tint=1,
         tail=ext([(-176, -25, 2), (-206, -19, 4), (-210, -24, 3), (-196, -38, 12), (-186, -58, 5), (-172, -58)], -11, 11, b=4, seg=3))
    # fire selector with painted stops
    for s in (1, -1):
        sl = add(cyl(14, 17.4, 6.2, .6, 32, ax='y', at=(0, 0, 0)), ext([(-4, -4, 2), (22, -3, 2.6), (23, 3, 2.6), (-4, 4, 2)], 15.6, 18.6, b=.8)); cut(sl, *[box(9 + i * 2.8, 10.2 + i * 2.8, 18, 20, -8, 8, 0) for i in range(5)])
        sl = edge(sl, .25)
        if s < 0: sl.data.transform(Matrix.Scale(-1, 4, (0, 1, 0))); sl.data.flip_normals()
        g.put(move(sl, -150, 0, -22.5), STEEL, 1, 'selector')
        for j, (c, a) in enumerate((((.8, .8, .8), 24), ((.75, .07, .04), -8), ((.75, .07, .04), -32))):
            x, z = -150 + 27.5 * math.cos(math.radians(a)), -22.5 + 27.5 * math.sin(math.radians(a))
            n = 1 if j < 2 else 3
            if z < -30: continue
            for q in range(n): g.put(cyl(s * 14.75, s * 14.9, 1.3, 0, 14, ax='y', at=(x - q * 3.4, 0, z)), MARK, c)
    g.pivot['selector'] = (-150, 0, -22.5)
    tr = along(spline([(-112, 0, -28), (-109.5, 0, -36), (-112.5, 0, -44), (-108.5, 0, -51.5)], 7), outline([(-2.6, -3.6, 1.4), (2.6, -3.6, 1.4), (3.8, 3.6, 1.4), (-3.8, 3.6, 1.4)], 3), scale=[1.3 - .45 * i / 21 for i in range(22)]); g.put(edge(tr, .2), STEEL, 1.1, 'trigger'); g.pivot['trigger'] = (-112, 0, -22)
    for x, z in ((-82, -22.8), (-206, -18.5)): g.put(pin(x, z, 2.8, 15.5), STEEL, 1)

    # ------------------------------------------------ handguard: wide ribbed polymer, with a forward light housing
    base = outline([(-11, 14, 2), (-18, 8, 6), (-21, -8, 8), (-17, -24, 8), (-8, -29, 7), (8, -29, 7), (17, -24, 8), (21, -8, 8), (18, 8, 6), (11, 14, 2)], 6)
    def hs(x, k=1): 
        t = (x - 4) / 140; w = (.95 + .09 * math.sin(max(0, min(1, t)) * math.pi)) * k
        return [(x, a * w, b * w) for a, b in base]
    hg = loft([hs(4, .97), hs(5.5)] + [hs(5.5 + 137 * i / 18) for i in range(1, 19)] + [hs(144, .97)])
    for i in range(11):
        x = 24 + i * 9.4
        add(hg, loft([hs(x - 2.3, 1), hs(x - 1.3, 1.04), hs(x + 1.3, 1.04), hs(x + 2.3, 1)]))
    cut(hg, cyl(-10, 200, 9.9, 0, 40, z=22), cyl(-10, 200, 9.6, 0, 32))
    g.put(edge(hg, .45), POLY, .95)
    wl = lathe([(128, 0), (128, 12), (146, 12), (152, 15), (172, 15.6), (174, 14.8), (174, 13), (170, 12.6), (169, 0)], 48, z=-20); cut(wl, *[turn(box(153, 167, 14.6, 20, -1.2, 1.2, 0), a * 24, 'X', (0, 0, 0)) for a in range(0)])
    cut(wl, *[move(turn(box(153.5, 168, 14.5, 20, -1.3, 1.3, 0), a * 24, 'X'), 0, 0, -20) for a in range(15)]); g.put(edge(wl, .3), ANOD, .8); g.put(cyl(168, 172.4, 12.6, .2, 36, z=-20), GLASS); g.info['lamp'] = [174, 0, -20]
    for s in (1, -1): g.put(edge(ext([(118, -19, 2), (138, -19, 2), (138, -11, 2), (118, -11, 2)], s * 19.5, s * 22.6, b=.8), .3), RUBBER, 1)

    # ------------------------------------------------ front sight hood, barrel, three lugs
    fs = ext([(-10, 9, 2), (-13, 18, 4), (-13, 30, 8), (-8, 38, 6), (8, 38, 6), (13, 30, 8), (13, 18, 4), (10, 9, 2), (9.5, -9, 4), (-9.5, -9, 4)], 150, 164, 'x', b=1.2); g.put(edge(fs, .35), STEEL, P)
    hd = tube(151, 163, 15.5, 13, .7, 48, z=48); g.put(hd, STEEL, P); g.put(edge(box(152, 162, -7, 7, 31, 38, 1.5), .3), STEEL, P)
    g.put(cyl(37, 48.4, 1.2, .2, 14, ax='z', at=(157, 0, 0)), STEEL, 1.2); g.put(cyl(36, 42, 2.6, .4, 16, ax='z', at=(157, 0, 0)), STEEL, 1)
    br = cyl(0, 214, 7.6, .8, 40); cut(br, cyl(190, 230, 4.4, 0, 24)); g.put(edge(br, .2), STEEL, .9); g.put(cyl(188, 192, 4.6, 0, 20), DARK)
    for a in range(3): g.put(edge(turn(box(183, 191, -3.4, 3.4, 6.5, 10.6, .8), a * 120, 'X'), .2), STEEL, .9)
    for i in range(4): g.put(tube(200 + i * 3.2, 201.8 + i * 3.2, 7.95, 7, .2, 32), STEEL, 1)
    g.info['muzzle'] = [216, 0, 0]

    # ------------------------------------------------ rotary rear sight, rail and dot
    g.put(edge(ext([(-196, 29, 1), (-168, 29, 1), (-168, 38, 3), (-196, 38, 3)], -9, 9, b=1.2), .3), STEEL, P)
    dr = cyl(0, 15, 11.5, .8, 40, ax='z', at=(-182, 0, 36)); cut(dr, *[move(turn(ext([(-2.2, 7), (2.2, 7), (3, 20), (-3, 20)], 45, 60, 'z', b=0), a * 90, 'Z'), -182, 0, 0) for a in range(4)], cyl(46, 60, 6.5, 0, 28, ax='z', at=(-182, 0, 0)))
    g.put(edge(dr, .25), STEEL, .95)
    rb = ext([(-134, 24, 2), (-44, 24, 2), (-44, 35), (-134, 35)], -10.2, 10.2, b=.8); cut(rb, *[box(-126 + i * 21, -114 + i * 21, -20, 20, 31, 34, 1) for i in range(4)]); g.put(edge(rb, .3), ANOD, .9)
    for s in (1, -1):
        for x in (-124, -54): g.put(edge(ext([(x - 6, 18, 2), (x + 6, 18, 2), (x + 6, 33, 2), (x - 6, 33, 2)], s * 8.5, s * 13, b=.8), .3), ANOD, .9); g.put(screw(x, s * 12.8, 25, 2.5, s, 'hex', .8), STEEL, .9)
    g.put(rail(-138, -40, 41, h=7.5), ANOD, .95)
    dot(g, -92, 41)

    # ------------------------------------------------ back plate and sliding stock
    bk = ext([(-212, -25, 3), (-226, -23, 4), (-228, 2, 5), (-226, 30, 5), (-212, 33, 3)], -18.6, 18.6, b=3, seg=3); g.put(edge(bk, .4), STEEL, P * .95)
    for s in (1, -1):
        st = ext([(-392, 2.5, 1), (-206, 2.5, 1), (-150, 2.5, 1), (-150, -6.5, 1), (-392, -6.5, 1)], s * 18.4, s * 22.4, b=.6); cut(st, *[ext([(-238 - i * 24, -4, 2), (-254 - i * 24, -4, 2), (-254 - i * 24, 0, 2), (-238 - i * 24, 0, 2)], s * 21.6, s * 30, b=0) for i in range(6)])
        g.put(edge(st, .3), STEEL, .95)
        g.put(edge(box(-230, -205, s * 17, s * 24, -9.5, 5.5, 1.5), .35), STEEL, P)
    bt = ext([(-390, 27, 4), (-401, 29, 5), (-405, 0, 40), (-402, -62, 30), (-396, -100, 4), (-387, -98, 4), (-391, -40, 20), (-388, 0, 20)], -15.6, 15.6, b=3, seg=3, n=8); add(bt, box(-395, -380, -22.6, 22.6, -9, 5, 2))
    cut(bt, *[box(-420, float(np.interp(z, [-96, -62, 0, 26], [-395.5, -401, -403.6, -400])) , -11, 11, z, z + 2.6, 0) for z in range(-90, 24, 7)]); g.put(edge(bt, .5), RUBBER, 1.15)

    # ------------------------------------------------ markings
    M = lambda s, sz, x, z, y=14.48, sd=1, c=.55, **k: g.put(text(s, sz, x, y * sd, z, sd, h=.05, **k), MARK, c)
    M('HX-9', 4.6, -35, -26.6, 13.7, bold=.05, space=1.05); M('9 MM', 2.4, -35.5, -32, 13.7); M('44 1907', 2.6, -36, -38.6, 13.7)
    M('LENZ & SOHN', 2.9, -104, -3.6, 16.6, c=.4, space=1.1)
    M('HX-9', 4.6, -57, -30, 13.7, -1, .5, bold=.05)

    # ------------------------------------------------ curved steel magazine
    def at(t):
        a = math.radians(2 + t * 24); R = 470
        return -45.5 + R * (math.cos(math.radians(2)) - math.cos(a)), -4 - R * (math.sin(a) - math.sin(math.radians(2))) * 1.0, 2 + t * 24
    base2 = outline([(-15.6, -9, 3), (-11, -10.8, 2), (11, -10.8, 2), (15.6, -8, 3.4), (15.6, 8, 3.4), (11, 10.8, 2), (-11, 10.8, 2), (-15.6, 9, 3)], 4)
    def ring(t, kx=1, ky=1):
        x, z, a = at(t); ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        return [(x + p * kx * ca, q * ky, z + p * kx * sa) for p, q in base2]
    m = loft([ring(i / 26) for i in range(27)])
    for s in (1, -1):
        for off in (-6, 6):
            add(m, along([(at(.28 + .64 * i / 14)[0] + off, s * 10.5, at(.28 + .64 * i / 14)[1] + off * math.sin(math.radians(at(.28 + .64 * i / 14)[2]))) for i in range(15)], ell(1.9, 1.1, 12), scale=[.5] + [1] * 13 + [.5]))
    for i in range(6):
        x, z, a = at(.34 + i * .1); 
        cut(m, cyl(8, 16, 1.7, 0, 16, ax='y', at=(x, 0, z))); g.put(cyl(8, 9.2, 1.9, 0, 12, ax='y', at=(x, 0, z)), BRASS, .7, 'mag')
    g.put(edge(m, .35), STEEL, .85, 'mag')
    x, z, a = at(1); fp = ext([(x - 18, z - 5, 2), (x - 17.5, z + 3, 1), (x + 17.5, z + 3, 1), (x + 19, z - 5, 2)], -12.8, 12.8, b=1.4); g.put(edge(turn(fp, -a, 'Y', (x, 0, z)), .3), POLY, .9, 'mag')
    for y, zz in ((2.4, 2.5), (-2.6, -5)):
        c, b = cartridge(19.1, 4.95, 4.75, 17.8, 10.2, 4.5, tip=.1, at=(-59, y, zz)); g.put(c, BRASS, 1, 'mag'); g.put(b, COPPER, 1, 'mag')
    g.pivot['mag'] = (-45, 0, -30)
    g.info.update(length=620, eject=[-60, -17, 2])
    return g
