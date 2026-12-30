"""Check our reading of the table against the source's own Excel file. Run: uv run python -m card_points.measure

The Excel button uses the same database and other code, so a column that we shifted or a line that we lost shows up.
It cannot show a mistake that the bank made when it reported the data.
"""

import datetime
import io
import json
import re
import xml.etree.ElementTree as ET
import zipfile

from .fields import LABELS
from .source import BATCH, Bot, tidy
from .store import BANKS, ROOT, key

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def sheet(blob):
    """The Excel file as rows of text. An .xlsx file is a zip of XML, so no extra package is needed."""
    book = zipfile.ZipFile(io.BytesIO(blob))
    words = ["".join(t.text or "" for t in item.iter(NS + "t")) for item in ET.fromstring(book.read("xl/sharedStrings.xml"))]
    rows = []
    for row in ET.fromstring(book.read("xl/worksheets/sheet1.xml")).iter(NS + "row"):
        cells = {}
        for c in row:
            value = c.find(NS + "v")
            if value is not None:
                cells[re.match(r"[A-Z]+", c.get("r"))[0]] = words[int(value.text)] if c.get("t") == "s" else value.text
        rows.append(cells)
    return rows


def plain(text):
    """Only the letters and numbers that carry meaning. The two routes differ in spaces and in one repeated label."""
    return re.sub(r"\s+|เงื่อนไข:", "", tidy(text))


def shorter(excel, table):
    """True if Excel says the same and only leaves out conditions or part of a link, or adds the word "yearly"."""
    if excel.strip() and "http://" + excel.strip() == table:  # Excel leaves out the start of some links
        return True
    if plain(excel) == plain(table) + "รายปี":  # "no fee" and "no yearly fee", both in the field of the yearly fee
        return True
    if "http" in excel:
        return re.findall(r"https?://\S+", excel) == table.split("\n")
    return bool(plain(excel)) and plain(table).replace("บาทบาท", "บาท").startswith(plain(excel))


def compare(visit, bank):
    cards = visit.cards(BANKS[bank][0])
    same, cut, different = 0, [], []
    for start in range(0, len(cards), BATCH):
        part = cards[start:start + BATCH]
        rows = [r for r in sheet(visit.excel([c["id"] for c in part])) if r.get("A")]
        first = next(i for i, r in enumerate(rows) if r["A"] == "ประเภทสิทธิประโยชน์เด่น")
        facts = [r for r in rows[first:] if r["A"] != r.get("B")][:len(LABELS)]  # a heading repeats itself in every column
        for number, card in enumerate(part):
            for row, field in zip(facts, LABELS, strict=True):
                excel = row.get("BCDEFGHIJKLMNOPQRSTUVWXYZ"[number], "")
                if plain(excel) == plain(card["facts"][field]):
                    same += 1
                elif shorter(excel, card["facts"][field]):
                    cut.append({"card": key(bank, card["code"]), "field": field})
                else:
                    different.append({"card": key(bank, card["code"]), "field": field, "table": card["facts"][field], "excel": excel})
    return len(cards), same, cut, different


def main():
    visit, total, cards = Bot(), [0, [], []], 0
    for bank in BANKS:
        count, same, cut, different = compare(visit, bank)
        cards += count
        total = [total[0] + same, total[1] + cut, total[2] + different]
        print(f"{BANKS[bank][1]}: {count} cards, {same} the same, {len(cut)} shorter in Excel, {len(different)} different")
    same, cut, different = total
    result = {"date": datetime.date.today().isoformat(), "data_date": visit.data_date, "cards": cards,
              "facts": same + len(cut) + len(different), "same": same,
              "same_but_excel_leaves_out_conditions": cut, "different": different}
    file = ROOT / "results" / f"{result['date']}-excel-check.json"
    file.parent.mkdir(exist_ok=True)
    file.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(f"{result['facts']} facts: {same} the same, {len(cut)} the same but shorter in Excel, {len(different)} different.")
    print(f"Saved in {file.relative_to(ROOT)}")
    for d in different[:12]:
        print(f"  {d['card']}, {d['field']}:\n    table {d['table'][:160]!r}\n    excel {d['excel'][:160]!r}")


if __name__ == "__main__":
    main()
