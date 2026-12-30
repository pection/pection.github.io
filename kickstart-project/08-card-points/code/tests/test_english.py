import datetime
import json
import re

from card_points import english, site, store, words

DAY = datetime.date(2026, 12, 30)
ALL = {bank: store.load(bank) for bank in store.BANKS}
THAI = "[ก-๙]"


def test_every_official_line_has_english_with_the_same_numbers():
    for bank, data in ALL.items():
        assert english.missing(data) == [], bank
        for line in {line for i in data["cards"].values() for f in i["facts"].values() for line in f["text"].split("\n")}:
            en = english.one(line)
            assert en == line or not re.search(THAI, en), line
            numbers = [re.findall(english.NUMBER, text) for text in (line, en)]
            years = {n for n in numbers[0] if n not in numbers[1]}  # only a Thai year may change, to 543 less
            assert all(english.year(n) in numbers[1] for n in years) and len(numbers[0]) == len(numbers[1]), line


def test_every_number_keeps_its_unit():
    """Counting numbers is not enough: "501 more points from time number 5,000" had them all, in the wrong places."""
    months = "ม.ค ก.พ มี.ค เม.ย พ.ค มิ.ย ก.ค ส.ค ก.ย ต.ค พ.ย ธ.ค".split()
    units = {"%": "%", "บาท": "baht", "หยวน": "yuan"} | dict(zip(months, "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()))
    for th, en in english.table().items():
        marks = re.findall(r"\{(\d+)b?\}([^{]*)", en) if "{" in en else [(n, part) for n, part in enumerate(en.split("#")[1:], 1)]
        after = {int(n): part for n, part in marks}
        assert sorted(after) == list(range(1, th.count("#") + 1)), th
        for n, part in enumerate(th.split("#")[1:], 1):
            unit = next((e for t, e in units.items() if part.lstrip(" *)").startswith(t)), "")
            assert unit in after[n][:12], (th, n)


def test_numbers_and_years_come_from_the_line_itself(monkeypatch):
    monkeypatch.setattr(english, "table", lambda: {"รับ # คะแนน ทุก # บาท ถึง # ธ.ค. #": "Every {2} baht gives {1} points until {3} Dec {4b}", "ค่าห้อง #%": "Room #%"})
    assert english.translate("- รับ 3 คะแนน ทุก 1,000 บาท ถึง 31 ธ.ค. 69") == "- Every 1,000 baht gives 3 points until 31 Dec 2026"
    assert english.translate("รับ 3 คะแนน ทุก 25 บาท ถึง 31 ธ.ค. 2569\n• ค่าห้อง 20%") == "Every 25 baht gives 3 points until 31 Dec 2026\n• Room 20%"
    assert english.translate("Free Wi-Fi") == "Free Wi-Fi" and english.year("6") == "6"


def test_the_ending_follows_the_number():
    for text, right in {"1 UOB Rewards points": "1 UOB Rewards point", "at least 2 year": "at least 2 years", "1.5 times": "1.5 times", "11 time a month": "11 times a month",
                        "The 1 points": "The 1 points", "X5 points": "X5 points", "0.25 coins": "0.25 coins", "phone 1333 Any kind": "phone 1333 Any kind"}.items():
        assert english.count(text) == right


def test_a_new_line_stays_thai_on_the_page_and_is_reported():
    new = "- ประโยคใหม่ที่ยังไม่มีคำแปล"
    assert english.translate(new) is None and site.both(new).startswith('<span lang="th" class="keep">')
    assert english.missing({"cards": {"a": {"facts": {"x": {"text": f"{new}\nฟรี wifi 5 G\n{new}"}}}}})[0] == new


def test_half_a_sentence_gets_the_english_of_its_whole_line(monkeypatch):
    monkeypatch.setattr(english, "table", lambda: {"ก # ข #": "A {1}, B {2}", "ค": "C"})
    assert english.around("- ก 1 ข 2\n- ค", "ก 1") == "A 1, B 2"
    assert english.around("- ก 1 ข 2", "ง") is None


def test_no_thai_is_left_on_an_english_page(tmp_path):
    shop = site.build(DAY, tmp_path)
    for file in tmp_path.rglob("*.html"):
        text = file.read_text("utf-8")
        assert 'class="keep' not in text, file
    for card in shop.cards:
        assert not re.search(THAI, "".join(re.findall(r'<span lang="en">(.*?)</span>', shop.title(card)))) and english.translate(shop.name(card))
    shared = json.loads((tmp_path / "cards.js").read_text("utf-8").split("const WIKI = ")[1].rstrip(";\n"))
    assert not any(re.search(THAI, en) for places in shared["spots"].values() for _, _, en in places.values())
    assert not any(re.search(THAI, en) for _, en in shared["quotes"])
