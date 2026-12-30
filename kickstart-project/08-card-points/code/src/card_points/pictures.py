"""The picture of each card, as the bank gave it to the Bank of Thailand: trimmed, and with its main colour."""

import colorsys
import io
import json
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

from . import store


def clean(blob):
    """Cut the empty border off. Returns the picture and its colour as #rrggbb."""
    picture = Image.open(io.BytesIO(blob)).convert("RGBA")
    picture.thumbnail((900, 900))  # some are 4,000 pixels wide, and looking at every pixel of those is slow
    wide, high = picture.size
    empty = [a <= 60 or min(r, g, b) >= 238 for r, g, b, a in picture.getdata()]

    def border(lines):
        """How many lines from the edge are empty. At most 6 %, so that a white card is not eaten."""
        count = 0
        for line in lines[:round(len(lines) * 0.06)]:
            if sum(empty[i] for i in line) < 0.72 * len(line):
                break
            count += 1
        return count + 1  # one line more, because the border fades into the card
    rows = [range(y * wide, (y + 1) * wide) for y in range(high)]
    columns = [range(x, wide * high, wide) for x in range(wide)]
    picture = picture.crop((border(columns), border(rows), wide - border(columns[::-1]), high - border(rows[::-1])))
    picture.thumbnail((760, 760))
    return picture, colour(picture)


def colour(picture):
    """The colour that fills most of the card. Strong colours count more than grey."""
    small = picture.convert("RGB").resize((48, 30))
    best = {}
    for r, g, b in small.getdata():
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        key = (round(h * 12) % 12 if s > 0.18 else -1, round(v * 3))
        weight, total = best.get(key, (0, (0, 0, 0)))
        share = 0.35 + s
        best[key] = (weight + share, tuple(t + c * share for t, c in zip(total, (r, g, b))))
    weight, total = max(best.values())
    return "#" + "".join(f"{round(t / weight):02x}" for t in total)


def update(visit, bank, data, docs, root=store.ROOT):
    """Get the pictures that are new. A picture is kept while its address stays the same."""
    file = root / "data" / f"{bank}-pictures.json"
    known = json.loads(file.read_text("utf-8")) if file.exists() else {}
    wanted = {c: i["picture"] for c, i in data["cards"].items() if i.get("picture") and not i.get("gone")
              and not (known.get(c, {}).get("from") == i["picture"] and (docs / "img" / f"{c}.webp").exists())}
    (docs / "img").mkdir(parents=True, exist_ok=True)

    def get(item):
        card, address = item
        blob = visit.picture(address)
        if blob is None:
            return card, None
        picture, main = clean(blob)
        picture.save(docs / "img" / f"{card}.webp", quality=88, method=6)
        return card, {"from": address, "width": picture.width, "height": picture.height, "colour": main}

    with ThreadPoolExecutor(3) as three:  # three at a time is quick and still light for the site
        got = dict(three.map(get, wanted.items()))
    known |= {card: found for card, found in got.items() if found}
    store.write(file, json.dumps(known, ensure_ascii=False, indent=1, sort_keys=True) + "\n")
    return known, sorted(card for card, found in got.items() if not found)


def load(bank, root=store.ROOT):
    file = root / "data" / f"{bank}-pictures.json"
    return json.loads(file.read_text("utf-8")) if file.exists() else {}
