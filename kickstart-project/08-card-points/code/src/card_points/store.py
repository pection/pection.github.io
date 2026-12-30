"""Keep the facts. Compare each new pull with what is saved, and remember what changed and when."""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BANKS = {"kbank": ("004", "KBank", "กสิกรไทย")}  # add a bank here. Its number comes from `card-points banks`


def slug(code):
    return re.sub(r"[^a-z0-9]+", "-", code.lower()).strip("-")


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


def merge(old, pulled, data_date, today):
    """The saved data plus a new pull. Returns the new data and a list of what changed.

    The number the source gives a card is not used as its key, because nothing promises that it stays the same.
    The product code is.
    """
    cards, changed = {}, []
    first = not old["cards"]
    for card in pulled:
        key = slug(card["code"])
        if key in cards:
            raise ValueError(f"Two cards have the key {key}")
        before = old["cards"].get(key)
        facts = {}
        for field, text in card["facts"].items():
            was = before["facts"].get(field) if before else None
            facts[field] = was if was and was["text"] == text else {"text": text, "since": data_date}
            if was and was["text"] != text:
                changed.append({"date": data_date, "card": key, "field": field, "old": was["text"], "new": text})
        cards[key] = {k: card[k] for k in ("code", "name", "network", "audience")}
        cards[key] |= {"picture": card.get("picture", ""), "first_seen": before["first_seen"] if before else data_date, "facts": facts}
        for part in ("name", "network", "audience"):
            if before and before[part] != card[part]:
                changed.append({"date": data_date, "card": key, "field": part, "old": before[part], "new": card[part]})
        if (not before and not first) or (before and before.get("gone")):
            changed.append({"date": data_date, "card": key, "field": "card", "old": "", "new": "listed"})
    for key, card in old["cards"].items():
        if key not in cards:  # keep the page: someone may still hold the card
            cards[key] = card | {"gone": card.get("gone", data_date)}
            if not card.get("gone"):
                changed.append({"date": data_date, "card": key, "field": "card", "old": "listed", "new": "gone"})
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
