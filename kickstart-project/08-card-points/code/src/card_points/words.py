"""Cut the official text into parts that a person can scan: benefits by kind, fees, and who can apply.

Nothing is rewritten. tests/test_words.py checks that no word of the benefits gets lost on the way.
"""

import datetime
import re

# kind: (English, Thai, words that show it). The first match wins, so the exact ones stand first.
KINDS = {
    "lounge": ("Airport lounge", "ห้องรับรองสนามบิน", r"(?i)lounge|เลานจ์|ห้องพักรับรอง|ห้องรับรองพิเศษ|ห้องรับรอง"),
    "travel": ("Travel insurance", "ประกันการเดินทาง", r"คุ้มครองการเดินทาง|ประกันภัยการเดินทาง|ประกันการเดินทาง|ประกันอุบัติเหตุการเดินทาง|ประกันอุบัติเหตุระหว่างการเดินทาง|Travel Insurance"),
    "shield": ("Other insurance", "ประกันอื่น ๆ", r"ประกันซื้อสินค้า|ประกันอุบัติเหตุ|ความคุ้มครอง|วงเงินคุ้มครอง|แผนประกัน"),
    "phone": ("Help line", "ศูนย์บริการลูกค้า", r"(?i)contact center|call center"),
    "parking": ("Parking", "ที่จอดรถ", r"จอดรถ"),
    "service": ("Bank services", "บริการของธนาคาร", r"^รับสิทธิเข้าร่วมโครงการ|^บริการพิเศษต่างๆ"),
    "cash": ("Money back", "เครดิตเงินคืน", r"(?i)เงินคืน|cash ?back|คืนเข้าบัญชี"),
    "part": ("Pay in parts", "ผ่อนชำระ", r"(?i)ผ่อน|แบ่งจ่าย|แบ่งชำระ|instal"),
    "points": ("Points", "คะแนนสะสม", r"(?i)K Point|คะแนน|KRP|LINE POINTS|Shopee Coin|พอยต์|คอยน์|ไมล์|points"),
    "save": ("Discounts", "ส่วนลด", r"ส่วนลด"),
    "health": ("Hospitals", "โรงพยาบาล", r"รพ\.|โรงพยาบาล|ตรวจสุขภาพ|ค่าห้อง|ค่ายา"),
    "school": ("Education", "การศึกษา", r"เล่าเรียน|การศึกษา|มหาวิทยาลัย"),
    "food": ("Food and drink", "อาหารและเครื่องดื่ม", r"เมนูฟรี|ร้านอาหาร"),
    "star": ("More privileges", "สิทธิพิเศษอื่น ๆ", r""),
}
MARKS = r"^[\s'‘’\"\-–?\x9f]+"
GLUED = r"-\s*(?=บริการพิเศษต่างๆ|ธนาคารจะมอบ|ชำระค่าเล่าเรียน)|(?=สิทธิประโยชน์เฉพาะบัตร)"  # two sentences the bank typed as one


def benefits(text):
    """[(heading or "", [(kind, text)])]. A heading is a line of the bank's own, such as "old benefits"."""
    groups = [("", [])]
    listed = sum(bool(re.match(r"[\s'‘\"]*[-–]", line)) for line in text.split("\n")) > 1  # this text uses dashes, so a line without one goes on
    for line in text.split("\n"):
        for number, part in enumerate(re.split(GLUED, line)):
            part = re.sub(MARKS, "", part).strip()
            if not part:
                continue
            items = groups[-1][1]
            if part.startswith("สิทธิประโยชน์") and len(part) < 90 and ":" not in part:
                groups.append((part, []))
            elif items and (part[0] in "•*(" or re.match(r"(Buying|Selling) rate|o\s|\d+[.)]", part)
                            or listed and number == 0 and not re.match(r"[\s'‘\"]*[-–?]", line)):
                items[-1] = (items[-1][0], items[-1][1] + "\n" + part)
            else:
                items.append((next(k for k, v in KINDS.items() if re.search(v[2], part)), part))
    return [g for g in groups if g[1]]


MONTH = {name: n for n, names in enumerate((
    "ม.ค|มกราคม", "ก.พ|กุมภาพันธ์", "มี.ค|มีนาคม", "เม.ย|เมษายน", "พ.ค|พฤษภาคม", "มิ.ย|มิถุนายน", "ก.ค|กรกฎาคม", "ส.ค|สิงหาคม",
    "ก.ย|กันยายน", "ต.ค|ตุลาคม", "พ.ย|พฤศจิกายน", "ธ.ค|ธันวาคม"), 1) for name in names.split("|")}
LAST = re.compile(r"(?:[-–]|ถึง|จนถึง)\s*(?:วันที่\s*)?(\d{1,2})\s*(" + "|".join(map(re.escape, MONTH)) + r")\.?\s*(25\d\d|\d\d)(?!\d)")


def last_day(text):
    """The latest last day that the text names, or None. '1 ม.ค. 69 – 31 ธ.ค. 69' is 2026-12-31. The Thai year is 543 ahead."""
    days = []
    for number, month, year in LAST.findall(text):
        try:
            days.append(datetime.date(int(year) + (2500 if len(year) == 2 else 0) - 543, MONTH[month], int(number)))
        except ValueError:  # 31 June, a typing mistake of the bank
            pass
    return max(days, default=None)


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
    for th, en in (("ปีบริบูรณ์ขึ้นไป", "or older"), ("ปีขึ้นไป", "or older"), ("ไม่กำหนด", "Not set"), ("เท่า ของรายได้ต่อเดือน", "times your income"), ("สูงสุด", "Up to"), ("ไม่มีค่าธรรมเนียม", "Free"), ("บาท/เดือน", "baht a month"), ("บาท/งวด", "baht a bill"), ("บาท", "baht"), ("วัน", "days"),
                   ("ปี", "years"), ("ใบ", "cards"), ("เท่าของรายได้", "times your income"), ("ไม่เกิน", "Up to")):
        text = text.replace(th, en)
    return text if not re.search(r"[ก-๙]", text) else None
