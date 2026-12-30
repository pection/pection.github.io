# Card points

"I am about to pay. Which card gives the most back?" This project keeps official facts and pictures of every KBank credit card in a wiki, updates them when you ask, remembers what changed, and turns points into baht.

"กำลังจะจ่ายเงิน ใช้บัตรใบไหนได้คืนมากที่สุด" โปรเจกต์นี้เก็บข้อมูลทางการและรูปของบัตรเครดิตกสิกรไทยทุกใบไว้ในวิกิ อัปเดตเมื่อสั่ง จำได้ว่าอะไรเปลี่ยน และแปลงคะแนนเป็นบาท

Website / เว็บ: [pection.github.io/kickstart-project/08-card-points](https://pection.github.io/kickstart-project/08-card-points/). The wiki / วิกิ: [`wiki/kbank/`](wiki/kbank/README.md)

## Run / วิธีรัน

```bash
uv run card-points update                   # pull the newest facts and pictures, log what changed, rebuild wiki and pages / ดึงข้อมูลล่าสุด
uv run card-points which 1200 --at fuel     # which card for this payment? / ใช้บัตรใบไหน
uv run card-points check                    # rules and offers that need a person / กฎและโปรที่ต้องให้คนตรวจ
uv run card-points build                    # rebuild the pages without the internet / สร้างหน้าใหม่โดยไม่ใช้เน็ต
uv run card-points banks                    # the 16 companies that the source knows / รายชื่อผู้ออกบัตรในแหล่งข้อมูล
uv run card-points open                     # open the website / เปิดเว็บ
uv run python -m card_points.measure        # compare with the official Excel file / เทียบกับไฟล์ Excel ทางการ
uv run pytest
```

To see only your own cards, write `my-cards.toml` in this folder. Git ignores it. Never put a card number in it.

ถ้าอยากดูเฉพาะบัตรของตัวเอง ให้เขียนไฟล์ `my-cards.toml` ในโฟลเดอร์นี้ git จะไม่เก็บไฟล์นี้ และห้ามใส่เลขบัตร

```toml
cards = ["visa-passion", "mc-titanium"]
```

## Where the facts come from / ข้อมูลมาจากไหน

The [Bank of Thailand's comparison page](https://app.bot.or.th/1213/MCPD/ProductApp/Credit). KBank reports its own cards there, and each wiki page links to KBank's page for that card. The [terms of the site](https://www.bot.or.th/th/terms-and-condition.html), point 1, allow using, downloading and copying the data. The Bank of Thailand does not promise that it is correct.

[หน้าเปรียบเทียบของธนาคารแห่งประเทศไทย](https://app.bot.or.th/1213/MCPD/ProductApp/Credit) ซึ่งกสิกรไทยเป็นผู้รายงานข้อมูลเอง [เงื่อนไขของเว็บ](https://www.bot.or.th/th/terms-and-condition.html)ข้อ 1 อนุญาตให้ใช้ ดาวน์โหลด และทำสำเนาข้อมูลได้ แต่ ธปท. ไม่รับรองความถูกต้อง

The pictures come from the same page. They and the card names belong to KBank and its partners.

รูปบัตรมาจากหน้าเดียวกัน รูปและชื่อบัตรเป็นของกสิกรไทยและพันธมิตร

## Offers / โปรโมชัน

The official data has no monthly offers, and KBank's site refuses programs. So offers are written by hand in [`promos/kbank.toml`](promos/kbank.toml), each with its last day and a link to KBank's page. All of them were seen in web searches only. Open the page, read it, then set `confirmed = true`. The website hides an offer after its last day.

ข้อมูลทางการไม่มีโปรโมชันรายเดือน และเว็บ KBank ไม่รับโปรแกรม จึงเขียนโปรไว้เองใน [`promos/kbank.toml`](promos/kbank.toml) พร้อมวันสิ้นสุดและลิงก์ ทั้งหมดเห็นจากผลการค้นหาเท่านั้น ให้เปิดอ่านหน้าจริงก่อน แล้วเปลี่ยนเป็น `confirmed = true` เว็บจะซ่อนโปรเองเมื่อหมดเขต

## What an update does / การอัปเดตทำอะไร

- A changed fact gets a new date, and the old text goes to `data/kbank-changes.jsonl` and to the page of the card. / ข้อมูลที่เปลี่ยนจะได้วันที่ใหม่ ส่วนข้อความเดิมเก็บไว้ในบันทึก
- A card that disappears keeps its page, marked with the date. / บัตรที่หายไปยังมีหน้าอยู่ พร้อมวันที่ที่หายไป
- Your words under "Notes" in `wiki/kbank/*.md` are never overwritten. / ข้อความใต้ "บันทึก" ไม่ถูกเขียนทับ
- A pull with too few cards or missing fields is refused, and the old wiki stays. / ถ้าข้อมูลมาไม่ครบ จะไม่บันทึก และวิกิเดิมยังอยู่
- A rule whose sentence is gone from the official text is switched off and listed. / กฎที่ประโยคอ้างอิงหายไปจะถูกปิดและแจ้งให้ตรวจ

## Add a bank / เพิ่มธนาคาร

Find its number with `uv run card-points banks`, add one line to `BANKS` in `store.py`, and write `rules/<bank>.toml` and `promos/<bank>.toml`. The website shows KBank only so far, so its titles need a change too.

Design, results and failures / การออกแบบ ผลลัพธ์ และสิ่งที่พลาด: [DESIGN.md](DESIGN.md)
