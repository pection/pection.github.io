"""The front page: the wall of cards, the picker with its answer, and the offers. The text below them is in about.html."""

from pathlib import Path

from . import calc
from .icons import icon
from .site import DOCS, frame, t, ticket

CODE = "https://github.com/pection/pection.github.io/tree/main/kickstart-project/08-card-points/code"
WALL = [["visa-platinum", "mtl-platinum", "jcb-gold", "onesiam-infinite", "tu-gold"],
        ["kbank-shopee", "visa-the-wisdom-infinite", "kbank-line-points", "visa-passion", "bdms-gold"],
        ["up-classic", "amway-platinum", "visa-gold", "mtl-pinkgold", "jcb-classic"]]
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
    cards = shop.data["cards"]
    facts = sum(len(c["facts"]) for c in cards.values())
    wall = "".join('<div class="lane">' + "".join(f'<a href="cards/{c}.html" tabindex="-1">{shop.face(c, lazy=False)}</a>'
                                                  for c in lane if c in cards) + "</div>" for lane in WALL)
    deck = "".join(f'<li data-find="{shop.name(c).lower()}"><button type="button" class="pick" data-star="{c}" aria-pressed="false">'
                   f'{shop.face(c)}<i>{icon("check")}</i><b>{shop.name(c)}</b></button></li>' for c in shop.order if not cards[c].get("gone"))
    places = "".join(f'<label class="place"><input type="radio" name="place" value="{key}"{" checked" if key == "dining" else ""}>'
                     f'<span>{icon(key)}{t(en, th)}</span></label>' for key, (_, en, th) in calc.PLACES.items())
    sums = "".join(f'<button type="button" class="chip" data-sum="{n}">{n:,}</button>' for n in (300, 1000, 5000, 30000))
    points = "".join(f'<label class="worth"><input type="radio" name="point" value="{v["baht"]}"{"" if i else " checked"}>'
                     f'<span><b class="num">{v["baht"]:.2f}</b>{t(v["en"], v["th"])}</span></label>' for i, v in enumerate(shop.rules["value"]))
    own = [p for p in shop.promos if p["kind"] != "all"]
    general = [p for p in shop.promos if p["kind"] == "all"]
    body = f"""<section class="hero show" id="top"><div class="in">
  <div class="say">
    <h1>Card points</h1>
    <p class="lede">{t("I am about to pay. Which card gives the most back?", "กำลังจะจ่ายเงิน ใช้บัตรใบไหนได้คืนมากที่สุด")}</p>
    <p class="soft">{t(f"All {len(cards)} KBank credit cards in one wiki: pictures, offers, benefits, fees and who can apply. The next pull updates it and remembers what changed.", f"รวมบัตรเครดิตกสิกรไทยทั้ง {len(cards)} ใบไว้ในวิกิเดียว มีรูป ข้อเสนอพิเศษ สิทธิประโยชน์ ค่าธรรมเนียม และคุณสมบัติผู้สมัคร ดึงครั้งต่อไปจะอัปเดตให้และจำไว้ว่าอะไรเปลี่ยน")}</p>
    <p class="acts"><a class="btn go" href="#try">{t("Pick my cards", "เลือกบัตรของฉัน")}</a><a class="btn" href="wiki.html">{t("See all cards", "ดูบัตรทั้งหมด")}</a><a class="btn" href="{CODE}">{t("Code", "โค้ด")}</a></p>
  </div>
  <div class="wall" aria-hidden="true"><div class="lanes">{wall}</div></div>
</div></section>

<section class="desk" id="try"><div class="in">
  <div class="top"><h2>{t("Which one should I use?", "จ่ายด้วยใบไหนดี")}</h2><p>{t("Tap the cards you hold. With none chosen, all of them compete.", "แตะบัตรที่คุณมี ถ้ายังไม่เลือกเลย จะเทียบให้ทุกใบ")}</p></div>
  <form class="bench" id="ask">
    <div class="hand">
      <header><h3>{t("Your cards", "บัตรของคุณ")}</h3><label class="seek"><input type="search" id="seek" autocomplete="off" aria-label="Search by name / ค้นหาชื่อบัตร" placeholder="PASSION, JCB, Shopee"></label></header>
      <ul class="deck">{deck}</ul>
      <div class="chosen"><div class="pile" id="pile"></div><p id="held" role="status"></p><button type="button" class="btn" id="clear" hidden>{t("Empty the wallet", "ล้างกระเป๋า")}</button></div>
    </div>
    <div class="pay">
      <fieldset><legend>{t("Where do you pay?", "จ่ายที่ไหน")}</legend><div class="places">{places}</div></fieldset>
      <div class="sum"><label><span>{t("Amount in baht", "ยอดเงิน (บาท)")}</span><input name="amount" type="number" inputmode="decimal" min="0" max="10000000" step="any" value="1000"></label><div class="chips">{sums}</div></div>
      <fieldset><legend>{t("What is one point worth to you?", "หนึ่งคะแนนมีค่ากี่บาทสำหรับคุณ")}</legend><div class="worths">{points}</div></fieldset>
    </div>
    <div class="answer" id="answer" aria-live="polite"></div>
  </form>
</div></section>

<section class="sec"><div class="in">
  <dl class="metrics">
    <div><dt>{t("KBank cards, with official pictures of " + str(len(shop.pictures)), "บัตรกสิกรไทย มีรูปทางการ " + str(len(shop.pictures)) + " ใบ")}</dt><dd class="num">{len(cards)}</dd></div>
    <div><dt>{t("facts about them, each with the day it was first seen", "ข้อมูลของบัตรทั้งหมด แต่ละข้อมีวันที่เห็นครั้งแรก")}</dt><dd class="num">{facts:,}</dd></div>
    <div><dt>{t("facts that disagreed with the official Excel file, checked on 30 December 2026", "ข้อมูลที่ไม่ตรงกับไฟล์ Excel ทางการ ตรวจเมื่อ 30 ธันวาคม 2569")}</dt><dd class="num">0</dd></div>
  </dl>
</div></section>

<section class="sec sheet" id="promos"><div class="in">
  <div class="top"><h2>{t("Offers that end soon", "โปรที่มีวันหมดเขต")}</h2><p>{t("An offer leaves this page by itself after its last day.", "โปรไหนหมดเขต จะหายจากหน้านี้เอง")}</p></div>
  <ul class="tickets">{"".join(ticket(p, shop) for p in own + general)}</ul>
  <p class="nothing" hidden>{t("None that we know of today.", "วันนี้ยังไม่พบ")}</p>
</div></section>

{(Path(__file__).parent / "about.html").read_text("utf-8").replace('<section class="sec sheet" id="how">', '<section class="sec" id="how">').replace(' style="--ground:var(--paper)"', "")}
<script src="calc.js"></script>
<script src="cards.js"></script>
<script src="page.js"></script>"""
    return frame("Card points", "Which credit card gives the most back? All KBank cards with pictures, offers, fees and conditions, in English and Thai.", body, 0, others())
