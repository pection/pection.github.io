"""One Markdown page for each card. The program writes the top part, a person writes the notes."""

from . import store
from .fields import GROUPS, LABELS

START = "<!-- facts: written by `card-points update`, do not edit -->"
END = "<!-- /facts: everything below this line is yours and is never overwritten -->"
EMPTY_NOTES = "\n## Notes / บันทึก\n\n"
SOURCE = "https://app.bot.or.th/1213/MCPD/ProductApp/Credit"


def notes(file):
    """The hand-written part of a page, as it is."""
    if not file.exists():
        return EMPTY_NOTES
    head, mark, rest = file.read_text("utf-8").partition(END)
    if not mark:  # the line was deleted, so nobody knows where the notes begin
        raise ValueError(f"{file} has lost the line {END!r}. Put it back above your notes, then run this again.")
    return rest


def own_words(file):
    """The notes without the empty heading, for the website."""
    return notes(file).replace("## Notes / บันทึก", "").strip()


def cell(text):
    return text.replace("|", "\\|").replace("\n", "<br>") or "–"


def page(card, info, title, history, data):
    bank_links = info["facts"].get("url", {"text": ""})["text"].split("\n")
    lines = [START, f"# {title}", "", info["name"].replace("\n", " "), "",
             f"- Network / เครือข่าย: {info['network']}", f"- Who can get it / ใครสมัครได้: {info['audience']}",
             f"- The bank's own page / หน้าของธนาคาร: {bank_links[-1] or '–'}",
             f"- Source / ที่มา: [Bank of Thailand, reported by the bank]({SOURCE}), data of {data['data_date']}"]
    if info.get("gone"):
        lines.append(f"- **No longer listed since {info['gone']} / ไม่มีในรายการแล้วตั้งแต่ {info['gone']}**")
    for en, th, rows in GROUPS:
        lines += ["", f"## {en} / {th}", "", "| | | Seen since / เห็นตั้งแต่ |", "|---|---|---|"]
        for key, label, label_th in rows:
            fact = info["facts"].get(key)
            if fact:
                lines.append(f"| {label}<br>{label_th} | {cell(fact['text'])} | {fact['since']} |")
    lines += ["", "## Changes / การเปลี่ยนแปลง", ""]
    mine = [c for c in history if c["card"] == card]
    for c in reversed(mine):
        label = LABELS.get(c["field"], (c["field"],))[0]
        lines.append(f"- {c['date']}, {label}: {cell(c['old'])} **→** {cell(c['new'])}")
    if not mine:
        lines.append(f"None since the first pull on {info['first_seen']}. / ยังไม่มีตั้งแต่ดึงครั้งแรก")
    return "\n".join(lines + ["", END])


def build(bank, data, history, names, root=store.ROOT):
    folder = root / "wiki" / bank
    title, shown = store.BANKS[bank][1], store.titles(data, names)
    index = [f"# {title} credit cards / บัตรเครดิต{store.BANKS[bank][2]}", "",
             f"{len(data['cards'])} cards. Data of {data['data_date']}, pulled on {data['pulled']}. "
             "This page is written by `card-points update`.", "",
             "| Card | ชื่อไทย | Network | Yearly fee, from year 2 |", "|---|---|---|---|"]
    for card, info in data["cards"].items():
        file = folder / f"{card}.md"
        name = shown[card]
        store.write(file, page(card, info, name, history, data) + notes(file))
        index.append(f"| [{name}]({card}.md) | {cell(info['name'].replace(chr(10), ' '))} | {info['network']} | {yearly(info)} |")
    store.write(folder / "README.md", "\n".join(index) + "\n")


def yearly(info):
    """The fee from the second year on, out of 'ปีแรก: ... ปีถัดไป: 1,050 บาท ...'."""
    text = info["facts"].get("primaryHolderAnnualFee", {"text": ""})["text"].replace("\n", " ")
    after = text.partition("ปีถัดไป:")[2].partition("เงื่อนไข")[0].strip()
    return after or "–"
