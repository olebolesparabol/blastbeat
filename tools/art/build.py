"""
Draws every picture in the game and packs them into public/assets. Only needed after changing the art:

    pip install pillow
    python tools/art/build.py
"""

import json
import math
from pathlib import Path

from PIL import Image

import characters as c
import scenery as s

OUT = Path(__file__).resolve().parents[2] / "public" / "assets"
MEMBERS = ("drums", "rhythm", "bass", "lead", "vocals", "keys")


def frames():
    """Every picture by name. Animations are numbered, and a member's 8 frames are 8 sixteenth notes."""
    for who in MEMBERS:
        for i in range(8):
            yield f"{who}-play-{i}", c.member(who, i).im
            yield f"{who}-brood-{i}", c.member(who, i, "brood").im
        for i in range(16):
            yield f"{who}-swirl-{i}", c.member(who, i, "swirl", a=i / 16 * math.tau).im
        yield f"{who}-face", c.face(who).im
        yield f"{who}-gone", c.face(who, alive=False).im
    for look in range(3):
        for move in range(4):
            yield f"fan-{look}-{move}", c.fan(look, move).im
            yield f"fan-{look}-{move}-aim", c.fan(look, move, aim=True).im
            yield f"metal-{look}-{move}", c.fan(look, move, metal=True).im
            yield f"kitten-{look}-{move}", c.kitten(look, move).im
            yield f"kitten-{look}-{move}-aim", c.kitten(look, move, aim=True).im
            yield f"kitten-metal-{look}-{move}", c.kitten(look, move, metal=True).im
    for i in range(4):
        for charge in range(5):
            yield f"bear-{charge}-{i}", c.bear(charge, i).im
        yield f"bear-metal-{i}", c.bear(0, i, metal=True).im
        yield f"crooner-0-{i}", c.crooner(i).im
        yield f"crooner-1-{i}", c.crooner(i, singing=True).im
        yield f"crooner-metal-{i}", c.crooner(i, metal=True).im
        for mood in range(4):
            yield f"bandleader-{mood}-{i}", c.bandleader(mood, i).im
            yield f"bandleader-{mood}-{i}-mirror", c.bandleader(mood, i, "mirror").im
            yield f"bandleader-{mood}-{i}-spray", c.bandleader(mood, i, "spray").im
        yield f"bandleader-metal-{i}", c.bandleader(0, i, metal=True).im
        yield f"bounce-{i}", c.big_note(i).im
        yield f"kiss-{i}", c.kiss(i).im
    yield "snap", c.snap().im
    yield "toot", c.toot().im
    yield "brass-down", c.brass().im
    yield "brass-up", c.brass(up=True).im
    for i in range(8):
        yield f"jazz-{i}", c.jazz(i).im
        yield f"jazz-{i}-aim", c.jazz(i, aim=True).im
        yield f"bomb-{i}", c.bomb(i).im
        yield f"boom-{i}", s.explosion(i)
        yield f"stage-{i}", s.stage(i)
    for mood in range(4):
        for horns in range(4):
            for i, nod in enumerate((1, 0.6, 0.25, 0)):
                yield f"reviewer-{mood}-{horns}-{i}", c.reviewer(mood, horns, nod).im
    for i in range(4):
        yield f"page-{i}", c.page(i).im
        for charge in range(4):
            yield f"sub-{charge}-{i}", c.subwoofer(charge, i).im
        for mood in range(4):
            yield f"dj-{mood}-{i}", c.dj(mood, i).im
        yield f"dj-metal-{i}", c.dj(0, i, metal=True).im
        yield f"hype-{i}", c.hype(i).im
        yield f"hype-metal-{i}", c.hype(i, metal=True).im
        yield f"sub-metal-{i}", c.subwoofer(0, i, metal=True).im
    for i in range(8):
        yield f"glowStick-{i}", c.glow_stick(i).im
    for i in range(3):
        yield f"block-{i}", c.block(i).im
    yield "wave", c.shockwave().im
    yield "plink", c.shot("pop").im
    yield "blueNote", c.shot("jazz").im
    yield "quote", c.quote().im
    yield "homing", c.note().im
    yield "bullet", c.laser().im
    yield "chop", c.chop().im
    yield "star", c.star(20).im
    yield "hollowStar", c.star(20, filled=False).im
    yield "star-small", c.star(8).im
    yield "star-small-empty", c.star(8, filled=False).im
    yield "moon", s.moon()
    yield "logo", s.logo()


def pack(pictures, width=1024):
    """Cuts off the empty edges and puts the pictures on shelves, tallest first. The file remembers what was cut."""
    items = []
    for name, picture in pictures:
        box = picture.getbbox()
        items.append((name, picture.size, box, picture.crop(box)))
    items.sort(key=lambda item: -item[3].height)
    x = y = shelf = 0
    places = {}
    for name, size, box, picture in items:
        if x + picture.width + 2 > width:
            x, y, shelf = 0, y + shelf + 2, 0
        places[name] = (x, y, size, box, picture)
        x += picture.width + 2
        shelf = max(shelf, picture.height)
    sheet = Image.new("RGBA", (width, y + shelf), (0, 0, 0, 0))
    data = {}
    for name, (x, y, size, box, picture) in sorted(places.items()):
        sheet.paste(picture, (x, y))
        data[name] = {
            "frame": {"x": x, "y": y, "w": picture.width, "h": picture.height},
            "rotated": False,
            "trimmed": True,
            "spriteSourceSize": {"x": box[0], "y": box[1], "w": picture.width, "h": picture.height},
            "sourceSize": {"w": size[0], "h": size[1]},
        }
    return sheet, data


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    sheet, data = pack(frames())
    sheet.save(OUT / "art.png", optimize=True)
    meta = {"image": "art.png", "size": {"w": sheet.width, "h": sheet.height}, "scale": "1"}
    (OUT / "art.json").write_text(json.dumps({"frames": data, "meta": meta}, separators=(",", ":")) + "\n")
    s.backdrop().save(OUT / "backdrop.png", optimize=True)
    print(len(data), "pictures,", sheet.size)
