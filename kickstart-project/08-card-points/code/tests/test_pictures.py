import io

from PIL import Image, ImageDraw

from card_points import pictures, source


def png(border):
    picture = Image.new("RGB", (400, 260), "white")
    ImageDraw.Draw(picture).rectangle((border, border, 399 - border, 259 - border), fill="#c02030")
    out = io.BytesIO()
    picture.save(out, "PNG")
    return out.getvalue()


def test_a_white_border_is_cut_off_and_the_colour_is_found():
    picture, colour = pictures.clean(png(10))
    assert picture.size == (400 - 22, 260 - 22)
    assert picture.convert("RGB").getpixel((0, 0)) == (192, 32, 48) and colour == "#c02030"


def test_a_white_card_is_not_eaten():
    out = io.BytesIO()
    Image.new("RGB", (400, 250), "white").save(out, "PNG")
    picture, _ = pictures.clean(out.getvalue())
    assert picture.width > 340 and picture.height > 215


def test_picture_addresses_are_read_and_made_safe():
    page = ('<img class="prod-img" src="https://x.th/a\\4_5\\Visa Gold (50).png"><b data-id="7"></b>'
            '<img class="prod-img" src="https://x.th/b.png"><b data-id="8"></b>')
    assert source.parse_pictures(page) == {"7": "https://x.th/a/4_5/Visa%20Gold%20(50).png", "8": "https://x.th/b.png"}


def test_a_picture_that_did_not_change_is_not_asked_for_again(tmp_path):
    asked = []

    class Visit:
        def picture(self, address):
            asked.append(address)
            return None if "none" in address else png(4)

    data = {"cards": {"a": {"picture": "https://x/a.png"}, "b": {"picture": "https://x/none.png"}}}
    known, none = pictures.update(Visit(), "t", data, tmp_path / "docs", tmp_path)
    assert list(known) == ["a"] and none == ["b"] and (tmp_path / "docs/img/a.webp").exists()
    pictures.update(Visit(), "t", data, tmp_path / "docs", tmp_path)
    assert asked.count("https://x/a.png") == 1
