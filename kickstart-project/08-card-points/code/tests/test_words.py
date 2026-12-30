import datetime
import re

from card_points import calc, store, words

ALL = {bank: store.load(bank) for bank in store.BANKS}
DATA = ALL["kbank"]["cards"]


def letters(text):
    return re.sub(r"[\s'‘’\"\-–?\x9f]", "", text)


def test_no_word_of_the_benefits_is_lost():
    for card, info in [i for data in ALL.values() for i in data["cards"].items()]:
        text = words.fact(info, "productBenefitMain")
        again = "".join(head + "".join(t for _, t in items) for head, items in words.benefits(text))
        assert letters(again) == letters(text), card


def test_benefits_get_the_right_kind():
    kinds = {t: k for i in DATA.values() for _, items in words.benefits(words.fact(i, "productBenefitMain")) for k, t in items}
    assert next(k for t, k in kinds.items() if "Miracle Lounge" in t) == "lounge"
    assert next(k for t, k in kinds.items() if "จอดรถฟรี" in t) == "parking"
    assert next(k for t, k in kinds.items() if "ร้านอาหาร รับเงินคืน 1%" in t) == "cash"


def test_two_benefits_typed_as_one_are_split():
    items = [t for _, items in words.benefits(words.fact(DATA["mc-classic"], "productBenefitMain")) for _, t in items]
    assert any(t.endswith("Smart Bill Pay") for t in items) and any(t.startswith("บริการพิเศษต่างๆ") for t in items)


def test_fees_and_conditions():
    assert words.yearly(DATA["visa-passion"])[:2] == ("ไม่มีค่าธรรมเนียม", "4,000 บาท")
    assert "12 ครั้ง/ปี" in words.yearly(DATA["visa-gold"])[2]
    income, rules = words.split_rules(words.fact(DATA["visa-gold"], "minIncomePerMonthDisplay"))
    assert income == "15,000 บาท/เดือน" and len(rules) == 4 and rules[0].startswith("กรณีเป็นผู้มีรายได้ประจำ")
    assert words.english("15,000 บาท/เดือน") == "15,000 baht a month"
    assert words.english("2.5% ของเงินที่เบิกถอน") is None


def test_every_offer_names_real_cards_and_has_an_official_link():
    home = {"kbank": "kasikornbank.com", "ktc": "ktc.co.th", "uob": "uob.co.th", "aeon": "aeon.co.th", "bbl": "bangkokbank.com", "krungsri": "krungsricard.com",
            "icbc": "icbcthai.com", "cardx": "cardx.co.th", "ttb": "ttbbank.com", "gsb": "gsb.or.th", "amex": "americanexpress.com",
            "central": "centralthe1card.com", "lotuss": "lotussmoney.com", "firstchoice": "firstchoice.co.th"}
    for bank, data in ALL.items():
        offers = calc.load_promos(bank)
        assert bool(offers) == (bank in home)
        for p in offers:
            assert set(p.get("cards", [])) <= set(data["cards"]) and (p["kind"] == "card") == ("cards" in p)
            assert p["url"].startswith(f"https://www.{home[bank]}/") and p["start"] <= p["until"]
            assert {"en", "th", "more_en", "more_th", "seen", "read", "confirmed"} <= set(p)


def test_the_way_out_of_a_yearly_fee_is_read():
    found = {card: words.waiver(info) for data in ALL.values() for card, info in data["cards"].items()}
    assert found["visa-passion"] == (200000, 12) and found["ktc-001-ktc-vsinf"] == (600000, None) and found["krungsri-signature"] == (300000, None)
    assert found["krungsri-aia-visa-platinum"] == (None, 1) and found["bbl-17-bangkok-bank-m-legend"] == (2000000, None)
    assert found["gsb-5-gsb-prestige-credit-card-signature"] == (360000, None) and found["cardx-my-travel"] == (300000, None)
    assert {found[c] for c in ("uob-zenith-mc", "amex-1", "bbl-01-infinite-card", "onesiam-signature", "aeon-ropplatinum01", "ktc-010-ktc-vs-xsig")} == {(None, None)}


def test_the_lowest_salary_is_read_and_a_salary_alone_is_not_always_enough():
    found = {card: words.salary(info) for data in ALL.values() for card, info in data["cards"].items()}
    assert found["uob-one-mc"] == (15000, False) and found["uob-zenith-mc"][0] >= 50000
    assert found["onesiam-infinite"] == (15000, True)  # by invitation only
    assert found["visa-the-wisdom"][1] and found["uob-corporate-card-mc"][1] and found["uob-reserve"] == (None, True)
    assert all(low or limited for low, limited in found.values())


def test_the_last_day_is_read_in_every_way_the_banks_write_it():
    day = datetime.date
    for text, last in {"1 ม.ค. 69 – 31 ธ.ค 69": day(2026, 12, 31), "(1ม.ค.65-31ธ.ค.65)": day(2022, 12, 31), "ใช้ได้ถึง 31 ธ.ค.69": day(2026, 12, 31),
                       "1 มกราคม 2565 - 31 ธันวาคม 2565": day(2022, 12, 31), "1 ต.ค. 69 – 31 พ.ค. 70": day(2027, 5, 31),
                       "1 ม.ค. 68 – 30 มิ.ย. 69": day(2026, 6, 30), "15 - 20 บาท": None, "1 ม.ค. 69 - 31 มิ.ย. 69": None, "เริ่ม 7 ต.ค. 2568": None}.items():
        assert words.last_day(text) == last, text


def test_every_card_has_its_own_key_and_name():
    keys = [card for data in ALL.values() for card in data["cards"]]
    assert len(keys) == len(set(keys)) == 288 and all(re.fullmatch(r"[a-z0-9-]+", k) for k in keys)
    for data in ALL.values():
        names = list(store.titles(data).values())
        assert len(names) == len(set(names)) and all(names)


def test_a_new_thai_code_still_gets_a_key():
    a, b = store.key("central", "บัตรเครดิต เซ็นทรัล เดอะวัน ใหม่"), store.key("central", "บัตรเครดิต เซ็นทรัล เดอะวัน เก่า")
    assert a != b and re.fullmatch(r"central-[a-z0-9-]+", a)


def places(text):
    return words.spots({"facts": {"productBenefitMain": {"text": text}}}, datetime.date(2026, 12, 30))


def test_places_come_from_the_official_text():
    assert set(places("- รับเครดิตเงินคืน 2% ที่ร้านอาหาร และช้อปออนไลน์")) == {"dining", "online"}
    assert set(places("- รับเครดิตเงินคืน 1% ที่สถานีบริการน้ำมันบางจาก")) == {"fuel"}
    assert set(places("- รับเครดิตเงินคืน 1% ที่สถานีบริการน้ำมัน")) == {"fuel", "ptt"}
    assert set(places("- รับคะแนน 2 เท่า สำหรับสกุลเงินต่างประเทศ")) == {"abroad", "japan", "hongkong"}


def test_a_place_that_is_left_out_limited_or_over_does_not_count():
    assert not places("- รับเครดิตเงินคืน 1% (ยกเว้นร้านอาหาร)")
    assert not places("- รับคะแนนสะสม 2 เท่า (จำกัดยอดใช้จ่าย ณ สถานีบริการน้ำมัน 20,000 บาท)")
    assert not places("- รับเครดิตเงินคืน 5% ที่ร้านอาหาร 1 ม.ค. 66 - 31 ธ.ค. 66")
    assert places("- รับเครดิตเงินคืน 5% ที่ร้านอาหาร 1 ม.ค. 69 - 31 ธ.ค. 69")["dining"][0] == datetime.date(2026, 12, 31)


def wants(text, fee="ปีแรก: 500 บาท ปีถัดไป: 500 บาท"):
    facts = {"productBenefitMain": {"text": text}, "primaryHolderAnnualFee": {"text": fee}}
    return set(words.treats({"facts": facts}, datetime.date(2026, 12, 30)))


def test_perks_come_from_the_official_text():
    assert wants("- บริการห้องรับรอง Miracle Lounge 2 ครั้ง/ปี") == {"lounge"}
    assert wants("- รับเครดิตเงินคืน 200 บาท ที่ Starbucks") == {"coffee", "cash"}
    assert wants("- บริการรถลีมูซีนไปสนามบิน\n- ส่วนลด 50% ค่ากรีนฟี") == {"limo", "golf"}
    assert wants("- รับคะแนน", "ปีแรก: ไม่มีค่าธรรมเนียม ปีถัดไป: ไม่มีค่าธรรมเนียม") == {"nofee"}
    assert not wants("- รับคะแนน", "ปีแรก: ไม่มีค่าธรรมเนียม ปีถัดไป: 500 บาท")


def test_a_lounge_in_a_mall_and_an_ended_perk_do_not_count():
    assert not wants("- สิทธิ์ใช้บริการห้องพักรับรองอิออน")
    assert not wants("- บริการห้องรับรองสนามบิน 2 ครั้ง (1 ม.ค. 66 - 31 ธ.ค. 66)")


def test_lounge_visits_and_fees_are_read_from_the_text():
    def lounge(text):
        return words.visits({"facts": {"productBenefitMain": {"text": text}}}, datetime.date(2026, 12, 30))
    assert lounge("- บริการห้องรับรอง Miracle Lounge 2 ครั้ง/ปี") == (2, False)
    assert lounge("- บริการห้องรับรองสนามบินทั่วโลก ไม่จำกัดจำนวนครั้ง") == (words.UNLIMITED, False)
    assert lounge("- Miracle Lounge 2 ครั้ง/ปี เมื่อมียอดใช้จ่ายตามกำหนด") == (2, True)
    assert lounge("- Priority Pass Lounge") == (None, False)
    assert lounge("- รับส่วนลด 10% สำหรับห้องรับรองที่สนามบินสมุย") is None
    assert words.fee({"facts": {"primaryHolderAnnualFee": {"text": "ปีแรก: ไม่มีค่าธรรมเนียม ปีถัดไป: 1,050 บาท"}}}) == 1050
