"""Cut the official text into parts that a person can scan: benefits by kind, fees, and who can apply.

Nothing is rewritten. tests/test_words.py checks that no word of the benefits gets lost on the way.
"""

import datetime
import re

from .english import plain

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


# place on the front page: words of the official text that show a benefit there. The keys are those of calc.PLACES.
SPOTS = {
    "dining": r"ร้านอาหาร|ห้องอาหาร|รับประทานอาหาร|เมนูฟรี|บุฟเฟ|dining|restaurant",
    "supermarket": r"ซูเปอร์มาร์เก็ต|ซุปเปอร์มาร์เก็ต|ไฮเปอร์มาร์เก็ต|supermarket|\btops\b|gourmet market|บิ๊กซี|big ?c\b|แม็คโคร|makro|ที่โลตัส",
    "ptt": r"ปตท|ptt|พีทีที",
    "shopee": r"shopee|ช้อปปี้",
    "lineman": r"line ?man|line ?pay|ไลน์แมน",
    "online": r"ออนไลน์|online|e-commerce|lazada|ลาซาด้า",
    "siam": r"พารากอน|paragon|iconsiam|ไอคอนสยาม|สยามดิสคัฟเวอ|สยามเซ็นเตอร์",
    "mtl": r"เมืองไทยประกันชีวิต",
    "japan": r"(?<!อาหาร)(?<!แบรนด์)ญี่ปุ่น|jpy|japan",
    "hongkong": r"ฮ่องกง|มาเก๊า|hkd|hong ?kong",
    "abroad": r"สกุลเงิน(?:ตรา)?ต่างประเทศ|ใช้จ่าย[^\n]{0,30}ต่างประเทศ|สกุลเงินท้องถิ่น|overseas|ทั่วโลก",
}
FUEL = r"น้ำมัน(?!ฉุกเฉิน)|บางจาก|shell|caltex"
OTHER_FUEL = r"บางจาก|เชลล์|shell|คาลเท|caltex|เอสโซ่|esso|ซัสโก้|พีที(?!ที)"
LEFT_OUT = re.compile(r"\((?:จำกัดยอดใช้จ่าย|[^()]*(?:ยกเว้น(?!ค่าธรรมเนียม)|ไม่รวม))[^()]*\)|(?:ยกเว้น(?!ค่าธรรมเนียม)|ไม่รวม)[^\n]*")


# what a person may want from a card: (English, Thai, words that show it, kinds of benefit where those words mean something else)
PERKS = {
    "lounge": ("Airport lounge", "เลานจ์สนามบิน", r"lounge|เลานจ์|ห้องพักรับรอง|ห้องรับรอง", ()),
    "coffee": ("Coffee and drinks", "กาแฟและเครื่องดื่ม", r"กาแฟ|coffee|คาเฟ่|starbucks|สตาร์บัคส์|เครื่องดื่มฟรี|welcome drink", ("lounge",)),
    "meal": ("Free meal or dish", "อาหารฟรี", r"เมนูฟรี|dines free|ฟรี ?อาหาร|อภินันทนาการ(?:อาหาร|บุฟเฟ|ชุดน้ำชา)|บริการชุดน้ำชา|ฟรีเค้ก", ()),
    "movie": ("Cinema", "ดูหนัง", r"ภาพยนตร์", ("points",)),
    "golf": ("Golf", "กอล์ฟ", r"กรีนฟี|กอล์ฟ|\bgolf", ("points",)),
    "spa": ("Spa and fitness", "สปาและฟิตเนส", r"สปา|นวดไทย|ฟิตเนส|fitness", ("points", "part")),
    "limo": ("Airport car", "รถรับส่งสนามบิน", r"ลีมูซีน|ลิมูซีน|limousine|รถรับ ?- ?ส่ง", ()),
    "parking": ("Parking", "ที่จอดรถ", r"จอดรถ|ที่จอด", ()),
    "hotel": ("Hotel", "โรงแรม", r"(?<!ใน)(?<!ของ)(?<!ตามที่)(?<!ณ )โรงแรม|ห้องพัก(?!รับรอง|ผู้ป่วย)", ("points", "lounge", "travel", "part")),
    "travel": ("Travel insurance", "ประกันการเดินทาง", KINDS["travel"][2], ()),
    "health": ("Hospital", "โรงพยาบาล", r"รพ\.|โรงพยาบาล|ตรวจสุขภาพ", ("points", "travel", "shield", "part")),
    "assistant": ("Personal assistant", "ผู้ช่วยส่วนตัว", r"ผู้ช่วยส่วน|เลขาส่วนตัว|concierge", ()),
    "miles": ("Air miles", "สะสมไมล์", r"ไมล์|\bmiles?\b|mileage", ("lounge", "travel")),
    "cash": ("Money back", "เงินคืน", r"เงินคืน|cash ?back", ("travel", "shield")),
    "part": ("Pay in parts", "ผ่อนชำระ", KINDS["part"][2], ()),
    "nofee": ("No yearly fee", "ไม่มีค่ารายปี", None, ()),  # not from the benefits, but from the field of the yearly fee
}
AIRPORT = r"สนามบิน|ท่าอากาศยาน|สุวรรณภูมิ|airport|dragon pass|miracle|priority pass|loungekey|blue ribbon|royal silk"


def opens_lounge(text):
    """A lounge at an airport, and not only a discount on one."""
    return re.search(PERKS["lounge"][2], text, re.I) and re.search(AIRPORT, text, re.I) and not re.search(r"ส่วนลด ?\d+ ?%[^\n]*ห้องรับรอง", text)


UNLIMITED = 999


def visits(info, today):
    """(visits to an airport lounge in a year or None, whether a certain spend or deposit is needed), or None without a lounge."""
    best = None
    for _, items in benefits(fact(info, "productBenefitMain")):
        for _, text in items:
            last = last_day(text)
            if not opens_lounge(text) or (last and last < today):
                continue
            after = text[re.search(PERKS["lounge"][2], text, re.I).start():]
            number = re.search(r"(\d+) ?ครั้ง ?(?:ต่อท่าน)? ?(?:/|ต่อ) ?ปี", after)
            many = UNLIMITED if "ไม่จำกัดจำนวนครั้ง" in after else int(number[1]) if number else None
            needs = bool(re.search(r"ยอดใช้จ่าย|เมื่อใช้จ่าย|ยอดเงินฝาก", text))
            if best is None or (many or 0, not needs) > (best[0] or 0, not best[1]):
                best = (many, needs)
    return best


def treats(info, today):
    """{perk: (last day or None, the bank's own words, our English)} for the extras in PERKS that the official text names."""
    found = {}
    for _, items in benefits(fact(info, "productBenefitMain")):
        for kind, text in items:
            whole, last, text = text, last_day(text), LEFT_OUT.sub("", text)
            if last and last < today:
                continue
            for perk, (_, _, shows, elsewhere) in PERKS.items():
                hit = shows and re.search(shows, text, re.I)
                if not hit or kind in elsewhere or (perk == "lounge" and not opens_lounge(text)):
                    continue
                if perk not in found or (found[perk][0] and not last):
                    found[perk] = (last, clip(text, hit.start()), line_at(whole, text, hit.start()))
    if yearly(info)[0] == yearly(info)[1] == "ไม่มีค่าธรรมเนียม":
        found["nofee"] = (None, "ค่ารายปี: ไม่มีค่าธรรมเนียม", "Yearly fee: free")
    return found


def clip(text, at):
    """The words around one place in a text. It begins after a space, so that no Thai word is cut in the middle."""
    start = max(0, at - 50) if at > 70 else 0
    if start:
        gap = re.search(r"\s", text[start:at])
        start = start + gap.end() if gap else at
    return ("…" if start else "") + " ".join(text[start:at + 90].split()) + ("…" if len(text) > at + 90 else "")


def line_at(whole, text, at):
    """Our English for the line around that place, whole, because a cut Thai sentence has no translation. None while it is not translated."""
    lines, cut = whole.split("\n"), text.split("\n")
    return plain(lines[text.count("\n", 0, at)] if len(lines) == len(cut) else whole)


def spots(info, today):
    """{place: (last day or None, the bank's own words, our English)} for the places where this card gives something special.

    A shop that the text names only to leave it out, or only to set a limit, does not count, and neither does a benefit whose last day has passed.
    """
    found = {}

    def add(place, last, text, at):
        if place not in found or (found[place][0] and not last):  # words without a last day are the better proof
            found[place] = (last, clip(text, at), line_at(whole, text, at))
    for _, items in benefits(fact(info, "productBenefitMain")):
        for kind, text in items:
            whole, last, text = text, last_day(text), LEFT_OUT.sub("", text)
            if kind in ("travel", "shield", "phone", "service") or (last and last < today):
                continue
            for place, shows in SPOTS.items():
                hit = re.search(shows, text, re.I)
                if hit and not (place == "abroad" and kind not in ("cash", "points", "part")):
                    add(place, last, text, hit.start())
            fuel, brand, ptt = (re.search(r, text, re.I) for r in (FUEL, OTHER_FUEL, SPOTS["ptt"]))
            if fuel and (brand or not ptt):
                add("fuel", last, text, fuel.start())
            if fuel and not brand and not ptt:
                add("ptt", last, text, fuel.start())
    for place in ("japan", "hongkong"):  # a benefit in every country holds there too
        if "abroad" in found and place not in found:
            found[place] = found["abroad"]
    return found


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


def fee(info):
    """The yearly fee from the second year in baht, or None when the field holds no plain amount."""
    later = yearly(info)[1]
    amount = re.fullmatch(r"([\d,.]+) ?บาท(?:/ปี)?", later)
    return 0 if later == "ไม่มีค่าธรรมเนียม" else float(amount[1].replace(",", "")) if amount else None


def waiver(info):
    """How the yearly fee goes away: (baht to spend in a year or None, times to pay in a year or None). (None, None) when we count the fee."""
    text = re.sub(r"\s+", " ", yearly(info)[2]).split("หรือดำรงเงินฝาก")[0]
    if re.search("ไม่มีการยกเว้น|ไม่สามารถยกเว้น|เงินฝาก|แลกคะแนน|ทั้งบริษัท|ศูนย์การค้า", text):  # never, by deposit, for points, or by spending in certain malls
        return None, None
    spend = re.search(r"(?:ครบ|ถึง|รวมกัน|น้อยกว่า|ตั้งแต่|ใช้จ่าย|ผ่านบัตร|Disney) ?([\d,]+) ?(ล้าน)? ?บาท", text)
    times = re.search(r"(\d+) ?ครั้ง", text)
    if not spend and not times and "ไม่มีการเคลื่อนไหวเป็นเวลา" in text:  # charged only when the card is not used for a year
        return None, 1
    return (int(spend[1].replace(",", "")) * (1_000_000 if spend[2] else 1) if spend else None, int(times[1]) if times else None)


def salary(info):
    """(lowest monthly income in baht or None, whether a salary alone is not enough). Some cards need an invitation or a certain customer group."""
    text = fact(info, "minIncomePerMonthDisplay")
    amount = re.match(r"([\d,]+) ?บาท/เดือน", text)
    limited = info["audience"] != "ไม่มีเงื่อนไขพิเศษ" or not amount or "คู่สัญญาคือนิติบุคคล" in text
    return (int(amount[1].replace(",", "")) if amount else None, limited)


def english(text):
    """Short amounts, such as '15,000 baht a month'. english.json holds the longer texts."""
    for th, en in (("ปีบริบูรณ์ขึ้นไป", "or older"), ("ปีขึ้นไป", "or older"), ("ไม่กำหนด", "Not set"), ("เท่า ของรายได้ต่อเดือน", "times your income"), ("สูงสุด", "Up to"), ("ไม่มีค่าธรรมเนียม", "Free"), ("บาท/เดือน", "baht a month"), ("บาท/งวด", "baht a bill"), ("บาท", "baht"), ("วัน", "days"),
                   ("ปี", "years"), ("ใบ", "cards"), ("เท่าของรายได้", "times your income"), ("ไม่เกิน", "Up to")):
        text = text.replace(th, en)
    return text if not re.search(r"[ก-๙]", text) else None
