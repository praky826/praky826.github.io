"""The passages of the scroll, in reading order.   python3 tools/scenes.py [name ...]"""
import sys
import numpy as np
from paint import *


def hero():
    s = Sheet(2700, seed=3)
    s.mountain(s.crest([(900, 330, 420, 300), (1500, 430, 260, 420), (2250, 360, 330, 400)], 800, 40, 1), 830, .16, .5, .35, (.0, .5), False, 1)
    s.mountain(s.crest([(1150, 420, 150, 110), (1270, 300, 90, 160), (1980, 560, 150, 110), (2100, 420, 90, 160), (2420, 400, 160, 200)], 860, 80, 2), 900, .30, .5, .7, (.08, .55), True, 2)
    s.mountain(s.crest([(1600, 880, 92, 120), (1690, 690, 70, 90), (1490, 620, 120, 70), (1800, 520, 70, 90), (1910, 330, 60, 170), (1380, 330, 130, 60)], 1010, 95, 3), 1030, .74, .62, 1., (.12, .75), True, 3, moss=70)
    s.mountain(s.crest([(2240, 400, 210, 90), (2350, 310, 80, 120), (2570, 290, 130, 260)], 1040, 66, 4), 1050, .6, .6, .9, (.35, .8), True, 4, moss=50)
    c = s.crest([(1290, 170, 190, 330)], 1075, 26, 5)
    s.mountain(c, 1085, .8, .7, .9, (.5, .85), True, 5, moss=60)
    for x, h, l in [(1215, 92, -.2), (1262, 120, .1), (1306, 84, .25), (1385, 66, .1)]:
        s.pine(x, c[x] + 8, h, .88, .7, l)
    s.water(1090, 1170, 300, 2500, 60, .3, (.6, .95))
    s.boat(640, 1062, .95, .86)
    s.geese([(760, 330), (802, 312), (846, 300), (724, 352), (890, 304), (936, 318)], .8)
    s.dissolve(0, 420); s.save("hero")


def pine():
    """an old pine reaching in from the right"""
    s = Sheet(1500, seed=12); r = s.rng
    trunk = [(1560, 60), (1390, 130), (1270, 92), (1090, 190), (930, 172), (800, 262), (640, 268), (520, 350), (400, 372)]
    s.stroke(trunk, [78, 62, 46, 34, 22, 12, 5], .82, .42, (0, .45), (0, .12), wob=26)
    s.stroke([(p[0], p[1] + 16) for p in trunk[:7]], [30, 20, 8], .5, .6, (.1, .5), (0, .3), wob=30)
    for i in range(150):                                                     # bark scales
        k = r.uniform(0, 4.6); a = int(k); f = k - a
        x = trunk[a][0] * (1 - f) + trunk[a + 1][0] * f; y = trunk[a][1] * (1 - f) + trunk[a + 1][1] * f
        q = r.uniform(5, 11) * (1.2 - k * .14)
        s.stroke([(x - q, y + r.normal(0, 12)), (x, y + r.normal(4, 12)), (x + q, y + r.normal(0, 12))], 2.4, .8, .3, (.35, .4))
    br = [((1290, 95), (1190, 20), (1070, 40), (960, 10)), ((1110, 185), (1050, 300), (930, 350), (850, 460)), ((1330, 118), (1290, 260), (1190, 330), (1170, 450)),
          ((900, 185), (820, 110), (700, 120), (610, 70)), ((760, 262), (700, 350), (640, 390), (560, 480)), ((560, 320), (480, 260), (400, 262), (330, 230))]
    tips = [(400, 372), (470, 352), (640, 268)]
    for i, b in enumerate(br):
        t0 = .3 + i * .05
        s.stroke(b, [22, 13, 5], .8, .35, (t0, t0 + .15), (0, .15), wob=18); tips += [b[-1], b[2]]
        for j in range(3):
            k = r.uniform(.45, 1); x = np.interp(k, [0, .33, .66, 1], [q[0] for q in b]); y = np.interp(k, [0, .33, .66, 1], [q[1] for q in b])
            e = (x + r.uniform(-95, 40), y + r.uniform(-60, 70)); s.stroke([(x, y), ((x + e[0]) / 2, (y + e[1]) / 2 - 12), e], [6, 3], .75, .3, (t0 + .1, t0 + .2)); tips.append(e)
    for i, (x, y) in enumerate(tips):                                          # needle fans
        t0 = .5 + .35 * (1450 - x) / 1200
        for _ in range(int(r.integers(2, 5))):
            cx, cy = x + r.normal(0, 34), y + r.normal(0, 16); n = int(r.integers(17, 27)); R = r.uniform(48, 76); tn = r.uniform(.45, .95)
            for a in np.linspace(np.pi * 1.02, np.pi * 1.98, n) + r.normal(0, .05, n):
                L = R * r.uniform(.8, 1.1)
                s.stroke([(cx, cy), (cx + np.cos(a) * L * .55, cy + np.sin(a) * L * .42 ), (cx + np.cos(a) * L, cy + np.sin(a) * L * .72)], [2.6, 1.6], tn, .12, (t0, t0 + .1), (.05, .5), soft=.55)
    s.dissolve(0, 170); s.save("pine")


def bamboo(name, n, seed, lean):
    """one culm: n segments, one for each skill it stands beside. seg = 150px, 330px of leaves on top."""
    seg, top = 150, 330; h = seg * n + top; w = 480
    s = Sheet(w, h, seed); r = s.rng
    x = lambda y: 240 + lean * np.sin((h - y) / 1200 * 2.2) * 60
    wd = 30 if n > 1 else 17
    for i in range(n):
        y0 = h - i * seg - 5; y1 = y0 - seg + 9; t = i / max(n, 3) * .6; k = 1 - .07 * i
        s.stroke([(x(y0), y0), (x((y0 + y1) / 2), (y0 + y1) / 2), (x(y1), y1)], [wd * k * 1.08, wd * k * .9, wd * k * 1.08], .5 + .1 * r.random(), .34, (t, t + .12), (.02, .02), edge=.75)
        s.stroke([(x(y1) - wd * .62, y1 - 2), (x(y1), y1 + 3), (x(y1) + wd * .62, y1 - 3)], 5, .92, .1, (t + .12, t + .14), (.2, .2))
    def leaf(px, py, a, L, tn, t):
        dx, dy = np.cos(a), np.sin(a); b = r.uniform(-.14, .14)
        s.stroke([(px, py), (px + dx * L * .4 - dy * L * b, py + dy * L * .4 + dx * L * b), (px + dx * L, py + dy * L)], [3, 13 * L / 100 + 2, 9 * L / 100, 1.5], tn, .16, (t, t + .07), (.08, .55), edge=.15)
    def spray(px, py, dirn, L, t, m=6):
        e = (px + dirn * L, py - L * .55); s.stroke([(px, py), (px + dirn * L * .5, py - L * .42), e], [4, 2], .8, .15, (t, t + .06))
        for j in range(m):
            f = r.uniform(.45, 1); qx, qy = px + dirn * L * f, py - L * .55 * f ** .7
            leaf(qx, qy, np.pi / 2 - dirn * r.uniform(.1, 1.25), r.uniform(62, 112), r.choice([.32, .62, .92]), t + .05 + r.random() * .1)
    ty = h - n * seg
    if n > 1:
        s.stroke([(x(ty), ty + 4), (x(ty) + lean * 10, ty - 95), (x(ty) + lean * 28, ty - 200)], [13, 7, 3], .7, .2, (.6, .7), (.02, .3))
        spray(x(ty), ty - 10, 1, 95, .68, 8); spray(x(ty), ty - 60, -1, 105, .72, 8); spray(x(ty) + lean * 14, ty - 130, lean, 80, .76, 8)
        for i in range(1, n - 1, 2): spray(x(h - i * seg), h - i * seg, -1, 70, .45 + .06 * i, 5)
    else:
        s.stroke([(x(ty), ty + 4), (x(ty) + 6, ty - 80), (x(ty) + 16, ty - 170)], [9, 5, 2], .7, .2, (.4, .55), (.02, .3))
        spray(x(ty), ty - 6, -1, 70, .55, 4); spray(x(ty) + 5, ty - 95, 1, 52, .65, 4)
    # ground
    for _ in range(9): gx = r.uniform(90, 292); s.stroke([(gx, h - 4), (gx + r.uniform(-30, 30), h - r.uniform(18, 52))], [3, 1], .6, .2, (.0, .1), (.05, .5))
    s.save(name, 80, 1200)


def mirror():
    """ALTER-EGO: a peak and the self it finds in the water"""
    s = Sheet(2200, seed=21); wl = 690
    s.mountain(s.crest([(520, 210, 330, 260), (1720, 260, 300, 300)], wl - 20, 30, 1), wl + 20, .17, .6, .3, (.1, .5), False, 1)
    c = s.crest([(1120, 560, 105, 110), (1215, 400, 60, 120), (980, 330, 130, 75), (1370, 230, 80, 190)], wl, 85, 2)
    s.mountain(c, wl + 160, .78, .95, 1., (.05, .55), True, 2, moss=60)
    for x, hh, l in [(760, 58, -.15), (800, 78, .1), (1490, 64, .2), (1540, 48, -.1)]: s.pine(x, wl - 6, hh, .8, .42, l)
    s.D[wl:] = 0; s.TW[wl:] = 1e-4
    # reflection: flip, stretch into ripples, let the water dilute it
    dep = s.Y[wl:] - wl
    amp = 2 + dep * .06
    xx = s.X[wl:] + (noise(s.X[wl:] / 300, dep / 13, 4) - .5) * amp * 2.4 + np.sin(dep / 15 + noise(s.X[wl:] / 200, dep / 60, 6) * 9) * amp * .35
    yy = wl - 1 - dep * 1.12
    R = map_coordinates(blur(s.D, (3, 2)), [np.clip(yy, 0, H - 1), xx], order=1)
    bands = smooth(.28, .62, noise(s.X[wl:] / 420, dep / 7, 8) + .12)
    a = np.zeros_like(s.D); a[wl:] = R * (.62 - .3 * dep / (H - wl)) * (.35 + .65 * bands) * smooth(0, 7, dep)
    T = np.zeros_like(s.D); T[wl:] = .55 + .4 * dep / (H - wl)
    s.lay(a, T)
    s.stroke([(560, wl + 1), (900, wl + 4), (1300, wl), (1690, wl + 3)], 4, .5, .5, (.4, .55), (.2, .3))
    s.water(wl + 30, 1130, 250, 1900, 46, .22, (.6, .95))
    s.dissolve(260, 260); s.save("mirror")


def terraces():
    """FINVISTA: terraced fields, each contour holding its own water, a long view behind"""
    s = Sheet(2500, seed=34); r = s.rng
    s.mountain(s.crest([(1500, 420, 300, 420), (2150, 520, 330, 300)], 760, 45, 1), 800, .18, .5, .4, (0, .4), False, 1)
    s.mountain(s.crest([(1890, 650, 130, 100), (1990, 470, 80, 120), (2280, 470, 130, 170), (1690, 350, 170, 90)], 830, 85, 2), 860, .5, .5, 1., (.05, .5), True, 2, moss=40)
    x = np.arange(s.w, dtype=float)
    hill = 1010 - 330 * smooth(300, 2200, x) - 60 * np.sin(x / 330) * smooth(200, 900, x)
    N = 15
    for i in range(N):                                                            # back to front
        k = i / (N - 1); t = .3 + .5 * k
        y = hill + (i ** 1.28) * 14 + (fbm(x / 260, i * .7, 50, 3) - .5) * (110 + 60 * k) + 22 * np.sin(x / (150 + 9 * i) + i * 1.9)
        d = s.Y - y[None, :]; body = smooth(-1, 1.6, d)
        left = smooth(120 + 90 * float(noise([i * 3.3], [0])[0]), 760, s.X)
        s.D *= 1 - body * .97 * left
        g = fbm(s.X / 80, s.Y / 60, i + 90, 4)
        bank = np.exp(-np.clip(d, 0, None) / (11 + 12 * k)); 
        a = body * left * (.75 * bank * (.35 + 1.1 * g) + .10 * np.exp(-np.clip(d, 0, None) / 60)) * (.55 + .4 * k) * (1 - smooth(1040, 1190, s.Y) * .85)
        s.lay(np.clip(a, 0, 1), np.clip(t + .25 * np.abs(s.X - 1300) / 1300 * .5, 0, 1))
        xs = np.arange(220 + 20 * i, s.w, 14); j = 0
        while j < len(xs) - 6:
            n = int(r.integers(14, 40)); q = xs[j:j + n]
            if len(q) > 4: s.stroke(np.c_[q, y[q] + r.normal(0, .8, len(q))], r.uniform(2.5, 5.5) * (.6 + .6 * k), min(.95, (.45 + .5 * k)) * min(1, .25 + q[0] / 900), .4, (t, t + .12), (.12, .4))
            j += n + int(r.integers(0, 5))
        if i in (2, 5, 9, 12):                                                     # shrubs on the banks
            for _ in range(7):
                q = int(r.integers(700, 2450)); [s.dab(q + r.normal(0, 13), y[q] - r.uniform(0, 13), r.uniform(3, 7), .75, t + .1, .8) for _ in range(6)]
    # a small house, half way up
    hx = 1560; hy = int(hill[hx]) + 62
    s.D[hy - 34:hy, hx - 30:hx + 32] *= .1
    s.stroke([(hx - 50, hy - 26), (hx - 18, hy - 50), (hx + 20, hy - 51), (hx + 52, hy - 27)], [6, 13, 6], .92, .15, (.82, .86), (.1, .1))
    for q in (-28, 0, 28): s.stroke([(hx + q, hy - 30), (hx + q, hy + 2)], 3, .8, .1, (.86, .88), (.05, .05))
    for q, hh, l in [(-96, 88, -.1), (-70, 112, .12), (92, 78, .2)]: s.pine(hx + q, hy + 6, hh, .85, .84, l)
    s.geese([(980, 330), (1024, 316), (1070, 318), (944, 350)], .8)
    s.dissolve(0, 460); s.save("terraces")


def bridge():
    """Dose Doctor / DoseDost: two banks, one crossing"""
    s = Sheet(3300, seed=47); r = s.rng; wl = 985
    s.mountain(s.crest([(1300, 210, 420, 300), (1950, 270, 260, 430)], 900, 34, 1), 915, .15, .55, .3, (.1, .5), False, 1)
    cl = s.crest([(60, 330, 200, 330), (420, 190, 200, 230)], 1030, 40, 3); cr = s.crest([(3230, 360, 330, 200), (2880, 210, 210, 200)], 1030, 40, 4)
    s.mountain(cl, 1050, .72, .75, 1., (0, .4), True, 3, moss=40, cx=60); s.mountain(cr, 1050, .72, .75, 1., (.55, .9), True, 4, moss=40, cx=3230)
    A, B = 760, 2540
    deck = lambda x: 925 - 175 * np.sin(np.pi * (x - A) / (B - A)) ** 1.25
    xs = np.linspace(A, B, 60); T = lambda x: .3 + .4 * (x - A) / (B - A)
    s.stroke(np.c_[xs, deck(xs)], 15, .86, .22, (.3, .7), (.02, .02), edge=.3)
    s.stroke(np.c_[xs, deck(xs) + 15], 4, .5, .4, (.32, .72), (.02, .04))
    s.stroke(np.c_[xs, deck(xs) - 38], 4, .8, .3, (.36, .75), (.02, .04))
    s.stroke(np.c_[xs, deck(xs) - 21], 2.2, .6, .4, (.37, .76), (.02, .04))
    for x in np.linspace(A + 8, B - 8, 41): s.stroke([(x, deck(x) - 48), (x, deck(x) - 2)], 4.4, .82, .15, (T(x) + .03, T(x) + .05), (.05, .1))
    for x in np.linspace(A + 150, B - 150, 9):                                      # piers
        for o in (-13, 13): s.stroke([(x + o * .7, deck(x) + 6), (x + o, wl + 22)], [9, 7], .74, .4, (T(x), T(x) + .1), (.02, .2))
        s.stroke([(x - 22, deck(x) + 62), (x + 22, deck(x) + 60)], 5, .7, .3, (T(x) + .08, T(x) + .1), (.1, .1))
        for q in range(5): yy = wl + 34 + q * 14; s.stroke([(x - 20 + r.normal(0, 7), yy), (x + 20 + r.normal(0, 7), yy + 1)], 5 - q * .6, .3 - q * .045, .4, (T(x) + .12, T(x) + .16), (.2, .3))
    # two people meeting at the crown of the bridge
    for x, f, tt in [(1622, 1, .82), (1676, -1, .86)]:
        y = deck(x) - 6
        s.stroke([(x - 3 * f, y), (x - 2 * f, y - 30), (x + 1 * f, y - 58)], [21, 18, 8], .93 if f > 0 else .62, .1, (tt, tt + .03), (.03, .1)); s.dab(x + 3 * f, y - 66, 6.5, .9, tt + .03, .95)
        s.stroke([(x + 2 * f, y - 44), (x + 13 * f, y - 36), (x + 20 * f, y - 40)], 5, .85, .1, (tt + .03, tt + .05))
    # willow, left bank
    s.stroke([(610, 1000), (590, 880), (632, 770), (606, 650), (640, 560)], [42, 30, 20, 10], .8, .42, (.1, .3), (.02, .1), wob=14)
    for b in [((628, 760), (720, 640), (850, 640)), ((608, 670), (500, 570), (390, 610)), ((615, 640), (690, 490), (800, 510)), ((598, 830), (500, 720), (420, 760)), ((625, 580), (570, 470), (470, 480)), ((636, 570), (650, 480), (700, 440))]:
        s.stroke(b, [12, 4], .78, .3, (.2, .35))
        for _ in range(17):
            k = r.uniform(.25, 1); q = (1 - k) ** 2, 2 * k * (1 - k), k * k
            x = sum(a * p[0] for a, p in zip(q, b)); y = sum(a * p[1] for a, p in zip(q, b)); L = r.uniform(110, 330) * (.6 + .5 * k); sw = np.sign(b[2][0] - 620) * r.uniform(4, 46) + 14
            tn = r.choice([.22, .4, .7]); s.stroke([(x, y), (x + sw * .55, y + L * .18), (x + sw * .9, y + L * .55), (x + sw, y + L)], [2.4, 1.3], tn, .3, (.35, .5), (.05, .4))
            for f in np.arange(.2, 1, .085): lx, ly = x + sw * min(1, f * 1.7) ** .6, y + L * f; o = r.choice([-1, 1]); s.stroke([(lx, ly), (lx + o * 5, ly + 16)], 3.2, tn, .1, (.45, .55), (.2, .4))
    for x, h, l in [(2700, 130, -.2), (2752, 170, .08), (2812, 120, .2)]: s.pine(x, cr[x] + 12, h, .85, .8, l)
    s.water(wl + 5, 1165, 500, 2800, 70, .3, (.3, .95))
    s.boat(2210, 1080, 1.05, .88)
    s.dissolve(330, 330); s.save("bridge")


def night():
    """contact: the whole sheet washed dark, the moon left as bare paper"""
    s = Sheet(3000, seed=58); X, Y = s.X, s.Y; mx, my, mr = 1960, 400, 205
    n = fbm(X / 260, Y / 200, 5, 6); n2 = fbm(X / 900, Y / 120, 9, 5)
    # brushed left edge: broad horizontal hake strokes that start at different places
    start = 420 + 520 * (fbm(X / 900, Y / 210, 3, 2) - .5) + 150 * (noise(X / 420, Y / 44, 5) - .5) + 120 * (n - .5)
    streak = noise(X / 700, Y / 7, 12) * .6 + noise(X / 400, Y / 16, 14) * .4
    edge = smooth(0, 420, X - start - (streak - .5) * 150) ** .8
    edge = edge * (.55 + .45 * smooth(200, 800, X - start)) + .10 * smooth(-260, 120, X - start) * (1 - edge)      # pale first wash, then the dark one
    d = np.hypot(X - mx, Y - my) + (fbm(X / 60, Y / 60, 7, 4) - .5) * 5
    glow = np.exp(-np.clip(d - mr, 0, None) / 210)
    a = edge * np.clip(.93 + (n - .5) * .26 + (streak - .5) * .08 - glow * .2, 0, .975)
    a *= smooth(mr - 1.5, mr + 2, d)
    a += (1 - smooth(mr - 2, mr, d)) * edge * smooth(.47, .8, fbm(X / 105, Y / 105, 31, 4)) * .22      # moon's own shadows
    # bands of pale mist, and moonlight on water
    wl = 950
    mist = smooth(.5, .72, n2) * np.exp(-((Y - 800) / 95) ** 2) * .34
    a *= 1 - mist
    s.lay(np.clip(a, 0, 1), np.clip(.02 + .62 * X / s.w + (n - .5) * .35 + .05, 0, .8))
    def lift(m): s.D *= 1 - m
    for x0, hs, w1, w2, sd in [(2500, 330, 330, 420, 4), (1250, 210, 330, 420, 5)]:
        c = s.crest([(x0, hs, w1, w2)], wl - 25, 44, sd)[None, :]
        dd = Y - c + (fbm(X / 20, Y / 20, sd, 3) - .5) * 8
        rim = smooth(0, 3, dd) * np.exp(-np.clip(dd, 0, None) / 30) * smooth(20, 90, wl - 25 - c)
        lift(rim * .25 * fbm(X / 40, Y / 90, sd + 3, 4)); m = smooth(0, 3, dd) * (1 - smooth(wl - 50, wl + 4, Y)) * smooth(10, 80, wl - 25 - c) * edge
        s.D = np.maximum(s.D, m * (.9 + .06 * n) * (1 - .33 * rim * n * 1.6))
    for _ in range(190):
        k = s.rng.random() ** 1.2; y = wl + 18 + 215 * k; L = s.rng.uniform(20, 70 + 190 * k); cx = mx + s.rng.normal(0, 40 + 75 * k)
        m = np.exp(-((Y[int(y) - 9:int(y) + 9, :] - y) / (1.2 + 1.6 * k)) ** 2) * np.exp(-((X[:18, :] - cx) / L) ** 4)
        s.D[int(y) - 9:int(y) + 9, :] *= 1 - m * s.rng.uniform(.25, .7)
    # boat, darker than the water, with the only lamp
    s.D[1010:1075, 1440:1660] *= 1
    bx, by = 1972, 1015
    s.boat(bx, by, 1.25, .86, .99, True)
    s.save("night", 66, 900, .012, 74)


def portrait():
    """grade only: crop, monochrome, ink tone curve, brushed round edge. The face itself is not altered."""
    im = Image.open(os.path.join(OUT, "..", "photo.jpeg")).convert("RGB")
    cx, cy, R = 725, 560, 535
    im = im.crop((cx - R, cy - R, cx + R, cy + R)).resize((1000, 1000), Image.LANCZOS)
    a = np.asarray(im).astype(float) / 255; g = a @ [.36, .52, .12]
    g = np.clip((g - .03) / .82, 0, 1) ** .9; g = g * .9 - .05 * smooth(.6, 1, g)
    ink, paper = np.array([24, 28, 33.]), np.array([233, 231, 223.])
    rgb = ink + (paper - ink) * g[..., None]
    Y, X = np.mgrid[0:1000, 0:1000] - 500.; th = np.arctan2(Y, X); r = np.hypot(X, Y)
    e = 470 + (fbm(np.cos(th) * 3 + 9, np.sin(th) * 3 + 9, 5, 5) - .5) * 16 + (fbm(X / 26, Y / 26, 8, 4) - .5) * 11
    al = 1 - smooth(-8, 6, r - e)
    Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8)).save(f"{OUT}/portrait.webp", quality=84, method=6)


def paper():
    """a tileable sheet of long-fibre paper"""
    n = 640; r = np.random.default_rng(4); acc = np.zeros((n, n))
    f = lambda sg: (lambda z: (z - z.mean()) / z.std())(blur(r.random((n, n)), sg, mode="wrap"))
    acc = f(.7) * .8 + f(3) * .8 + f(28) * 1.3 + f((1, 14)) * .7
    for _ in range(230):
        x, y, a, L = r.random() * n, r.random() * n, r.random() * 6.3, r.uniform(20, 90); b = r.normal(0, .02); v = r.choice([-1, 1]) * r.uniform(1, 3.4)
        for _ in range(int(L)): x += np.cos(a); y += np.sin(a); a += b; acc[int(y) % n, int(x) % n] += v
    acc = blur(acc, .5, mode="wrap")
    c = np.array([232, 230, 221.])[None, None] + acc[..., None] * np.array([1.7, 1.75, 1.95])
    Image.fromarray(c.clip(0, 255).astype(np.uint8)).save(f"{OUT}/paper.webp", quality=72)


def silk():
    """mounting silk: a woven lozenge damask, tileable"""
    n = 96; Y, X = np.mgrid[0:n, 0:n]; k = 2 * np.pi / n
    d = np.cos(k * 2 * X) + np.cos(k * 2 * Y); p = smooth(-.12, .12, d) * .5 + smooth(1.45, 1.6, d) - smooth(.42, .55, np.abs(d)) * .25
    w = ((X + Y) % 3 == 0) * .5 + ((X - Y) % 4 == 0) * .3
    c = np.array([93, 107, 101.]) + (p[..., None] * 9 + w[..., None] * 6 - 5)
    Image.fromarray(c.clip(0, 255).astype(np.uint8)).save(f"{OUT}/silk.webp", lossless=True)


ALL = dict(paper=paper, silk=silk, portrait=portrait, hero=hero, pine=pine, mirror=mirror, terraces=terraces, bridge=bridge, night=night,
           bamboo=lambda: [bamboo(f"bamboo-{i+1}", n, 70 + i, l) for i, (n, l) in enumerate([(5, 1), (6, -1), (4, 1), (3, -1), (1, 1)])])
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for k in sys.argv[1:] or ALL: ALL[k]()
