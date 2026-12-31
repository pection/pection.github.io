"""Which card gives the most back for one payment. Plain arithmetic, no model.

docs/08-card-points/calc.js does the same in the browser. tests/test_calc.py runs both and compares them.
"""

import datetime
import math
import tomllib

from .store import ROOT

# Each place and the kinds it counts as. A rule matches when its "where" is one of the kinds.
PLACES = {
    "other": (["any", "thailand", "other"], "Any other shop in Thailand", "ร้านอื่น ๆ ในไทย"),
    "dining": (["any", "thailand", "dining"], "Restaurant", "ร้านอาหาร"),
    "supermarket": (["any", "thailand", "supermarket"], "Supermarket", "ซูเปอร์มาร์เก็ต"),
    "fuel": (["any", "thailand", "fuel", "fuel-other"], "Fuel, not PTT", "เติมน้ำมัน ปั๊มอื่น"),
    "ptt": (["any", "thailand", "fuel", "ptt"], "Fuel at PTT Station", "เติมน้ำมันที่ PTT Station"),
    "coffee": (["any", "thailand", "coffee"], "Coffee shop the card names", "ร้านกาแฟที่บัตรระบุ"),
    "shopee": (["any", "thailand", "shopee"], "Shopee", "Shopee"),
    "lineman": (["any", "thailand", "online-other", "lineman"], "LINE MAN or LINE Pay", "LINE MAN หรือ LINE Pay"),
    "online": (["any", "thailand", "online-other"], "Another online shop", "ร้านออนไลน์อื่น"),
    "siam": (["any", "thailand", "siam"], "Siam Paragon, ICONSIAM and sister malls", "สยามพารากอน ไอคอนสยาม และศูนย์ในเครือ"),
    "mtl": (["any", "thailand", "mtl"], "Muang Thai Life insurance", "เบี้ยเมืองไทยประกันชีวิต"),
    "japan": (["any", "abroad", "japan"], "Japan, in yen", "ญี่ปุ่น จ่ายเป็นเยน"),
    "hongkong": (["any", "abroad", "hongkong"], "Hong Kong or Macau", "ฮ่องกงหรือมาเก๊า"),
    "abroad": (["any", "abroad"], "Another country", "ประเทศอื่น"),
}


def load_rules(bank, root=ROOT):
    """The rules of one bank. The calculator leaves out a card without any."""
    file = root / "rules" / f"{bank}.toml"
    return {"rule": [], "value": [], "swap": [], "names": {}, "base": None} | (tomllib.loads(file.read_text("utf-8")) if file.exists() else {})


def load_promos(bank, root=ROOT):
    file = root / "promos" / f"{bank}.toml"
    return tomllib.loads(file.read_text("utf-8"))["promo"] if file.exists() else []


def text_of(data, card):
    return data["cards"][card]["facts"].get("productBenefitMain", {"text": ""})["text"] if card in data["cards"] else ""


def rules_for(data, rules, today):
    """{card: its rules that hold today}. A rule whose quote is gone from the official text is left out."""
    found = {}
    for card, info in data["cards"].items():
        if info.get("gone"):
            continue
        text = text_of(data, card)
        mine = [r for r in rules["rule"] if card in r.get("cards", [card]) and r["quote"] in text
                and today <= r.get("until", datetime.date.max)]
        if rules["base"] and card not in rules["base"]["without"]:
            mine.insert(0, {"where": ["any"], "points": rules["base"]["points"]})
        if mine:
            found[card] = mine
    return found


def swaps_for(data, rules):
    """{card: {"airline", "points" for one mile}} for the cards whose miles we know about. Without "points" the rate is not stated."""
    return {card: {k: s[k] for k in ("airline", "points") if k in s} for s in rules["swap"] for card, info in data["cards"].items()
            if not info.get("gone") and (card in s["cards"] if "cards" in s else s["quote"] in text_of(data, card))}


def problems(data, rules, today, soon=14):
    """What a person should look at: (kind, card, quote)."""
    found = []
    for r in rules["rule"]:
        left = (r["until"] - today).days if "until" in r else soon + 1
        if "cards" not in r and not any(r["quote"] in text_of(data, card) for card in data["cards"]):
            found.append(("text changed", "all", r["quote"]))
        elif "cards" not in r and left <= soon:
            found.append((f"ends {r['until']}", "all", r["quote"]))
        for card in r.get("cards", []):
            if card not in data["cards"] or data["cards"][card].get("gone"):
                found.append(("card gone", card, r["quote"]))
            elif r["quote"] not in text_of(data, card):
                found.append(("text changed", card, r["quote"]))
            elif left < 0:
                found.append(("ended", card, r["quote"]))
            elif left <= soon:
                found.append((f"ends {r['until']}", card, r["quote"]))
    for s in rules["swap"]:
        if "quote" in s and not any(s["quote"] in text_of(data, card) for card in data["cards"]):
            found.append(("text changed", "all", s["quote"]))
        found += [("card gone", card, s["airline"]) for card in s.get("cards", []) if card not in data["cards"]]
    for v in rules["value"]:
        if v["quote"] not in text_of(data, v["card"]):
            found.append(("text changed", v["card"], v["quote"]))
    return found


MILE = 2  # points for one mile. The official texts of KTC ROP and of American Express both say so.


def satang(baht):
    """Round to two places. Python's round() and JavaScript's differ on halves, so both sides use this."""
    return math.floor(baht * 100 + 0.5 + 1e-9) / 100


def earned(rule, amount):
    """What one rule gives in its own unit: baht, points or miles. The cap is for one month, so this assumes nothing was used before this payment."""
    if amount < rule.get("min", 0):
        return 0.0
    part = max(0, min(amount, rule.get("below", math.inf)) - rule.get("above", 0))
    if "each" in rule:
        part = part // rule["each"] * rule["each"]
    if "percent" in rule:
        return min(part * rule["percent"] / 100, rule.get("cap", math.inf))
    return min(part // rule.get("per", 25) * rule["points"], rule.get("cap", math.inf))


def worth(rule, amount, point):
    """The same in baht. Points that nobody has priced count as nothing."""
    unit = rule.get("unit")
    return 0.0 if unit == "other" else earned(rule, amount) * (1 if "percent" in rule else point * MILE if unit == "mile" else point)


def strongest(card_rules, place, value):
    """(what we can count on, the very most) for the value of each rule. One normal rule wins, and "stack" rules come on top."""
    fits = [(r, value(r)) for r in card_rules if set(r["where"]) & set(PLACES[place][0])]

    def total(these):
        return max([w for r, w in these if not r.get("stack")], default=0) + sum(w for r, w in these if r.get("stack"))
    return satang(total([f for f in fits if not f[0].get("up_to")])), satang(total(fits))


def back(card_rules, amount, place, point):
    """(baht we can count on, baht at the very most)"""
    return strongest(card_rules, place, lambda r: worth(r, amount, point))


def points(card_rules, amount, place):
    """The number of points, whatever one is worth. Miles and money back are not points."""
    return strongest(card_rules, place, lambda r: earned(r, amount) if "points" in r and r.get("unit") != "mile" else 0)


def miles(card_rules, amount, place, swap=None):
    """The number of whole miles: earned as miles, or as points that the text says can become miles."""
    def one(r):
        if r.get("unit") == "mile":
            return earned(r, amount)
        return math.floor(earned(r, amount) / swap) if swap and "points" in r and "unit" not in r else 0
    return strongest(card_rules, place, one)


def month(card_rules, spent, point=0.10):
    """(baht we can count on, baht at the very most) for a normal month, from {place: baht}.

    A cap or a limit is shared by all places that use the same rule. A rule that ends on a certain day is left out,
    and one that needs a certain size of bill counts only for "at the very most", because we know the month and not the bills.
    """
    lasting = [r for r in card_rules if "until" not in r]

    def total(rules):
        plain = [{k: v for k, v in r.items() if k != "min"} for r in rules]
        fits = [[p for p in spent if set(r["where"]) & set(PLACES[p][0])] for r in plain]
        whole = [worth(r, sum(spent[p] for p in ps), point) for r, ps in zip(plain, fits)]
        normal = [i for i, r in enumerate(plain) if not r.get("stack")]
        pool = {}
        for p in spent:
            mine = [i for i in normal if p in fits[i]]
            if mine:
                best = max(mine, key=lambda i: worth(plain[i], spent[p], point))
                pool[best] = pool.get(best, 0) + spent[p]
        shared = sum(worth(plain[i], baht, point) for i, baht in pool.items())
        return max([shared] + [whole[i] for i in normal]) + sum(w for w, r in zip(whole, plain) if r.get("stack"))
    return satang(total([r for r in lasting if not r.get("up_to") and "min" not in r])), satang(total(lasting))


def year(card_rules, spent, point=0.10, fee=0, waiver=(None, None)):
    """(baht back, baht back at the very most, baht left after the yearly fee, whether the fee is waived) for twelve normal months.

    waiver is (baht to spend in a year, times to pay in a year). Money is spent every month, so that is at least twelve payments.
    """
    sure, most = month(card_rules, spent, point)
    total, (spend, times) = 12 * sum(spent.values()), waiver
    free = total > 0 and bool(spend and total >= spend or times)
    return satang(sure * 12), satang(most * 12), satang(sure * 12 - (0 if free else fee)), free


def rank(by_card, amount, place, point=0.10, only=None):
    """[(sure, most, [cards])], best first. Cards that give the same share one line."""
    groups = {}
    for card, card_rules in by_card.items():
        if only is None or card in only:
            groups.setdefault(back(card_rules, amount, place, point), []).append(card)
    return [(sure, most, cards) for (sure, most), cards in sorted(groups.items(), key=lambda g: g[0], reverse=True)]
