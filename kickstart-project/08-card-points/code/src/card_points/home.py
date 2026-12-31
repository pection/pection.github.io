"""The front page: the wall of cards, the picker with its answer, and the offers. The text below them is in about.html."""

from pathlib import Path

from . import calc, store, words
from .icons import icon
from .site import DOCS, esc, frame, t, ticket, versus

CODE = "https://github.com/pection/pection.github.io/tree/main/kickstart-project/08-card-points/code"
WALL = [["visa-platinum", "ttb-absolute", "krungsri-jcb-ultimate", "onesiam-infinite", "tu-gold"],
        ["kbank-shopee", "uob-zenith-vs", "kbank-line-points", "visa-passion", "ktc-071-ktc-bcsk-plat-vc"],
        ["up-classic", "cardx-beyond", "visa-gold", "mtl-pinkgold", "bbl-01-infinite-card"]]
OTHERS = [  # folder, colours, name, text
    ("", "home", "ลองทำไมค์", "All projects on one page", "รวมทุกโปรเจกต์ในหน้าเดียว"),
    ("01-mini-harness", "harness", "Mini harness", "The code that turns a model into an agent", "โค้ดที่ทำให้โมเดลกลายเป็น agent"),
    ("02-ai-radar", "radar", "AI radar", "Daily news, and one basic lesson a day", "ข่าวรายวัน และบทเรียนพื้นฐานวันละเรื่อง"),
    ("03-agent-camp", "camp", "Agent camp", "Nine lessons in RAG and agents, planned", "เก้าบทเรียน RAG และ agent ที่วางแผนไว้"),
    ("04-mac-monitor", "monitor", "Mac monitor", "Watch the Mac for 0.1% of a core", "เฝ้าดู Mac โดยใช้ 0.1% ของหนึ่งคอร์"),
    ("05-stock-zones", "stock", "Stock zones", "Do lines on a price chart mean anything?", "เส้นบนกราฟหุ้นมีความหมายจริงไหม"),
    ("06-video-maker", "video", "Video maker", "From product facts to an honest video, planned", "จากข้อมูลสินค้าเป็นวิดีโอที่ตรงไปตรงมา วางแผนไว้"),
    ("07-paper-lab", "lab", "Paper lab", "One new paper a week, one step a day", "งานวิจัยใหม่สัปดาห์ละเรื่อง วันละหนึ่งขั้น"),
    ("diary", "diary", t("Diary", "ไดอารี่"), "What was read, tried and broken", "อ่านอะไร ลองอะไร อะไรพัง"),
]


def others():
    """Only the projects that lie next to this one, so the public copy never links to an unpublished page."""
    return '<nav class="others" aria-label="Other pages / หน้าอื่น">' + "".join(
        f'<a data-p="{look}" href="../{folder + "/" if folder else ""}index.html"><strong>{name}</strong><span>{t(en, th)}</span></a>'
        for folder, look, name, en, th in OTHERS if (DOCS.parent / folder).exists()) + "</nav>"


def page(shop):
    cards = shop.cards
    facts = sum(len(c["facts"]) for c in cards.values())
    wall = "".join('<div class="lane">' + "".join(f'<a href="cards/{c}.html" tabindex="-1">{shop.face(c, lazy=False)}</a>'
                                                  for c in lane if c in cards) + "</div>" for lane in WALL)
    deck = "".join(f'<li data-card="{c}" data-bank="{shop.bank_of[c]}" data-find="{esc(" ".join([shop.label(c), cards[c]["network"], *shop.bank(c)]).lower())}"><button type="button" class="pick" data-open="{c}" aria-haspopup="dialog">'
                   f'{shop.face(c)}<i>{icon("check")}</i><b>{shop.title(c)}</b><small class="firmname">{t(*shop.bank(c))}</small><span class="gain"></span><span class="why"></span></button>{versus(shop, c)}</li>' for c in shop.order if not cards[c].get("gone"))
    places = "".join(f'<label class="place"><input type="checkbox" name="place" value="{key}">'
                     f'<span>{icon(key)}{t(en, th)}<small class="num"></small></span></label>' for key, (_, en, th) in calc.PLACES.items() if key not in ("other", "coffee"))
    sorts = "".join(f'<label class="place firm"><input type="radio" name="sort" value="{key}"{" checked" if key == "back" else ""}><span>{icon(look)}{t(en, th)}</span></label>'
                    for key, look, en, th in (("back", "cash", "Most money back", "ได้คืนมากสุด"), ("points", "points", "Most points", "ได้คะแนนมากสุด"),
                                              ("miles", "miles", "Most airline miles", "ได้ไมล์มากสุด"), ("lounge", "lounge", "Most lounge visits", "เข้าเลานจ์ได้มากสุด"),
                                              ("fee", "nofee", "Lowest yearly fee", "ค่ารายปีต่ำสุด")))
    perks = "".join(f'<label class="place firm"><input type="checkbox" name="perk" value="{key}"><span>{icon(key)}{t(en, th)}<small class="num"></small></span></label>'
                    for key, (en, th, _, _) in words.PERKS.items())
    firms = "".join(f'<label class="place firm"><input type="checkbox" name="bank" value="{b}"><span>{t(*store.BANKS[b][1:])}<small class="num"></small></span></label>'
                    for b in shop.banks)
    sums = "".join(f'<button type="button" class="chip" data-sum="{n}">{n:,}</button>' for n in (300, 1000, 5000, 30000))
    points = "".join(f'<label class="worth"><input type="radio" name="point" value="{v["baht"]}"{"" if i else " checked"}>'
                     f'<span><b class="num">{v["baht"]:.2f}</b>{t(v["en"], v["th"])}</span></label>' for i, v in enumerate(shop.values))
    rooms = "".join(f'<li><a href="wiki.html?bank={b}"><span class="fan3">{"".join(shop.face(c) for c in [x for x in mine if x in shop.pictures][:3])}</span>'
                    f'<strong>{t(*store.BANKS[b][1:])}</strong><b class="num">{len(mine)}</b></a></li>' for b, mine in shop.banks.items())
    offers = sorted(shop.promos, key=lambda p: (p["until"], list(shop.banks).index(p["bank"])))
    givers = [b for b in shop.banks if any(p["bank"] == b for p in offers)]
    by_bank = "".join(f'<button type="button" class="chip" data-giver="{b}" aria-pressed="false">{t(*store.BANKS[b][1:])} <small class="num">{sum(p["bank"] == b for p in offers)}</small></button>' for b in givers)
    pay = "".join(f'<button type="button" class="chip" data-low="{low}" data-high="{high}" aria-pressed="false">{low:,}–{high:,}</button>'
                  for low, high in ((0, 15000), (0, 30000), (0, 50000), (30000, 50000), (40000, 50000), (50000, 100000)))

    def between(value=""):
        """Two amounts for the lowest salary that a card asks for."""
        box = '<label class="spend"><span>{}</span><input type="number" inputmode="numeric" min="0" max="10000000" step="any" name="{}" placeholder="{}" value="{}"></label>'
        return '<div class="between">' + box.format(t("From", "ตั้งแต่"), "low", "0", "") + box.format(t("To, your salary", "ถึง เงินเดือนของคุณ"), "high", "", value) + "</div>"
    shop_kinds = {"online": ("Online shops", "ร้านออนไลน์"), "other": ("Everything else in Thailand", "อย่างอื่นในไทย"), "abroad": ("In another country", "ต่างประเทศ"), "fuel": ("Fuel", "เติมน้ำมัน")}
    spends = "".join(f'<label class="spend"><span>{icon(key)}{t(*shop_kinds.get(key, calc.PLACES[key][1:]))}</span><input type="number" inputmode="numeric" min="0" max="10000000" step="any" data-spend="{key}" value="{baht}"></label>'
                     for key, baht in (("dining", 3000), ("supermarket", 3000), ("fuel", 2000), ("online", 2000), ("shopee", 0), ("abroad", 0), ("other", 5000)))
    wishes = "".join(f'<label class="place firm"><input type="checkbox" name="wish" value="{key}"><span>{icon(key)}{t(en, th)}</span></label>' for key, (en, th, _, _) in words.PERKS.items())
    body = f"""<section class="hero show" id="top"><div class="in">
  <div class="say">
    <h1>Card points</h1>
    <p class="lede">{t("I am about to pay. Which card gives the most back?", "กำลังจะจ่ายเงิน ใช้บัตรใบไหนได้คืนมากที่สุด")}</p>
    <p class="soft">{t(f"{len(cards)} credit cards from {len(shop.banks)} companies in Thailand in one wiki: pictures, benefits, fees and who can apply. The next pull updates it and remembers what changed.", f"รวมบัตรเครดิต {len(cards)} ใบจาก {len(shop.banks)} บริษัทในไทยไว้ในวิกิเดียว มีรูป สิทธิประโยชน์ ค่าธรรมเนียม และคุณสมบัติผู้สมัคร ดึงครั้งต่อไปจะอัปเดตให้และจำไว้ว่าอะไรเปลี่ยน")}</p>
    <p class="acts"><a class="btn go" href="#match">{t("Find my matching card", "หาบัตรที่เหมาะกับฉัน")}</a><a class="btn" href="wiki.html">{t(f"See all {len(cards)} cards", f"ดูบัตรทั้ง {len(cards)} ใบ")}</a><a class="btn" href="#try">{t("Filter the cards", "กรองหาบัตร")}</a><a class="btn" href="compare.html">{t("Compare cards", "เทียบบัตร")}</a></p>
  </div>
  <div class="wall" id="wall"><div class="lanes" aria-hidden="true">{wall}</div><button type="button" class="btn hush" id="hush" hidden></button></div>
</div></section>

<section class="desk" id="match"><div class="in">
  <div class="top"><h2>{t("Find your matching card", "หาบัตรที่เหมาะกับคุณ")}</h2><p>{t("Type your salary and what you spend in a normal month. We count the baht back in a year, take away the yearly fee, and put the best card first.", "ใส่เงินเดือนและยอดที่ใช้จ่ายในเดือนปกติ เราคิดเงินที่ได้คืนทั้งปี หักค่ารายปี แล้วเรียงใบที่คุ้มที่สุดไว้ก่อน")}</p></div>
  <form class="quiz" id="quiz">
    <div class="asks">
      <fieldset><legend>1. {t("Your monthly salary", "เงินเดือนของคุณ")}</legend>
        {between(30000)}
        <p class="soft note">{t("Baht a month. Type a “from” amount to leave out the cards made for lower salaries.", "บาทต่อเดือน ใส่ช่อง “ตั้งแต่” ถ้าไม่อยากเห็นบัตรสำหรับรายได้ต่ำกว่านั้น")}</p>
        <p class="soft note" data-floor hidden></p></fieldset>
      <fieldset><legend>2. {t("What you spend in a month", "ยอดใช้จ่ายต่อเดือน")}</legend>
        <p class="soft note">{t("These numbers are only an example. Change them to yours.", "ตัวเลขนี้เป็นแค่ตัวอย่าง เปลี่ยนเป็นของคุณได้เลย")}</p>
        <div class="spends">{spends}</div></fieldset>
      <fieldset><legend>3. {t("What it must have, if anything", "สิทธิ์ที่ต้องมี ถ้าไม่มีข้ามได้")}</legend><div class="firms">{wishes}</div></fieldset>
    </div>
    <div class="found" id="matched" aria-live="polite"></div>
  </form>
</div></section>

<section class="sec" id="banks"><div class="in">
  <div class="top"><h2>{t("Pick a company", "เลือกดูตามบริษัท")}</h2></div>
  <ul class="banktiles">{rooms}</ul>
</div></section>

<section class="desk" id="try"><div class="in">
  <div class="top"><h2>{t("Which card should I use?", "จ่ายด้วยบัตรใบไหนดี")}</h2><p>{t("Choose where you pay and what you want, such as a lounge or coffee. The cards change with it, and only those with everything you chose stay. Tap a card to see its details.", "เลือกว่าจ่ายที่ไหนและอยากได้อะไร เช่น เลานจ์หรือกาแฟ บัตรจะเปลี่ยนตาม และเหลือเฉพาะใบที่มีครบทุกข้อ แตะบัตรเพื่อดูรายละเอียด")}</p></div>
  <form class="bench" id="ask">
    <div class="filters">
      <fieldset class="value"><legend>{t("How much will you pay?", "จะจ่ายเท่าไร")}</legend>
        <div class="sum"><label><span>{t("Amount in baht", "ยอดเงิน (บาท)")}</span><input name="amount" type="number" inputmode="decimal" min="0" max="10000000" step="any" value="1000"></label><div class="chips">{sums}</div></div>
        <button type="button" class="best" id="best" aria-live="polite" hidden></button></fieldset>
      <fieldset class="value"><legend>{t("What is your monthly salary?", "เงินเดือนเท่าไร")}</legend>
        <p class="soft note">{t("Baht a month. You see the cards whose lowest salary is between the two amounts. Leave both empty to see all cards.", "บาทต่อเดือน แสดงบัตรที่ขอรายได้ขั้นต่ำอยู่ระหว่างสองจำนวนนี้ เว้นว่างทั้งสองช่องเพื่อดูทุกใบ")}</p>
        {between()}
        <div class="chips">{pay}</div><p class="soft note" data-floor hidden></p><p class="soft note" id="paynote" hidden></p></fieldset>
      <fieldset><legend>{t("Which cards come first?", "เรียงบัตรแบบไหนก่อน")}</legend><div class="firms">{sorts}</div><p class="soft note" id="sortnote" hidden></p></fieldset>
      <fieldset><legend>{t("Where do you pay?", "จ่ายที่ไหน")}</legend><div class="places">{places}</div></fieldset>
      <fieldset><legend>{t("What do you want from it?", "อยากได้สิทธิ์อะไร")}</legend><div class="firms">{perks}</div></fieldset>
      <fieldset><legend>{t("Which company?", "บัตรของบริษัทไหน")}</legend><div class="firms">{firms}</div></fieldset>
      <a class="btn go jump" href="#hand" id="jump"></a>
    </div>
    <div class="hand" id="hand">
      <header><h3 id="fits" role="status"></h3><button type="button" class="btn" id="reset" hidden>{t("Clear filters", "ล้างตัวกรอง")}</button><label class="seek"><input type="search" id="seek" autocomplete="off" aria-label="Search by name / ค้นหาชื่อบัตร" placeholder="PASSION, JCB, Shopee"></label></header>
      <ul class="deck">{deck}</ul>
      <p class="soft" id="nofit" hidden>{t("No card names all of these in its official text. Take one filter away.", "ไม่มีบัตรที่ข้อความทางการระบุครบทุกข้อ ลองเอาตัวกรองออกหนึ่งข้อ")}</p>
      <p class="soft note">{t("The filter reads the official text of each card. Some of these are free, others are a discount or need a certain spend, so read the words under the card. A card that does not name a place can still earn its normal points there.", "ตัวกรองอ่านจากข้อความทางการของแต่ละบัตร บางสิทธิ์ฟรี บางสิทธิ์เป็นส่วนลดหรือต้องมียอดใช้จ่ายก่อน จึงควรอ่านข้อความใต้บัตร บัตรที่ไม่ได้ระบุร้านนั้นไว้อาจยังได้คะแนนตามปกติ")}</p>
      <div class="chosen"><div class="pile" id="pile"></div><p id="held" role="status"></p><button type="button" class="btn" id="clear" hidden>{t("Remove them all", "เอาออกทั้งหมด")}</button></div>
    </div>
    <div class="pay">
      <fieldset><legend>{t("What is one point worth to you?", "หนึ่งคะแนนมีค่ากี่บาทสำหรับคุณ")}</legend><div class="worths">{points}</div><p class="soft note">{t("The same value is used for the points of every company. One mile counts as two points, as KTC and American Express exchange them.", "ใช้มูลค่าเดียวกันกับคะแนนของทุกบริษัท หนึ่งไมล์นับเป็นสองคะแนน ตามอัตราแลกของ KTC และ American Express")}</p></fieldset>
    </div>
    <div class="answer" id="answer" aria-live="polite"></div>
  </form>
  <dialog class="detail" id="detail" aria-labelledby="detailname"></dialog>
</div></section>

<section class="sec"><div class="in">
  <dl class="metrics">
    <div><dt>{t(f"credit cards from {len(shop.banks)} companies, with official pictures of {len(shop.pictures)}", f"บัตรเครดิตจาก {len(shop.banks)} บริษัท มีรูปทางการ {len(shop.pictures)} ใบ")}</dt><dd class="num">{len(cards)}</dd></div>
    <div><dt>{t("facts about them, each with the day it was first seen", "ข้อมูลของบัตรทั้งหมด แต่ละข้อมีวันที่เห็นครั้งแรก")}</dt><dd class="num">{facts:,}</dd></div>
    <div><dt>{t("facts that disagreed with the official Excel file, checked on 30 December 2026. Both are blank on the web page", "ข้อมูลที่ไม่ตรงกับไฟล์ Excel ทางการ ตรวจเมื่อ 30 ธันวาคม 2569 ทั้งสองข้อเว้นว่างบนหน้าเว็บ")}</dt><dd class="num">2</dd></div>
  </dl>
</div></section>

<section class="sec sheet" id="promos"><div class="in">
  <div class="top"><h2>{t("Offers that end soon", "โปรที่มีวันหมดเขต")}</h2><p>{t(f"From {len(givers)} companies, the first to end comes first. An offer leaves this page by itself after its last day.", f"จาก {len(givers)} บริษัท ใบที่หมดเขตก่อนอยู่ก่อน โปรไหนหมดเขตจะหายจากหน้านี้เอง")}</p></div>
  <div class="chips givers">{by_bank}</div>
  <ul class="tickets">{"".join(ticket(p, shop) for p in offers)}</ul>
  <p class="acts"><button type="button" class="btn" id="moreoffers" hidden></button></p>
  <p class="nothing" hidden>{t("None that we know of today.", "วันนี้ยังไม่พบ")}</p>
</div></section>

{(Path(__file__).parent / "about.html").read_text("utf-8").replace('<section class="sec sheet" id="how">', '<section class="sec" id="how">').replace(' style="--ground:var(--paper)"', "")}
<script src="calc.js"></script>
<script src="cards.js"></script>
<script src="page.js"></script>"""
    return frame("Card points", f"{len(cards)} credit cards from {len(shop.banks)} companies in Thailand, with pictures, benefits, fees and conditions, in English and Thai.", body, 0, others())
