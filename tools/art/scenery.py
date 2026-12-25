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
