"""KR-74: stamped and riveted rifle, 7.62, curved steel magazine, dark laminated wood. Invented maker and markings."""
from gunlib import *

REC = .8     # parkerised receiver tint


def build():
    g = Gun('kr74')
    # Bore on z = 0. Receiver runs x -268..0 with the trunnion at the front.
    # ------------------------------------------------ receiver shell (stamped sheet, 31 wide)
    r = ext([(0, -4, 1), (0, -45, 2), (-150, -45, 2), (-262, -42, 4), (-268, -36, 4), (-268, -4, 1)], -15.6, 15.6, b=1.6)
    # top is open; only the edge rails show beside the cover
    cut(r, box(-258, -10, -12.6, 12.6, -30, 10, 0))
    # magazine well
    cut(r, box(-92, -14, -12.8, 12.8, -60, -20, 1))
    for s in (1, -1):
        # the long pressed dimple over the magazine, and lightening rib
        cut(r, ext([(-76, -24, 5), (-32, -24, 5), (-32, -35, 5), (-76, -35, 5)], s * 14.7, s * 30, b=0))
        cut(r, ext([(-240, -17.5, 1), (-118, -17.5, 1), (-118, -19, 1), (-240, -19, 1)], s * 15.1, s * 30, b=0))
    g.put(edge(r, .35), STEEL, REC)
    # rivets: trunnion front, trunnion rear, trigger guard
    for s in (1, -1):
        for x, z, q in ((-8, -12, 3.1), (-22, -12, 3.1), (-8, -38, 2.9), (-20, -38, 2.9), (-250, -14, 3), (-250, -32, 3), (-236, -23, 2.7), (-108, -39.5, 2.2), (-100, -39.5, 2.2)):
            rv = lathe([(-1, q), (.3, q), (.95, q * .78), (1.35, q * .4), (1.5, 0)], 20)
            rv.data.transform(Matrix.Rotation(math.radians(90 * s), 4, 'Z'))
            g.put(move(rv, x, s * 15.5, z), STEEL, REC * 1.1)
        for x, z, q in ((-146, -26, 3), (-162, -22, 2.7), (-196, -24, 3.2)):
            pn = cyl(0, 1.4, q, .35, 24); pn.data.transform(Matrix.Rotation(math.radians(90 * s), 4, 'Z'))
            g.put(move(pn, x, s * 15.3, z), BARE, .45)
    # front trunnion block and barrel socket
    tk = ext([(-15.3, -45, 3), (15.3, -45, 3), (15.3, 2, 3), (11, 13.5, 5), (-11, 13.5, 5), (-15.3, 2, 3)], -18, 3, 'x', b=1)
    g.put(edge(tk, .35), STEEL, REC * .9)

    # ------------------------------------------------ dust cover: ribbed pressing
    def cov(k=0):
        return [(-15.2 - k, -4, .5), (-15.6 - k, 4, 5), (-12.5 - k, 17 + k, 9), (0, 20.5 + k, 20), (12.5 + k, 17 + k, 9), (15.6 + k, 4, 5), (15.2 + k, -4, .5)]
    dc = ext(cov(), -262, -19, 'x', b=1.2, n=8)
    for x in (-236, -214, -192, -52, -38): add(dc, ext(cov(1), x - 3.2, x + 3.2, 'x', b=.9, n=8))
    # port on the right, with the carrier showing
    cut(dc, ext([(-142, -12, 1), (-58, -12, 1), (-58, 6.5, 4), (-142, 6.5, 4)], -40, -7.5, b=0), box(-258, -23, -12, 12, -10, 12, 0), ext([(-166, 2.6, 1.9), (-60, 2.6, 1.9), (-60, -12, 0), (-166, -12, 0)], -40, -10, b=0))
    g.put(edge(dc, .35), STEEL, REC * .96)
    bt = box(-270, -261, -6.4, 6.4, 2, 12, 2); g.put(edge(bt, .3), STEEL, 1.1)
    # top rail on the cover with a low red dot
    rb = ext([(-176, 16), (-84, 16), (-84, 25), (-176, 25)], -9.5, 9.5, b=.8); cut(rb, *[box(-166 + i * 26, -152 + i * 26, -20, 20, 15, 21.4, 1) for i in range(3)])
    g.put(edge(rb, .3), ANOD, .9); g.put(rail(-180, -80, 31.4, h=8), ANOD, .95)
    dot(g, -128, 31.4)

    # ------------------------------------------------ bolt carrier, charging handle
    bc = cyl(-176, -24, 10.6, .7, 40, z=-1.5); add(bc, box(-176, -60, -9, 9, 0, 11.5, 2))
    cut(bc, *[box(-92 + i * 5, -89.4 + i * 5, -20, -9.4, -14, 12, 0) for i in range(3)], box(-70, -20, -20, -7.4, -4, 14, 1))
    g.put(edge(bc, .35), BARE, .5, 'bolt')
    h = along(spline([(-60, -7, 0), (-60, -17, 0), (-61, -26, 2.5), (-62.5, -34, 5), (-63, -40, 6)], 5), ell(4.6, 4.4, 20), scale=[1.1, 1.08, 1.05, 1, 1, 1, .98, .96, .95, .95, .96, .98, 1, 1.05, 1.1, 1.14, 1.16, 1.15, 1.1, .95, .6], up=(0, 0, 1))
    g.put(edge(h, .3), BARE, .42, 'bolt')
    g.info['bolt'] = 88

    # big selector lever on the right; notch plate
    sl = ext([(-196, -19, 5), (-188, -17.5, 4), (-98, -5.5, 3), (-94, -9, 2.5), (-96, -12.5, 2), (-112, -12.6, 2), (-186, -29, 5), (-196, -30, 5)], -18.3, -16.7, b=.5)
    add(sl, box(-110, -97, -22.6, -17, -11.6, -7.6, 1))
    cut(sl, ext([(-178, -18.6, 2), (-128, -11.8, 2), (-128, -14, 2), (-178, -23.4, 2)], -30, -17.7, b=0))
    g.put(edge(sl, .25), STEEL, REC * 1.15, 'selector')
    hb = cyl(-20, -15.5, 6, .7, 32, ax='y', at=(-190, 0, -24)); g.put(hb, STEEL, 1.1, 'selector')
    g.pivot['selector'] = (-190, 0, -24)

    # ------------------------------------------------ trigger group
    gd = along(spline([(-100, 0, -46), (-112, 0, -46.5), (-116, 0, -56), (-122, 0, -70), (-134, 0, -73.5), (-166, 0, -73.5), (-177, 0, -66), (-181, 0, -47)], 6), outline([(-1.4, -7, .8), (1.4, -7, .8), (1.4, 7, .8), (-1.4, 7, .8)], 2))
    g.put(edge(gd, .25), STEEL, REC)
    mr = ext([(-98, -44, 2), (-91, -47, 1), (-92, -62, 4), (-97, -76, 4), (-101, -76, 3), (-100, -58, 6)], -5.5, 5.5, b=1); g.put(edge(mr, .3), STEEL, REC * 1.2)
    tr = along(spline([(-146, 0, -40), (-143.5, 0, -50), (-146, 0, -59), (-141.5, 0, -68)], 7), outline([(-2.2, -3.6, 1.3), (2.2, -3.6, 1.3), (3.4, 3.6, 1.3), (-3.4, 3.6, 1.3)], 3), scale=[1.35 - .5 * i / 21 for i in range(22)])
    g.put(edge(tr, .2), BARE, .5, 'trigger'); g.pivot['trigger'] = (-146, 0, -28)

    # ------------------------------------------------ grip and stock
    grip(g, [(-194, -44.5, 19, 12.5, 3), (-195.5, -54, 18.6, 13.4), (-200.5, -70, 18.4, 14.6), (-207, -88, 19.6, 15.4), (-214, -106, 20.4, 15.4), (-220.5, -124, 21.6, 15.2), (-224.5, -136, 22.6, 15, 3)], panel=(-124, -62, 8), tint=.9)
    g.put(screw(-223, 0, -142.4, 4, -1, 'slot', 1, 'z'), STEEL, .8)
    st = ext([(-262, -5, 4), (-300, -6, 14), (-384, -12, 30), (-498, -16, 6), (-502, -60, 60), (-500, -124, 6), (-470, -120, 20), (-352, -60, 50), (-296, -41, 16), (-262, -41, 4)], -18, 18, b=7, seg=5, n=8)
    def slim(x, y, z):
        t = max(0, min(1, (-262 - x) / 80)); return (x, y * (.84 + .2 * t * t * (3 - 2 * t)), z)
    warp(st, slim)
    cut(st, ext([(-334, -24, 10), (-420, -32, 10), (-430, -72, 12), (-366, -47, 14)], -40, 40, b=0))
    for s in (1, -1):
        cut(st, ext([(-326, -18, 12), (-424, -25, 14), (-440, -82, 16), (-362, -54, 18)], s * 15.8, s * 40, b=0))
    g.put(edge(st, 1.1, 3), WOOD, 1)
    bp = ext([(-497, -14, 4), (-504, -15, 4), (-508, -60, 60), (-506, -126, 4), (-498, -126, 2), (-500, -60, 60)], -18.6, 18.6, b=2.2, seg=3, n=8)
    cut(bp, *[box(-520, -504.8, -13, 13, -116 + i * 6.5, -113.6 + i * 6.5, 0) for i in range(14)])
    g.put(edge(bp, .5), RUBBER)
    for z in (-26, -112): g.put(screw(-470, 17.9, z, 3.2, 1, 'slot', .3), STEEL, .8) if False else None
    g.put(edge(ext([(-262, -3, 2), (-286, -4, 2), (-284, -14, 3), (-262, -16, 2)], -6, 6, b=1), .3), STEEL, REC)

    # ------------------------------------------------ handguard: wood lower with palm swell and rails, vented steel upper
    f0, f1 = 6, 156
    base = outline([(-15.4, 1, 1), (-20.5, -8, 8), (-19, -24, 9), (-10, -33, 9), (10, -33, 9), (19, -24, 9), (20.5, -8, 8), (15.4, 1, 1)], 5)
    def lowsec(x):
        t = (x - f0) / (f1 - f0); w = 1 + .16 * math.sin(max(0, min(1, (t - .1) / .8)) * math.pi) ** 1.5
        return [(x, a * w, b * (1 if b > -10 else .96 + .05 * w)) for a, b in base]
    lo = loft([lowsec(f0 + (f1 - f0) * i / 20) for i in range(21)])
    for s in (1, -1):
        cut(lo, *[ext([(34 + i * 32, -14, 3), (58 + i * 32, -14, 3), (58 + i * 32, -20, 3), (34 + i * 32, -20, 3)], s * 18.3, s * 50, b=0) for i in range(4)])
    g.put(edge(lo, .7, 2), WOOD, 1)
    for x in (f0 - 4, f1 - 1):
        fe = ext([(-16.5, 2, 1), (-20.6, -7, 8), (-19.2, -24, 9), (-10, -33.5, 9), (10, -33.5, 9), (19.2, -24, 9), (20.6, -7, 8), (16.5, 2, 1)], x, x + 6, 'x', b=.8); g.put(edge(fe, .3), STEEL, REC)
    up = ext([(-15.8, 1.6, 1), (-17.6, 10, 5), (-15.6, 28, 9), (-7, 35.5, 7), (7, 35.5, 7), (15.6, 28, 9), (17.6, 10, 5), (15.8, 1.6, 1)], 26, f1, 'x', b=1.2, n=7)
    cut(up, cyl(0, 200, 10.6, 0, 40, z=23), box(0, 200, -12, 12, -5, 15, 0), *[ext([(42 + i * 26, 13, 3.6), (62 + i * 26, 13, 3.6), (62 + i * 26, 21, 3.6), (42 + i * 26, 21, 3.6)], -40, 40, b=0) for i in range(4)], *[ext([(42 + i * 26, -3.4, 3.2), (62 + i * 26, -3.4, 3.2), (62 + i * 26, 3.4, 3.2), (42 + i * 26, 3.4, 3.2)], 30, 50, 'z', b=0) for i in range(4)])
    g.put(edge(up, .35), STEEL, REC * .92)

    # ------------------------------------------------ rear sight block, barrel, gas block, front sight, brake
    rs = ext([(-16, 13), (-16, 27, 3), (2, 33, 3), (20, 33, 3), (27, 28, 3), (27, 1, 2), (4, 1, 2), (4, 13, 1)], -14.6, 14.6, b=1.3); g.put(edge(rs, .35), STEEL, REC)
    lf = ext([(-22, 33, 1), (22, 33.5, 1), (22, 36, 1), (-16, 38.5, 1), (-22, 42, 1)], -6.4, 6.4, b=.5); cut(lf, box(-30, 10, -1.1, 1.1, 38.4, 46, 0)); g.put(edge(lf, .2), STEEL, 1.1)
    g.put(edge(box(-6, 2, -8.6, 8.6, 34.5, 40, 1), .3), STEEL, 1.1)
    g.put(rod((-3, -16, 37), (-3, -8, 37), 4, 20, .5), STEEL, 1)
    g.put(cyl(0, 372, 7.6, .5, 40), STEEL, .95); g.put(cyl(100, 158, 8.6, .4, 40), STEEL, .95)
    g.put(cyl(28, 232, 8.6, .5, 40, z=23), STEEL, .9)                 # gas tube
    gb = ext([(200, -11, 3), (236, -11, 3), (236, 9, 2), (248, 15, 4), (246, 33, 5), (226, 33, 4), (200, 14, 5)], -10.4, 10.4, b=2.6, seg=3); g.put(edge(gb, .4), STEEL, REC)
    for x in (206, 230): g.put(pin(x, -7.5, 1.8, 11), STEEL, 1.1)
    fs = ext([(292, -11, 3), (326, -11, 3), (326, 9, 3), (318, 26, 6), (316, 50, 4), (304, 50, 4), (302, 26, 6), (292, 9, 3)], -10, 10, b=2, seg=2)
    cut(fs, box(296, 330, -6.4, 6.4, 33, 60, 1.2)); g.put(edge(fs, .35), STEEL, REC)
    for s in (1, -1):
        ew = ext([(300, 30, 3), (320, 30, 3), (322, 52, 9), (317, 61, 5), (303, 61, 5), (298, 52, 9)], s * 7.2, s * 9.8, b=.5); g.put(edge(ew, .25), STEEL, REC)
    g.put(cyl(30, 53, 1.25, .2, 14, ax='z', at=(310, 0, 0)), STEEL, 1.1); g.put(cyl(28, 41, 3, .4, 16, ax='z', at=(310, 0, 0)), STEEL, 1.1)
    g.put(rod((222, 0, -16), (366, 0, -16), 2.3, 14), BARE, .5)     # cleaning rod
    for x in (226, 320): g.put(edge(box(x - 4, x + 4, -4, 4, -20, -8, 1.5), .3), STEEL, REC)
    mb = lathe([(330, 8), (330, 11.5), (331, 12.4), (344, 12.4), (345, 11.6), (347, 11.6), (348, 13.4), (349, 13.8), (404, 13.8), (406, 13), (407, 11.8), (407, 0)], 56)
    cut(mb, cyl(346, 420, 5.4, 0, 28), *[ext([(354 + i * 15, 2, 2), (364 + i * 15, 2, 2), (361 + i * 15, 30, 0), (351 + i * 15, 30, 0)], -8.8, 8.8, b=0) for i in range(3)],
        *[ext([(355 + i * 15, -6, 2.5), (364 + i * 15, -6, 2.5), (362 + i * 15, 6, 2.5), (353 + i * 15, 6, 2.5)], s * 6, s * 30, b=0) for i in range(3) for s in (1, -1)], *[turn(box(333, 342, 11.6, 20, -.7, .7, 0), a * 20, 'X') for a in range(18)])
    g.put(edge(mb, .3), STEEL, .85); g.put(cyl(346, 347, 6, 0, 20), DARK)
    g.info['muzzle'] = [408, 0, 0]

    # weapon light clamped under the gas block
    wl = lathe([(176, 0), (176, 9.5), (177, 10.5), (188, 10.5), (189, 9.8), (222, 9.8), (230, 13), (246, 13.4), (247.5, 12.6), (247.5, 11), (244, 10.8), (243, 0)], 44, y=-27, z=-4)
    cut(wl, *[turn(box(231, 242, -15.4, -10, 2.9 - 4 - 1, 5 - 4 - 1, 0), a * 30, 'X', (0, -27, -4)) for a in range(12)])
    g.put(edge(wl, .25), ANOD, .85); g.put(cyl(242, 246, 10.8, .2, 32, y=-27, z=-4), GLASS)
    g.put(edge(ext([(196, -12, 3), (216, -12, 3), (216, 5, 3), (196, 5, 3)], -19, -8, b=1), .3), ANOD, .8)
    g.info['lamp'] = [248, -27, -4]

    # ------------------------------------------------ markings
    M = lambda s, sz, x, y, z, sd, **k: g.put(text(s, sz, x, y, z, sd, h=.05, **k), MARK, k.pop('c', .42) if 'c' in k else .42)
    M('VOLKOV WORKS', 2.9, -33, 15.66, -10.4, 1, space=1.1, bold=.02)
    M('KR-74    7.62 MM', 2.4, -33, 15.66, -15, 1)
    M('K 58 2209', 3.5, -36, 15.66, -40.8, 1, bold=.03, space=1.15)
    M('S', 3, -206, -15.66, -13, -1); M('A', 3, -100, -15.66, -22, -1); M('1', 3, -100, -15.66, -32, -1)

    # ------------------------------------------------ magazine: pressed steel, strongly curved
    def at(t):
        a = math.radians(6 + t * 44); R = 262
        return -53 + R * (math.cos(math.radians(6)) - math.cos(a)) * 1.0, -18 - R * (math.sin(a) - math.sin(math.radians(6))), 6 + t * 44
    sec = outline([(-33, -10, 3), (-26, -12.2, 3), (24, -12.2, 3), (33, -9, 4), (33, 9, 4), (24, 12.2, 3), (-26, 12.2, 3), (-33, 10, 3)], 4)
    sec2 = lambda k: [(p, q * k) for p, q in sec]
    def ring(t, kx=1, ky=1):
        x, z, a = at(t); ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        return [(x + p * kx * ca, q * ky, z + p * kx * sa) for p, q in sec]
    m = loft([ring(i / 30) for i in range(31)])
    # pressed ribs: three following the curve, and bands across
    for s in (1, -1):
        for off in (-15, 0, 15):
            P = []
            for i in range(17):
                x, z, a = at(.3 + .62 * i / 16); P.append((x + off * math.cos(math.radians(a)), s * 11.9, z + off * math.sin(math.radians(a))))
            add(m, along(P, ell(2.9, 1.5, 14), scale=[.5] + [1] * 15 + [.5]))
    for t in (.2, .955): add(m, loft([ring(t - .012, 1.01, 1.02), ring(t - .007, 1.035, 1.07), ring(t + .007, 1.035, 1.07), ring(t + .012, 1.01, 1.02)]))
    g.put(edge(m, .45, 1), STEEL, .82, 'mag')
    x, z, a = at(1)
    fp = ext([(x - 35.5, z - 2.4, 1.5), (x - 35.5, z + 3.2, 1), (x + 36.5, z + 3.2, 1), (x + 36.5, z - 2.4, 1.5)], -14, 14, b=1); g.put(edge(turn(fp, -a, 'Y', (x, 0, z)), .3), STEEL, .9, 'mag')
    for y, zz in ((3, -8), (-3.4, -15)):
        c, b = cartridge(38.7, 5.65, 4.3, 30.5, 17, 3.95, at=(-84, y, zz)); g.put(c, STAIN, (.55, .5, .36), 'mag'); g.put(b, COPPER, 1, 'mag')
    g.pivot['mag'] = (-20, 0, -40)
    g.info.update(length=915, eject=[-100, -16, 4])
    return g


def dot(g, x, z):
    """Small tube red dot. Window centre 33 mm over the rail."""
    c = z + 27
    b = ext([(x - 20, z + .5, 1), (x + 20, z + .5, 1), (x + 20, z + 9, 2), (x + 14, z + 13, 3), (x - 14, z + 13, 3), (x - 20, z + 9, 2)], -13.5, 13.5, b=1)
    cut(b, ext([(-10.9, z + .2), (10.9, z + .2), (10.9, z - 3.5), (8, z - 7), (-8, z - 7), (-10.9, z - 3.5)], x - 40, x + 40, 'x', b=0), *[box(x - 12, x + 12, s * 12, s * 20, z + 3, z + 8, 1) for s in (1, -1)])
    g.put(edge(b, .3), ANOD, .85)
    t = lathe([(-34, 14.2), (-34, 16.8), (-33, 17.6), (-27, 17.6), (-26, 16.4), (-14, 16.4), (-13, 17.2), (13, 17.2), (14, 16.4), (26, 16.4), (27, 17.6), (33, 17.6), (34, 16.8), (34, 14.2)], 56)
    add(t, ext([(-9, -18), (-11, -6, 2), (11, -6, 2), (9, -18)], -14, 14, 'x', b=.6))
    for a, l in ((90, 24), (0, 24)):
        k = lathe([(10, 8.6), (l - 2.2, 8.6), (l - 1.6, 9.2), (l + 2.6, 9.2), (l + 3.4, 8.4), (l + 3.4, 0)], 40, ax='z')
        cut(k, *[turn(box(8.7, 12, -.8, .8, l - 1, l + 6, 0), i * 22.5, 'Z') for i in range(16)])
        if a == 90: turn(k, 90, 'X')   # windage turret goes to the right
        add(t, k)
    cut(t, cyl(-60, 60, 13.9, 0, 48))
    g.put(edge(move(t, x, 0, c), .3), ANOD, .9)
    for dx, tint in ((29, 1), (-29, 1)): g.put(move(cyl(dx - .6, dx + .6, 13.95, 0, 40), x, 0, c), GLASS, tint, 'glass')
    g.put(rod((x + 6, 12, z + 5.5), (x + 6, 19, z + 5.5), 4.4, 6, .7), STEEL, .9)
    g.put(text('RAVN  T2', 2.3, x + 11, 17.24, c - 4, 1, h=.05), MARK, .4) if False else None
    g.info['sight'] = [x + 29, 0, c]
