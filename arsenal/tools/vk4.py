"""VK-4: short suppressed carbine, 5.56. Invented maker and markings."""
from gunlib import *


def optic(g, x, z):
    """Boxed holographic sight. Window centre is 36 mm over the rail."""
    c = z + 36.5
    # clamp base
    b = ext([(x - 46, z + 1, 1), (x + 46, z + 1, 1), (x + 46, z + 15, 2), (x + 40, z + 20, 3), (x - 30, z + 20, 3), (x - 46, z + 13, 3)], -14, 14, b=1)
    cut(b, rail_slot(x - 50, x + 50, z))
    for i in range(3): cut(b, box(x - 34 + i * 26, x - 18 + i * 26, 11.5, 20, z + 6, z + 14, 1), box(x - 34 + i * 26, x - 18 + i * 26, -20, -11.5, z + 6, z + 14, 1))
    g.put(edge(b, .35), ANOD, .9)
    # body under the window
    m = ext([(-15, z + 15, 2), (15, z + 15, 2), (16.5, z + 20, 2), (16.5, c - 13, 1), (-16.5, c - 13, 1), (-16.5, z + 20, 2)], x - 47, x + 40, 'x', b=1.4)
    g.put(edge(m, .3), ANOD, .8)
    # hood round the window
    o = [(-21, c - 17, 3), (21, c - 17, 3), (22, c + 8, 4), (16, c + 17.5, 5), (-16, c + 17.5, 5), (-22, c + 8, 4)]
    i = [(-17.6, c - 12.6, 3), (17.6, c - 12.6, 3), (17.6, c + 7, 4), (13, c + 13.6, 5), (-13, c + 13.6, 5), (-17.6, c + 7, 4)]
    h = ext(o, x - 8, x + 34, 'x', b=.8)
    cut(h, ext(i, x - 20, x + 50, 'x', b=0), ext([(x - 12, c + 30), (x - 12, c - 17), (x - 7, c - 17), (x + 3, c + 30)], -40, 40, b=0), ext([(x + 38, c + 30), (x + 38, c - 17), (x + 34, c - 17), (x + 28, c + 30)], -40, 40, b=0))
    for s in (1, -1):
        cut(h, ext([(x + 4, c - 9, 2), (x + 26, c - 9, 2), (x + 23, c + 4, 2), (x + 8, c + 4, 2)], s * 20.3, s * 30, b=0))
    g.put(edge(h, .4), ANOD, .95)
    for s in (1, -1):
        g.put(screw(x + 15, s * 20.1, c - 2.5, 2.6, s, 'torx', .8), STEEL, .8)
        g.put(screw(x - 22, s * 16.3, c - 17, 2.2, s, 'hex', .6), STEEL, .8)
    g.put(box(x + 20, x + 22.2, -17.2, 17.2, c - 12.4, c + 13.4, .1), GLASS, 1, 'glass')
    g.put(box(x - 1, x + .6, -17.2, 17.2, c - 12.4, c + 6, .1), GLASS, 1, 'glass')
    # battery cap, buttons, clamp bolt
    k = cyl(-1, 13, 9.2, .8, 40, ax='y'); move(k, x - 30, -27, z + 26)
    for j in range(20): cut(k, turn(box(x - 31, x - 29, -40, -18, z + 34.6, z + 38, 0), j * 18, 'Y', (x - 30, 0, z + 26)))
    g.put(edge(k, .2, 1), ANOD, .7)
    for j, s in enumerate(('+', '-')):
        g.put(edge(ext([(x - 46.5 - 1.6, c - 20 + 0), (x - 46.5 - 1.6, c - 14), (x - 45, c - 14), (x - 45, c - 20)], -11 + j * 13, -2 + j * 13, b=.5), .5), RUBBER, 1)
    g.put(rod((x - 8, 13, z + 6), (x - 8, 21, z + 6), 5.2, 6, .8), STEEL, .8)
    g.put(rod((x - 8, 20, z + 6), (x - 8, 24, z + 6), 3.2, 24, .6), STEEL, 1.1)
    g.put(text('RAVN OPTIK', 2.5, x + 30, 16.56, c - 15.6, 1, space=1.1), MARK, .5)
    g.put(text('H3-X', 2.5, x - 32, 16.56, c - 15.6, 1, space=1.1), MARK, .5)
    g.info['sight'] = [x + 21, 0, c]


def rail_slot(x0, x1, z):
    return ext([(-10.9, z + .2), (10.9, z + .2), (10.9, z - 3.5), (8, z - 7), (-8, z - 7), (-10.9, z - 3.5)], x0, x1, 'x', b=0)


def flip_sight(g, x, z, front):
    """Folded backup sight lying on the rail."""
    b = ext([(x - 16, z - 3.6, 1), (x + 16, z - 3.6, 1), (x + 16, z + 5, 1.5), (x + 9, z + 7.5, 2), (x - 12, z + 7.5, 2), (x - 16, z + 4, 2)], -14.5, 14.5, b=1)
    cut(b, rail_slot(x - 30, x + 30, z), box(x - 30, x + 30, -6.5, 6.5, z + 3.5, z + 12, 0))
    g.put(edge(b, .3), ANOD, .85)
    a = ext([(x - 24, z + 3.9, 1.5), (x + 12, z + 3.9, 1.5), (x + 12, z + 9, 2), (x - 12, z + 9.6, 2), (x - 24, z + 9, 2)], -6, 6, b=.8)
    cut(a, box(x - 20, x - 2, -3.2, 3.2, z, z + 14, 1))
    g.put(edge(a, .25), STEEL, .7)
    g.put(rod((x + 6, -16, z + 4.5), (x + 6, 16, z + 4.5), 2.4, 20, .4), STEEL, .9)
    g.put(screw(x - 9, -14.3, z - .5, 2.8, -1, 'slot', 1.2), STEEL, .8)


def build():
    g = Gun('vk4')
    T = 32.5  # top of the rail

    # ------------------------------------------------ upper receiver
    sec = [(-12.3, -13, .8), (-12.6, -10.5, 2), (-17.3, -5, 7), (-17.3, 7, 9), (-9.5, 18, 4), (-8.8, 25, 1), (8.8, 25, 1), (9.5, 18, 4), (17.3, 7, 9), (17.3, -5, 7), (12.6, -10.5, 2), (12.3, -13, .8)]
    u = ext(sec, -197, 0, 'x', b=.9, n=8)
    # flat billet panel down each side
    for s in (1, -1):
        cut(u, ext([(-52, -6, 2), (-9, -6, 2), (-5, 9, 2), (-44, 9, 2)], s * 16.1, s * 30, b=0))
    # brass deflector and forward assist, both on the right
    add(u, warp(ext([(-150, -7, 2), (-131, -7, 1), (-131, 11, 3), (-139, 11, 4)], -23.5, -12, b=1.6), lambda x, y, z: (x, y + (max(0, -131 - x) * .32), z)))
    add(u, turn(cyl(-190, -152, 8.6, 1.2, 40, y=-17, z=5), 17, 'Z', (-152, -14, 5)))
    # ejection port and the bolt race behind it
    cut(u, ext([(-129, -8.5, 2), (-64, -8.5, 2), (-64, 9.5, 3), (-129, 9.5, 3)], -30, -6, b=0))
    cut(u, cyl(-180, 30, 12.9, 0, 48), box(-215, -60, -7, 7, 12, 21.5, 1))
    cut(u, ext([(-134, -8, 1), (-60, -8, 1), (-60, -11.6, 1), (-134, -11.6, 1)], -30, -14.2, b=0))
    g.put(edge(u, .35), ANOD)
    fa = turn(cyl(-199, -186, 6.6, 1, 36, y=-17, z=5), 17, 'Z', (-152, -14, 5))
    g.put(edge(cut(fa, *[turn(turn(box(-197, -187, -17.6, -16.4, 11, 13, 0), a * 30, 'X', (0, -17, 5)), 17, 'Z', (-152, -14, 5)) for a in range(12)]), .15, 1), STEEL, .8)
    g.put(rail(-196, 0, T, h=9), ANOD)
    for i, n in enumerate(range(1, 20, 2)):
        g.put(text(f'{n}', 2.1, -185.6 + i * 20.016, 0, T + .0, 0, align='CENTER', spin=90), MARK, .32)

    # dust cover hanging open, with its rod and spring
    dc = ext([(-132, -13.2, 1), (-61, -13.2, 1), (-61, -32, 2.5), (-132, -32, 2.5)], -19.9, -18.4, b=.4)
    add(dc, ext([(-112, -17), (-82, -17), (-84, -28), (-110, -28)], -21, -19, b=.7))
    warp(dc, lambda x, y, z: (x, y - 3.2 * math.sin(max(0, min(1, (-13 - z) / 19)) * math.pi * .55), z))
    g.put(edge(dc, .25), STEEL, .85)
    g.put(rod((-136, -18.6, -12.4), (-58, -18.6, -12.4), 1.5), STEEL, 1)
    g.put(spring(-108, -86, 2.4, .45, 9, y=-18.6, z=-12.4), BARE, .7)

    # bolt carrier: seen through the port, and the whole thing travels
    bc = cyl(-176, -66, 12.5, .8, 48)
    cut(bc, box(-178, -60, -5, 5, -20, -6, .5), *[box(-116 + i * 5.2, -113.4 + i * 5.2, -20, -11.3, -6, 9, 0) for i in range(4)])
    g.put(edge(bc, .3), BARE, .5, 'bolt')
    bt = cyl(-66, -52, 9.3, .5, 48)
    cut(bt, *[turn(box(-58, -50, 7.2, 12, -1.5, 1.5, 0), a * 45 + 22, 'X') for a in range(8)], box(-60, -50, -12, -7.5, -3, 4, 0))
    g.put(edge(bt, .2, 1), BARE, .75, 'bolt')
    gk = box(-124, -94, -4, 4, 11.4, 17, 1.2)
    g.put(edge(gk, .3), BARE, .45, 'bolt')
    for x in (-118, -102): g.put(screw(x, 0, 17, 2.4, 1, 'hex', .7, 'z'), STEEL, .8, 'bolt')
    g.info['bolt'] = 72

    # charging handle
    ch = ext([(-213, -22, 3), (-204, -24, 3), (-199.5, -12, 2), (-199, -6.4, 1), (-199, 6.4, 1), (-199.5, 12, 2), (-204, 24, 3), (-213, 22, 3), (-211, 8, 4), (-211, -8, 4)], 15.6, 23, 'z', b=1)
    add(ch, box(-200, -70, -6, 6, 15.8, 20.6, .6))
    for s in (1, -1):
        for i in range(5): cut(ch, box(-216, -208, s * (11.5 + i * 2.2) - .5, s * (11.5 + i * 2.2) + .5, 10, 30, 0))
    g.put(edge(ch, .3), ANOD, .85, 'charge')
    for s in (1, -1): g.put(rod((-204.5, s * 11.5, 15), (-204.5, s * 11.5, 24), 1.8, 16, .3), STEEL, 1, 'charge')

    # ------------------------------------------------ lower receiver
    mw = ext([(-13, -13.2, 1), (-9.5, -26, 3), (-9, -58, 2), (-5.5, -70, 1.5), (-82.5, -63, 2), (-80, -50, 3), (-80, -13.2, 1)], -14.2, 14.2, b=1.6)
    bd = ext([(-197, -13.2, 1), (-60, -13.2), (-60, -39.5), (-92, -39.5, 6), (-150, -38, 3), (-172, -41, 5), (-181, -30, 9), (-197, -25, 4)], -11.4, 11.4, b=1.2)
    lw = add(mw, bd)
    add(lw, tube(-197, -186, 17.4, 10, 1.2, 56), box(-196, -187, -11.4, 11.4, -24, -12.9, 1))
    # trigger guard, one piece with the receiver
    gd = along(spline([(-84, 0, -41), (-87, 0, -58), (-97, 0, -66.5), (-122, 0, -68), (-143, 0, -62), (-151, 0, -44)], 7), outline([(-2.2, -6, 1), (2.2, -6, 1), (2.2, 6, 1), (-2.2, 6, 1)], 3))
    add(lw, gd)
    # magwell: hollow, with sculpted panels and grip lines
    cut(lw, ext([(-77.5, -5), (-13.5, -5), (-13.5, -80), (-77.5, -80)], -11.6, 11.6, b=0))
    for s in (1, -1):
        cut(lw, ext([(-72, -24, 3), (-30, -24, 3), (-22, -33, 3), (-21, -57, 3), (-72, -52.5, 3)], s * 13.3, s * 20, b=0))
        cut(lw, ext([(-146, -20, 2), (-176, -20, 2), (-170, -33, 2), (-152, -33, 2)], s * 10.9, s * 20, b=0))
    for i in range(7): cut(lw, box(-12, 0, -8, 8, -32 - i * 4.4, -30 - i * 4.4, 0))
    g.put(edge(lw, .4), ANOD, .93)

    # pins, controls
    for x, z in ((-20, -18.5), (-184, -18.5)): g.put(pin(x, z, 3.5, 15.2 if x > -50 else 12.4), STEEL, .9)
    for x, z in ((-121, -31.5), (-143.5, -24.5)): g.put(pin(x, z, 2.1, 11.9), STEEL, 1.05)
    # bolt catch on the left
    bk = ext([(-86, -16, 2), (-94, -15, 2), (-95, -24, 2), (-91, -39, 3), (-84.5, -39, 3), (-86, -24, 2)], 11.5, 14.6, b=.8)
    for i in range(4): cut(bk, box(-100, -80, 14, 17, -36.5 + i * 2.6, -35.4 + i * 2.6, 0))
    g.put(edge(bk, .25), STEEL, .95)
    g.put(rod((-96, 12.4, -25.5), (-84, 12.4, -25.5), 2.2, 16, .4), STEEL, .9)
    # magazine release, both sides
    for s in (1, -1):
        mr = cyl(0, 3.2, 5.6, .6, 32, ax='y'); cut(mr, *[box(-7, 7, 2.7, 5, -4.4 + i * 2, -3.6 + i * 2, 0) for i in range(5)])
        if s < 0: mr.data.transform(Matrix.Rotation(math.pi, 4, 'Z'))
        g.put(edge(move(mr, -87.5 - (s < 0) * 0, s * 11.2, -30 - (s > 0) * 0) if s < 0 else move(mr, -73, 13.4, -30), .2, 1), STEEL, .9)
    # safety selector
    for s in (1, -1):
        hub = cyl(10.8, 14.2, 5.6, .6, 32, ax='y')
        lev = ext([(-3, -4.5, 2), (20, -3, 2), (21.5, 2.6, 2), (-3, 4.5, 2)], 13, 16.6, b=.8)
        for i in range(5): cut(lev, box(7 + i * 2.6, 8.2 + i * 2.6, 15.8, 19, -6, 6, 0))
        sl = edge(add(hub, lev), .25)
        if s < 0: sl.data.transform(Matrix.Scale(-1, 4, (0, 1, 0))); sl.data.flip_normals()
        g.put(move(sl, -160, 0, -23), STEEL, .9, 'selector')
    g.pivot['selector'] = (-160, 0, -23)
    # trigger
    tr = along(spline([(-121, 0, -36), (-119.5, 0, -44), (-122.5, 0, -53), (-119, 0, -61.5)], 7), outline([(-2.4, -3.4, 1.2), (2.4, -3.4, 1.2), (3.2, 3.4, 1.2), (-3.2, 3.4, 1.2)], 3), scale=[1.35 - .5 * i / 21 for i in range(22)])
    g.put(edge(tr, .2, 1), STEEL, 1.15, 'trigger')
    g.pivot['trigger'] = (-121, 0, -31.5)

    # markings
    L = lambda s, sz, x, z, **k: g.put(text(s, sz, x, 13.33, z, 1, h=.05, **k), MARK, .62)
    L('HALDANE ARMS CO.', 2.7, -27, -29.5, bold=.02, space=1.06)
    L('MODEL VK-4', 2.3, -27, -34.2)
    L('CAL 5.56 MM', 2.3, -27, -38.2)
    L('H 104772', 3.3, -27, -45.5, bold=.03, space=1.12)
    L2 = lambda s, sz, x, z, sd=1, c=.6: g.put(text(s, sz, x, sd * 11.44, z, sd, h=.05, align='CENTER'), MARK, c)
    L2('SAFE', 2.1, -148.5, -17.6); L2('SEMI', 2.1, -160, -37.2); L2('AUTO', 2.1, -171.8, -17.6, 1, (.75, .08, .05))
    g.put(text('VK-4', 7, -62, -13.35, -46, -1, h=.05, bold=.05, space=1.1), MARK, .5)

    # ------------------------------------------------ pistol grip
    tail = ext([(-176, -36.5, 1), (-198, -25.5, 3), (-202, -29, 2.5), (-189, -47, 12), (-184, -66, 4), (-172, -66)], -10, 10, b=4, seg=3)
    grip(g, [(-161.5, -37.5, 20, 11.6, 3), (-162.5, -46, 19.4, 12.6), (-166.5, -60, 19.6, 13.6), (-172.5, -78, 21, 14.4), (-179.5, -98, 21.4, 14.6), (-186.5, -118, 21, 14.2), (-192.5, -136, 22.2, 14.4), (-194, -141, 22.4, 14.4, 3)],
         panel=(-128, -60, 7), tail=tail)
    gc = ext([(-215, -141, 2), (-172, -136, 2), (-171, -140, 2), (-215, -145.5, 2)], -14, 14, b=1.4)
    g.put(edge(gc, .3), POLY, .8)

    # ------------------------------------------------ stock
    bt = cyl(-382, -196, 14.6, 1.2, 56)
    cut(bt, *[cyl(-22, -12, 3.2, 0, 20, ax='z', at=(-250 - i * 17, 0, 0)) for i in range(7)])
    g.put(edge(bt, .25), ANOD, .8)
    g.put(edge(ext([(-380, -14, 0), (-214, -14, 0), (-214, -19.5, 2), (-380, -19.5, 2)], -5, 5, b=1), .3), ANOD, .8)
    ep = ext(outline([(-17.5, -24, 3), (17.5, -24, 3), (19, 0, 12), (12, 17.6, 9), (-12, 17.6, 9), (-19, 0, 12)], 6), -201, -197.2, 'x', b=.6)
    for s in (1, -1): add(ep, box(-201, -197.2, s * 15, s * 27, -14, 2, 1.2)); cut(ep, box(-210, -190, s * 19, s * 24, -10.5, -1.5, 1.5))
    g.put(edge(ep, .3), STEEL, .85)
    nut = cyl(-209, -201, 18.2, .6, 56)
    cut(nut, *[turn(box(-206, -200, 15.6, 20, -2.4, 2.4, 0), a * 45, 'X') for a in range(8)])
    g.put(edge(nut, .25), STEEL, .9)
    st = ext([(-296, 19, 5), (-286, 10, 4), (-286, -18, 5), (-318, -28, 8), (-372, -66, 9), (-404, -98, 6), (-424, -104, 4), (-430, -50, 30), (-431, 0, 20), (-428, 21, 4), (-404, 24, 4)], -18.5, 18.5, b=5, seg=4, n=8)
    cut(st, cyl(-420, -270, 14.9, 0, 48), box(-420, -270, -5.6, 5.6, -21, 0, 0))
    cut(st, ext([(-404, -24, 5), (-340, -24, 6), (-378, -52, 7), (-404, -76, 5)], -40, 40, b=0))
    for s in (1, -1):
        cut(st, ext([(-410, 6, 4), (-312, 6, 4), (-304, -12, 4), (-410, -12, 4)], s * 16.9, s * 30, b=0))
        cut(st, *[box(-400 + i * 9, -396.4 + i * 9, s * 16, s * 30, -9, 3, 1) for i in range(2, 9)])
    edge(st, .5)
    g.put(st, POLY, 1)
    g.put(edge(ext([(-312, -28, 2), (-322, -33, 3), (-372, -33, 4), (-376, -27, 2), (-350, -23, 2)], -7.5, 7.5, b=1.2), .3), POLY, .75)
    bp = ext([(-424, -106, 3), (-433, -106, 4), (-439, -50, 30), (-439.5, 0, 20), (-436, 22, 5), (-427, 22, 3), (-430, 0, 20), (-429.5, -50, 30)], -18.5, 18.5, b=2.4, seg=3, n=8)
    bx = lambda z: float(np.interp(z, [-106, -50, 0, 22], [-433, -438.6, -439.4, -436.5]))
    cut(bp, *[box(-450, bx(-94 + i * 7) + 1.5, -14, 14, -96 + i * 7, -93 + i * 7, 0) for i in range(16)])
    g.put(edge(bp, .6), RUBBER)
    for s in (1, -1):
        q = tube(s * 15 if s > 0 else -19.6, 19.6 if s > 0 else -15, 7, 4.9, .5, 36, ax='y', at=(-392, 0, -3)); g.put(q, STEEL, .7)

    # ------------------------------------------------ barrel, gas system, handguard
    br = cyl(-3, 232, 8.6, .5, 48); g.put(br, STEEL, .9)
    g.put(cyl(0, 22, 15.5, .8, 48), STEEL, .8)
    g.put(edge(cut(add(cyl(150, 172, 11.8, .6, 48), box(151, 171, -5, 5, 4, 20, 1.2)), box(156, 158, -9, 9, -14, -6, 0)), .3), STEEL, .95)
    g.put(rod((0, 0, 17.3), (152, 0, 17.3), 2.4), BARE, .55)
    X1 = 262
    oc = [(-9.5, 24, 1.5), (-20.6, 12.5, 3), (-21.4, -6, 4), (-12.5, -21.5, 4), (12.5, -21.5, 4), (21.4, -6, 4), (20.6, 12.5, 3), (9.5, 24, 1.5)]
    ic = [(-7.5, 21, 1.5), (-17.8, 11, 3), (-18.6, -5.4, 4), (-11, -18.7, 4), (11, -18.7, 4), (18.6, -5.4, 4), (17.8, 11, 3), (7.5, 21, 1.5)]
    hg = cut(ext(oc, 1, X1, 'x', b=.6), ext(ic, -10, X1 + 10, 'x', b=0))
    sl = []
    for i in range(6):
        x = 36 + i * 38
        slot = [(x - 16, -3.5, 3.4), (x + 16, -3.5, 3.4), (x + 16, 3.5, 3.4), (x - 16, 3.5, 3.4)]
        sl += [move(ext(slot, 12, 30, b=0), 0, 0, 2.6), move(ext(slot, -30, -12, b=0), 0, 0, 2.6)]
        sl.append(ext(slot, -30, -14, 'z', b=0))
        # slanted vents on the four diagonal faces
        vent = [(x - 17, -3.1, 3), (x + 10, -3.1, 3), (x + 17, 3.1, 3), (x - 10, 3.1, 3)]
        for a, off in ((46, 0), (-46, 0), (133, 0), (-133, 0)):
            # push out along Z, then spin round the bore
            sl.append(turn(ext(vent, 12, 40, 'z', b=0), a, 'X', (0, 0, 0)))
    cut(hg, join(sl))
    cut(hg, ext([(X1 + 20, -40), (X1 - 26, -40), (X1 - 8, -10), (X1 - 8, 16), (X1 + 20, 16)], -40, 40, b=0))
    g.put(edge(hg, .35), ANOD, .97)
    hr = rail(.4, X1, T, h=9, first=7)
    g.put(hr, ANOD, .97)
    for x in (9, 24):
        for s in (1, -1): g.put(screw(x, s * 6, -21.4, 2.5, -1, 'hex', .5, 'z'), STEEL, .8)
    g.put(text('HALDANE', 4.4, 20, 20.75, 12, 1, h=.05, bold=.05, space=1.2), MARK, .28) if False else None

    # hand stop under the handguard
    hs = ext([(116, -21, 1), (196, -21, 1), (194, -27, 2), (182, -30, 6), (168, -52, 8), (158, -53, 6), (150, -36, 12), (124, -28, 6)], -11, 11, b=3, seg=3, n=7)
    for i in range(6): cut(hs, turn(box(150 + i * 0, 200, -20, 20, -33 - i * 3.4, -31.8 - i * 3.4, 0), -24, 'Y', (165, 0, -33 - i * 3.4)))
    g.put(edge(hs, .4), POLY, .9)

    # ------------------------------------------------ suppressor
    sp = lathe([(226, 11), (226, 17), (228, 18.2), (246, 18.2), (247, 17.2), (249, 17.2), (250, 19.6), (251, 20), (404, 20), (406, 19.4), (408, 17), (408, 0)], 72)
    fl = []
    for a in range(8):
        for k in range(3):
            fl.append(turn(ext([(272 + k * 42, -2.2, 2.1), (304 + k * 42, -2.2, 2.1), (304 + k * 42, 2.2, 2.1), (272 + k * 42, 2.2, 2.1)], 18.7, 30, 'z', b=0), a * 45 + k * 22.5, 'X'))
    fl += [turn(box(251.5, 262, 19.2, 30, -.8, .8, 0), a * 15, 'X') for a in range(24)]
    fl += [turn(ext([(402, -3), (412, -4.2), (412, 4.2), (402, 3)], 15.3, 30, 'z', b=0), a * 60, 'X') for a in range(6)]
    fl.append(cyl(330, 420, 4.3, 0, 32))
    fl.append(tube(406.6, 420, 11, 9.4, 0.01, 48))
    cut(sp, *fl)
    g.put(edge(sp, .35), STEEL, .75)
    g.put(cyl(380, 381, 5, 0, 24), DARK)
    g.put(text('HALDANE  QD-38', 3, 400, 20.03, -1.5, 1, h=.05, space=1.1), MARK, .3) if False else None
    g.info['muzzle'] = [410, 0, 0]

    # ------------------------------------------------ sights, light, laser box
    optic(g, -66, T)
    flip_sight(g, -172, T, 0)
    flip_sight(g, 236, T, 1)
    lb = ext([(150, T + .5, 1), (212, T + .5, 1), (212, T + 20, 3), (206, T + 23, 2), (158, T + 23, 3), (150, T + 16, 2)], -19, 19, b=1.6, seg=3)
    cut(lb, rail_slot(140, 220, T), box(168, 200, -10, 10, T + 22, T + 30, 1), box(208, 220, -1, 1, T + 3, T + 30, 0))
    for y in (-10.5, 10.5): cut(lb, cyl(208, 220, 6.2, 0, 32, y=y, z=T + 12.5))
    g.put(edge(lb, .4), POLY, .85)
    for y in (-10.5, 10.5):
        g.put(tube(206, 214, 6.1, 4.6, .5, 32, y=y, z=T + 12.5), ANOD, .8); g.put(cyl(207, 209, 4.7, 0, 24, y=y, z=T + 12.5), GLASS)
    g.put(edge(ext([(172, -7, 2), (192, -7, 2), (192, 7, 2), (172, 7, 2)], T + 21.4, T + 24.2, 'z', b=.8), .2), RUBBER)
    for x in (157, 205):
        for y in (-15, 15): g.put(screw(x, y, T + 22.9 - (x > 200) * 1.3, 1.7, 1, 'hex', .4, 'z'), STEEL, .8)
    g.put(text('IR  OFF  VIS', 2, 162, 19.05, T + 15, 1, h=.05, space=1.1), MARK, .5)
    g.put(text('AVOID EXPOSURE', 1.7, 205, 19.05, T + 5, 1, h=.05), MARK, (.7, .55, .05))
    # weapon light, right side
    g.put(edge(ext([(176, -5, 2), (226, -5, 2), (226, 10, 2), (176, 10, 2)], -27, -20.6, b=1), .3), ANOD, .85)
    wl = lathe([(168, 0), (168, 9), (169, 10), (180, 10), (181, 9.3), (212, 9.3), (220, 13), (238, 13.6), (240, 12.8), (240, 11.2), (237, 11), (235, 0)], 48, y=-36, z=3)
    cut(wl, *[turn(box(221.5, 235, -24.2, -20, 1.9, 4.1, 0), a * 30, 'X', (0, -36, 3)) for a in range(12)], *[tube(184 + i * 4, 186 + i * 4, 12, 8.7, 0.01, 48, y=-36, z=3) for i in range(6)])
    g.put(edge(wl, .25), ANOD, .8)
    g.put(cyl(234, 238.4, 11, .2, 36, y=-36, z=3), GLASS)
    g.info['lamp'] = [240, -36, 3]

    magazine(g)
    g.info.update(length=850, eject=[-96, -18, 2])
    return g


def magazine(g):
    """Curved polymer magazine, its own moving part."""
    def at(t):  # t: 0 top .. 1 floor
        z = -15 - t * 178
        k = max(0, (-58 - z)) / 135
        return -46.5 + 24 * k ** 1.75, z, math.degrees(math.atan(24 * 1.75 * k ** .75 / 135)) if k else 0
    sec = outline([(-30, -11, 3), (20, -11, 2), (30, -8, 3), (30, 8, 3), (20, 11, 2), (-30, 11, 3)], 4)
    def ring(t, k=1, ky=None):
        x, z, a = at(t)
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        return [(x + p * k * ca, q * (ky or k), z + p * k * sa) for p, q in sec]
    m = loft([ring(i / 26) for i in range(27)])
    # raised bands on the part below the magwell, thinner ribs near the floor
    for a, b, k in ((.318, .338, 1.065), (.40, .46, 1.035), (.51, .57, 1.035), (.62, .68, 1.035), (.73, .79, 1.035), (.84, .90, 1.035)):
        add(m, loft([ring(a, k * .97, k * .95), ring(a + .006, k, k * 1.01), ring((a + b) / 2, k, k * 1.01), ring(b - .006, k, k * 1.01), ring(b, k * .97, k * .95)]))
    # spine groove front and back, sight window on the left and right
    for s in (1, -1):
        w = [at(.36 + i * .05) for i in range(10)]
        pts = [(x - 13, z) for x, z, _ in w] + [(x - 6, z) for x, z, _ in reversed(w)]
        cut(m, ext([(p[0], p[1], 2) for p in pts], s * 5.5, s * 20, b=0))
    g.put(edge(m, .45), POLY, 1, 'mag')
    for i in range(19):
        x, z, a = at(.385 + i * .0247)
        for s in (1, -1): g.put(turn(cyl(x - 17, x - 2, 4.1, 0, 20, y=s * 6.1, z=z), -a, 'Y', (x - 9.5, 0, z)), BRASS, .55, 'mag')
    # floor plate
    x, z, a = at(1)
    fp = ext([(x - 35, z - 6, 3), (x - 34, z + 7, 2), (x + 34, z + 7, 2), (x + 38, z - 2, 4), (x + 34, z - 7, 3)], -13.6, 13.6, b=2, seg=3)
    cut(fp, *[box(x - 30 + i * 8, x - 26 + i * 8, s * 12.9, s * 20, z - 3.5, z + 3.5, 0) for i in range(8) for s in (1, -1)])
    g.put(edge(turn(fp, -a, 'Y', (x, 0, z)), .4), POLY, .9, 'mag')
    # feed lips and the top two rounds
    lp = box(-76, -18, -11, 11, -18, -9, 1.2); cut(lp, box(-90, 0, -5, 5, -22, 0, 0), box(-32, 0, -20, 20, -16, 0, 0))
    g.put(edge(lp, .3), POLY, 1, 'mag')
    for y, zz in ((2.2, -10.5), (-3.2, -17)):
        c, b = cartridge(44.7, 4.8, 3.2, 36, 12.5, 2.85, at=(-74, y, zz))
        g.put(c, BRASS, 1, 'mag'); g.put(b, COPPER, 1, 'mag')
    g.pivot['mag'] = (-47, 0, -40)
