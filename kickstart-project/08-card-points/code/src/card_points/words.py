"""Cut the official text into parts that a person can scan: benefits by kind, fees, and who can apply.

Nothing is rewritten. tests/test_words.py checks that no word of the benefits gets lost on the way.
"""

import re

# kind: (English, Thai, words that show it). The first match wins, so the exact ones stand first.
KINDS = {
    "lounge": ("Airport lounge", "ห้องรับรองสนามบิน", r"Lounge|ห้องพักรับรอง"),
    "travel": ("Travel insurance", "ประกันการเดินทาง", r"คุ้มครองการเดินทาง"),
    "shield": ("Other insurance", "ประกันอื่น ๆ", r"ประกันซื้อสินค้า|ประกันอุบัติเหตุ"),
    "phone": ("Help line", "ศูนย์บริการลูกค้า", r"Contact Center"),
    "parking": ("Parking", "ที่จอดรถ", r"จอดรถ"),
    "service": ("Bank services", "บริการของธนาคาร", r"^รับสิทธิเข้าร่วมโครงการ|^บริการพิเศษต่างๆ"),
    "cash": ("Money back", "เครดิตเงินคืน", r"เงินคืน|Cashback"),
    "points": ("Points", "คะแนนสะสม", r"K Point|คะแนน|KRP|LINE POINTS|Shopee Coin"),
    "health": ("Hospitals", "โรงพยาบาล", r"รพ\.|โรงพยาบาล|ตรวจสุขภาพ|ค่าห้อง|ค่ายา"),
    "school": ("Education", "การศึกษา", r"เล่าเรียน|การศึกษา|มหาวิทยาลัย"),
    "food": ("Food and drink", "อาหารและเครื่องดื่ม", r"เมนูฟรี|ร้านอาหาร"),
    "star": ("More privileges", "สิทธิพิเศษอื่น ๆ", r""),
}
MARKS = r"^[\s'‘’\-–]+"
GLUED = r"-\s*(?=บริการพิเศษต่างๆ|ธนาคารจะมอบ|ชำระค่าเล่าเรียน)|(?=สิทธิประโยชน์เฉพาะบัตร)"  # two sentences the bank typed as one


def benefits(text):
    """[(heading or "", [(kind, text)])]. A heading is a line of the bank's own, such as "old benefits"."""
    groups = [("", [])]
    for line in text.split("\n"):
        for part in re.split(GLUED, line):
            part = re.sub(MARKS, "", part).strip()
            if not part:
                continue
            items = groups[-1][1]
            if part.startswith("สิทธิประโยชน์") and len(part) < 90 and ":" not in part:
                groups.append((part, []))
            elif items and (part[0] in "•*" or re.match(r"(Buying|Selling) rate", part)):
                items[-1] = (items[-1][0], items[-1][1] + "\n" + part)
            else:
                items.append((next(k for k, v in KINDS.items() if re.search(v[2], part)), part))
    return [g for g in groups if g[1]]


def fact(info, field):
    return info["facts"].get(field, {"text": ""})["text"]


def split_rules(text):
    """'15,000 บาท/เดือน เงื่อนไข: - a - b' as ('15,000 บาท/เดือน', ['a', 'b'])."""
    head, _, rest = text.partition("เงื่อนไข:")
    lines = [re.sub(MARKS, "", line).strip(' "') for line in rest.split("\n")]
    return " ".join(head.split()), [line for line in lines if line]


def yearly(info):
    """(first year, later years, how to get it free)."""
    head, rules = split_rules(fact(info, "primaryHolderAnnualFee"))
    first, _, later = head.partition("ปีถัดไป:")
    return first.replace("ปีแรก:", "").strip(), later.strip(), " ".join(rules)


def english(text):
    """Short amounts only. A longer text stays in Thai, because a wrong translation of a condition is worse."""
    for th, en in (("ไม่มีค่าธรรมเนียม", "Free"), ("บาท/เดือน", "baht a month"), ("บาท/งวด", "baht a bill"), ("บาท", "baht"), ("วัน", "days"),
                   ("ปี", "years"), ("ใบ", "cards"), ("เท่าของรายได้", "times your income"), ("ไม่เกิน", "Up to")):
        text = text.replace(th, en)
    return text if not re.search(r"[ก-๙]", text) else None
