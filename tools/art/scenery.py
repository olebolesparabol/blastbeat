"""The stage, the forest, the explosions and the logo."""

import math
import random

from PIL import Image, ImageDraw, ImageFont

from characters import D2, G, L, ORG, W, YEL

WIDTH = 480
# The same greys as the sky in Storm.ts.
SHADES = [
    (13, 14, 20),
    (21, 23, 32),
    (31, 34, 46),
    (45, 49, 64),
    (64, 69, 86),
    (92, 98, 116),
    (140, 146, 160),
    (208, 211, 216),
]


def stage(frame, left=64, right=50):
    """Torn out of the ground, roots and all. The origin is the spot that can be hit, on the bass drum."""
    size = 160
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    c = size // 2
    a, b, y = c - left, c + right, c + 13
    d.rectangle([a, y, b, y + 4], fill=L)
    d.line([(a, y), (b, y)], fill=W)
    d.rectangle([c - 19, y - 6, c + 19, y], fill=D2)
    d.line([(c - 19, y - 6), (c + 19, y - 6)], fill=L)
    x = a + 3
    while x + 12 <= b:
        d.line([(x, y + 5), (x + 6, y + 14), (x + 12, y + 5)], fill=G)
        x += 12
    d.line([(a + 6, y + 14), (b - 8, y + 14)], fill=G)
    for x, length in ((a + 10, 5), (a + 24, 8), (a + 41, 4), (c - 6, 9), (c + 9, 6), (b - 26, 8), (b - 12, 4)):
        sway = [
            (x + round(math.sin(frame / 8 * 2 * math.pi + k * 0.7 + x) * k * 0.45) - k // 3, y + 15 + k * 3)
            for k in range(length)
        ]
        d.line(sway, fill=D2)
    return image


def pine(d, x, base, height, colour, snow):
    d.line([(x, base), (x, base - height)], fill=colour)
    for k in range(0, height, 4):
        w = int((k + 3) * 0.27) + 1
        y = base - height + k
        d.polygon([(x - w, y + 5), (x, y), (x + w, y + 5)], fill=colour)
        if k % 8 == 0:
            d.line([(x - w, y + 5), (x - w // 3, y + 3)], fill=snow)


def forest(seed, count, low, high, height, colour, snow):
    """One strip as wide as the screen. The left edge continues where the right edge ends."""
    rnd = random.Random(seed)
    image = Image.new("RGBA", (WIDTH, height), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    d.rectangle([0, height - 12, WIDTH, height], fill=colour)
    for _ in range(count):
        x, tall = rnd.randrange(WIDTH), rnd.randint(low, high)
        for copy in (x - WIDTH, x, x + WIDTH):
            pine(d, copy, height - 6, tall, colour, snow)
    return image


def hills(height=110):
    image = Image.new("RGBA", (WIDTH, height), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    turn = 2 * math.pi / WIDTH
    tops = [
        height - 34 - 26 * math.sin(x * turn + 1) - 16 * abs(math.sin(x * turn * 1.5)) - 7 * math.sin(x * turn * 5)
        for x in range(WIDTH + 1)
    ]
    for x, y in enumerate(tops[:-1]):
        d.line([(x, y), (x, height)], fill=(25, 27, 38))
        d.point((x, y), fill=SHADES[4] if tops[x + 1] < y else SHADES[3])
    return image


def explosion(frame, frames=8, size=37):
    """Balls of fire that fly out, burn down and go dark."""
    image = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    share = frame / frames
    reach = size * (0.35 + 0.6 * share**0.6)
    colours = [W, YEL, YEL, ORG, (224, 74, 22), (150, 30, 20)]
    for k in range(34):
        angle, out = k * 2.399, reach * (0.25 + 0.75 * ((k * 7) % 11) / 11)
        r = round((1 - share) * 9 - (k * 3) % 4)
        if r <= 0:
            continue
        x, y = 48 + math.cos(angle) * out, 48 + math.sin(angle) * out
        d.ellipse([x - r, y - r, x + r, y + r], fill=colours[min(5, int(share * 4 + (k % 3)))])
    return image


def moon():
    image = Image.new("RGBA", (56, 56), (0, 0, 0, 0))
    ImageDraw.Draw(image).ellipse([1, 1, 54, 54], fill=SHADES[6])
    return image


def logo(seed=5):
    """Real black metal: symmetrical, thorny, and nearly impossible to read."""
    w, h = 260, 96
    mask = Image.new("1", (w, h))
    d = ImageDraw.Draw(mask)
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 34)
    box = d.textbbox((0, 0), "BLASTBEAT", font=font)
    x0 = (w - box[2] + box[0]) // 2
    d.text((x0, 28), "BLASTBEAT", font=font, fill=1)
    d.line([(x0 - 26, 46), (x0 + 4, 46)], fill=1)
    d.line([(w - x0 - 4, 46), (w - x0 + 26, 46)], fill=1)
    pixels = mask.load()
    rnd = random.Random(seed)
    edge = [(x, y) for x in range(x0 - 24, w // 2) for y in range(30, 64) if pixels[x, y]]

    def grow(x, y, angle, length, forks):
        for k in range(length):
            x += math.cos(angle)
            y += math.sin(angle)
            angle += rnd.uniform(-0.38, 0.38)
            for side in (x, w - 1 - x):
                for dx in range(2 if length - k > length * 0.6 else 1):
                    if 0 <= int(side) + dx < w and 0 <= int(y) < h:
                        d.point((int(side) + dx, int(y)), fill=1)
            if forks and rnd.random() < 0.11:
                grow(x, y, angle + rnd.choice((-1, 1)) * rnd.uniform(0.5, 1.1), length // 2, forks - 1)

    for _ in range(46):
        x, y = rnd.choice(edge)
        up = -1 if y < 46 else 1
        outside = abs(x - w / 2) / (w / 2)
        grow(x, y, up * math.pi / 2 + rnd.uniform(-0.5, 0.5), int(rnd.uniform(12, 24) + 12 * outside), 2)
    for k in range(3):
        grow(w / 2 - 1, 60, math.pi / 2 + (k - 1) * 0.1, 34, 1)
    # A dark rim, so it can be seen in front of the moon as well.
    image = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (1, -1), (-1, 1)):
        image.paste(SHADES[0] + (255,), (dx, dy), mask)
    image.paste(W + (255,), (0, 0), mask)
    return image


# The festival. Dark on purpose: the band's guests are colourful enough, and must be easy to see.
NIGHT = [(16, 11, 32), (27, 17, 50), (41, 23, 70)]
BULBS = [(255, 106, 213), (92, 225, 255), (183, 140, 255), (255, 214, 120)]


def bulbs(d, points, every=3):
    for i, point in enumerate(points):
        if i % every == 0:
            d.point(point, fill=BULBS[(i // every) % len(BULBS)])


def fairground(height=130):
    """Far away: a big wheel, tents, and a stage with its lights on."""
    image = Image.new("RGBA", (WIDTH, height), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    base, colour, line = height - 20, NIGHT[2], (70, 40, 108)
    d.rectangle([0, base, WIDTH, height], fill=colour)
    # The wheel.
    x, y, r = 92, base - 52, 44
    d.line([(x, y), (x - 20, base)], fill=line, width=2)
    d.line([(x, y), (x + 20, base)], fill=line, width=2)
    for k in range(12):
        a = k / 12 * 2 * math.pi
        edge = (x + math.cos(a) * r, y + math.sin(a) * r)
        d.line([(x, y), edge], fill=line)
        d.rectangle([edge[0] - 3, edge[1], edge[0] + 3, edge[1] + 5], fill=BULBS[k % 3])
    d.ellipse([x - r, y - r, x + r, y + r], outline=line, width=2)
    bulbs(d, [(x + math.cos(a / 60 * math.pi) * r, y + math.sin(a / 60 * math.pi) * r) for a in range(120)], 4)
    # Tents.
    for left, wide, tall in ((160, 46, 34), (212, 34, 26), (430, 42, 32)):
        d.polygon([(left, base), (left + wide / 2, base - tall), (left + wide, base)], fill=(58, 32, 92))
        for k in range(4):
            d.line([(left + wide / 2, base - tall), (left + wide * (k + 0.5) / 4, base)], fill=line)
        d.line([(left + wide / 2, base - tall), (left + wide / 2, base - tall - 7)], fill=line)
        d.rectangle([left + wide / 2, base - tall - 8, left + wide / 2 + 6, base - tall - 5], fill=BULBS[0])
        bulbs(d, [(left + k, base - tall * (1 - abs(k - wide / 2) / (wide / 2))) for k in range(wide)], 4)
    # The main stage, with towers of speakers.
    left, right, top = 270, 410, base - 74
    d.rectangle([left, top, right, base], fill=(30, 18, 54))
    d.rectangle([left + 14, top + 14, right - 14, base - 16], fill=(84, 44, 128))
    for k in range(left + 18, right - 16, 7):
        tall = 8 + (k * 13) % 28
        d.rectangle([k, base - 18 - tall, k + 4, base - 18], fill=BULBS[(k // 7) % 3])
    for side in (left - 14, right + 2):
        d.rectangle([side, top + 16, side + 12, base], fill=(38, 24, 64))
        for k in range(5):
            d.ellipse([side + 2, top + 20 + k * 11, side + 10, top + 28 + k * 11], fill=(20, 12, 36), outline=line)
    for k in range(left, right, 10):
        d.line([(k, top), (k + 5, top - 7), (k + 10, top)], fill=line)
        d.point((k + 5, top + 3), fill=BULBS[(k // 10) % 4])
    d.line([(left, top - 7), (right, top - 7)], fill=line)
    return image


def crowd(seed, count, size, height, colour, rim):
    """Backs of heads, hands in the air, and a phone here and there."""
    rnd = random.Random(seed)
    image = Image.new("RGBA", (WIDTH, height), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    d.rectangle([0, height - int(size * 1.6), WIDTH, height], fill=colour)
    people = sorted(
        (rnd.randrange(WIDTH), rnd.uniform(0, size * 1.2), rnd.random(), rnd.randrange(4)) for _ in range(count)
    )
    for x, lift, mood, bulb in people:
        for cx in (x - WIDTH, x, x + WIDTH):
            y = height - size * 2.1 - lift
            d.ellipse([cx - size * 0.55, y, cx + size * 0.55, y + size * 1.2], fill=colour)
            d.arc([cx - size * 0.55, y, cx + size * 0.55, y + size * 1.2], 190, 350, fill=rim)
            d.rectangle([cx - size, y + size * 1.1, cx + size, height], fill=colour)
            if mood < 0.55:
                for side in (-1, 1) if mood < 0.25 else (1,):
                    hand = (cx + side * size * 1.15, y - size * (0.8 + mood))
                    d.line([(cx + side * size * 0.8, y + size * 1.3), hand], fill=colour, width=max(2, int(size / 3)))
                    if mood > 0.35:
                        d.rectangle([hand[0] - 1, hand[1] - 4, hand[0] + 1, hand[1]], fill=BULBS[bulb])
    return image


def backdrop():
    """All the strips in one picture, one below the other. The shader knows where each one begins (see backdrop.frag.ts)."""
    strips = [
        hills(),
        forest(3, 46, 34, 70, 92, SHADES[1], SHADES[3]),
        forest(4, 19, 48, 96, 112, (9, 9, 13), SHADES[3]),
        fairground(),
        crowd(7, 46, 7, 52, NIGHT[1], (74, 44, 110)),
        crowd(8, 24, 12, 76, (12, 8, 24), (60, 34, 92)),
    ]
    sheet = Image.new("RGBA", (WIDTH, sum(strip.height for strip in strips)), (0, 0, 0, 0))
    y = 0
    for strip in strips:
        sheet.paste(strip, (0, y))
        print("strip at", y, "height", strip.height)
        y += strip.height
    return sheet
