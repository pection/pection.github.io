import datetime
import json
import shutil
import subprocess

import pytest

from card_points import calc, site, store

DAY = datetime.date(2026, 12, 30)
DATA, RULES = store.load("kbank"), calc.load_rules("kbank")
CARDS = calc.rules_for(DATA, RULES, DAY)
EVERY = {b: (store.load(b), calc.load_rules(b)) for b in store.BANKS}
ALL = {card: mine for data, rules in EVERY.values() for card, mine in calc.rules_for(data, rules, DAY).items()}
SWAPS = {card: s for data, rules in EVERY.values() for card, s in calc.swaps_for(data, rules).items()}


def sure(card, amount, place, point=0.10):
    return calc.back(CARDS[card], amount, place, point)


# Worked out on paper from the quotes in rules/kbank.toml
@pytest.mark.parametrize("card, amount, place, expected", [
    ("visa-classic", 1000, "other", (4, 4)),  # 40 points
    ("visa-classic", 1024, "other", (4, 4)),  # the last 24 baht earn nothing
    ("visa-passion", 1000, "abroad", (12, 12)),  # 120 points
    ("visa-passion", 1000, "dining", (8, 8)),  # 80 points
    ("visa-platinum", 1000, "other", (4, 12)),  # X3 is only "up to"
    ("mc-titanium", 1000, "dining", (10, 10)),  # 1%
    ("mc-titanium", 1000, "other", (2.5, 2.5)),  # 0.25%, and no points
    ("kbank-shopee", 5000, "shopee", (100, 100)),  # 200 + 800 points
    ("kbank-shopee", 8000, "shopee", (112, 112)),  # 320 + 800, the 9 points start at 10,000 baht
    ("kbank-shopee", 12000, "shopee", (308, 308)),  # 480 + 800 + 1,800 at most
    ("kbank-shopee", 1000, "online", (8, 8)),  # 40 + 40
    ("mtl-pinkgold", 799, "ptt", (3.1, 3.1)),  # under 800 baht: points only
    ("mtl-pinkgold", 1000, "ptt", (14, 14)),  # 40 points and 10 baht
    ("mtl-pinkgold", 20000, "ptt", (240, 240)),  # 800 points and 160 baht at most
    ("jcb-gold", 100000, "japan", (400, 400)),  # X2 stops at 2,000 points, so the plain 4,000 points win
    ("kbank-line-points", 1000, "lineman", (0, 50)),
])
def test_worked_examples(card, amount, place, expected):
    assert sure(card, amount, place) == expected


def test_a_rule_ends_after_its_last_day():
    assert calc.back(CARDS["visa-platinum"], 1000, "other", 0.1)[1] == 12
    later = calc.rules_for(DATA, RULES, datetime.date(2027, 1, 1))
    assert calc.back(later["visa-platinum"], 1000, "other", 0.1)[1] == 4
    assert sure("up-gold", 1000, "hongkong") == (4, 4)  # the double points ended in 2025


def test_a_rule_is_off_when_the_bank_changes_the_sentence():
    changed = json.loads(json.dumps(DATA))
    text = changed["cards"]["visa-passion"]["facts"]["productBenefitMain"]
    text["text"] = text["text"].replace("X3", "X2")
    assert calc.back(calc.rules_for(changed, RULES, DAY)["visa-passion"], 1000, "abroad", 0.1) == (4, 4)
    assert ("text changed", "visa-passion") in [p[:2] for p in calc.problems(changed, RULES, DAY)]


def test_every_quote_is_in_the_official_text():
    for data, rules in EVERY.values():
        assert [p for p in calc.problems(data, rules, DAY) if p[0] in ("text changed", "card gone")] == []


def test_rules_use_only_known_words():
    kinds = {k for ks, _, _ in calc.PLACES.values() for k in ks}
    assert kinds == set(site.KINDS)
    for r in (r for _, rules in EVERY.values() for r in rules["rule"]):
        assert set(r["where"]) <= kinds and ("points" in r) != ("percent" in r)
        assert set(r) <= {"cards", "where", "points", "percent", "per", "each", "below", "unit", "stack", "up_to", "star", "min", "above", "cap", "until", "quote"}
        assert r.get("unit") in (None, "mile", "other")
    assert set(RULES["names"]) <= set(DATA["cards"])


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the browser code")
def test_the_browser_gets_the_same_answers():
    asked = [(card, amount, place, point) for card in ALL for place in calc.PLACES
             for amount in (24, 799, 800, 1234.56, 10000, 87654) for point in (0.1, 0.2)]
    plain = {c: [{k: v for k, v in r.items() if k not in ("until", "cards", "quote")} for r in rs] for c, rs in ALL.items()}
    script = f"""const {{back}} = require({json.dumps(str(site.DOCS / 'calc.js'))});
const [cards, places, asked] = JSON.parse(require("fs").readFileSync(0, "utf8"));
console.log(JSON.stringify(asked.map(([c, a, p, v]) => back(cards[c], a, places[p], v))));"""
    given = json.dumps([plain, {k: v[0] for k, v in calc.PLACES.items()}, asked])
    out = subprocess.run(["node", "-e", script], input=given, capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == [list(calc.back(ALL[c], a, p, v)) for c, a, p, v in asked]
    assert len(asked) == len(ALL) * 14 * 12


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the browser code")
def test_a_card_must_fit_every_chosen_place_and_its_benefit_must_not_have_ended():
    script = f"""const {{suits}} = require({json.dumps(str(site.DOCS / 'calc.js'))});
const card = {{dining: ["", "a"], japan: ["2026-12-30", "b"]}}, day = "2026-12-30";
console.log(JSON.stringify([suits(card, [], day), suits(card, ["dining", "japan"], day), suits(card, ["dining", "shopee"], day), suits(card, ["japan"], "2026-12-31")]));"""
    out = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == [True, True, False, False]


# Worked out on paper from the quotes in the files of the other companies
@pytest.mark.parametrize("card, amount, place, expected", [
    ("ktc-021-ktc-vs-plat", 1000, "other", (4, 4)),  # 40 points
    ("ktc-049-ktc-vs-rop", 1000, "other", (4, 4)),  # 40 points are 20 miles, and a mile counts as two points
    ("uob-reserve", 1000, "other", (12.5, 12.5)),  # 1 point for 8 baht
    ("uob-one-mc", 1000, "coffee", (100, 100)),  # 10% at Café Amazon
    ("uob-one-mc", 9000, "coffee", (500, 500)),  # at most 500 baht a month
    ("uob-world-mc", 1000, "dining", (20, 20)),  # 5 points for 25 baht
    ("uob-krisflyer-world", 1700, "fuel", (32, 32)),  # 2% of two full 800
    ("aeon-world-mastercard", 1000, "supermarket", (50, 50)),  # 5%
    ("aeon-ropplatinum01", 1000, "abroad", (20, 20)),  # 50 miles and 1% on top
    ("krungsri-jcb-ultimate", 1000, "japan", (20, 20)),  # 5 points for 25 baht
    ("cardx-scb-prime", 1000, "coffee", (4, 200)),  # 40 points, and "200 baht a quarter" under conditions we cannot see
    ("cardx-family-plus", 1000, "supermarket", (2.5, 2.5)),  # 0.25% here, and up to 1% elsewhere
    ("cardx-family-plus", 1000, "dining", (2.5, 10)),
    ("ttb-so-fast", 1000, "other", (10, 10)),  # 1 point for 10 baht
    ("icbc-cup-classic", 1000, "other", (0, 0)),  # 1,000 points, and the source does not say what they are worth
])
def test_worked_examples_of_other_companies(card, amount, place, expected):
    assert calc.back(ALL[card], amount, place, 0.10) == expected


def test_a_month_shares_a_cap_and_leaves_out_what_ends_soon():
    dining = {"where": ["dining", "online-other"], "percent": 5, "cap": 100}
    assert calc.month([dining], {"dining": 1500, "online": 1500}) == (100, 100)  # not 75 + 75
    assert calc.month([dining | {"until": 1}], {"dining": 1500}) == (0, 0)
    assert calc.month([dining | {"min": 500}], {"dining": 1500}) == (0, 75)  # we do not know the size of one bill
    assert calc.month([dining, {"where": ["any"], "percent": 1}], {"dining": 1000, "other": 5000}) == (100, 100)


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the browser code")
def test_the_browser_counts_a_month_the_same_way():
    months = [{"dining": 3000, "supermarket": 3000, "fuel": 2000, "online": 2000, "other": 5000}, {"shopee": 14000, "abroad": 30000}, {"other": 123.45}, {}]
    plain = [[{k: (str(v) if k == "until" else v) for k, v in r.items() if k not in ("cards", "quote")} for r in rs] for rs in ALL.values()]
    script = f"""const {{month}} = require({json.dumps(str(site.DOCS / 'calc.js'))});
const [cards, months] = JSON.parse(require("fs").readFileSync(0, "utf8"));
console.log(JSON.stringify(cards.map((c) => months.map((m) => month(c, m, 0.1)))));"""
    given = json.dumps([plain, [[{"kinds": calc.PLACES[p][0], "baht": b} for p, b in m.items()] for m in months]])
    out = subprocess.run(["node", "-e", script], input=given, capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == [[list(calc.month(rs, m)) for m in months] for rs in ALL.values()]


def test_a_year_takes_off_the_fee_unless_the_spending_waives_it():
    one = [{"where": ["any"], "percent": 1}]
    assert calc.year(one, {"other": 1000}, fee=500) == (120, 120, -380, False)
    assert calc.year(one, {"other": 1000}, fee=500, waiver=(12000, None)) == (120, 120, 120, True)
    assert calc.year(one, {"other": 1000}, fee=500, waiver=(12001, None)) == (120, 120, -380, False)
    assert calc.year(one, {"other": 1000}, fee=500, waiver=(None, 12)) == (120, 120, 120, True)
    assert calc.year(one, {}, fee=500, waiver=(None, 12)) == (0, 0, -500, False)  # no payment, no waiver


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the browser code")
def test_the_browser_counts_a_year_the_same_way():
    asked = [(card, {"other": spend}, fee, waiver) for card in ALL for spend in (0, 123.45, 15000) for fee, waiver in ((0, (None, None)), (1605.5, (100000, None)), (99000, (None, None)), (500, (None, 1)))]
    plain = {c: [{k: (str(v) if k == "until" else v) for k, v in r.items() if k not in ("cards", "quote")} for r in rs] for c, rs in ALL.items()}
    script = f"""const {{year}} = require({json.dumps(str(site.DOCS / 'calc.js'))});
const [cards, asked] = JSON.parse(require("fs").readFileSync(0, "utf8"));
console.log(JSON.stringify(asked.map(([c, spent, fee, waiver]) => {{ const y = year(cards[c], spent, 0.1, fee, waiver); return [y.sure, y.most, y.net, y.free]; }})));"""
    given = json.dumps([plain, [[c, [{"kinds": calc.PLACES[p][0], "baht": b} for p, b in spent.items()], fee, waiver] for c, spent, fee, waiver in asked]])
    out = subprocess.run(["node", "-e", script], input=given, capture_output=True, text=True, check=True).stdout
    for (c, spent, fee, waiver), got in zip(asked, json.loads(out)):
        want = calc.year(ALL[c], spent, fee=fee, waiver=waiver)
        assert got[3] == want[3] and got[:3] == pytest.approx(want[:3], abs=0.011), (c, spent, fee)


# Worked out on paper from the official text: (points), (miles)
@pytest.mark.parametrize("card, amount, place, points, miles", [
    ("ktc-049-ktc-vs-rop", 1000, "other", (40, 40), (20, 20)),  # 2 KTC ROP points are 1 mile
    ("ktc-049-ktc-vs-rop", 1249, "other", (49, 49), (24, 24)),  # half a mile does not exist
    ("amex-6", 1000, "other", (80, 80), (40, 40)),
    ("aeon-ropplatinum01", 1000, "other", (0, 0), (50, 50)),  # earns miles directly
    ("uob-krisflyer-world", 1000, "other", (0, 0), (25, 25)),
    ("uob-krisflyer-world", 1000, "abroad", (0, 0), (40, 40)),
    ("uob-privi-miles", 1000, "other", (66, 66), (0, 0)),  # its points become miles, but the text gives no rate
    ("visa-platinum", 1000, "other", (40, 120), (0, 0)),  # X3 is only "up to"
    ("mc-titanium", 1000, "dining", (0, 0), (0, 0)),  # money back only
    ("icbc-cup-classic", 1000, "other", (1000, 1000), (0, 0)),  # many points, and nobody says what one is worth
])
def test_points_and_miles(card, amount, place, points, miles):
    assert calc.points(ALL[card], amount, place) == points
    assert calc.miles(ALL[card], amount, place, SWAPS.get(card, {}).get("points")) == miles


def test_a_mile_needs_words_in_the_official_text_or_a_named_card():
    assert SWAPS["ktc-029-ktc-vs-bkk"] == {"airline": "FlyerBonus", "points": 1.5}
    assert SWAPS["uob-rop"] == {"airline": "Royal Orchid Plus"}  # no rate, because UOB's own papers disagree
    assert "visa-classic" not in SWAPS
    earns = {c for c, rules in ALL.items() if any(r.get("unit") == "mile" for r in rules)}
    assert earns <= set(SWAPS)  # the page names the airline of every mile


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the browser code")
def test_the_browser_counts_points_and_miles_the_same_way():
    asked = [(card, amount, place) for card in ALL for place in calc.PLACES for amount in (24, 799, 1234.56, 87654)]
    plain = {c: [{k: v for k, v in r.items() if k not in ("until", "cards", "quote")} for r in rs] for c, rs in ALL.items()}
    script = f"""const {{points, miles}} = require({json.dumps(str(site.DOCS / 'calc.js'))});
const [cards, places, swaps, asked] = JSON.parse(require("fs").readFileSync(0, "utf8"));
console.log(JSON.stringify(asked.map(([c, a, p]) => [points(cards[c], a, places[p]), miles(cards[c], a, places[p], swaps[c]?.points)])));"""
    given = json.dumps([plain, {p: k for p, (k, _, _) in calc.PLACES.items()}, SWAPS, asked])
    out = subprocess.run(["node", "-e", script], input=given, capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == [[list(calc.points(ALL[c], a, p)), list(calc.miles(ALL[c], a, p, SWAPS.get(c, {}).get("points")))] for c, a, p in asked]
