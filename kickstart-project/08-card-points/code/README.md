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

The official data has few monthly offers. So 45 offers of 14 companies are written by hand in `promos/<bank>.toml`, each with its last day and a link to the company's page. On 30 December 2026 we read 32 of them on those pages (`read = true`). The sites of KBank, Bangkok Bank and ttb did not answer our program, so their 13 offers were only seen in a web search. We found none for Bank of China, and Citi cards are now UOB cards. After checking an offer by hand, set `confirmed = true`. An offer leaves the site by itself after its last day.

ข้อมูลทางการมีโปรโมชันรายเดือนน้อย จึงเขียนโปร 45 รายการของ 14 บริษัทไว้เองใน `promos/<bank>.toml` พร้อมวันสิ้นสุดและลิงก์ไปหน้าของบริษัท เมื่อ 30 ธันวาคม 2569 เราอ่าน 32 รายการจากหน้าเหล่านั้น (`read = true`) ส่วนเว็บของ KBank ธนาคารกรุงเทพ และ ttb ไม่ตอบโปรแกรมของเรา โปร 13 รายการของสามแห่งนี้จึงเห็นจากผลการค้นหาเท่านั้น ไม่พบโปรของธนาคารแห่งประเทศจีน และบัตรซิตี้ย้ายไปยูโอบีแล้ว เมื่อตรวจเองแล้วให้เปลี่ยนเป็น `confirmed = true` โปรที่หมดเขตจะหายจากเว็บเอง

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

## Find your matching card / หาบัตรที่เหมาะกับคุณ

Type a salary, what you spend in a normal month at seven kinds of places, and what the card must have. The page counts the baht back in a year, takes off the yearly fee unless your spending waives it, and shows the best card first with the reasons. It leaves out rates that end on a certain day. It counts one month at one kind of place as one payment, so many small bills can give a little less. All cards that fit stand in one row under the title. Press an arrow or a small card, or swipe on a phone, and that card takes the big place without moving the page. Cards whose text states no rate stand last.

ใส่เงินเดือน ยอดใช้จ่ายต่อเดือนในร้านเจ็ดแบบ และสิทธิ์ที่ต้องมี หน้าเว็บจะคิดเงินที่ได้คืนทั้งปี หักค่ารายปีถ้ายอดใช้จ่ายไม่ถึงเกณฑ์ยกเว้น แล้วแสดงใบที่ดีที่สุดพร้อมเหตุผล ไม่นับอัตราที่มีวันหมดเขต และนับยอดทั้งเดือนของร้านแต่ละแบบเป็นการจ่ายครั้งเดียว ถ้าจ่ายเป็นบิลเล็ก ๆ หลายใบอาจได้น้อยกว่านี้เล็กน้อย บัตรทุกใบที่ตรงเงื่อนไขเรียงเป็นแถวเดียวใต้หัวข้อ กดลูกศร กดบัตรใบเล็ก หรือปัดบนมือถือ บัตรนั้นจะมาแสดงแทนโดยหน้าไม่เลื่อน บัตรที่ไม่ได้บอกอัตราจะอยู่ท้ายสุด

## Compare cards / เทียบบัตร

Press "Compare" on two to four cards, on any page. A bar at the bottom keeps them, and [compare.html](https://pection.github.io/kickstart-project/08-card-points/compare.html) puts them next to each other: benefits in the words of each bank, extras at certain places, money back, points, miles, a whole year after the fee, and who can apply. Under each picture stands what only that card has. Rows that are the same on all cards are folded away. The address holds the cards, so a comparison can be sent to somebody. The matching card result has a button that compares its first three.

กด "เทียบ" ที่บัตรสองถึงสี่ใบจากหน้าไหนก็ได้ แถบด้านล่างจะจำไว้ แล้วหน้า [compare.html](https://pection.github.io/kickstart-project/08-card-points/compare.html) จะวางบัตรข้างกัน ทั้งสิทธิประโยชน์ตามข้อความของธนาคาร สิ่งที่ได้เพิ่มในบางร้าน เงินคืน คะแนน ไมล์ ยอดทั้งปีหลังหักค่ารายปี และคุณสมบัติผู้สมัคร ใต้รูปแต่ละใบบอกว่ามีอะไรที่ใบอื่นไม่มี แถวที่เหมือนกันทุกใบจะพับเก็บไว้ รายชื่อบัตรอยู่ในที่อยู่เว็บ จึงส่งลิงก์ให้คนอื่นดูได้ และผลหาบัตรที่เหมาะกับคุณมีปุ่มเทียบสามใบแรก

The card pictures turn towards the mouse with [Atropos](https://atroposjs.com) (MIT), kept in `lib/atropos/` of the website. / รูปบัตรหันตามเมาส์ด้วย [Atropos](https://atroposjs.com) (MIT) ซึ่งเก็บไว้ใน `lib/atropos/` ของเว็บ

## English and Thai / ภาษาอังกฤษและไทย

The source gives the 41 facts in Thai only. `src/card_points/english.json` holds our English for each different line of that text, 1,552 of them, and for the Thai names of cards. The numbers are not in that file: they are taken from the official line each time, and a Thai year becomes 543 less. The Thai text is the official one. When a pull brings a new line, the page shows it in Thai until `card-points check` has named it and somebody has added its English.

แหล่งข้อมูลมีข้อมูล 41 ข้อเป็นภาษาไทยเท่านั้น ไฟล์ `src/card_points/english.json` เก็บคำแปลอังกฤษของเราสำหรับข้อความที่ไม่ซ้ำกัน 1,552 บรรทัด และชื่อบัตรที่เป็นภาษาไทย ตัวเลขไม่ได้อยู่ในไฟล์นี้ แต่ดึงจากข้อความทางการทุกครั้ง และแปลง พ.ศ. เป็น ค.ศ. ข้อความภาษาไทยคือฉบับทางการ ถ้าดึงข้อมูลแล้วมีบรรทัดใหม่ หน้าเว็บจะแสดงเป็นภาษาไทยไปก่อน จนกว่า `card-points check` จะแจ้งและมีคนเพิ่มคำแปล

## Filter by salary / กรองตามเงินเดือน

Type two amounts, or press a button such as 0–50,000 or 40,000–50,000. Only the cards whose lowest income lies between them stay. 48 cards are left out as soon as an amount is typed, because they also need an invitation, a deposit or a certain customer group. Both come from the official data. The company still decides on each application. A "from" amount hides the cards made for lower salaries, and one click brings them back.

ใส่จำนวนเงินสองช่อง หรือกดปุ่ม เช่น 0–50,000 หรือ 40,000–50,000 แล้วจะเหลือเฉพาะบัตรที่ขอรายได้ขั้นต่ำอยู่ในช่วงนั้น เมื่อใส่จำนวนเงิน บัตร 48 ใบจะไม่ถูกนับ เพราะต้องได้รับเชิญ มีเงินฝาก หรือเป็นกลุ่มลูกค้าที่กำหนดด้วย ทั้งสองอย่างมาจากข้อมูลทางการ และบริษัทเป็นผู้พิจารณาอนุมัติเอง ช่อง "ตั้งแต่" ใช้ซ่อนบัตรสำหรับรายได้ต่ำกว่านั้น กดครั้งเดียวก็แสดงกลับมาได้

## Best value first / เรียงตามความคุ้ม

Type an amount, and the best card for it appears right below. The cards are sorted by the baht they give back at the places you chose. The list can also be sorted by points, airline miles, lounge visits a year or yearly fee. Miles are counted only when the official text says how many you get. The other cards with miles come next, with the words "rate not stated". The rates are in `rules/<bank>.toml`, each with the sentence it was read from. 203 of the 288 cards have one. "At most" means that the text says "up to", or does not name the shops. When the source does not say what a point is worth, the page shows the number of points only.

ใส่ยอดเงิน แล้วบัตรที่คุ้มที่สุดจะขึ้นใต้ช่องนั้นทันที บัตรเรียงตามเงินที่ได้คืนจากที่ที่เลือก หรือเรียงตามคะแนน ไมล์สะสม จำนวนครั้งที่เข้าเลานจ์ต่อปี หรือค่ารายปีก็ได้ ไมล์จะนับเฉพาะเมื่อข้อความทางการบอกว่าได้เท่าไร บัตรอื่นที่มีไมล์จะอยู่ถัดไปพร้อมคำว่า "ไม่ได้บอกอัตรา" อัตราอยู่ใน `rules/<bank>.toml` พร้อมประโยคที่อ่านมา มีครบ 203 จาก 288 ใบ คำว่า "ไม่เกิน" หมายถึงข้อความเขียนว่า "สูงสุด" หรือไม่ได้บอกชื่อร้าน ถ้าแหล่งข้อมูลไม่ได้บอกมูลค่าคะแนน หน้าเว็บจะแสดงแค่จำนวนคะแนน

## Details of a card / รายละเอียดบัตร

Click a card on the front page to see what it gives back for the amount, its lounge visits, its yearly fee and the words of the bank. Press "I have this card" on the ones you own, and the answer at the bottom compares only those. The list stays in your browser.

คลิกบัตรที่หน้าแรกเพื่อดูว่ายอดนั้นได้คืนเท่าไร เข้าเลานจ์ได้กี่ครั้ง ค่ารายปี และข้อความของธนาคาร กด "ฉันมีบัตรนี้" กับบัตรที่คุณถือ แล้วคำตอบด้านล่างจะเทียบเฉพาะบัตรเหล่านั้น รายการเก็บอยู่ในเบราว์เซอร์ของคุณ

Design, results and failures / การออกแบบ ผลลัพธ์ และสิ่งที่พลาด: [DESIGN.md](DESIGN.md)
