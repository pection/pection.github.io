import datetime
import json
import re

from card_points import calc, home, site, words

DAY = datetime.date(2026, 12, 30)


def test_every_card_has_a_page_and_every_link_works(tmp_path):
    shop = site.build(DAY, tmp_path)
    page = (tmp_path / "wiki.html").read_text("utf-8")
    linked = re.findall(r'href="(cards/[^"]+)"', page)
    assert len(linked) == len(shop.cards) == len(set(linked)) == 288
    assert all((tmp_path / link).exists() for link in linked)


def test_every_page_has_both_languages(tmp_path):
    site.build(DAY, tmp_path)
    for file in tmp_path.rglob("*.html"):
        text = re.sub(r'<(\w+)[^>]*class="keep"[^>]*>', "", file.read_text("utf-8"))
        assert text.count('<span lang="en">') == text.count('<span lang="th">') + text.count('<span lang="th" class="tall">') > 20


def test_text_from_the_source_cannot_become_html():
    assert site.esc("<script>x</script>") == "&lt;script&gt;x&lt;/script&gt;"


def test_every_card_shows_its_picture_before_and_after_it_is_chosen(tmp_path):
    shop = site.build(DAY, tmp_path)
    home, gallery = ((tmp_path / f).read_text("utf-8") for f in ("index.html", "wiki.html"))
    shared = json.loads((tmp_path / "cards.js").read_text("utf-8").split("const WIKI = ")[1].rstrip(";\n"))
    after = {c["slug"]: c["face"] for c in shared["cards"]}
    assert len(shop.pictures) == len(shop.cards) == 288 and set(after) == set(shop.by_card)
    for card in shop.cards:
        shown = [home.split(f'data-open="{card}"')[1][:900], gallery.split(f'<a href="cards/{card}.html">')[1][:700], (tmp_path / "cards" / f"{card}.html").read_text("utf-8")]
        if card in after:
            shown.append(after[card])
        assert all((f"img/{card}.webp" if card in shop.pictures else "The source has no picture") in text for text in shown), card
        assert card not in shop.pictures or (site.DOCS / "img" / f"{card}.webp").exists()


def test_every_card_page_has_the_five_parts(tmp_path):
    site.build(DAY, tmp_path)
    for file in (tmp_path / "cards").glob("*.html"):
        text = file.read_text("utf-8")
        assert all(f'id="{part}"' in text and f'href="#{part}"' in text for part in ("offer", "benefit", "promo", "fee", "change")), file


def test_an_offer_is_gone_after_its_last_day(tmp_path):
    late = datetime.date(2030, 1, 1)
    site.build(late, tmp_path)
    page = (tmp_path / "cards" / "visa-passion.html").read_text("utf-8")
    assert '<li class="ticket' not in page and '<p class="nothing">' in page


def test_a_benefit_with_a_passed_date_is_marked():
    text = "- รับ 2 คะแนน ตั้งแต่ 1 ม.ค. 66 - 31 ธ.ค. 66\n- รับ 1 คะแนน\n- เลานจ์ฟรี 1 ม.ค. 69 – 31 ธ.ค. 69"
    marks = re.findall(r'data-past="([^"]+)"( hidden)?', site.perks({"facts": {"productBenefitMain": {"text": text}}}, DAY))
    assert marks == [("2023-12-31", ""), ("2026-12-31", " hidden")]


def test_the_offers_of_a_company_stay_on_its_own_cards(tmp_path):
    shop = site.build(DAY, tmp_path)
    assert all(p["bank"] == b for b, cards in shop.banks.items() for c in cards for part in shop.offers(c) for p in part)
    assert {p["bank"] for p in shop.promos} == set(shop.banks) - {"citi", "boc"}
    assert "until 31 Dec 2027" in (tmp_path / "cards/krungsri-jcb-platinum.html").read_text("utf-8")


def test_every_card_on_the_wall_exists_and_lies_flat(tmp_path):
    shop = site.build(DAY, tmp_path)
    for card in (c for lane in home.WALL for c in lane):
        assert shop.pictures[card]["width"] > shop.pictures[card]["height"], card


def test_every_filter_leaves_a_card_and_every_card_has_an_entry(tmp_path):
    shop = site.build(DAY, tmp_path)
    shared = json.loads((tmp_path / "cards.js").read_text("utf-8").split("const WIKI = ")[1].rstrip(";\n"))
    assert set(shared["spots"]) == set(shop.cards)
    page = (tmp_path / "index.html").read_text("utf-8")
    offered = re.findall(r'name="(?:place|perk)" value="(\w+)"', page)
    assert len(offered) == len(set(offered))  # both kinds of filter share one list of keys
    assert set(offered) == set(calc.PLACES) - {"other"} | set(words.PERKS) == {p for places in shared["spots"].values() for p in places}
    assert re.findall(r'name="bank" value="(\w+)"', page) == list(shop.banks)


def test_a_changed_script_gets_a_new_address(tmp_path):
    site.build(DAY, tmp_path)
    for file in ("index.html", "wiki.html", "compare.html", "cards/visa-passion.html"):
        page = (tmp_path / file).read_text("utf-8")
        assert re.search(r'cards\.css\?v=[0-9a-f]{8}"', page)
        assert not re.search(r'(?:cards|page|calc|compare)\.(?:js|css)"', page)


def test_every_card_can_be_compared(tmp_path):
    shop = site.build(DAY, tmp_path)
    page = {f: (tmp_path / f).read_text("utf-8") for f in ("index.html", "wiki.html", "compare.html")}
    assert sorted(re.findall(r'data-put="([^"]+)"', page["compare.html"])) == sorted(shop.order)
    for file in ("index.html", "wiki.html"):
        assert sorted(re.findall(r'data-vs="([^"]+)"', page[file])) == sorted(shop.order), file
    more = json.loads((tmp_path / "compare-cards.js").read_text("utf-8").split("const MORE = ")[1].rstrip(";\n"))
    assert set(more["cards"]) == set(shop.order)
    assert all(0 <= i < len(more["texts"]) for facts, offers in more["cards"].values() for i in facts + [n for _, a, b in offers for n in (a, b)])
    assert set(calc.PLACES) | set(words.PERKS) <= set(more["icons"])


def test_an_offer_for_other_cards_of_the_bank_is_not_compared(tmp_path):
    shop = site.build(DAY, tmp_path)
    more = json.loads((tmp_path / "compare-cards.js").read_text("utf-8").split("const MORE = ")[1].rstrip(";\n"))
    for card, (_, offers) in more["cards"].items():
        assert len(offers) == sum(p["kind"] == "card" and card in p["cards"] for p in shop.promos), card
    assert any(offers for _, offers in more["cards"].values())
