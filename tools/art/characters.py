"""
The characters, drawn with code. Every limb is a line between two points, so a character can be posed
and turned to any angle and still be crisp pixels.
"""

import math
from PIL import Image, ImageDraw

K = (9, 9, 13)
D = (30, 30, 40)
D2 = (52, 52, 66)
G = (98, 98, 114)
L = (160, 160, 174)
W = (240, 240, 236)
SKIN = (222, 220, 214)
RED = (255, 42, 31)
RED2 = (150, 14, 20)
ORG = (255, 140, 26)
YEL = (255, 216, 74)
PINK = (255, 106, 213)
PINK2 = (196, 54, 160)
CY = (92, 225, 255)
CY2 = (40, 140, 190)
VI = (183, 140, 255)
VI2 = (116, 78, 200)
MINT = (47, 214, 181)
MINT2 = (20, 120, 110)
SOUR = (182, 232, 46)
SOUR2 = (104, 140, 24)
PEACH = (255, 218, 190)
PEACH2 = (226, 170, 146)
BROWN = (150, 100, 70)
GOLD = (255, 200, 80)
TAU = 2 * math.pi
N = 96
C = N // 2


class Spr:
    """A small layer with its origin in the middle. Points can be turned, so limbs stay crisp at every angle."""

    def __init__(s, a=0):
        s.im = Image.new("RGBA", (N, N), (0, 0, 0, 0))
        s.d = ImageDraw.Draw(s.im)
        s.a = a

    def p(s, x, y):
        c, n = math.cos(s.a), math.sin(s.a)
        return (round(C + x * c - y * n), round(C + x * n + y * c))

    def line(s, pts, col, w=1):
        q = [s.p(*p) for p in pts]
        for a, b in zip(q, q[1:]):
            s.d.line([a, b], fill=col, width=w)
        if w > 2:
            for x, y in q:
                s.d.ellipse([x - (w - 1) // 2, y - (w - 1) // 2, x + w // 2, y + w // 2], fill=col)

    def poly(s, pts, col):
        s.d.polygon([s.p(*p) for p in pts], fill=col)

    def disc(s, x, y, r, col):
        x, y = s.p(x, y)
        s.d.ellipse([x - r, y - r, x + r, y + r], fill=col)

    def dot(s, x, y, col):
        s.d.point(s.p(x, y), fill=col)

    def stamp(s, rows, x, y, pal, flip=False):
        """Pixel by pixel, sampled backwards so nothing gets holes when turned."""
        h, w = len(rows), len(rows[0])
        R = int(math.hypot(w, h)) // 2 + 2
        cx, cy = s.p(x, y)
        c, n = math.cos(s.a), math.sin(s.a)
        for j in range(-R, R + 1):
            for i in range(-R, R + 1):
                u = i * c + j * n + w / 2
                v = -i * n + j * c + h / 2
                if flip:
                    u = w - u - 0.001
                if 0 <= u < w and 0 <= v < h:
                    ch = rows[int(v)][int(u)]
                    if ch != ".":
                        s.im.putpixel((cx + i, cy + j), pal[ch] + (255,))

    def outline(s, col):
        a = s.im.load()
        o = Image.new("RGBA", (N, N), (0, 0, 0, 0))
        b = o.load()
        for y in range(1, N - 1):
            for x in range(1, N - 1):
                if a[x, y][3] == 0 and any(a[x + i, y + j][3] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    b[x, y] = col + (255,)
        o.alpha_composite(s.im)
        s.im = o
        return s


PAL = {"w": W, "k": K, "s": SKIN, "g": G, "l": L, "d": D, "e": D2}
FACE = {  # 9 wide, 10 high
    "drums": [
        ".wwwwwww.",
        "wwwwwwwww",
        "wkkkwkkkw",
        "wkwkwkwkw",
        "wwkkwkkww",
        "wwwkwkwww",
        "wkwwwwwkw",
        "kkkkkkkkk",
        "kkkwkwkkk",
        ".kkkkkkk.",
    ],
    "rhythm": [
        ".wwwwwww.",
        "wwwwwwwww",
        "kkkwwwkkk",
        "wkwkwkwkw",
        "wkkwwwkkw",
        "wwkwkwkww",
        "wkkkkkkkw",
        "kkkwwwkkk",
        "kkkkkkkkk",
        ".kkkkkkk.",
    ],
    "bass": [
        "..wwwww..",
        ".wwwwwww.",
        ".kkwwwkk.",
        ".kwkwkwk.",
        ".kkwwwkk.",
        ".wkwwwkw.",
        ".wkwwwkw.",
        ".wwwwwww.",
        "..wkkkw..",
        "...www...",
    ],
    "lead": [
        ".wwwwwww.",
        "wwwkwkwww",
        "wkkwwwkkw",
        "kkwkwkwkk",
        "wkkkwkkkw",
        "wwkwwwkww",
        "wwwwwwwww",
        "wwkkkkkww",
        ".wwwkwww.",
        "..wwkww..",
    ],
    "vocals": [
        ".wwkwkww.",
        "wwwkwkwww",
        "wkkkwkkkw",
        "kkwkwkwkk",
        "wkkkwkkkw",
        "wwkwwwkww",
        "wwkkkkkww",
        "wkkkkkkkw",
        "wwkkkkkww",
        ".wwkkkww.",
    ],
    "keys": [
        ".wwwwwww.",
        "wwwwwwwww",
        "wkwwwwwkw",
        "wwkkwkkww",
        "wwkwwkwww",
        "wwwwwwwww",
        "wwwwkwwww",
        "wwwwwwwww",
        ".wwkkkww.",
        "..wwwww..",
    ],
}


def hair(s, x, y, t, length, width, wind, col=K, hi=D2, strands=7):
    """Long strands that lag behind, thrown around by the storm."""
    for i in range(strands):
        u = i / (strands - 1) * 2 - 1
        pts = [(x + u * width, y - 3 + abs(u) * 2)]
        for k in range(1, 6):
            f = k / 5
            pts.append(
                (
                    x + u * width * (1 + f * 0.35) + wind * length * f * f + math.sin(t + i * 0.9 + k * 0.8) * 2.2 * f,
                    y - 3 + abs(u) * 2 + length * f * (1 - abs(wind) * 0.55),
                )
            )
        s.line(pts, hi if i % 3 == 1 else col, 2)


def head(s, who, x, y, t, wind, bang=0):
    y += bang
    if who == "keys":
        s.poly(
            [(x - 9, y + 7), (x - 8, y - 4), (x - 4, y + 4), (x + 4, y + 4), (x + 8, y - 4), (x + 9, y + 7)], K
        )  # a collar for a count
        s.line([(x - 8, y - 4), (x - 4, y + 4)], RED2)
        s.line([(x + 8, y - 4), (x + 4, y + 4)], RED2)
    elif who == "bass":
        s.poly([(x - 7, y + 9), (x - 7, y - 3), (x - 3, y - 9), (x + 1, y - 11), (x + 6, y - 6), (x + 7, y + 9)], K)
    else:
        hair(s, x, y, t, {"drums": 17, "lead": 27, "vocals": 21, "rhythm": 12}[who], 5, wind * 1.5)
    if who == "bass":
        s.poly([(x - 5, y + 6), (x - 5, y - 3), (x, y - 7), (x + 5, y - 3), (x + 5, y + 6)], D)
    s.stamp(FACE[who], x, y, PAL)
    if who == "rhythm":  # a beard to be proud of, blowing in the wind
        s.poly(
            [
                (x - 5, y + 2),
                (x + 5, y + 2),
                (x + 3 + wind * 4, y + 9),
                (x + wind * 10, y + 13),
                (x - 3 + wind * 4, y + 8),
            ],
            K,
        )
        s.line([(x - 1, y + 4), (x + wind * 8, y + 11)], D2)
    if who in ("drums", "lead", "vocals", "rhythm"):
        s.poly(
            [
                (x - 5, y - 4),
                (x - 4, y - 7),
                (x, y - 8),
                (x + 4, y - 7),
                (x + 5, y - 4),
                (x + 2, y - 6),
                (x, y - 4),
                (x - 2, y - 6),
            ],
            K,
        )
        s.line([(x - 3, y - 7), (x + 1, y - 7)], D2)
    if who == "vocals":
        for i in range(-2, 3):
            s.line([(x + i * 2.2, y - 7), (x + i * 3, y - 12 + abs(i))], L)


def spikes(s, a, b, n=3):
    for i in range(n):
        f = (i + 0.7) / n
        x = a[0] + (b[0] - a[0]) * f
        y = a[1] + (b[1] - a[1]) * f
        dx, dy = b[1] - a[1], a[0] - b[0]
        m = math.hypot(dx, dy) or 1
        s.line([(x, y), (x + dx / m * 4, y + dy / m * 4)], W)


def flyingV(s, x, y, a, col=RED2):
    c, n = math.cos(a), math.sin(a)
    r = lambda u, v: (x + u * c - v * n, y + u * n + v * c)
    s.poly([r(5, 0), r(-9, -8), r(-3, 0), r(-9, 8)], col)
    s.line([r(-9, -8), r(5, 0), r(-9, 8)], RED)
    s.line([r(3, 0), r(19, 0)], L, 1)
    s.line([r(3, 1), r(19, 1)], BROWN)
    s.poly([r(18, -2), r(23, -3), r(20, 0), r(23, 3), r(18, 2)], K)
    s.dot(*r(21, -2), W)


def bassgtr(s, x, y, a):
    c, n = math.cos(a), math.sin(a)
    r = lambda u, v: (x + u * c - v * n, y + u * n + v * c)
    s.poly([r(-7, -3), r(-3, -5), r(4, -3), r(8, -5), r(5, 0), r(8, 4), r(1, 4), r(-5, 5)], D2)
    s.line([r(-7, -3), r(-3, -5), r(4, -3), r(8, -5)], G)
    s.line([r(3, 0), r(24, 0)], L)
    s.line([r(3, 1), r(24, 1)], BROWN)
    s.line([r(24, -2), r(28, -1)], G, 2)


BODY = [
    "..aaaaa..........",
    ".aarrrraa...aaa..",
    "aarrrrrrraaarrra.",
    "arrooooorrrrrrrra",
    "arooyyyyoorrrrrra",
    "aroyyyyyyyooorrra",
    "aroyyyyyyyyooorr.",
    "aroyyyyyyyooorr..",
    "arooyyyyoorrra...",
    "arrooooorrrrr....",
    "aarrrrrrraarrrra.",
    ".aarrrraa..aarra.",
    "..aaaaa......aa..",
]


def axe(s, x, y, a):
    """A single-cut guitar in fireburst: yellow in the middle, burning out to dark red at the edge."""
    c, n = math.cos(a), math.sin(a)
    r = lambda u, v: (x + u * c - v * n, y + u * n + v * c)
    s.stamp(BODY, *r(-5, 0), {"a": (104, 8, 14), "r": (214, 40, 20), "o": ORG, "y": YEL})
    s.line([r(3, -1), r(20, -1)], (70, 40, 28), 2)
    s.line([r(-6, 0), r(20, 0)], L)
    for u in (7, 11, 15):
        s.dot(*r(u, -1), W)
    s.line([r(-3, -2), r(-3, 2)], K, 2)
    s.line([r(1, -2), r(1, 2)], K, 2)
    s.line([r(-8, -2), r(-8, 2)], L)  # pickups and bridge
    s.poly([r(20, -2), r(25, -3), r(25, 2), r(20, 1)], K)
    s.dot(*r(22, -3), L)
    s.dot(*r(24, -3), L)
    s.dot(*r(22, 2), L)
    s.dot(*r(24, 2), L)


def body(s, who, legs, wide=4):
    lx, rx = legs
    s.line([(-2, 0), lx], K, 3)
    s.line([(2, 0), rx], K, 3)
    for q in (lx, rx):
        s.line([q, (q[0] + 3, q[1])], D2, 3)
    s.poly([(-wide, -10), (wide, -10), (3, 1), (-3, 1)], K)
    s.line([(-3, 0), (3, 0)], L)  # bullet belt
    for i in (-3, -1, 1, 3):
        s.dot(i, 0, GOLD)


def member(who, frame, pose="play", a=0, wind=-0.35):
    t = frame / 8 * TAU
    beat = (1, 0.6, 0.25, 0)[frame % 4] if pose == "play" else 0
    s = Spr(a)
    bang = round(beat * 3)
    if pose == "play":
        if who == "drums":
            hair_w = wind
            u = 1 if frame % 2 == 0 else -1
            s.poly([(-6, -9), (6, -9), (4, 3), (-4, 3)], K)
            l = (-13, -12 - (6 if u > 0 else 0))
            r = (13, -12 - (6 if u < 0 else 0))
            s.line([(-5, -8), (-10, -6), l], SKIN, 2)
            s.line([(5, -8), (10, -6), r], SKIN, 2)
            spikes(s, (-10, -6), l, 2)
            spikes(s, r, (10, -6), 2)
            s.line([l, (l[0] + 8, l[1] + (8 if u <= 0 else -3))], W)
            s.line([r, (r[0] - 8, r[1] + (8 if u > 0 else -3))], W)
            head(s, who, 0, -15, t, wind, bang)
            s.disc(-13, 3, 5, D2)
            s.line([(-18, -1), (-8, -1)], L)
            s.disc(13, 3, 5, D2)
            s.line([(8, -1), (18, -1)], L)
            s.disc(0, 6, 8, K)
            s.disc(0, 6, 7, D)
            s.line([(0, 1), (0, 11)], W)
            s.line([(-3, 8), (3, 8)], W)
            s.line([(-3, 3), (0, 6), (3, 3)], W)
            for x in (-20, 20):
                s.line([(x, -8), (x, 13)], G)
                s.line([(x - 5, -9 + (1 if u > 0 else 0)), (x + 5, -8)], GOLD)
            return s.outline(G)
        if who == "bass":
            body(s, who, ((-5, 13), (6, 13)))
            s.poly([(-5, -10), (5, -10), (7, 8), (-7, 8)], K)
            s.line([(-4, -8), (-6, 7)], D2)
            head(s, who, 0, -17, t, wind, bang // 2)
            bassgtr(s, -1, -1, -0.45)
            s.line([(4, -8), (10, -3), (9 + math.sin(t * 2) * 2, -6)], SKIN, 2)
            s.line([(-4, -8), (-8, -3), (-3, 0)], SKIN, 2)
        if who == "lead":
            body(s, who, ((-8, 13), (8, 13)))
            head(s, who, 0, -15, t, wind, bang)
            flyingV(s, -1, -1, -0.35)
            k = math.sin(t * 3 + 1) * 3
            s.line([(5, -8), (11, -2), (10 + k, -6)], SKIN, 2)
            s.line([(-5, -8), (-9, -3), (-3, 0)], SKIN, 2)
            spikes(s, (-5, -8), (-9, -3), 3)
        if who == "rhythm":
            body(s, who, ((-8, 13), (8, 13)), 6)
            s.poly([(-6, -10), (6, -10), (5, 0), (-5, 0)], D)
            s.line([(-1, -9), (-1, -1)], G)
            for q, c in (((-4, -7), W), ((-4, -4), RED2), ((3, -7), ORG), ((4, -4), W)):
                s.dot(*q, c)
                s.dot(q[0] - 1, q[1], c)
            head(s, who, 0, -15, t, wind, bang)
            axe(s, 0, 0, -0.32)
            k = 2 if frame % 2 else -2
            s.line([(6, -8), (12, -3), (11, -5)], SKIN, 2)
            s.line([(-6, -8), (-12, -4), (-8, -2 + k * 0.5)], SKIN, 2)
        if who == "vocals":
            s.poly([(-5, -9), (4, -9), (3, 6), (-9 + math.sin(t) * 2, 15), (-14 + math.sin(t) * 3, 12)], D)
            s.line([(-5, -9), (-14 + math.sin(t) * 3, 12)], D2)
            body(s, who, ((-6, 13), (7, 13)))
            head(s, who, 0, -15, t, wind, bang // 2)
            for sx in (-1, 1):  # the invisible oranges
                e = (sx * 9, -8)
                h = (sx * 12, -15 + math.sin(t + sx) * 1.5)
                s.line([(sx * 4, -8), e, h], SKIN, 2)
                spikes(s, e, h, 2)
                for f in (-2, 0, 2):
                    s.line([h, (h[0] + f, h[1] - 3)], SKIN)
        if who == "keys":
            s.poly([(-5, -10), (5, -10), (8, 13), (-8, 13)], K)
            s.line([(-3, -6), (-5, 12)], D2)
            s.line([(3, -6), (4, 12)], D2)
            head(s, who, 0, -16, t, wind, 0)
            s.poly([(-13, -1), (13, -1), (13, 4), (-13, 4)], D2)
            s.line([(-12, 0), (12, 0)], W)
            for i in range(-11, 12, 3):
                s.dot(i, 0, K)
            k = (3, -2, 1, -3, 2, 0, -1, 3)[frame % 8]
            s.line([(-5, -8), (-9, -4), (-7 + k, -2)], SKIN, 2)
            s.line([(5, -8), (9, -4), (7 + k, -2)], SKIN, 2)
            for x in (-11, 11):
                s.line([(x, -2), (x, -6)], W)
                s.dot(x, -8 - ((frame + x) % 2), YEL)
                s.dot(x, -7, ORG)
    if pose == "swirl":  # tumbling through the storm, still holding on to the instrument
        f = math.sin(t)
        g = math.cos(t)
        body(s, who, ((-6 - f * 4, 12 + g * 2), (7 + g * 4, 10 - f * 3)))
        if who == "vocals" or who == "keys":
            s.poly(
                [(-5, -10), (5, -10), (4 + f * 3, 8), (12 + g * 3, 15), (-10 + f * 4, 14)], D if who == "vocals" else K
            )
        head(s, who, 0, -15, t, 0.45 * math.sin(t), 0)
        if who == "lead":
            flyingV(s, 3, -3, -0.5 + f * 0.3)
            s.line([(4, -8), (11, -6), (13, -10)], SKIN, 2)
            s.line([(-4, -8), (-10, -13 + f * 3), (-14, -17 + f * 4)], SKIN, 2)
            spikes(s, (-10, -13 + f * 3), (-4, -8), 3)
        elif who == "rhythm":
            axe(s, 6, 0, -0.9 + f * 0.3)
            s.line([(5, -8), (12, -5), (11, -9)], SKIN, 3)
            s.line([(-5, -8), (-11, -13 + f * 3), (-15, -16 + f * 4)], SKIN, 3)
        elif who == "bass":
            bassgtr(s, 5, 2, 0.7 + f * 0.3)
            s.line([(4, -8), (12, -2)], SKIN, 2)
            s.line([(-4, -8), (-11, -11 - f * 4)], SKIN, 2)
        else:
            for sx in (-1, 1):
                s.line([(sx * 4, -8), (sx * 10, -11 + f * 3 * sx), (sx * 14, -16 + f * 5 * sx)], SKIN, 2)
            if who == "vocals":
                s.line([(14, -22 + f * 5), (14, -6 + f * 5)], G)
                s.disc(14, -23 + f * 5, 1, L)
            if who == "drums":
                s.line([(-14, -16 - f * 5), (-20, -22 - f * 5)], W)
                s.line([(14, -16 + f * 5), (20, -20 + f * 5)], W)
    if pose == "brood":  # new members don't tumble. They drift in like a band photo
        s.poly([(-5, -10), (5, -10), (7, 12), (-7, 12)], K)
        body(s, who, ((-3, 14), (4, 14)))
        head(s, who, 0, -16, t, -0.5, 0)
        s.line([(-5, -8), (-8, -3)], D2, 3)
        s.line([(5, -8), (8, -3)], D2, 3)
        s.line([(-7, -3), (6, -5)], SKIN, 2)
        s.line([(7, -2), (-6, -1)], SKIN, 2)
        s.dot(6, -4, W)
    return s.outline(G)


def fan(i, step, aim=False, metal=False):
    """Three idols, one choreography."""
    s = Spr(0)
    main, dark = [(PINK, PINK2), (CY, CY2), (VI, VI2)][i % 3]
    k = step % 4
    up = k in (1, 3)
    side = [-1, 0, 1, 0][k]
    if metal:
        main, dark = K, D2
    s.line([(-2, 3), (-3 - side, 10)], PEACH if not metal else K, 2)
    s.line([(2, 3), (3 - side + (2 if up else 0), 10 - (2 if up else 0))], PEACH if not metal else K, 2)
    s.line([(-4 - side, 11), (-1 - side, 11)], W if not metal else D2, 2)
    s.line([(2 - side, 11 - (2 if up else 0)), (5 - side, 11 - (2 if up else 0))], W if not metal else D2, 2)
    s.poly([(-4, -3), (4, -3), (5, 4), (-5, 4)], W if not metal else K)
    s.poly([(-4, 0), (4, 0), (6, 5), (-6, 5)], main)
    # hair, face, big eyes
    hx = side
    s.disc(hx, -9, 7, main)
    s.line([(hx - 7, -9), (hx - 8 - (i % 2), -1 + (i % 3) * 2)], main, 3)
    s.line([(hx + 7, -9), (hx + 8, -1 + (i % 3) * 2)], main, 3)
    s.poly(
        [(hx - 5, -10), (hx + 5, -10), (hx + 5, -5), (hx + 2, -3), (hx - 2, -3), (hx - 5, -5)],
        PEACH if not metal else W,
    )
    s.poly([(hx - 6, -9), (hx - 5, -14), (hx + 5, -14), (hx + 6, -9), (hx + 2, -11), (hx - 1, -9), (hx - 3, -11)], main)
    s.line([(hx - 3, -14), (hx + 2, -14)], W if not metal else D2)
    for e in (-3, 2):
        s.line([(hx + e, -8), (hx + e, -6)], K, 2)
        s.dot(hx + e, -8, W)
    if metal:
        s.line([(hx - 3, -5), (hx - 3, -3)], K)
        s.line([(hx + 3, -5), (hx + 3, -3)], K)
        s.line([(hx - 2, -3), (hx + 2, -3)], K)
    else:
        s.dot(hx - 4, -5, PINK)
        s.dot(hx + 4, -5, PINK)
        s.line([(hx - 1, -4), (hx, -4)], PINK2)
    if i % 3 == 2 and not metal:
        s.disc(hx - 6, -15, 2, main)
        s.disc(hx + 6, -15, 2, main)  # buns
    # arms: heart, point, heart, point
    if metal:
        for sx in (-1, 1):
            s.line([(sx * 4, -2), (sx * 9, -10)], PEACH, 2)
            s.line([(sx * 8, -11), (sx * 8, -14)], PEACH)
            s.line([(sx * 11, -11), (sx * 11, -14)], PEACH)
    elif up:
        s.line([(-4, -2), (-9, 2), (-6, 5)], PEACH, 2)
        s.line([(4, -2), (9, -8), (11, -15)], PEACH, 2)
        s.line([(11, -16), (11, -20)], W if aim else main, 2)
    else:
        s.line([(-4, -2), (-10, -6), (-10, -13)], PEACH, 2)
        s.line([(4, -2), (10, -6), (10, -13)], PEACH, 2)
        s.line([(-10, -14), (-10, -18)], W if aim else main, 2)
        s.line([(10, -14), (10, -18)], W if aim else main, 2)
    return s.outline(W if aim else (G if metal else dark))


def jazz(frame, aim=False):
    s = Spr(math.sin(frame / 8 * TAU) * 0.12)
    s.line([(-3, 6), (-5, 17)], MINT2, 3)
    s.line([(3, 6), (6, 16)], MINT2, 3)
    s.line([(-7, 18), (-3, 18)], W, 2)
    s.line([(5, 17), (9, 17)], W, 2)
    s.poly([(-7, -7), (7, -7), (6, 8), (-6, 8)], MINT)
    s.line([(0, -7), (-1, 7)], MINT2)
    s.poly([(-2, -7), (2, -7), (0, -3)], (255, 120, 170))
    s.poly([(-7, -14), (-8, -23), (-2, -18)], VI2)
    s.poly([(7, -14), (8, -23), (2, -18)], VI2)
    s.disc(0, -13, 7, VI)
    s.poly([(-5, -10), (5, -10), (3, -6), (-3, -6)], W)
    s.dot(0, -10, PINK)
    s.line([(-6, -9), (-11, -11)], W)
    s.line([(6, -9), (11, -10)], W)
    s.line([(6, 7), (12, 8), (15, 2), (13, -2)], VI, 2)
    s.line([(-6, -14), (0, -14)], K, 3)
    s.line([(2, -14), (5, -14)], K, 3)
    s.dot(-4, -15, W)
    s.poly([(-6, -19), (6, -19), (4, -21), (3, -25), (-3, -25), (-4, -21)], PINK2)
    s.line([(-4, -20), (4, -20)], W)
    # the saxophone
    s.line([(-5, -9), (-10, -7), (-11, 4)], GOLD, 3)
    s.line([(-11, 4), (-15, 7), (-18, 1)], GOLD, 3)
    s.disc(-19, -1, 3, GOLD)
    s.disc(-20, -2, 1, BROWN)
    s.line([(-7, -5), (-12, -1)], VI, 2)
    s.line([(6, -5), (1, 3), (-10, 3)], VI, 2)
    return s.outline(W if aim else MINT2)


def star(size, filled=True):
    s = Spr()
    q = lambda r: [
        (
            r * (1 if i % 2 == 0 else 0.45) * math.sin(i * TAU / 10),
            -r * (1 if i % 2 == 0 else 0.45) * math.cos(i * TAU / 10),
        )
        for i in range(10)
    ]
    if filled:
        s.poly(q(size), W)
        s.poly(q(size * 0.84), (255, 207, 51))
        s.poly(q(size * 0.4), (255, 236, 150))
    else:
        s.poly(q(size), G)
        s.poly(q(size * 0.86), D)
    if not filled:
        s.im.putalpha(s.im.getchannel("A").point(lambda v: v * (0.6 if size > 10 else 1)))
    return s


def page(frame):
    """A bad review, flapping its way towards you."""
    s = Spr(math.sin(frame / 4 * TAU) * 0.25)
    s.poly([(-7, -9), (4, -9), (7, -6), (7, 9), (-7, 9)], W)
    s.poly([(4, -9), (4, -6), (7, -6)], G)
    s.line([(-4, -6), (1, -6)], K, 2)
    for y in (-2, 1, 4, 7):
        s.line([(-4, y), (4 - (y % 3), y)], SOUR2)
    s.line([(-5, 8), (5, -7)], SOUR, 1)
    return s.outline(SOUR)


def quote():
    """A sour remark."""
    s = Spr()
    s.disc(0, 0, 5, SOUR)
    s.stamp([".kk.kk.", "kkkkkkk", ".k..k..", "k..k..."], 0, 0, {"k": (40, 60, 4)})
    return s.outline(W)


def note():
    s = Spr()
    s.disc(-1, 3, 2, ORG)
    s.line([(1, 3), (1, -5), (4, -3)], ORG)
    s.dot(-2, 2, YEL)
    return s.outline((90, 30, 10))


def laser():
    s = Spr()
    s.line([(-6, 0), (5, 0)], RED, 3)
    s.line([(-4, 0), (5, 0)], (255, 190, 170))
    return s


def chop():
    s = Spr()
    s.line([(-4, 0), (3, 0)], (255, 106, 42), 3)
    s.line([(-2, 0), (3, 0)], YEL)
    return s


def face(who, alive=True):
    """For the health bar."""
    s = Spr()
    head(s, who, 0, 2, 0, 0)
    x = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    box = (C - 8, C - 10, C + 9, C + 9)
    x.paste(s.im.crop(box), box[:2])
    s.im = x
    if not alive:
        a = s.im.getchannel("A")
        s.im = Image.merge("RGBA", (*[Image.new("L", (N, N), v) for v in (44, 46, 58)], a))
    return s.outline(G if alive else D2)


def shot(kind):
    s = Spr()
    if kind == "pop":  # a little heart
        s.stamp(
            [".ww...ww.", "wppw.wppw", "wphpwpppw", "wpppppppw", ".wpppppw.", "..wpppw..", "...wpw...", "....w...."],
            0,
            0,
            {"w": W, "p": PINK, "h": W},
        )
    if kind == "jazz":
        s.stamp(
            ["...wwwww", "...wmmmw", "...wmwmw", "...wmwmw", ".wwwmwmw", "wmmmwmmw", "wmhmwmmw", ".wwwwwww"],
            0,
            0,
            {"w": W, "m": MINT, "h": W},
        )
    return s


def bomb(frame):
    s = Spr(frame / 8 * TAU)
    s.disc(0, 0, 4, ORG)
    s.disc(-1, -1, 2, YEL)
    s.line([(2, -3), (5, -7)], L)
    s.dot(5, -8, W)
    s.dot(6, -7, YEL)
    return s


def reviewer(mood=0, horns=0, nod=0):
    """
    The critic: he owns every demo on tape and has opinions about all of them.
    `mood` is his mouth, from sour to happy. `horns` is how far the fist has come up, where 0 is hidden.
    """
    s = Spr()
    o = round((nod - 0.5) * mood * 2.2)
    hair_dark, hair, hair_light = (62, 42, 34), (98, 68, 50), (140, 102, 74)
    # The armchair, as worn as his jokes.
    s.poly([(-20, -8), (-15, -20), (15, -20), (20, -8), (22, 18), (-22, 18)], (74, 40, 58))
    s.poly([(-15, -17), (15, -17), (16, 10), (-16, 10)], (104, 56, 78))
    for x in (-8, 0, 8):
        for y in (-12, -4):
            s.dot(x, y, GOLD)
    # The ponytail hangs down his back, until the head starts to follow the beat.
    swing = [0, 2, 6, 12][mood] * (nod - 0.35)
    tail = [
        (8, -27 + o),
        (14, -27 + o - swing * 0.5),
        (19, -21 - swing),
        (22, -12 - swing * 1.5),
        (22 + abs(swing) * 0.3, -2 - swing * 2),
    ]
    s.line(tail, hair_dark, 6)
    s.line(tail, hair, 4)
    s.line(tail[2:], hair_light)
    s.line([(12, -29 + o), (13, -24 + o)], SOUR, 2)  # The rubber band matches the hoodie.
    # Legs, and a t-shirt with a logo that nobody can read, under an open hoodie.
    s.poly([(-13, 20), (-10, 6), (10, 6), (14, 20)], D2)
    s.line([(-8, 14), (-12, 28)], (56, 70, 104), 5)
    s.line([(6, 14), (-6, 22), (-14, 20)], (44, 56, 86), 5)
    s.line([(-16, 30), (-9, 30)], W, 3)
    s.poly([(-11, -3), (11, -3), (12, 16), (-12, 16)], SOUR2)
    s.poly([(-7, -4), (6, -4), (7, 16), (-7, 16)], K)
    for x in (-5, -3, -1, 1, 3, 5):
        s.line([(x, 3 + abs(x) // 2), (x + (1 if x > 0 else -1), 6)], L)
        s.dot(x, 1 + (x % 2), G)
    s.line([(-5, 5), (5, 5)], W)
    s.line([(-9, -2), (-8, 15)], SOUR, 3)
    s.line([(9, -2), (9, 15)], SOUR, 3)
    s.poly([(-24, 2), (-15, 0), (-13, 19), (-24, 19)], (120, 66, 92))
    s.poly([(24, 2), (15, 0), (13, 19), (24, 19)], (120, 66, 92))
    # The head: more and more forehead every year, and hair pulled tight to make up for it.
    s.poly(
        [
            (-9, -25 + o),
            (-6, -31 + o),
            (6, -31 + o),
            (10, -25 + o),
            (9, -10 + o),
            (4, -3 + o),
            (-5, -3 + o),
            (-9, -10 + o),
        ],
        PEACH,
    )
    s.poly([(5, -30 + o), (10, -25 + o), (9, -10 + o), (4, -3 + o), (6, -16 + o)], PEACH2)
    s.poly(
        [
            (-7, -30 + o),
            (-3, -34 + o),
            (6, -34 + o),
            (11, -29 + o),
            (11, -17 + o),
            (8, -17 + o),
            (8, -26 + o),
            (3, -31 + o),
            (-3, -31 + o),
        ],
        hair,
    )
    s.line([(-4, -33 + o), (5, -33 + o)], hair_light)
    s.line([(10, -28 + o), (10, -18 + o)], hair_dark)
    s.dot(-7, -13 + o, (236, 140, 130))
    s.dot(5, -11 + o, (236, 140, 130))
    # Thick square glasses, with tape in the middle.
    for x in (-6, 4):
        s.poly([(x - 4, -23 + o), (x + 4, -23 + o), (x + 4, -16 + o), (x - 4, -16 + o)], K)
        s.poly([(x - 2, -21 + o), (x + 2, -21 + o), (x + 2, -18 + o), (x - 2, -18 + o)], (206, 232, 240))
        s.line([(x - 1, -20 + o), (x - 1, -18 + o)], K, 2)
    s.line([(-2, -21 + o), (0, -21 + o)], W, 2)
    s.line([(8, -21 + o), (11, -21 + o)], K)
    s.line([(-10, -26 + o), (-4, -25 + o)], hair_dark, 2)
    s.line([(1, -25 + o), (7, -27 + o)], hair_dark, 2)
    s.line([(-1, -15 + o), (-3, -12 + o), (0, -12 + o)], PEACH2)
    # The goatee, and the moustache that joins it.
    s.line([(-5, -10 + o), (4, -10 + o)], hair, 2)
    s.poly([(-5, -5 + o), (4, -5 + o), (2, 1 + o), (0, 4 + o), (-2, 1 + o)], hair)
    s.line([(-1, -3 + o), (0, 2 + o)], hair_light)
    s.line([(-6, -9 + o), (-5, -5 + o)], hair)
    s.line([(5, -9 + o), (4, -5 + o)], hair)
    s.line(
        [
            [(-4, -6 + o), (-2, -8 + o), (2, -8 + o), (3, -6 + o)],
            [(-4, -7 + o), (3, -7 + o)],
            [(-4, -8 + o), (-2, -6 + o), (2, -6 + o), (3, -8 + o)],
            [(-4, -8 + o), (-3, -6 + o), (2, -6 + o), (3, -8 + o)],
        ][mood],
        K,
    )
    if mood == 3:
        s.line([(-3, -7 + o), (2, -7 + o)], W)
    # Pen and notebook.
    s.poly([(-27, -6), (-16, -9), (-13, 3), (-24, 6)], W)
    s.line([(-24, -3), (-17, -5)], SOUR2)
    s.line([(-23, 0), (-16, -2)], SOUR2)
    s.line([(-22, 3), (-18, 2)], SOUR2)
    s.line([(-11, 2), (-15, 7), (-19, 3)], PEACH, 3)
    if horns:  # The horns slip out.
        q = [0, 8, -4, -18][horns] + o
        s.line([(13, 6), (24, 2), (26, -6 + q)], SOUR2, 5)
        s.poly([(21, -14 + q), (31, -14 + q), (31, -7 + q), (21, -7 + q)], PEACH)
        s.line([(21, -22 + q), (21, -14 + q)], PEACH, 2)
        s.line([(31, -22 + q), (31, -14 + q)], PEACH, 2)
        s.line([(23, -11 + q), (29, -11 + q)], PEACH2)
        s.line([(26, -13 + q), (26, -12 + q)], PEACH2)
    k = nod * 3 - 1
    if not horns:
        s.line([(11, 3), (6, 9), (-8 + k, 4)], PEACH, 3)
        s.line([(-8 + k, 4), (-15 + k, -2)], K, 2)
        s.dot(-15 + k, -2, SOUR)
    return s.outline(K)


CABINET, CABINET2 = (58, 40, 96), (38, 26, 66)


def paint(s, x, y):
    """Corpse paint for a face of two eyes, for everyone who isn't a person."""
    for side in (-1, 1):
        s.disc(x + side * 5, y, 3, K)
        s.dot(x + side * 5, y, W)
        s.line([(x + side * 5, y + 2), (x + side * 5, y + 6)], K)


def subwoofer(charge, walk, metal=False):
    """
    A big guy behind an even bigger soundbox, which he has pushed all the way from the car park.
    `charge` goes from 0 to 3, and the box swells with it.
    """
    s = Spr()
    box, dark, light, light2 = (K, D, L, G) if metal else (CABINET, CABINET2, PINK, CY)
    shirt, shirt2, skin = (K, D2, W) if metal else ((120, 230, 200), MINT2, PEACH)
    step = (0, 3, 0, -3)[walk]
    lean = 1 if walk % 2 else 0
    # Him: leaning in, legs working hard.
    s.line([(11, 6), (13 + step, 15), (12 + step, 23)], (44, 60, 120) if not metal else D2, 6)
    s.line([(14, 6), (17 - step, 14), (18 - step, 23)], (58, 78, 150) if not metal else K, 6)
    for x in (12 + step, 18 - step):
        s.line([(x - 4, 24), (x + 2, 24)], W if not metal else G, 3)
    s.poly([(5, -13), (18, -14), (21, 7), (7, 8)], shirt)
    s.poly([(15, -13), (18, -14), (21, 7), (16, 7)], shirt2)
    if metal:
        for side in (-3, 0, 3):
            s.line([(12 + side, -6 + abs(side) // 2), (12 + side, -3)], L)
    else:
        s.line([(8, -5), (18, -6)], W, 2)
    hx, hy = 9 - lean, -21
    s.line([(12, -13), (hx + 1, hy + 4)], skin, 5)
    s.disc(hx, hy, 7, skin)
    if metal:
        s.poly(
            [
                (hx - 7, hy - 1),
                (hx - 6, hy - 8),
                (hx + 6, hy - 8),
                (hx + 9, hy + 9),
                (hx + 4, hy + 2),
                (hx + 4, hy - 4),
                (hx - 4, hy - 4),
            ],
            K,
        )
        for x in (-4, 1):
            s.disc(hx + x, hy, 1, K)
            s.line([(hx + x, hy + 1), (hx + x, hy + 4)], K)
        s.line([(hx - 4, hy + 5), (hx + 1, hy + 5)], K)
    else:
        # A bucket hat, wraparound shades, and the look of someone who can feel the bass in his teeth.
        s.poly([(hx - 6, hy - 4), (hx - 5, hy - 10), (hx + 5, hy - 10), (hx + 6, hy - 4)], PINK)
        s.line([(hx - 9, hy - 3), (hx + 8, hy - 3)], PINK2, 3)
        s.line([(hx - 7, hy), (hx + 3, hy)], K, 3)
        s.dot(hx - 6, hy - 1, CY)
        s.dot(hx - 5, hy - 1, CY)
        s.poly([(hx - 5, hy + 3), (hx + 1, hy + 3), (hx, hy + 5), (hx - 4, hy + 5)], W)
        s.line([(hx - 5, hy + 4), (hx + 1, hy + 4)], K)
        s.line([(11, -11), (9, -7), (13, -7)], GOLD)
    # The box, in front of him.
    g = 0 if metal else charge
    a, b, c, d = -21 - g, 6, -14 - g, 19
    s.poly([(a, c), (b, c), (b, d), (a, d)], box)
    s.poly([(b - 3, c), (b, c), (b, d), (b - 3, d)], dark)
    s.line([(a + 1, c + 1), (b - 1, c + 1)], light, 2)
    s.line([(a + 1, d - 1), (b - 1, d - 1)], light2, 2)
    middle = -9
    s.disc(middle, 4, 10 + g, K)
    s.disc(middle, 4, 8 + g, (92, 70, 140) if not metal else D2)
    s.disc(middle, 4, 5, K)
    s.disc(middle - 1, 3, 2, W if charge == 3 else light2)
    if charge and not metal:
        s.d.ellipse(
            [C + middle - 8 - g, C + 4 - 8 - g, C + middle + 8 + g, C + 4 + 8 + g], outline=(CY, PINK, W)[charge - 1]
        )
    for x in (-18, -14, -4, 0):
        s.dot(x, c + 4, light2)
    for x in (-15, 1):  # On wheels, of course. He isn't stupid.
        s.disc(x, 22, 3, K)
        s.dot(x, 22, L)
    # His hands on top of it.
    s.line([(14, -10), (10, -15), (3, c)], shirt2, 5)
    s.disc(1, c - 1, 2, skin)
    if metal:
        s.line([(17, -10), (23, -16), (22, -24)], K, 4)
        s.disc(22, -26, 2, skin)
        s.line([(20, -28), (20, -33)], skin)
        s.line([(24, -28), (24, -33)], skin)
    return s.outline(G if metal else (W if charge == 3 else (150, 110, 220)))


def hype(frame, metal=False):
    """All cap and megaphone. He has never made any music, but he is very excited about it."""
    s = Spr()
    suit, suit2, skin = (K, D2, W) if metal else (MINT, (255, 255, 255), PEACH)
    up = (0, 2, 0, 1)[frame]
    kick = (3, 0, -3, 0)[frame]
    s.line([(-3, 6 - up), (-6 - kick, 13 - up), (-6 - kick, 18)], suit, 5)
    s.line([(3, 6 - up), (6 + kick, 12 - up), (7 + kick, 18)], suit, 5)
    for x in (-7 - kick, 6 + kick):
        s.line([(x - 3, 19), (x + 3, 19)], PINK if not metal else D2, 3)
    s.poly([(-8, -7 - up), (8, -7 - up), (7, 8 - up), (-7, 8 - up)], suit)
    s.line([(-5, -7 - up), (-5, 7 - up)], suit2)
    s.line([(5, -7 - up), (5, 7 - up)], suit2)
    s.disc(0, -1 - up, 2, GOLD)  # A medal for taking part.
    # Head, with the cap the wrong way round.
    s.disc(0, -14 - up, 6, skin)
    s.poly([(-7, -15 - up), (-5, -21 - up), (5, -21 - up), (7, -15 - up)], VI if not metal else K)
    s.line([(6, -16 - up), (12, -15 - up)], VI2 if not metal else D2, 2)
    if metal:
        paint(s, -1, -14 - up)
    else:
        s.line([(-6, -14 - up), (1, -14 - up)], K, 3)  # Sunglasses, at night.
        s.dot(-5, -15 - up, CY)
        s.poly([(-5, -11 - up), (0, -11 - up), (-2, -8 - up)], K)
    if metal:
        for side in (-1, 1):
            s.line([(side * 7, -5 - up), (side * 13, -12 - up)], skin, 3)
            s.line([(side * 12, -13 - up), (side * 12, -18 - up)], skin)
            s.line([(side * 15, -13 - up), (side * 15, -18 - up)], skin)
        return s.outline(G)
    s.line([(-7, -5 - up), (-11, -8 - up)], skin, 3)
    s.poly([(-10, -12 - up), (-20, -17 - up), (-20, -4 - up), (-10, -8 - up)], PINK)
    s.line([(-20, -17 - up), (-20, -4 - up)], W, 2)
    s.line([(7, -5 - up), (13, -10 - up - up * 2), (12, -17 - up * 2)], skin, 3)
    for i in range(3):  # He has a lot to say.
        if (frame + i) % 2 == 0:
            s.line([(-24 - i, -11 + (i - 1) * 6 - up), (-27 - i, -11 + (i - 1) * 8 - up)], W)
    return s.outline((16, 90, 90))


def dj(mood, beat, metal=False):
    """The DJ, in a booth where nothing is plugged in. `mood` goes from 0 (a star) to 3 (found out)."""
    s = Spr()
    nod = (2, 1, 0, 0)[beat]
    body, trim = (K, L) if metal else ((236, 236, 250), PINK)
    # Behind the desk.
    s.poly([(-9, -8), (9, -8), (11, 8), (-11, 8)], body)
    s.line([(0, -8), (0, 6)], trim, 2)
    # A head like a mirror ball.
    y = -20 + nod
    s.disc(0, y, 11, (120, 130, 170) if not metal else (200, 200, 206))
    for row in range(-9, 10, 4):
        half = int((110 - row * row) ** 0.5) if row * row < 110 else 0
        for col in range(-half, half, 4):
            glint = (col // 4 + row // 4 * 2 + beat + mood) % 5
            shade = [(210, 220, 255), (150, 165, 215), PINK, CY, (94, 104, 150)][glint]
            if metal:
                shade = [W, L, W, (210, 210, 214), W][glint]
            s.d.rectangle([C + col, C + y + row, C + col + 2, C + y + row + 2], fill=shade)
    # Headphones, and what little there is of a face.
    s.d.arc([C - 13, C + y - 14, C + 13, C + y + 12], 200, 340, fill=K, width=3)
    for side in (-1, 1):
        s.poly(
            [(side * 10, y - 4), (side * 14, y - 4), (side * 14, y + 5), (side * 10, y + 5)], trim if not metal else D2
        )
    if metal:
        paint(s, 0, y - 1)
        s.line([(-4, y + 7), (4, y + 7)], K, 2)
    else:
        s.poly([(-9, y - 3), (9, y - 3), (8, y + 2), (-8, y + 2)], K)
        eyes = [(-5, 3), (-4, 4), (-6, 6), (-2, 2)][mood]
        for x in eyes:
            s.line([(x - 1, y - 1 - (mood == 0)), (x + 1, y - 1)], CY, 2 if mood == 2 else 1)
        if mood >= 1:  # Sweating.
            s.line([(12, y - 10 + beat * 2), (13, y - 8 + beat * 2)], CY, 2)
        if mood >= 2:
            s.line([(-13, y - 7 + beat * 2), (-14, y - 5 + beat * 2)], CY, 2)
    # The arms: his whole job.
    skin = PEACH if not metal else W
    wave = (0, 2, 4, 2)[beat]
    if metal:
        for side in (-1, 1):
            s.line([(side * 9, -6), (side * 17, -14 - nod), (side * 18, -24 - nod)], body, 4)
            s.disc(side * 18, -26 - nod, 2, skin)
            s.line([(side * 18 - 2, -28 - nod), (side * 18 - 2, -33 - nod)], skin)
            s.line([(side * 18 + 2, -28 - nod), (side * 18 + 2, -33 - nod)], skin)
    elif mood == 0:  # Both hands in the air, and still the music plays. How?
        for side in (-1, 1):
            s.line([(side * 9, -6), (side * 17, -12), (side * (18 - wave), -26 - wave)], body, 4)
            s.disc(side * (18 - wave), -28 - wave, 3, skin)
    elif mood == 1:  # One hand just in case.
        s.line([(9, -6), (17, -12), (18 - wave, -26 - wave)], body, 4)
        s.disc(18 - wave, -28 - wave, 3, skin)
        s.line([(-9, -5), (-15, 1), (-12, 6)], body, 4)
        s.disc(-11, 7, 2, skin)
    else:  # Every button on the table.
        k = (0, 4, -2, 6)[beat]
        s.line([(-9, -5), (-16, 0), (-14 + k, 6)], body, 4)
        s.line([(9, -5), (16, 0), (14 - k, 6)], body, 4)
        s.disc(-13 + k, 7, 2, skin)
        s.disc(13 - k, 7, 2, skin)
    # The booth, with a screen on the front.
    s.poly([(-29, 8), (29, 8), (25, 30), (-25, 30)], CABINET2 if not metal else K)
    s.line([(-30, 8), (30, 8)], W if not metal else L, 2)
    s.poly([(-22, 12), (22, 12), (19, 27), (-19, 27)], K)
    if metal or mood == 3:  # A sad face, or a happy one.
        for side in (-1, 1):
            s.line([(side * 6 - 1, 15), (side * 6 + 1, 17)], RED if metal else CY, 2)
        s.line(
            [(-6, 24), (-3, 22), (3, 22), (6, 24)] if not metal else [(-6, 21), (-3, 24), (3, 24), (6, 21)],
            RED if metal else CY,
            2,
        )
    elif mood == 2:  # "No signal."
        for x in range(-17, 18, 5):
            s.line([(x, 14), (x, 25)], [W, GOLD, CY, MINT, PINK, (220, 60, 160), VI2][(x + 17) // 5 % 7], 4)
    else:
        for i, x in enumerate(range(-17, 18, 4)):
            tall = 2 + (i * 5 + beat * 3 + mood) % 11
            s.line([(x, 26), (x, 26 - tall)], [PINK, VI, CY][i % 3], 3)
    # The laptop does all the work.
    s.poly([(-8, 1), (6, 1), (8, 8), (-6, 8)], (190, 194, 210) if not metal else D2)
    s.disc(0, 5, 1, W if not metal else RED)
    if mood == 3 and not metal:  # And the plug was never in.
        s.line([(25, 26), (34, 30), (38, 24 - beat)], L)
        s.poly([(36, 20 - beat), (41, 20 - beat), (41, 24 - beat), (36, 24 - beat)], W)
    for side in (-1, 1):  # It floats, on its own bass.
        s.disc(side * 16, 33 + beat % 2, 4, CABINET if not metal else D2)
        s.line([(side * 16 - 3, 38 + beat % 2), (side * 16 + 3, 38 + beat % 2)], CY if not metal else G)
    return s.outline((110, 80, 170) if not metal else G)


def shockwave():
    """The drop on its way: three curves that point where they are going, to the left."""
    s = Spr()
    for i, colour in enumerate((W, CY, VI)):
        x = -8 + i * 6
        points = [(x + 9 - math.cos(v) * 9, math.sin(v) * (13 - i * 2)) for v in [k * 0.25 - 1.25 for k in range(11)]]
        s.line(points, colour, 3 - (i > 0))
    return s


def block(colour):
    """One piece of the spectrum."""
    s = Spr()
    main, dark = [(PINK, PINK2), (VI, VI2), (CY, CY2)][colour]
    s.poly([(-10, -10), (9, -10), (9, 9), (-10, 9)], W)
    s.poly([(-9, -9), (8, -9), (8, 8), (-9, 8)], dark)
    s.poly([(-7, -7), (6, -7), (6, 6), (-7, 6)], main)
    s.line([(-6, -6), (4, -6)], W)
    return s


def glow_stick(frame):
    s = Spr(frame / 8 * TAU)
    s.line([(-7, 0), (6, 0)], W, 5)
    s.line([(-6, 0), (5, 0)], PINK, 3)
    s.line([(-4, 0), (3, 0)], W)
    return s
