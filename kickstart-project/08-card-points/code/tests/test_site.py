import datetime
import json
import re

from card_points import calc, pictures, site, store

DAY = datetime.date(2026, 12, 30)


def test_every_card_has_a_page_and_every_link_works(tmp_path):
    data, rules = store.load("kbank"), calc.load_rules("kbank")
    site.build("kbank", data, [], rules, DAY, tmp_path)
    page = (tmp_path / "wiki.html").read_text("utf-8")
    linked = re.findall(r'href="(cards/[^"]+)"', page)
    assert len(linked) == len(data["cards"])
    assert all((tmp_path / link).exists() for link in linked)


def test_every_page_has_both_languages(tmp_path):
    site.build("kbank", store.load("kbank"), [], calc.load_rules("kbank"), DAY, tmp_path)
    for file in tmp_path.rglob("*.html"):
        text = re.sub(r'<(\w+)[^>]*class="keep"[^>]*>', "", file.read_text("utf-8"))
        assert text.count('<span lang="en">') == text.count('<span lang="th">') > 20


def test_text_from_the_source_cannot_become_html():
    assert site.esc("<script>x</script>") == "&lt;script&gt;x&lt;/script&gt;"


def test_every_card_shows_its_picture_before_and_after_it_is_chosen(tmp_path):
    data = store.load("kbank")
    site.build("kbank", data, [], calc.load_rules("kbank"), DAY, tmp_path)
    home, gallery = ((tmp_path / f).read_text("utf-8") for f in ("index.html", "wiki.html"))
    shared = json.loads((tmp_path / "cards.js").read_text("utf-8").split("const WIKI = ")[1].rstrip(";\n"))
    after = {c["slug"]: c["face"] for c in shared["cards"]}
    have = pictures.load("kbank")
    assert len(have) == 39 and set(after) == set(data["cards"])
    for card in data["cards"]:
        shown = [home.split(f'data-star="{card}"')[1][:900], gallery.split(f'<a href="cards/{card}.html">')[1][:700], after[card],
                 (tmp_path / "cards" / f"{card}.html").read_text("utf-8")]
        assert all((f"img/{card}.webp" if card in have else "The source has no picture") in text for text in shown), card
        assert card not in have or (site.DOCS / "img" / f"{card}.webp").exists()


def test_every_card_page_has_the_five_parts(tmp_path):
    site.build("kbank", store.load("kbank"), [], calc.load_rules("kbank"), DAY, tmp_path)
    for file in (tmp_path / "cards").glob("*.html"):
        text = file.read_text("utf-8")
        assert all(f'id="{part}"' in text and f'href="#{part}"' in text for part in ("offer", "benefit", "promo", "fee", "change")), file


def test_an_offer_is_gone_after_its_last_day(tmp_path):
    late = datetime.date(2030, 1, 1)
    site.build("kbank", store.load("kbank"), [], calc.load_rules("kbank"), late, tmp_path)
    page = (tmp_path / "cards" / "visa-passion.html").read_text("utf-8")
    assert '<li class="ticket' not in page and '<p class="nothing">' in page
