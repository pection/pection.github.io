"""The page that puts two to four cards next to each other. compare.js draws the comparison from cards.js and compare-cards.js."""

import json

from . import calc, words
from .icons import PATHS
from .site import both, day, esc, frame, fx, t, together


def data(shop):
    """What the comparison needs and cards.js does not hold. Most cards share their words, so each text is stored once."""
    texts = {}

    def number(text):
        return texts.setdefault(text, len(texts))
    cards = {}
    for card in shop.order:
        info = shop.cards[card]
        said = [both(words.yearly(info)[0]), both(words.fact(info, "primaryHolderEntranceFeeDisplay")), fx(words.fact(info, "CostFXRisk")),
                both(words.fact(info, "interestFreePeriodDisplay")), together(words.split_rules(words.fact(info, "primaryHolderAnnualFee"))[1])]
        offers = [[p["until"].isoformat(), number(t(esc(p["en"]), esc(p["th"]))), number(t(*(f"until {d}" if i == 0 else f"ถึง {d}" for i, d in enumerate(day(p["until"])))))]
                  for p in shop.offers(card)[0] if p["kind"] == "card"]  # an offer for new customers often names other cards of the bank
        cards[card] = [[number(s) for s in said], offers]
    icons = {k: PATHS[k] for k in (*calc.PLACES, *words.PERKS, "points", "miles", "cash", "nofee", "clock", "check", "star", "abroad")}
    return ("// Written by `card-points build`.\nconst MORE = "
            + json.dumps({"texts": list(texts), "cards": cards, "icons": icons}, ensure_ascii=False, indent=0) + ";\n")


def page(shop):
    choice = "".join(f'<li data-card="{c}" data-find="{esc(" ".join([shop.label(c), shop.cards[c]["network"], *shop.bank(c)]).lower())}"><button type="button" class="pick" data-put="{c}">'
                     f'{shop.face(c)}<b>{shop.title(c)}</b><small class="firmname">{t(*shop.bank(c))}</small></button></li>' for c in shop.order if not shop.cards[c].get("gone"))
    worths = "".join(f'<option value="{v["baht"]}">{v["baht"]:.2f}</option>' for v in shop.values)
    box = '<label class="spend"><span>{}</span><input type="number" inputmode="numeric" min="0" max="10000000" step="any" name="{}" value="{}"></label>'
    body = f"""<section class="sec comparehead"><div class="in">
  <h1>{t("Compare cards", "เทียบบัตร")}</h1>
  <p class="lede">{t("Put two to four cards next to each other and see where each one gives more.", "วางบัตรสองถึงสี่ใบข้างกัน แล้วดูว่าใบไหนให้มากกว่าในเรื่องไหน")}</p>
  <ul class="rivals" id="rivals"></ul>
  <div class="empty" id="empty" hidden></div>
</div></section>
<section class="sec sheet comparison" id="results" hidden><div class="in">
  <form class="stakes" id="stakes">
    {box.format(t("One payment, in baht", "จ่ายหนึ่งครั้ง (บาท)"), "amount", 1000)}
    {box.format(t("In a month, in baht", "ใช้ต่อเดือน (บาท)"), "monthly", 15000)}
    <label class="spend"><span>{t("One point is worth, in baht", "หนึ่งคะแนนมีค่า (บาท)")}</span><select name="point">{worths}</select></label>
  </form>
  <div id="vs"></div>
  <p class="soft">{t("Everything here comes from the official text of each card. “Not in its text” means that the bank does not name it there, so ask the bank before you decide.", "ข้อมูลทั้งหมดมาจากข้อความทางการของแต่ละบัตร คำว่า “ไม่มีในข้อความ” หมายถึงธนาคารไม่ได้ระบุไว้ตรงนั้น ควรถามธนาคารก่อนตัดสินใจ")}</p>
</div></section>
<dialog class="detail chooser" id="chooser" aria-label="Choose a card / เลือกบัตร">
  <div class="choosehead"><label class="seek"><input type="search" id="choose" autocomplete="off" aria-label="Search by name / ค้นหาชื่อบัตร" placeholder="PASSION, JCB, Shopee"></label><button type="button" class="btn" data-shut>{t("Close", "ปิด")}</button></div>
  <ul class="deck">{choice}</ul>
  <p class="soft" id="nochoice" hidden>{t("No card fits. Try a shorter word.", "ไม่พบบัตร ลองใช้คำที่สั้นลง")}</p>
</dialog>
<noscript><div class="in"><p>{t("The comparison needs JavaScript.", "การเปรียบเทียบต้องใช้ JavaScript")}</p></div></noscript>
<script src="lib/atropos/atropos.min.js"></script>
<script src="calc.js"></script>
<script src="cards.js"></script>
<script src="compare-cards.js"></script>
<script src="page.js"></script>
<script src="compare.js"></script>"""
    return frame("Compare credit cards", "Put two to four Thai credit cards next to each other: money back, points, miles, fees and benefits, from the official text of each card.", body)
