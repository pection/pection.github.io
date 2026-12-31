"""The website in docs/08-card-points/: the gallery and one page for each card. The front page is in home.py.

In that folder only cards.css, page.js, calc.js and compare.js are written by hand, and lib/ holds the Atropos library.
"""

import hashlib
import html
import json
import re

from . import calc, english, pictures, store, wiki, words
from .fields import GROUPS, LABELS
from .icons import icon

# In the public copy the code lies inside the website's own folder, as 08-card-points/code/
DOCS = store.ROOT.parent if store.ROOT.name == "code" else store.ROOT.parent / "docs" / "08-card-points"
ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-5 -5 42 42'%3E%3Crect x='-5' y='-5' width='42' "
        "height='42' rx='10' fill='%23dcd3fb'/%3E%3Cpath d='M25.5 10.5A12 12 0 1 0 28 17' fill='none' stroke='%235a1fb8' "
        "stroke-width='4.5' stroke-linecap='round'/%3E%3Cpath d='M27.5 3.5v8.5H19' fill='none' stroke='%235a1fb8' "
        "stroke-width='4.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")
KINDS = {  # the words for "where" in a rule
    "any": ("anywhere", "ทุกที่"), "thailand": ("in Thailand", "ในไทย"), "abroad": ("in another country", "ในต่างประเทศ"),
    "japan": ("in yen", "เป็นเงินเยน"), "hongkong": ("in Hong Kong and Macau", "ในฮ่องกงและมาเก๊า"),
    "siam": ("at Siam Paragon, ICONSIAM and sister malls", "ที่สยามพารากอน ไอคอนสยาม และศูนย์ในเครือ"),
    "shopee": ("at Shopee", "ที่ Shopee"), "online-other": ("at other online shops", "ที่ร้านออนไลน์อื่น"),
    "fuel": ("on fuel", "เติมน้ำมัน"), "ptt": ("on fuel at PTT Station", "เติมน้ำมันที่ PTT Station"),
    "dining": ("in restaurants", "ในร้านอาหาร"), "supermarket": ("in supermarkets", "ในซูเปอร์มาร์เก็ต"),
    "lineman": ("at LINE MAN and LINE Pay", "ที่ LINE MAN และ LINE Pay"),
    "mtl": ("on Muang Thai Life insurance", "ค่าเบี้ยเมืองไทยประกันชีวิต"),
    "coffee": ("at the cafés named below", "ที่ร้านกาแฟที่ระบุด้านล่าง"), "fuel-other": ("at the fuel stations named below", "ที่ปั๊มที่ระบุด้านล่าง"),
    "other": ("in ordinary shops", "ในร้านทั่วไป"),
}


def esc(text):
    return html.escape(text).replace("\n", "<br>")


def t(en, th):
    return f'<span lang="en">{en}</span><span lang="th">{th}</span>'


def in_words(rule):
    """One rule as a sentence in both languages."""
    en_where, th_where = (", ".join(KINDS[w][i] for w in rule["where"]) for i in (0, 1))
    if "percent" in rule:
        en, th = f"{rule['percent']}% back", f"คืน {rule['percent']}%"
    else:
        points, per = rule["points"], rule.get("per", 25)
        thing = ("mile", "ไมล์") if rule.get("unit") == "mile" else ("point", "คะแนน")
        en, th = f"{points} {thing[0]}{'' if points == 1 else 's'} for every {per} baht", f"{points} {thing[1]} ทุก {per} บาท"
    if rule.get("stack"):
        en, th = f"{en} on top", f"เพิ่มอีก {th}"
    if rule.get("up_to"):
        en, th = f"up to {en}", f"สูงสุด {th}"
    en, th = f"{en}, {en_where}", f"{th} {th_where}"
    if "min" in rule:
        en, th = f"{en}, from {rule['min']:,} baht", f"{th} ตั้งแต่ {rule['min']:,} บาท"
    if "each" in rule:
        en, th = f"{en}, for every full {rule['each']:,} baht", f"{th} ทุก {rule['each']:,} บาทเต็ม"
    if "below" in rule:
        en, th = f"{en}, counting only the first {rule['below']:,}", f"{th} คิดเฉพาะ {rule['below']:,} บาทแรก"
    if "above" in rule:
        en, th = f"{en}, counting only the part above {rule['above']:,}", f"{th} คิดเฉพาะส่วนที่เกิน {rule['above']:,}"
    if "cap" in rule:
        unit = ("baht", "บาท") if "percent" in rule else ("points", "คะแนน")
        en, th = f"{en}, at most {rule['cap']:,} {unit[0]} a month", f"{th} ไม่เกิน {rule['cap']:,} {unit[1]} ต่อเดือน"
    if "until" in rule:
        en, th = f"{en}, until {rule['until']}", f"{th} ถึง {rule['until']}"
    return en[0].upper() + en[1:], th


def frame(title, about, body, deep=0, others=""):
    up = "../" * (deep + 1)
    here = "../" * deep
    return f"""<!DOCTYPE html>
<html lang="en" data-p="cards">
<head>
<meta charset="utf-8">
<title>{html.escape(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{html.escape(about)}">
<meta name="theme-color" content="#dcd3fb">
<link rel="icon" href="{ICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Noto+Sans+Thai:wdth,wght@62.5..100,400..900&display=swap">
<link rel="stylesheet" href="{up}site.css">
<link rel="stylesheet" href="{here}lib/atropos/atropos.min.css">
<link rel="stylesheet" href="{here}cards.css">
<script src="{up}lang.js"></script>
<script src="{up}site.js"></script>
</head>
<body>
<header class="nav"><div class="in">
  <a class="main" href="https://pection.github.io/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>{t("Main site", "เว็บหลัก")}</a>
  <div class="brand"><a href="{up}index.html"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M25.5 10.5A12 12 0 1 0 28 17" fill="none" stroke="var(--accent)" stroke-width="4.5" stroke-linecap="round"/><path d="M27.5 3.5v8.5H19" fill="none" stroke="var(--accent)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>ลองทำไมค์</a><b>Card points</b></div>
  <nav aria-label="Pages / หน้า"><a href="{here}index.html#try">{t("Which card?", "ใช้ใบไหนดี")}</a><a href="{here}wiki.html">{t("All cards", "บัตรทั้งหมด")}</a><a href="{here}compare.html">{t("Compare", "เทียบบัตร")}</a><a href="{here}index.html#promos">{t("Offers", "โปรโมชัน")}</a><a href="{here}index.html#how">{t("How it works", "ทำงานอย่างไร")}</a></nav>
  <div class="lang" role="group" aria-label="Language / ภาษา"><button type="button" data-set-lang="en">EN</button><button type="button" data-set-lang="th">ไทย</button></div>
</div></header>

<main>
{body}
</main>
{others}
<footer class="foot"><div class="in"><p>ลองทำไมค์, <a href="https://pection.github.io/">{t("Main site", "เว็บหลัก")}</a></p><p>{t("A study project, not advice from a bank. Read the bank's own terms before you apply or pay.", "โปรเจกต์เพื่อการเรียนรู้ ไม่ใช่คำแนะนำจากธนาคาร อ่านเงื่อนไขของธนาคารก่อนสมัครหรือใช้จ่าย")}</p><p>{t("Card pictures and names belong to the banks and their partners. They come from the Bank of Thailand's public comparison page.", "รูปและชื่อบัตรเป็นของธนาคารและพันธมิตร นำมาจากหน้าเปรียบเทียบสาธารณะของธนาคารแห่งประเทศไทย")}</p></div></footer>
</body>
</html>
"""


TYPES = {"คะแนนสะสม": "Points", "เครดิตเงินคืน": "Money back", "สะสมไมล์": "Air miles", "อื่น ๆ": "Other benefits"}
CITI = ("https://brandinside.asia/uob-2-months-after-transfer-citi/", "Citi's Thai customers moved to UOB in April 2024. The source still lists these cards, so do not plan on applying for one.",
        "ลูกค้าซิตี้ในไทยย้ายไปยูโอบีเมื่อเมษายน 2567 แต่แหล่งข้อมูลยังแสดงบัตรเหล่านี้อยู่ จึงไม่ควรวางแผนสมัครใบเหล่านี้")


class Shop:
    """Everything the pages need about every bank, gathered once."""

    def __init__(self, today, docs=DOCS, root=store.ROOT):
        self.today, self.docs, self.cards, self.names, self.bank_of = today, docs, {}, {}, {}
        self.by_card, self.swaps, self.pictures, self.history, self.promos, self.banks, self.values = {}, {}, {}, [], [], {}, []
        self.dates = {}
        for bank in store.BANKS:
            data = store.load(bank, root)
            if not data["cards"]:
                continue
            rules = calc.load_rules(bank, root)
            self.names |= store.titles(data, rules["names"])
            self.banks[bank] = sorted(data["cards"], key=lambda c: self.names[c].lower())
            self.cards |= data["cards"]
            self.bank_of |= dict.fromkeys(data["cards"], bank)
            self.by_card |= calc.rules_for(data, rules, today)
            self.swaps |= calc.swaps_for(data, rules)
            self.values += rules["value"]
            self.pictures |= pictures.load(bank, root)
            self.history += store.changes(bank, root)
            self.promos += [p | {"bank": bank} for p in calc.load_promos(bank, root) if p["until"] >= today]
            self.dates[bank] = data["data_date"]
        self.history.sort(key=lambda c: c["date"])
        self.order = [c for cards in self.banks.values() for c in cards]

    def name(self, card):
        return self.names[card]

    def title(self, card):
        """The name for a page. A Thai name needs more room between its lines."""
        name, en = html.escape(self.names[card]), english.translate(self.names[card])
        if not re.search("[ก-๙]", name):
            return name
        return f'<span lang="en">{html.escape(en)}</span><span lang="th" class="tall">{name}</span>' if en else f'<span lang="th" class="keep tall">{name}</span>'

    def label(self, card):
        """The name as plain text, for a browser tab or a screen reader. A Thai name stands behind the English one."""
        name, en = self.names[card], english.translate(self.names[card])
        return name if en in (None, name) else f"{en} ({name})"

    def bank(self, card):
        return store.BANKS[self.bank_of[card]][1:]

    def colour(self, card):
        return self.pictures.get(card, {}).get("colour", "#8d86a8")

    def face(self, card, up="", lazy=True, big=False):
        """The picture of a card. A card without one at the source gets a plain drawn one that says so."""
        p = self.pictures.get(card)
        size = " big" if big else ""
        if not p:
            return (f'<span class="face none{size}" style="--tint:{self.colour(card)}"><b>{self.title(card)}</b>'
                    f'<small>{t("The source has no picture", "แหล่งข้อมูลไม่มีรูป")}</small></span>')
        tall = " tall" if p["height"] > p["width"] else ""
        wait = ' loading="lazy"' if lazy else ""
        return (f'<span class="face{tall}{size}" style="--tint:{p["colour"]}"><img src="{up}img/{card}.webp" width="{p["width"]}" '
                f'height="{p["height"]}" alt=""{wait}></span>')

    def offers(self, card):
        """(only for this card or for new customers, open to KBank cards in general)."""
        mine = [p for p in self.promos if p["bank"] == self.bank_of[card]]
        own = [p for p in mine if p["kind"] == "card" and card in p["cards"]]
        return own + [p for p in mine if p["kind"] == "new"], [p for p in mine if p["kind"] == "all"]

    def dated(self, card):
        """Benefits in the official text with a last day that has not passed: [(last day, kind, text)], the first to end first."""
        found = [(words.last_day(text), kind, text) for _, items in words.benefits(words.fact(self.cards[card], "productBenefitMain")) for kind, text in items]
        return sorted((f for f in found if f[0] and f[0] >= self.today), key=lambda f: f[0])

    def best(self, card, many=2):
        mine = self.by_card.get(card, [])
        return ([r for r in mine if "quote" in r] or mine)[:many]


def both(text):
    """Official text, with our English. A line that is new and not translated yet shows its Thai in both languages."""
    en = words.english(text) or english.translate(text)
    return t(esc(en), esc(text)) if en is not None else f'<span lang="th" class="keep">{esc(text)}</span>'


NOTE = t("The source is in Thai only, and the English here is our own translation. The Thai text is the official one. Press ไทย at the top to read it.",
         "ข้อความนี้คัดมาจากแหล่งข้อมูลทางการตามเดิม ฉบับภาษาอังกฤษเป็นคำแปลของเราเอง")


def day(date):
    months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    thai = "ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.".split()
    return f"{date.day} {months[date.month - 1]} {date.year}", f"{date.day} {thai[date.month - 1]} {date.year + 543}"


def ticket(p, shop=None, up=""):
    """One offer, drawn as a ticket. page.js hides it after its last day and writes how many days are left."""
    (en_from, th_from), (en_to, th_to) = day(p["start"]), day(p["until"])
    who = {"new": ("New customers", "ลูกค้าใหม่"), "card": ("Only some cards", "เฉพาะบางบัตร"), "all": ("Card holders", "ผู้ถือบัตร")}[p["kind"]]
    en_bank, th_bank = store.BANKS[p["bank"]][1:]
    seen = "" if p["confirmed"] or p["read"] else f'<p class="unread">{t(f"Seen in a web search of the page of {en_bank}. Open it to read the full conditions.", f"เห็นจากผลค้นหาหน้าของ{th_bank} เปิดอ่านเงื่อนไขเต็มก่อนใช้สิทธิ์")}</p>'
    fan = ""
    if shop and "cards" in p:
        fan = '<div class="fan">' + "".join(f'<a href="{up}cards/{c}.html" aria-label="{html.escape(shop.label(c))}">{shop.face(c, up)}</a>' for c in p["cards"]) + "</div>"
    later = f'<p class="later" data-start="{p["start"]}">{t(f"Starts {en_from}", f"เริ่ม {th_from}")}</p>'
    return f"""<li class="ticket {p['kind']}" data-until="{p['until']}" data-bank="{p['bank']}">
  <p class="when"><b>{t(html.escape(en_bank), th_bank)}<small>{t(*who)}</small></b><span>{icon("clock")}<span class="left">{t(f"until {en_to}", f"ถึง {th_to}")}</span></span></p>
  <h3>{t(html.escape(p['en']), html.escape(p['th']))}</h3>{later}<p>{t(html.escape(p['more_en']), html.escape(p['more_th']))}</p>{fan}
  <p class="dates">{t(f"{en_from} to {en_to}", f"{th_from} – {th_to}")}</p>{seen}
  <a class="more" href="{html.escape(p['url'])}">{t(f"Read it at {html.escape(en_bank)}", f"อ่านที่{th_bank}")}{icon("out")}</a></li>"""


def official(last, kind, text):
    """A benefit with a last day, in the bank's own words."""
    en, th = day(last)
    return f"""<li class="ticket official" data-until="{last}">
  <p class="when"><b>{t(*words.KINDS[kind][:2])}</b><span>{icon("clock")}<span class="left">{t(f"until {en}", f"ถึง {th}")}</span></span></p>
  <p class="said">{both(text)}</p></li>"""


def star(card):
    return (f'<button type="button" class="star" data-star="{card}" aria-pressed="false">{icon("plus")}{icon("check")}'
            f'<span class="off">{t("I have this card", "ฉันมีบัตรนี้")}</span><span class="on">{t("You have this card", "คุณมีบัตรนี้แล้ว")}</span></button>')


def versus(shop, card):
    """The button that puts a card into the comparison. page.js keeps the list in the browser."""
    return (f'<button type="button" class="star versus" data-vs="{card}" aria-pressed="false" aria-label="Compare / เทียบ: {html.escape(shop.label(card))}">{icon("plus")}{icon("check")}'
            f'<span class="off">{t("Compare", "เทียบ")}</span><span class="on">{t("Added", "เลือกแล้ว")}</span></button>')


def gives(shop, card):
    rows = []
    if card not in shop.by_card:
        return f"<p>{t('The official text of this card states no earning rate. Its own words are below.', 'ข้อความทางการของบัตรนี้ไม่ได้บอกอัตราการได้คืน อ่านข้อความของธนาคารด้านล่าง')}</p>"
    for r in shop.by_card.get(card, []):
        en, th = in_words(r)
        if "quote" in r:
            en_quote = english.around(words.fact(shop.cards[card], "productBenefitMain"), r["quote"])
            proof = f'<q>{t(esc(en_quote), esc(r["quote"])) if en_quote else both(r["quote"])}</q>'
            if r.get("star"):
                proof += f'<small>{t("The * points to a condition that the source does not print.", "เครื่องหมาย * หมายถึงเงื่อนไขที่แหล่งข้อมูลไม่ได้พิมพ์ไว้")}</small>'
        elif re.search(r"25\s*บาท\s*(=|รับ( K Point)?)\s*1\s*(คะแนน|Point)", words.fact(shop.cards[card], "productBenefitMain")):
            proof = t("Printed in the benefits of this card.", "เขียนไว้ในสิทธิประโยชน์ของบัตรนี้")
        else:
            proof = t("KBank's general rule, seen in a search result and not yet confirmed on its page.",
                      "กฎทั่วไปของ KBank เห็นจากผลการค้นหา ยังไม่ได้ยืนยันจากหน้าเว็บ")
        rows.append(f"<li><strong>{t(en, th)}</strong>{proof}</li>")
    return f'<ul class="gives">{"".join(rows)}</ul>' if rows else f"<p>{t('No rule holds for this card today.', 'วันนี้ไม่มีกฎที่ใช้ได้กับบัตรนี้')}</p>"


def past(text, today):
    """A mark on a benefit whose last day has passed. page.js shows it on later days without a new build."""
    last = words.last_day(text)
    if not last:
        return ""
    en, th = day(last)
    return f'<b class="past" data-past="{last}"{"" if last < today else " hidden"}>{t(f"This date has passed: {en}", f"เลยวันที่ระบุแล้ว: {th}")}</b>'


def perks(info, today):
    out = []
    for head, items in words.benefits(words.fact(info, "productBenefitMain")):
        if head:
            out.append(f'<h3 class="period">{both(head)}</h3>')
        out.append('<ul class="perks">' + "".join(
            f'<li>{icon(kind)}<div><h3>{t(*words.KINDS[kind][:2])}</h3><p>{both(text)}</p>{past(text, today)}</div></li>' for kind, text in items) + "</ul>")
    return "".join(out)


def tiles(rows):
    return '<dl class="tiles">' + "".join(f"<div><dt>{t(*label)}</dt><dd>{value}</dd></div>" for label, value in rows) + "</dl>"


def full_table(info):
    out = []
    for en, th, rows in GROUPS:
        lines = []
        for key, label, label_th in rows:
            text = words.fact(info, key)
            if key in ("url", "feeurl"):
                shown = "<br>".join(f'<a href="{html.escape(a)}">{html.escape(a)}</a>' for a in text.split("\n") if a)
            else:
                shown = both(text) if text else ""
            if key in info["facts"]:
                lines.append(f"<tr><th>{t(label, label_th)}</th><td>{shown or '–'}</td></tr>")
        out.append(f'<h3>{t(en, th)}</h3><div class="scroll"><table class="facts"><tbody>{"".join(lines)}</tbody></table></div>')
    return "".join(out)


def together(lines):
    """A few official lines as one sentence after the other."""
    return " ".join(both(line) for line in lines)


def fx(text):
    most = re.match(r"ไม่เกิน ([\d.]+)%", text)
    return t(f"Up to {most[1]}%", f"ไม่เกิน {most[1]}%") if most else both(text)


def card_page(shop, card):
    info, name, (bank, bank_th) = shop.cards[card], shop.title(card), shop.bank(card)
    key = shop.bank_of[card]
    first, later, free = words.yearly(info)
    rules_free = words.split_rules(words.fact(info, "primaryHolderAnnualFee"))[1]
    income, who = words.split_rules(words.fact(info, "minIncomePerMonthDisplay"))
    interest = words.split_rules(words.fact(info, "interestPenaltiyServiceFeeAndOtherChargeDisplay"))[0]
    special, general = shop.offers(card)
    dated = shop.dated(card)
    whole = info["name"].replace("\n", " ")
    in_english = english.translate(info["name"])  # only a few longer names have one, such as a card with a new name
    official_name = "" if whole == shop.name(card) else f'<p class="lede">{t(esc(in_english.replace(chr(10), " ")), esc(whole))}</p>' if in_english else f'<p class="lede" lang="th">{esc(whole)}</p>'
    bank_page = words.fact(info, "url").split("\n")[-1]
    link = f'<a class="btn" href="{html.escape(bank_page)}">{t("Card page at " + bank, "หน้าบัตรที่ " + bank)}</a>' if re.match(r"https?://[\w.-]+\.[a-z]{2,}(?:[/:?#]|$)", bank_page) else ""  # one bank typed "uob.co,th"
    gone = f'<p class="gone">{t("No longer listed since " + info["gone"], "ไม่มีในรายการแล้วตั้งแต่ " + info["gone"])}</p>' if info.get("gone") else ""
    changed = [c for c in shop.history if c["card"] == card]
    log = "".join(f"<li><b>{c['date']}</b> {t(*LABELS.get(c['field'], (c['field'], c['field'])))}"
                  f"<del>{both(c['old'])}</del><ins>{both(c['new'])}</ins></li>" for c in reversed(changed))
    log = f'<ol class="log">{log}</ol>' if log else f"<p>{t('None since the first pull on ' + info['first_seen'] + '.', 'ยังไม่มี ตั้งแต่ดึงครั้งแรกเมื่อ ' + info['first_seen'])}</p>"
    own = wiki.own_words(store.ROOT / "wiki" / key / f"{card}.md")
    note = f'<h3>{t("Notes", "บันทึก")}</h3><p>{esc(own)}</p>' if own else ""
    quick = tiles([(("Lowest income", "รายได้ขั้นต่ำ"), both(income)), (("Yearly fee, first year", "ค่ารายปี ปีแรก"), both(first)),
                   (("From year 2", "ปีถัดไป"), both(later))])
    fees = tiles([(("Joining fee", "ค่าธรรมเนียมแรกเข้า"), both(words.fact(info, "primaryHolderEntranceFeeDisplay"))),
                  (("Yearly fee, first year", "ค่ารายปี ปีแรก"), both(first)), (("Yearly fee, from year 2", "ค่ารายปี ปีถัดไป"), both(later)),
                  (("Time without interest", "ปลอดดอกเบี้ยสูงสุด"), both(words.fact(info, "interestFreePeriodDisplay"))),
                  (("Interest if you pay late", "ดอกเบี้ยเมื่อจ่ายไม่ครบ"), t(html.escape(interest.partition("%")[0].strip()) + "% a year", html.escape(interest.partition("%")[0].strip()) + "% ต่อปี")),
                  (("Fee for another currency", "ค่าความเสี่ยงแปลงสกุลเงิน"), fx(words.fact(info, "CostFXRisk")))])
    people = tiles([(("Age", "อายุ"), both(words.fact(info, "primaryAgeOfHolder"))), (("Lowest income", "รายได้ขั้นต่ำ"), both(income)),
                    (("Highest credit line", "วงเงินสูงสุด"), both(words.fact(info, "crditLineMax")))])
    waive = f'<p class="waive">{icon("check")}<span>{together(rules_free)}</span></p>' if free else ""
    rules = "".join(f'<li>{icon("check")}<span>{both(w)}</span></li>' for w in who)
    extra = [w for w in who if not w.startswith("กรณี")]  # for example: only for people with 50 million baht in the bank
    extra = extra if len(" ".join(extra)) < 240 else []
    extra = f'<p class="extra"><b>{t("Also needed", "ต้องมีเพิ่ม")}</b> {together(extra)}</p>' if extra else ""
    limited = "" if info["audience"] == "ไม่มีเงื่อนไขพิเศษ" else f'<p class="limited">{both(info["audience"])}</p>'
    looked = bool(calc.load_promos(key))
    none = f'<p class="nothing">{t("None with a last day in the official data.", "ไม่มีข้อเสนอที่ระบุวันหมดเขตในข้อมูลทางการ")}</p>'
    join = f'<p class="soft">{t("Not every card joins every offer. The bank&#39;s page has the list.", "ไม่ใช่ทุกบัตรที่ร่วมทุกโปร ดูรายชื่อบัตรที่หน้าของธนาคาร")}</p>'
    if not looked:
        join = f'<p>{t("We found no offer with a last day for this company on 30 December 2026.", "ค้นเมื่อ 30 ธันวาคม 2569 ไม่พบโปรโมชันที่มีวันหมดเขตของบริษัทนี้")}</p>'
    if key == "citi":
        gone += f'<p class="gone">{t(html.escape(CITI[1]), CITI[2])} <a href="{CITI[0]}">Brand Inside</a></p>'
    body = f"""<div class="cardpage" style="--tint:{shop.colour(card)}">
<section class="stage"><div class="in">
  <div class="about">
    <p class="crumb"><a href="../wiki.html">{t("All cards", "บัตรทั้งหมด")}</a> / <a href="../wiki.html?bank={key}">{t(bank, bank_th)}</a></p>
    <h1>{name}</h1>
    {official_name}{gone}
    <p class="acts">{star(card)}{versus(shop, card)}{link}</p>
  </div>
  <div class="hold" data-tilt style="view-transition-name:c-{card}">{shop.face(card, "../", False, True)}</div>
  {quick}{extra}
</div></section>
<nav class="tabs" aria-label="{html.escape(shop.label(card))}"><div class="in">
  <a href="#offer">{t("Special offers", "ข้อเสนอพิเศษ")}</a><a href="#benefit">{t("Benefits", "สิทธิประโยชน์")}</a><a href="#promo">{t("Promotions", "โปรโมชัน")}</a><a href="#fee">{t("Fees and who can apply", "ค่าธรรมเนียมและคุณสมบัติผู้สมัคร")}</a><a href="#change">{t("Changes", "การเปลี่ยนแปลง")}</a>
</div></nav>
<section class="part" id="offer"><div class="in"><h2>{t("Special offers", "ข้อเสนอพิเศษ")}</h2>
  {'<ul class="tickets">' + "".join(ticket(p) for p in special) + "".join(official(*d) for d in dated) + "</ul>" if special or dated else ""}{none.replace('class="nothing"', 'class="nothing"' + (" hidden" if special or dated else ""))}</div></section>
<section class="part" id="benefit"><div class="in"><h2>{t("Benefits", "สิทธิประโยชน์")}</h2>
  <h3 class="period">{t("What you get back when you pay", "ได้อะไรคืนเมื่อใช้จ่าย")}</h3>{gives(shop, card)}
  <h3 class="period">{t("Everything the bank lists", "ทั้งหมดที่ธนาคารระบุ ตามข้อความเดิม")}</h3><p class="soft">{NOTE}</p>{perks(info, shop.today)}</div></section>
<section class="part" id="promo"><div class="in"><h2>{t("Promotions", "โปรโมชัน")}</h2>{join}
  {'<ul class="tickets">' + "".join(ticket(p) for p in general) + "</ul>" if looked else ""}{none.replace('class="nothing"', 'class="nothing"' + (" hidden" if general else "")) if looked else ""}</div></section>
<section class="part" id="fee"><div class="in"><h2>{t("Fees", "อัตราค่าธรรมเนียม")}</h2>{fees}{waive}
  <h2 class="second">{t("Who can apply", "คุณสมบัติผู้สมัคร")}</h2>{limited}{people}<ul class="who">{rules}</ul>
  <details><summary>{t("All 41 official facts", "ข้อมูลทางการทั้ง 41 ข้อ")}</summary><p class="soft">{NOTE}</p>{full_table(info)}</details></div></section>
<section class="part" id="change"><div class="in"><h2>{t("Changes", "การเปลี่ยนแปลง")}</h2>{log}{note}
  <p class="soft">{t(f"Facts and picture: Bank of Thailand, reported by {bank}, data of", f"ข้อมูลและรูป: ธนาคารแห่งประเทศไทย รายงานโดย{bank_th} ข้อมูลวันที่")} {shop.dates[key]}</p></div></section>
</div>
<script src="../lib/atropos/atropos.min.js"></script>
<script src="../page.js"></script>"""
    return frame(f"{shop.label(card)}, {bank}", f"Offers, points, fees and who can apply for {shop.label(card)}, from official data of {shop.dates[key]}.", body, 1)


def tile(shop, card):
    info, bank = shop.cards[card], shop.bank(card)
    said = [in_words(r) for r in shop.best(card)]
    if not said:
        kind = words.fact(info, "productBenefitType")
        said = [(TYPES.get(kind, "Benefits"), kind)]
    find = html.escape(f"{shop.label(card)} {info['code']} {info['name']} {info['network']} {bank[0]} {bank[1]}".lower().replace("\n", " "))
    special = [p for p in shop.offers(card)[0] if p["kind"] == "card"]
    flag = f'<b class="flag" data-until="{max(p["until"] for p in special)}">{t("Special offer", "มีข้อเสนอพิเศษ")}</b>' if special else ""
    return f"""<li data-card="{card}" data-find="{find}" data-net="{html.escape(info['network'])}" style="--tint:{shop.colour(card)}">
  <a href="cards/{card}.html"><span class="shelf">{shop.face(card)}</span>{flag}<strong>{shop.title(card)}</strong></a>
  <p>{t("; ".join(s[0] for s in said) or "–", "; ".join(s[1] for s in said) or "–")}</p>
  <p class="fee">{t("Yearly fee from year 2", "ค่ารายปี ปีถัดไป")} <b>{both(words.yearly(info)[1] or "–")}</b></p>{star(card)}{versus(shop, card)}</li>"""


def gallery(shop):
    count = len(shop.cards)
    nets = "".join(f'<button type="button" class="chip" data-net="{html.escape(n)}" aria-pressed="false">{html.escape(n)}</button>'
                   for n in sorted({c["network"] for c in shop.cards.values()}))
    banks = "".join(f'<button type="button" class="chip" data-bank="{b}" aria-pressed="false">{t(*store.BANKS[b][1:])} <small>{len(cards)}</small></button>' for b, cards in shop.banks.items())
    rooms = "".join(f"""<section class="room" id="{b}" data-room="{b}"><h2>{t(*store.BANKS[b][1:])} <small>{len(cards)}</small></h2>
  {f'<p class="soft">{t(html.escape(CITI[1]), CITI[2])} <a href="{CITI[0]}">Brand Inside</a></p>' if b == "citi" else ""}
  <ul class="gallery">{"".join(tile(shop, c) for c in cards)}</ul></section>""" for b, cards in shop.banks.items())
    recent = "".join(f'<li><b>{c["date"]}</b> <a href="cards/{c["card"]}.html">{shop.title(c["card"])}</a>, {t(*LABELS.get(c["field"], (c["field"], c["field"])))}</li>'
                     for c in shop.history[-12:][::-1])
    recent = f'<ol class="log">{recent}</ol>' if recent else f"<p>{t('None yet. The first pull was the start, so there is nothing to compare it with.', 'ยังไม่มี การดึงครั้งแรกคือจุดเริ่มต้น จึงยังไม่มีอะไรให้เทียบ')}</p>"
    body = f"""<section class="sec galleryhead"><div class="in">
  <h1>{t(f"{count} credit cards", f"บัตรเครดิต {count} ใบ")}</h1>
  <p class="lede">{t(f"From {len(shop.banks)} companies in Thailand, as each one reports them to the Bank of Thailand.", f"จาก {len(shop.banks)} บริษัทในไทย ตามที่แต่ละแห่งรายงานให้ธนาคารแห่งประเทศไทย")}</p>
  <div class="tools"><label>{t("Search by name", "ค้นหาชื่อบัตร")}<input type="search" id="find" autocomplete="off"></label>
  <div class="chips">{nets}<button type="button" class="chip" id="mine" aria-pressed="false">{t("Cards I have", "บัตรที่ฉันมี")}</button></div></div>
  <div class="chips banks">{banks}</div>
  <p class="soft" id="count" role="status"></p>
  {rooms}
</div></section>
<section class="sec sheet"><div class="in"><h2>{t("Latest changes", "การเปลี่ยนแปลงล่าสุด")}</h2>{recent}</div></section>
<div class="wallet" id="wallet" hidden><div class="in"><div class="pile"></div><p></p><a class="btn go" href="index.html#try">{t("Which of them should I use?", "จ่ายด้วยใบไหนดี")}</a></div></div>
<script src="page.js"></script>"""
    return frame("All credit cards", f"{count} credit cards from {len(shop.banks)} companies in Thailand, with pictures, benefits, fees and conditions.", body)


def build(today, docs=DOCS, root=store.ROOT):
    from . import compare, home  # they use the parts above
    shop = Shop(today, docs, root)

    def quote(card, text):  # the same words can stand in two different sentences, so the English belongs to the pair
        return text.strip(), english.around(words.fact(shop.cards[card], "productBenefitMain"), text) or text.strip()
    quotes = list(dict.fromkeys(quote(card, r["quote"]) for card, mine in shop.by_card.items() for r in mine if "quote" in r))
    plain = {card: [{k: (v.isoformat() if k == "until" else quotes.index(quote(card, v)) if k == "quote" else v) for k, v in r.items() if k != "cards"} for r in mine]
             for card, mine in shop.by_card.items()}
    shared = {
        "cards": [{"slug": c, "name": shop.title(c), "face": shop.face(c), "rules": plain[c]} for c in shop.order if c in plain],
        "quotes": quotes,
        "perks": [{"key": k, "en": en, "th": th} for k, (en, th, _, _) in words.PERKS.items()],
        "swap": shop.swaps,
        "lounge": {c: v for c in shop.order if (v := words.visits(shop.cards[c], today))},
        "salary": {c: words.salary(shop.cards[c]) for c in shop.order},
        "fee": {c: words.fee(shop.cards[c]) for c in shop.order},
        "waiver": {c: words.waiver(shop.cards[c]) for c in shop.order if words.fee(shop.cards[c])},
        "spots": {c: {place: [last.isoformat() if last else "", text, en or text] for place, (last, text, en) in
                      (words.spots(shop.cards[c], today) | words.treats(shop.cards[c], today)).items()}
                  for c in shop.order},
        "places": [{"key": k, "en": en, "th": th, "kinds": kinds} for k, (kinds, en, th) in calc.PLACES.items()],
    }
    store.write(docs / "cards.js", "// Written by `card-points build`.\nconst WIKI = " + json.dumps(shared, ensure_ascii=False, indent=1) + ";\n")
    store.write(docs / "compare-cards.js", compare.data(shop))
    stamps = {name: hashlib.sha256((docs if name in ("cards.js", "compare-cards.js") else DOCS).joinpath(name).read_bytes()).hexdigest()[:8]
              for name in ("cards.js", "compare-cards.js", "page.js", "calc.js", "compare.js", "cards.css")}

    def save(file, page):
        """A new script gets a new address, so that a browser never runs an old one from its cache on a new page."""
        store.write(docs / file, re.sub(r'(?<=[/"])(cards\.js|compare-cards\.js|page\.js|calc\.js|compare\.js|cards\.css)"', lambda m: f'{m[1]}?v={stamps[m[1]]}"', page))
    save("index.html", home.page(shop))
    save("wiki.html", gallery(shop))
    save("compare.html", compare.page(shop))
    for card in shop.cards:
        save(f"cards/{card}.html", card_page(shop, card))
    return shop
