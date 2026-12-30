import datetime
import json
import shutil
import subprocess

import pytest

from card_points import calc, site, store

DAY = datetime.date(2026, 12, 30)
DATA, RULES = store.load("kbank"), calc.load_rules("kbank")
CARDS = calc.rules_for(DATA, RULES, DAY)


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
    assert [p for p in calc.problems(DATA, RULES, DAY) if p[0] in ("text changed", "card gone")] == []


def test_rules_use_only_known_words():
    kinds = {k for ks, _, _ in calc.PLACES.values() for k in ks}
    assert kinds == set(site.KINDS)
    for r in RULES["rule"]:
        assert set(r["where"]) <= kinds and ("points" in r) != ("percent" in r)
        assert set(r) <= {"cards", "where", "points", "percent", "stack", "up_to", "star", "min", "above", "cap", "until", "quote"}
    assert set(RULES["names"]) <= set(DATA["cards"])


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the browser code")
def test_the_browser_gets_the_same_answers():
    asked = [(card, amount, place, point) for card in CARDS for place in calc.PLACES
             for amount in (1, 24, 25, 799, 800, 1234.56, 5001, 9999, 10000, 87654) for point in (0.1, 0.15, 0.2)]
    plain = {c: [{k: v for k, v in r.items() if k not in ("until", "cards", "quote")} for r in rs] for c, rs in CARDS.items()}
    script = f"""const {{back}} = require({json.dumps(str(site.DOCS / 'calc.js'))});
const [cards, places, asked] = JSON.parse(require("fs").readFileSync(0, "utf8"));
console.log(JSON.stringify(asked.map(([c, a, p, v]) => back(cards[c], a, places[p], v))));"""
    given = json.dumps([plain, {k: v[0] for k, v in calc.PLACES.items()}, asked])
    out = subprocess.run(["node", "-e", script], input=given, capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == [list(calc.back(CARDS[c], a, p, v)) for c, a, p, v in asked]
    assert len(asked) == len(CARDS) * 13 * 30


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the browser code")
def test_a_card_must_fit_every_chosen_place_and_its_benefit_must_not_have_ended():
    script = f"""const {{suits}} = require({json.dumps(str(site.DOCS / 'calc.js'))});
const card = {{dining: ["", "a"], japan: ["2026-12-30", "b"]}}, day = "2026-12-30";
console.log(JSON.stringify([suits(card, [], day), suits(card, ["dining", "japan"], day), suits(card, ["dining", "shopee"], day), suits(card, ["japan"], "2026-12-31")]));"""
    out = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == [True, True, False, False]
