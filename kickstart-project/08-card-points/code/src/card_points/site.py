"""The website in docs/08-card-points/: the gallery and one page for each card. The front page is in home.py.

In that folder only cards.css, page.js and calc.js are written by hand.
"""

import html
import json
import re

from . import calc, pictures, store, wiki, words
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
}


def esc(text):
    return html.escape(text).replace("\n", "<br>")


def t(en, th):
    return f'<span lang="en">{en}</span><span lang="th">{th}</span>'


def in_words(rule):
    """One rule as a sentence in both languages."""
    en_where, th_where = KINDS[rule["where"][0]]
    if "percent" in rule:
        en, th = f"{rule['percent']}% back", f"คืน {rule['percent']}%"
    else:
        points = rule["points"]
        en, th = f"{points} point{'' if points == 1 else 's'} for every 25 baht", f"{points} คะแนน ทุก 25 บาท"
    if rule.get("stack"):
        en, th = f"{en} on top", f"เพิ่มอีก {th}"
    if rule.get("up_to"):
        en, th = f"up to {en}", f"สูงสุด {th}"
    en, th = f"{en}, {en_where}", f"{th} {th_where}"
    if "min" in rule:
        en, th = f"{en}, from {rule['min']:,} baht", f"{th} ตั้งแต่ {rule['min']:,} บาท"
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
<link rel="stylesheet" href="{here}cards.css">
<script src="{up}lang.js"></script>
<script src="{up}site.js"></script>
</head>
<body>
<header class="nav"><div class="in">
  <a class="main" href="https://pection.github.io/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>{t("Main site", "เว็บหลัก")}</a>
  <div class="brand"><a href="{up}index.html"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M25.5 10.5A12 12 0 1 0 28 17" fill="none" stroke="var(--accent)" stroke-width="4.5" stroke-linecap="round"/><path d="M27.5 3.5v8.5H19" fill="none" stroke="var(--accent)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>ลองทำไมค์</a><b>Card points</b></div>
  <nav aria-label="Pages / หน้า"><a href="{here}index.html#try">{t("Which card?", "ใช้ใบไหนดี")}</a><a href="{here}wiki.html">{t("All cards", "บัตรทั้งหมด")}</a><a href="{here}index.html#promos">{t("Offers", "โปรโมชัน")}</a><a href="{here}index.html#how">{t("How it works", "ทำงานอย่างไร")}</a></nav>
  <div class="lang" role="group" aria-label="Language / ภาษา"><button type="button" data-set-lang="en">EN</button><button type="button" data-set-lang="th">ไทย</button></div>
</div></header>

<main>
{body}
</main>
{others}
<footer class="foot"><div class="in"><p>ลองทำไมค์, <a href="https://pection.github.io/">{t("Main site", "เว็บหลัก")}</a></p><p>{t("A study project, not advice from a bank. Read the bank's own terms before you apply or pay.", "โปรเจกต์เพื่อการเรียนรู้ ไม่ใช่คำแนะนำจากธนาคาร อ่านเงื่อนไขของธนาคารก่อนสมัครหรือใช้จ่าย")}</p><p>{t("Card pictures and names belong to KBank and its partners. They come from the Bank of Thailand's public comparison page.", "รูปและชื่อบัตรเป็นของกสิกรไทยและพันธมิตร นำมาจากหน้าเปรียบเทียบสาธารณะของธนาคารแห่งประเทศไทย")}</p></div></footer>
</body>
</html>
"""


class Shop:
    """Everything the pages need about one bank, gathered once."""

    def __init__(self, bank, data, history, rules, promos, today, docs):
        self.bank, self.data, self.history, self.rules, self.docs = bank, data, history, rules, docs
        self.by_card = calc.rules_for(data, rules, today)
        self.promos = [p for p in promos if p["until"] >= today]
        self.pictures = pictures.load(bank)
        self.order = sorted(data["cards"], key=lambda c: self.name(c).lower())

    def name(self, card):
        return self.rules["names"].get(card, self.data["cards"][card]["code"])

    def colour(self, card):
        return self.pictures.get(card, {}).get("colour", "#8d86a8")

    def face(self, card, up="", lazy=True, big=False):
        """The picture of a card. Two cards have none at the source, so they get a plain drawn one that says so."""
        p = self.pictures.get(card)
        size = " big" if big else ""
        if not p:
            return (f'<span class="face none{size}" style="--tint:{self.colour(card)}"><b>{html.escape(self.name(card))}</b>'
                    f'<small>{t("The source has no picture", "แหล่งข้อมูลไม่มีรูป")}</small></span>')
        tall = " tall" if p["height"] > p["width"] else ""
        wait = ' loading="lazy"' if lazy else ""
        return (f'<span class="face{tall}{size}" style="--tint:{p["colour"]}"><img src="{up}img/{card}.webp" width="{p["width"]}" '
                f'height="{p["height"]}" alt=""{wait}></span>')

    def offers(self, card):
        """(only for this card or for new customers, open to KBank cards in general)."""
        own = [p for p in self.promos if p["kind"] == "card" and card in p["cards"]]
        return own + [p for p in self.promos if p["kind"] == "new"], [p for p in self.promos if p["kind"] == "all"]

    def best(self, card, many=2):
        mine = self.by_card.get(card, [])
        return ([r for r in mine if "quote" in r] or mine)[:many]


def both(text):
    """An official amount, with English when it is short enough to translate safely."""
    en = words.english(text)
    return t(html.escape(en), html.escape(text)) if en else f'<span lang="th" class="keep">{esc(text)}</span>'


def day(date):
    months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    thai = "ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.".split()
    return f"{date.day} {months[date.month - 1]} {date.year}", f"{date.day} {thai[date.month - 1]} {date.year + 543}"


def ticket(p, shop=None, up=""):
    """One offer, drawn as a ticket. page.js hides it after its last day and writes how many days are left."""
    (en_from, th_from), (en_to, th_to) = day(p["start"]), day(p["until"])
    who = {"new": ("New customers", "ลูกค้าใหม่"), "card": ("Only some cards", "เฉพาะบางบัตร"), "all": ("KBank cards", "บัตร KBank")}[p["kind"]]
    seen = "" if p["confirmed"] else f'<p class="unread">{t("Seen in a web search of KBank&#39;s page. Open it to read the full conditions.", "เห็นจากผลค้นหาหน้าของ KBank เปิดอ่านเงื่อนไขเต็มก่อนใช้สิทธิ์")}</p>'
    fan = ""
    if shop and "cards" in p:
        fan = '<div class="fan">' + "".join(f'<a href="{up}cards/{c}.html" aria-label="{html.escape(shop.name(c))}">{shop.face(c, up)}</a>' for c in p["cards"]) + "</div>"
    return f"""<li class="ticket {p['kind']}" data-until="{p['until']}">
  <p class="when"><b>{t(*who)}</b><span>{icon("clock")}<span class="left">{t(f"until {en_to}", f"ถึง {th_to}")}</span></span></p>
  <h3>{t(html.escape(p['en']), html.escape(p['th']))}</h3><p>{t(html.escape(p['more_en']), html.escape(p['more_th']))}</p>{fan}
  <p class="dates">{t(f"{en_from} to {en_to}", f"{th_from} – {th_to}")}</p>{seen}
  <a class="more" href="{html.escape(p['url'])}">{t("Read it at KBank", "อ่านที่ KBank")}{icon("out")}</a></li>"""


def star(card):
    return (f'<button type="button" class="star" data-star="{card}" aria-pressed="false">{icon("plus")}{icon("check")}'
            f'<span class="off">{t("Put in my wallet", "เก็บเข้ากระเป๋า")}</span><span class="on">{t("In my wallet", "อยู่ในกระเป๋าแล้ว")}</span></button>')


def gives(shop, card):
    rows = []
    for r in shop.by_card.get(card, []):
        en, th = in_words(r)
        if "quote" in r:
            proof = f'<q lang="th" class="keep">{esc(r["quote"])}</q>'
            if r.get("star"):
                proof += f'<small>{t("The * points to a condition that the source does not print.", "เครื่องหมาย * หมายถึงเงื่อนไขที่แหล่งข้อมูลไม่ได้พิมพ์ไว้")}</small>'
        elif re.search(r"25\s*บาท\s*(=|รับ( K Point)?)\s*1\s*(คะแนน|Point)", calc.text_of(shop.data, card)):
            proof = t("Printed in the benefits of this card.", "เขียนไว้ในสิทธิประโยชน์ของบัตรนี้")
        else:
            proof = t("KBank's general rule, seen in a search result and not yet confirmed on its page.",
                      "กฎทั่วไปของ KBank เห็นจากผลการค้นหา ยังไม่ได้ยืนยันจากหน้าเว็บ")
        rows.append(f"<li><strong>{t(en, th)}</strong>{proof}</li>")
    return f'<ul class="gives">{"".join(rows)}</ul>' if rows else f"<p>{t('No rule holds for this card today.', 'วันนี้ไม่มีกฎที่ใช้ได้กับบัตรนี้')}</p>"


def perks(info):
    out = []
    for head, items in words.benefits(words.fact(info, "productBenefitMain")):
        if head:
            out.append(f'<h3 class="period"><span lang="th" class="keep">{esc(head)}</span></h3>')
        out.append('<ul class="perks">' + "".join(
            f'<li>{icon(kind)}<div><h3>{t(*words.KINDS[kind][:2])}</h3><p lang="th" class="keep">{esc(text)}</p></div></li>' for kind, text in items) + "</ul>")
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
                shown = f'<span lang="th" class="keep">{esc(text)}</span>' if text else ""
            if key in info["facts"]:
                lines.append(f"<tr><th>{t(label, label_th)}</th><td>{shown or '–'}</td></tr>")
        out.append(f'<h3>{t(en, th)}</h3><div class="scroll"><table class="facts"><tbody>{"".join(lines)}</tbody></table></div>')
    return "".join(out)


def card_page(shop, card):
    info, name = shop.data["cards"][card], html.escape(shop.name(card))
    first, later, free = words.yearly(info)
    income, who = words.split_rules(words.fact(info, "minIncomePerMonthDisplay"))
    interest = words.split_rules(words.fact(info, "interestPenaltiyServiceFeeAndOtherChargeDisplay"))[0]
    special, general = shop.offers(card)
    bank_page = words.fact(info, "url").split("\n")[-1]
    link = f'<a class="btn" href="{html.escape(bank_page)}">{t("Card page at KBank", "หน้าบัตรที่ KBank")}</a>' if bank_page else ""
    gone = f'<p class="gone">{t("No longer listed since " + info["gone"], "ไม่มีในรายการแล้วตั้งแต่ " + info["gone"])}</p>' if info.get("gone") else ""
    changed = [c for c in shop.history if c["card"] == card]
    log = "".join(f"<li><b>{c['date']}</b> {t(*LABELS.get(c['field'], (c['field'], c['field'])))}"
                  f"<del>{esc(c['old'])}</del><ins>{esc(c['new'])}</ins></li>" for c in reversed(changed))
    log = f'<ol class="log">{log}</ol>' if log else f"<p>{t('None since the first pull on ' + info['first_seen'] + '.', 'ยังไม่มี ตั้งแต่ดึงครั้งแรกเมื่อ ' + info['first_seen'])}</p>"
    own = wiki.own_words(store.ROOT / "wiki" / shop.bank / f"{card}.md")
    note = f'<h3>{t("Notes", "บันทึก")}</h3><p>{esc(own)}</p>' if own else ""
    quick = tiles([(("Lowest income", "รายได้ขั้นต่ำ"), both(income)), (("Yearly fee, first year", "ค่ารายปี ปีแรก"), both(first)),
                   (("From year 2", "ปีถัดไป"), both(later))])
    fees = tiles([(("Joining fee", "ค่าธรรมเนียมแรกเข้า"), both(words.fact(info, "primaryHolderEntranceFeeDisplay"))),
                  (("Yearly fee, first year", "ค่ารายปี ปีแรก"), both(first)), (("Yearly fee, from year 2", "ค่ารายปี ปีถัดไป"), both(later)),
                  (("Time without interest", "ปลอดดอกเบี้ยสูงสุด"), both(words.fact(info, "interestFreePeriodDisplay"))),
                  (("Interest if you pay late", "ดอกเบี้ยเมื่อจ่ายไม่ครบ"), t(html.escape(interest.partition("%")[0].strip()) + "% a year", html.escape(interest.partition("%")[0].strip()) + "% ต่อปี")),
                  (("Fee for another currency", "ค่าความเสี่ยงแปลงสกุลเงิน"), t("Up to 2.5%", "ไม่เกิน 2.5%") if "ไม่เกิน 2.5%" in words.fact(info, "CostFXRisk") else both(words.fact(info, "CostFXRisk")))])
    people = tiles([(("Age", "อายุ"), both(words.fact(info, "primaryAgeOfHolder"))), (("Lowest income", "รายได้ขั้นต่ำ"), both(income)),
                    (("Highest credit line", "วงเงินสูงสุด"), both(words.fact(info, "crditLineMax")))])
    waive = f'<p class="waive">{icon("check")}<span lang="th" class="keep">{esc(free)}</span></p>' if free else ""
    rules = "".join(f'<li>{icon("check")}<span lang="th" class="keep">{esc(w)}</span></li>' for w in who)
    extra = " ".join(w for w in who if not w.startswith("กรณี"))  # for example: only for people with 50 million baht in the bank
    extra = f'<p class="extra"><b>{t("Also needed", "ต้องมีเพิ่ม")}</b> <span lang="th" class="keep">{esc(extra)}</span></p>' if extra else ""
    limited = "" if info["audience"] == "ไม่มีเงื่อนไขพิเศษ" else f'<p class="limited"><span lang="th" class="keep">{esc(info["audience"])}</span></p>'
    none = f'<p class="nothing">{t("None that we know of today.", "วันนี้ยังไม่พบ")}</p>'
    join = f'<p class="soft">{t("Not every card joins every offer. KBank&#39;s page has the list.", "ไม่ใช่ทุกบัตรที่ร่วมทุกโปร ดูรายชื่อบัตรที่หน้าของ KBank")}</p>'
    body = f"""<div class="cardpage" style="--tint:{shop.colour(card)}">
<section class="stage"><div class="in">
  <div class="about">
    <p class="crumb"><a href="../wiki.html">{t("All cards", "บัตรทั้งหมด")}</a></p>
    <h1>{name}</h1>
    <p class="lede"><span lang="th" class="keep">{esc(info['name'].replace(chr(10), ' '))}</span></p>{gone}
    <p class="acts">{star(card)}{link}</p>
  </div>
  <div class="hold" data-tilt style="view-transition-name:c-{card}">{shop.face(card, "../", False, True)}</div>
  {quick}{extra}
</div></section>
<nav class="tabs" aria-label="{name}"><div class="in">
  <a href="#offer">{t("Special offers", "ข้อเสนอพิเศษ")}</a><a href="#benefit">{t("Benefits", "สิทธิประโยชน์")}</a><a href="#promo">{t("Promotions", "โปรโมชัน")}</a><a href="#fee">{t("Fees and who can apply", "ค่าธรรมเนียมและคุณสมบัติผู้สมัคร")}</a><a href="#change">{t("Changes", "การเปลี่ยนแปลง")}</a>
</div></nav>
<section class="part" id="offer"><div class="in"><h2>{t("Special offers", "ข้อเสนอพิเศษ")}</h2>
  {'<ul class="tickets">' + "".join(ticket(p) for p in special) + "</ul>" if special else ""}{none.replace('class="nothing"', 'class="nothing"' + (" hidden" if special else ""))}</div></section>
<section class="part" id="benefit"><div class="in"><h2>{t("Benefits", "สิทธิประโยชน์")}</h2>
  <h3 class="period">{t("What you get back when you pay", "ได้อะไรคืนเมื่อใช้จ่าย")}</h3>{gives(shop, card)}
  <h3 class="period">{t("Everything the bank lists, in its own words", "ทั้งหมดที่ธนาคารระบุ ตามข้อความเดิม")}</h3>{perks(info)}</div></section>
<section class="part" id="promo"><div class="in"><h2>{t("Promotions", "โปรโมชัน")}</h2>{join}
  <ul class="tickets">{"".join(ticket(p) for p in general)}</ul>{none.replace('class="nothing"', 'class="nothing"' + (" hidden" if general else ""))}</div></section>
<section class="part" id="fee"><div class="in"><h2>{t("Fees", "อัตราค่าธรรมเนียม")}</h2>{fees}{waive}
  <h2 class="second">{t("Who can apply", "คุณสมบัติผู้สมัคร")}</h2>{limited}{people}<ul class="who">{rules}</ul>
  <details><summary>{t("All 41 official facts", "ข้อมูลทางการทั้ง 41 ข้อ")}</summary>{full_table(info)}</details></div></section>
<section class="part" id="change"><div class="in"><h2>{t("Changes", "การเปลี่ยนแปลง")}</h2>{log}{note}
  <p class="soft">{t("Facts and picture: Bank of Thailand, reported by KBank, data of", "ข้อมูลและรูป: ธนาคารแห่งประเทศไทย รายงานโดยกสิกรไทย ข้อมูลวันที่")} {shop.data['data_date']}</p></div></section>
</div>
<script src="../page.js"></script>"""
    return frame(f"{shop.name(card)}, KBank", f"Offers, points, fees and who can apply for {shop.name(card)}, from official data of {shop.data['data_date']}.", body, 1)


def gallery(shop):
    rows = []
    for card in shop.order:
        info, name = shop.data["cards"][card], shop.name(card)
        said = [in_words(r) for r in shop.best(card)]
        find = html.escape(f"{name} {info['code']} {info['name']} {info['network']}".lower().replace("\n", " "))
        special = [p for p in shop.offers(card)[0] if p["kind"] == "card"]
        flag = f'<b class="flag" data-until="{max(p["until"] for p in special)}">{t("Special offer", "มีข้อเสนอพิเศษ")}</b>' if special else ""
        rows.append(f"""<li data-card="{card}" data-find="{find}" data-net="{html.escape(info['network'])}" style="--tint:{shop.colour(card)}">
  <a href="cards/{card}.html"><span class="shelf">{shop.face(card)}</span>{flag}<strong>{html.escape(name)}</strong></a>
  <p>{t("; ".join(s[0] for s in said) or "–", "; ".join(s[1] for s in said) or "–")}</p>
  <p class="fee">{t("Yearly fee from year 2", "ค่ารายปี ปีถัดไป")} <b>{both(words.yearly(info)[1])}</b></p>{star(card)}</li>""")
    nets = sorted({c["network"] for c in shop.data["cards"].values()})
    chips = "".join(f'<button type="button" class="chip" data-net="{html.escape(n)}" aria-pressed="false">{html.escape(n)}</button>' for n in nets)
    recent = "".join(f'<li><b>{c["date"]}</b> <a href="cards/{c["card"]}.html">{html.escape(shop.name(c["card"]))}</a>, {t(*LABELS.get(c["field"], (c["field"], c["field"])))}</li>'
                     for c in shop.history[-12:][::-1])
    recent = f'<ol class="log">{recent}</ol>' if recent else f"<p>{t('None yet. The first pull was the start, so there is nothing to compare it with.', 'ยังไม่มี การดึงครั้งแรกคือจุดเริ่มต้น จึงยังไม่มีอะไรให้เทียบ')}</p>"
    count = len(shop.data["cards"])
    body = f"""<section class="sec galleryhead"><div class="in">
  <h1>{t(f"{count} KBank cards", f"บัตรกสิกรไทย {count} ใบ")}</h1>
  <p class="lede">{t("Put the ones you hold in your wallet. Then ask which one to pay with.", "เก็บใบที่คุณมีเข้ากระเป๋า แล้วถามได้เลยว่าจ่ายด้วยใบไหนดี")}</p>
  <div class="tools"><label>{t("Search by name", "ค้นหาชื่อบัตร")}<input type="search" id="find" autocomplete="off"></label>
  <div class="chips">{chips}<button type="button" class="chip" id="mine" aria-pressed="false">{t("My wallet", "กระเป๋าของฉัน")}</button></div></div>
  <p class="soft" id="count" role="status"></p>
  <ul class="gallery">{"".join(rows)}</ul>
</div></section>
<section class="sec sheet"><div class="in"><h2>{t("Latest changes", "การเปลี่ยนแปลงล่าสุด")}</h2>{recent}</div></section>
<div class="wallet" id="wallet" hidden><div class="in"><div class="pile"></div><p></p><a class="btn go" href="index.html#try">{t("Which one should I use?", "จ่ายด้วยใบไหนดี")}</a></div></div>
<script src="cards.js"></script>
<script src="page.js"></script>"""
    return frame("KBank cards", f"{count} KBank credit cards with pictures, offers, fees and conditions.", body)


def build(bank, data, history, rules, today, docs=DOCS, promos=None):
    from . import home  # home.py uses the parts above
    shop = Shop(bank, data, history, rules, calc.load_promos(bank) if promos is None else promos, today, docs)
    plain = {card: [{k: (v.isoformat() if k == "until" else v) for k, v in r.items() if k not in ("cards", "quote")} for r in mine]
             for card, mine in shop.by_card.items()}
    shared = {
        "data_date": data["data_date"], "pulled": data["pulled"],
        "cards": [{"slug": c, "name": shop.name(c), "face": shop.face(c), "rules": plain[c]} for c in shop.order if c in plain],
        "places": [{"key": k, "kinds": kinds} for k, (kinds, _, _) in calc.PLACES.items()],
    }
    store.write(docs / "cards.js", "// Written by `card-points build`.\nconst WIKI = " + json.dumps(shared, ensure_ascii=False, indent=1) + ";\n")
    store.write(docs / "index.html", home.page(shop))
    store.write(docs / "wiki.html", gallery(shop))
    for card in data["cards"]:
        store.write(docs / "cards" / f"{card}.html", card_page(shop, card))
