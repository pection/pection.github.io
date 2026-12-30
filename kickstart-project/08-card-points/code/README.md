# Card points

"I am about to pay. Which card gives the most back?" This project keeps official facts and pictures of 288 credit cards from 16 companies in Thailand in a wiki, updates them when you ask, remembers what changed, and turns points into baht.

"กำลังจะจ่ายเงิน ใช้บัตรใบไหนได้คืนมากที่สุด" โปรเจกต์นี้เก็บข้อมูลทางการและรูปของบัตรเครดิต 288 ใบจาก 16 บริษัทในไทยไว้ในวิกิ อัปเดตเมื่อสั่ง จำได้ว่าอะไรเปลี่ยน และแปลงคะแนนเป็นบาท

Website / เว็บ: [pection.github.io/kickstart-project/08-card-points](https://pection.github.io/kickstart-project/08-card-points/). The wiki / วิกิ: [`wiki/`](wiki/)

## Run / วิธีรัน

```bash
uv run card-points update                   # all 16 companies: pull the newest facts and pictures, log what changed, rebuild wiki and pages / ดึงข้อมูลล่าสุด
uv run card-points --bank uob update        # one company / บริษัทเดียว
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

The [Bank of Thailand's comparison page](https://app.bot.or.th/1213/MCPD/ProductApp/Credit). Each company reports its own cards there, and most wiki pages link to the company's page for that card. The [terms of the site](https://www.bot.or.th/th/terms-and-condition.html), point 1, allow using, downloading and copying the data. The Bank of Thailand does not promise that it is correct.

[หน้าเปรียบเทียบของธนาคารแห่งประเทศไทย](https://app.bot.or.th/1213/MCPD/ProductApp/Credit) ซึ่งแต่ละบริษัทเป็นผู้รายงานข้อมูลเอง [เงื่อนไขของเว็บ](https://www.bot.or.th/th/terms-and-condition.html)ข้อ 1 อนุญาตให้ใช้ ดาวน์โหลด และทำสำเนาข้อมูลได้ แต่ ธปท. ไม่รับรองความถูกต้อง

The pictures come from the same page. They and the card names belong to the banks and their partners. All 288 cards have one.

รูปบัตรมาจากหน้าเดียวกัน รูปและชื่อบัตรเป็นของธนาคารและพันธมิตร มีรูปครบทั้ง 288 ใบ

## Offers / โปรโมชัน

The official data has no monthly offers, and KBank's site refuses programs. So offers, for KBank only so far, are written by hand in [`promos/kbank.toml`](promos/kbank.toml), each with its last day and a link to KBank's page. All of them were seen in web searches only. Open the page, read it, then set `confirmed = true`. The website hides an offer after its last day.

ข้อมูลทางการไม่มีโปรโมชันรายเดือน และเว็บ KBank ไม่รับโปรแกรม จึงเขียนโปรไว้เอง (ตอนนี้มีแค่ KBank) ใน [`promos/kbank.toml`](promos/kbank.toml) พร้อมวันสิ้นสุดและลิงก์ ทั้งหมดเห็นจากผลการค้นหาเท่านั้น ให้เปิดอ่านหน้าจริงก่อน แล้วเปลี่ยนเป็น `confirmed = true` เว็บจะซ่อนโปรเองเมื่อหมดเขต

## What an update does / การอัปเดตทำอะไร

- A changed fact gets a new date, and the old text goes to `data/<bank>-changes.jsonl` and to the page of the card. / ข้อมูลที่เปลี่ยนจะได้วันที่ใหม่ ส่วนข้อความเดิมเก็บไว้ในบันทึก
- A card that disappears keeps its page, marked with the date. / บัตรที่หายไปยังมีหน้าอยู่ พร้อมวันที่ที่หายไป
- Your words under "Notes" in `wiki/<bank>/*.md` are never overwritten. / ข้อความใต้ "บันทึก" ไม่ถูกเขียนทับ
- Each company stands alone: when one gives no data, the others are still saved. / ถ้าบริษัทหนึ่งไม่มีข้อมูลมา ที่เหลือยังบันทึกตามปกติ
- A pull with too few cards or missing fields is refused, and the old wiki stays. / ถ้าข้อมูลมาไม่ครบ จะไม่บันทึก และวิกิเดิมยังอยู่
- A rule whose sentence is gone from the official text is switched off and listed. / กฎที่ประโยคอ้างอิงหายไปจะถูกปิดและแจ้งให้ตรวจ

## Filter the cards / กรองบัตร

On the front page, choose places, benefits such as a lounge or coffee, and companies. A card stays when its official text names everything you chose, and when it belongs to one of the chosen companies. The words of the bank stand under the card. `SPOTS` and `PERKS` in `words.py` hold the words that stand for each place and each benefit.

ที่หน้าแรก เลือกร้าน สิทธิ์ เช่น เลานจ์หรือกาแฟ และบริษัทได้หลายข้อ บัตรจะเหลืออยู่เมื่อข้อความทางการระบุครบทุกข้อที่เลือก และเป็นของบริษัทใดบริษัทหนึ่งที่เลือก ใต้บัตรมีข้อความของธนาคารให้อ่าน คำที่ใช้แทนแต่ละที่และแต่ละสิทธิ์อยู่ใน `SPOTS` และ `PERKS` ของ `words.py`

## Best value first / เรียงตามความคุ้ม

Type an amount, and the best card for it appears right below. The cards are sorted by the baht they give back at the places you chose. The list can also be sorted by lounge visits a year or by yearly fee. The rates are in `rules/<bank>.toml`, each with the sentence it was read from. 203 of the 288 cards have one. "At most" means that the text says "up to", or does not name the shops. When the source does not say what a point is worth, the page shows the number of points only.

ใส่ยอดเงิน แล้วบัตรที่คุ้มที่สุดจะขึ้นใต้ช่องนั้นทันที บัตรเรียงตามเงินที่ได้คืนจากที่ที่เลือก หรือเรียงตามจำนวนครั้งที่เข้าเลานจ์ต่อปีหรือค่ารายปีก็ได้ อัตราอยู่ใน `rules/<bank>.toml` พร้อมประโยคที่อ่านมา มีครบ 203 จาก 288 ใบ คำว่า "ไม่เกิน" หมายถึงข้อความเขียนว่า "สูงสุด" หรือไม่ได้บอกชื่อร้าน ถ้าแหล่งข้อมูลไม่ได้บอกมูลค่าคะแนน หน้าเว็บจะแสดงแค่จำนวนคะแนน

## Details of a card / รายละเอียดบัตร

Click a card on the front page to see what it gives back for the amount, its lounge visits, its yearly fee and the words of the bank. Press "I have this card" on the ones you own, and the answer at the bottom compares only those. The list stays in your browser.

คลิกบัตรที่หน้าแรกเพื่อดูว่ายอดนั้นได้คืนเท่าไร เข้าเลานจ์ได้กี่ครั้ง ค่ารายปี และข้อความของธนาคาร กด "ฉันมีบัตรนี้" กับบัตรที่คุณถือ แล้วคำตอบด้านล่างจะเทียบเฉพาะบัตรเหล่านั้น รายการเก็บอยู่ในเบราว์เซอร์ของคุณ

Design, results and failures / การออกแบบ ผลลัพธ์ และสิ่งที่พลาด: [DESIGN.md](DESIGN.md)
