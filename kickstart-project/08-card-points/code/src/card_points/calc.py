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
    return {"rule": [], "value": [], "names": {}, "base": None} | (tomllib.loads(file.read_text("utf-8")) if file.exists() else {})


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
    for v in rules["value"]:
        if v["quote"] not in text_of(data, v["card"]):
            found.append(("text changed", v["card"], v["quote"]))
    return found


MILE = 2  # points for one mile. The official texts of KTC ROP and of American Express both say so.


def satang(baht):
    """Round to two places. Python's round() and JavaScript's differ on halves, so both sides use this."""
    return math.floor(baht * 100 + 0.5 + 1e-9) / 100


def worth(rule, amount, point):
    """Baht back from one rule. The cap is for one month, so this assumes nothing was used before this payment."""
    if amount < rule.get("min", 0) or rule.get("unit") == "other":
        return 0.0
    part = max(0, min(amount, rule.get("below", math.inf)) - rule.get("above", 0))
    if "each" in rule:
        part = part // rule["each"] * rule["each"]
    if "percent" in rule:
        return min(part * rule["percent"] / 100, rule.get("cap", math.inf))
    one = point * MILE if rule.get("unit") == "mile" else point
    return min(part // rule.get("per", 25) * rule["points"], rule.get("cap", math.inf)) * one


def back(card_rules, amount, place, point):
    """(baht we can count on, baht at the very most). One normal rule wins, and "stack" rules come on top."""
    kinds = PLACES[place][0]
    fits = [(r, worth(r, amount, point)) for r in card_rules if set(r["where"]) & set(kinds)]

    def total(these):
        return max([w for r, w in these if not r.get("stack")], default=0) + sum(w for r, w in these if r.get("stack"))
    return satang(total([f for f in fits if not f[0].get("up_to")])), satang(total(fits))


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


def rank(by_card, amount, place, point=0.10, only=None):
    """[(sure, most, [cards])], best first. Cards that give the same share one line."""
    groups = {}
    for card, card_rules in by_card.items():
        if only is None or card in only:
            groups.setdefault(back(card_rules, amount, place, point), []).append(card)
    return [(sure, most, cards) for (sure, most), cards in sorted(groups.items(), key=lambda g: g[0], reverse=True)]
