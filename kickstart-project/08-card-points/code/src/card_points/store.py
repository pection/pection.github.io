"""Keep the facts. Compare each new pull with what is saved, and remember what changed and when."""

import json
import re
import zlib
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BANKS = {  # key: (number at the source, English, Thai). `card-points banks` lists the numbers
    "kbank": ("004", "KBank", "กสิกรไทย"),
    "ktc": ("901", "KTC", "เคทีซี"),
    "uob": ("024", "UOB", "ยูโอบี"),
    "aeon": ("907", "AEON", "อิออน"),
    "citi": ("017", "Citi", "ซิตี้"),
    "bbl": ("002", "Bangkok Bank", "กรุงเทพ"),
    "krungsri": ("906", "Krungsri", "กรุงศรี"),
    "icbc": ("070", "ICBC", "ไอซีบีซี"),
    "cardx": ("0105564161580", "CardX", "คาร์ด เอกซ์"),
    "ttb": ("011", "ttb", "ทีทีบี"),
    "gsb": ("030", "GSB", "ออมสิน"),
    "amex": ("905", "American Express", "อเมริกัน เอ็กซ์เพรส"),
    "boc": ("052", "Bank of China", "แห่งประเทศจีน"),
    "central": ("908", "Central The 1", "เซ็นทรัล เดอะวัน"),
    "lotuss": ("909", "Lotus's", "โลตัส"),
    "firstchoice": ("910", "First Choice", "เฟิร์สช้อยส์"),
}
THAI = {  # two companies give their cards a Thai code, and an address on the web is easier to share in English
    "บัตรเครดิต": "", "กรุงศรี": "", "เซ็นทรัล เดอะวัน": "", "เจซีบี": "jcb", "แพลทินัม": "platinum", "อัลติเมท": "ultimate",
    "ซิกเนเจอร์": "signature", "นาว": "now", "ไพรเวท แบงก์กิ้ง": "private banking", "แมนเชสเตอร์ ยูไนเต็ด": "manchester united",
    "วีซ่า": "visa", "เลดี้": "lady", "ไทเทเนี่ยม": "titanium", "เอ็กซ์คลูซีฟ": "exclusive", "สยามทาคาชิมายะ": "siam takashimaya",
    "ไฟน์เนส": "finesse", "อินวิเทชั่น โอนลี่": "invitation only", "เอไอเอ": "aia", "โฮมโปร": "homepro", "เดอะแบล็ค": "the black",
    "แบล็ค": "black", "เรดซ์": "redz", "ลักซ์": "luxe",
}


def slug(code):
    name = code.lower()
    for thai, english in THAI.items():
        name = name.replace(thai, f" {english} ")
    rest = "" if not re.search(r"[ก-๙]", name) else f"-{zlib.crc32(code.encode()):08x}"  # a new Thai word still gets its own key
    return (re.sub(r"[^a-z0-9]+", "-", name).strip("-") + rest).strip("-")


def key(bank, code):
    """The name of a card in every file. KBank came first and has no prefix, so that old links keep working."""
    name = slug(code)
    return name if bank == "kbank" or name.startswith(bank + "-") else f"{bank}-{name}"


def titles(data, names=None):
    """{card: the name people see}. A bank with a list of names uses that and its codes, the others their official names."""
    names, found = names or {}, {}
    for card, info in data["cards"].items():
        found[card] = names.get(card) or (names and info["code"]) or re.sub(r"^บัตรเครดิต\s*(?=\S)", "", info["name"].split("\n")[0]).strip() or info["code"]
    for part in ("network", "code"):  # two cards with one name get the network behind it, and the code if that is not enough
        count = Counter(found.values())
        found |= {c: f"{name} ({data['cards'][c][part]})" for c, name in found.items() if count[name] > 1}
    return found


def load(bank, root=ROOT):
    file = root / "data" / f"{bank}.json"
    return json.loads(file.read_text("utf-8")) if file.exists() else {"cards": {}}


def changes(bank, root=ROOT):
    file = root / "data" / f"{bank}-changes.jsonl"
    return [json.loads(line) for line in file.read_text("utf-8").splitlines()] if file.exists() else []


def save(bank, data, new_changes, root=ROOT):
    folder = root / "data"
    folder.mkdir(exist_ok=True)
    write(folder / f"{bank}.json", json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    lines = [json.dumps(c, ensure_ascii=False) for c in changes(bank, root) + new_changes]
    write(folder / f"{bank}-changes.jsonl", "".join(line + "\n" for line in lines))


def write(file, text):
    """Write next to the file, then swap. A stop halfway leaves the old file whole."""
    file.parent.mkdir(parents=True, exist_ok=True)
    draft = file.with_name(file.name + ".new")
    draft.write_text(text, "utf-8")
    draft.replace(file)


def merge(old, pulled, data_date, today, bank="kbank"):
    """The saved data plus a new pull. Returns the new data and a list of what changed.

    The number the source gives a card is not used as its key, because nothing promises that it stays the same.
    The product code is.
    """
    cards, changed = {}, []
    first = not old["cards"]
    for card in pulled:
        name = key(bank, card["code"])
        if name in cards:
            raise ValueError(f"Two cards have the key {name}")
        before = old["cards"].get(name)
        facts = {}
        for field, text in card["facts"].items():
            was = before["facts"].get(field) if before else None
            facts[field] = was if was and was["text"] == text else {"text": text, "since": data_date}
            if was and was["text"] != text:
                changed.append({"date": data_date, "card": name, "field": field, "old": was["text"], "new": text})
        cards[name] = {k: card[k] for k in ("code", "name", "network", "audience")}
        cards[name] |= {"picture": card.get("picture", ""), "first_seen": before["first_seen"] if before else data_date, "facts": facts}
        for part in ("name", "network", "audience"):
            if before and before[part] != card[part]:
                changed.append({"date": data_date, "card": name, "field": part, "old": before[part], "new": card[part]})
        if (not before and not first) or (before and before.get("gone")):
            changed.append({"date": data_date, "card": name, "field": "card", "old": "", "new": "listed"})
    for name, card in old["cards"].items():
        if name not in cards:  # keep the page: someone may still hold the card
            cards[name] = card | {"gone": card.get("gone", data_date)}
            if not card.get("gone"):
                changed.append({"date": data_date, "card": name, "field": "card", "old": "listed", "new": "gone"})
    return {"data_date": data_date, "pulled": today, "cards": dict(sorted(cards.items()))}, changed


def looks_broken(old, pulled):
    """A reason not to trust a pull, or None. A half-empty answer must not erase a good wiki."""
    had = [c for c in old["cards"].values() if not c.get("gone")]
    if len(pulled) < 0.7 * len(had):
        return f"only {len(pulled)} cards, and there were {len(had)}"
    fields = {f for c in had for f in c["facts"]}
    missing = fields - {f for c in pulled for f in c["facts"]}
    if missing:
        return f"these fields are gone from every card: {', '.join(sorted(missing))}"
    if not all(any(c["facts"].values()) for c in pulled):
        return "a card came back with no facts"
    return None
