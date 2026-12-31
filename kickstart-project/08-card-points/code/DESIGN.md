# Design note

## The question

Card benefits change often and are written in long sentences. How can one person know which card to use today, and notice when the bank changes the deal?

## Choices

| Choice | Why | What it costs |
|---|---|---|
| Facts from the Bank of Thailand | Each company reports them itself, all cards share 41 fields, and the terms allow copying. KBank's own site refuses programs. | No monthly offers, and no list of payments that earn nothing. |
| Offers in their own file, with a last day and a link | They come from a weaker source, so they must not mix with the official facts. | Someone has to look for new ones. |
| Benefits are sorted by kind, never rewritten | Long official text becomes easy to scan. A test checks that no word gets lost. | The kinds come from Thai words, so a new way of writing may land under "More privileges". |
| Our English for every official line, with the numbers left out of the file | One translation serves many cards, and a number can never be typed wrong in it. A test compares the numbers of all lines. | 1,552 lines of our own wording that nobody else has checked. A new line stays in Thai until somebody adds it. |
| The page takes its colour from the picture of the card | Each card feels like itself, with one style sheet. | A grey card gives a grey page. |
| The product code is the key of a card | The number that the source gives a card may change. Nothing promises that it stays. | If a bank renames a code, it looks like one card gone and one new. |
| Every key starts with the bank, except for KBank | Four product codes of other banks are the same as codes of KBank. KBank came first, and its old links must keep working. | One exception to remember. |
| A card without a stated rate gets no number | A wrong rule is worse than no rule. 203 of the 288 cards have a rate, and the rest say "rate not stated". | Good cards can stand low in the list because their text is short. |
| One value for the points of every company, and two points for a mile | KTC ROP and American Express exchange two points for a mile in their official text. Mike chooses the value of a point. | Points of different companies are not worth the same. ICBC, Bank of China and Lotus's are shown in points only. |
| A salary filter leaves out cards by invitation | The Wisdom card lists 15,000 baht a month, but it also needs millions of baht in the bank. A salary alone would give a wrong hope. | Members of a certain group, such as Amway, do not see their card when they type a salary. |
| The salary filter is a range with two amounts | We first hid the cards for less than 30,000 baht as soon as somebody typed 50,000. Mike wanted to choose that himself. | Two fields to understand instead of one. The matcher says when a hidden card gives more. |
| Points and miles have their own order | Somebody who collects miles does not want them turned into baht. | The most points are not the best value: ICBC gives one for every baht, and nobody says what it is worth. The page says so. |
| A mile counts only with a rate in the official text | Papers of UOB from different years give 1.2, 2 and 2.7 points for a mile, and Thai Airways gives 1.7 on one page and 2 on others in search results. | Only a few cards have a number of miles. The others say "rate not stated". |
| All matching cards stand in one row, and a click changes the big one | "See all cards" jumped down to the filter, and the reader lost the place. | With many matching cards the row is long. |
| The matcher counts a month as one payment at each place | Nobody knows the size of their bills, but most people know their month. | Rules like "for every full 800 baht" give a little too much. Rules that need a large bill count only for "at most". |
| The comparison shows only what differs | Most cards give the same at most of the 14 places. One line for each place filled a whole screen with equal numbers. | A reader who wants every row has to open the folded part. |
| The comparison names what is missing, too | "Not in its text" is honest: the bank may still offer it. | It is not a "no", and the page has to say so. |
| Four cards at most | More do not fit next to each other, not even on a wide screen. On a phone, four stand two by two. | Five cards need two comparisons. |
| Several places are added up | Each place gets the full amount. | A monthly limit that covers two of the places is counted twice. |
| The filter looks for words in the official text | It works for all 16 companies without point rules, and the page shows the words it found. | It knows that a benefit is named, not how much it is worth. Places and benefits are joined with "and", companies with "or". |
| "Airport lounge" leaves out lounges in malls and offices | The two are not the same thing to a traveller. | A lounge whose text names no airport and no known lounge programme is missing. |
| Dates are read out of the official text | Some companies leave ended offers in their report. The site marks a benefit whose last day has passed. | A date in a form we do not know is not marked. |
| Facts are copied word for word, rules are a separate file | A wrong answer can be traced to the bank's text or to our reading of it. | Someone has to write the rules. |
| Every rule carries a quote | When the sentence changes, the rule switches off by itself instead of giving an old answer. | A corrected typing mistake also switches it off. |
| "Up to" is never counted as sure | The conditions are not in the text. | PLUSTINUM and LINE POINTS may be better than they look. |
| No model | The first version needs to be checkable. | New text must be read by a person. Step 7 tests if a model can help. |
| Plain files: JSON, a log and Markdown | Readable in Git, no database. | Fine for a few hundred cards, not for millions. |

## Results

Measured on 30 December 2026.

- 288 cards from 16 companies with 41 fields each: 11,808 facts. Some of them are empty at the source. A search for all companies at once also gives 288.
- The same facts in the official Excel file, saved in [results/2026-12-30-excel-check.json](results/2026-12-30-excel-check.json): 11,243 are the same, 563 say the same but leave out conditions, a note or part of a link, and 2 disagree. Both are the cash limit of First Choice cards: Excel says "no service", and the web page shows a sentence without its numbers. Page and file come from one database, so this checks our reading and not the typing of the banks.
- 57 of the 73 KTC cards list a benefit that ended before 2024.
- 11 cards list no fee for another currency: nine of ICBC and two of ttb.
- The browser and the terminal give the same answer in all 15,990 cases that were compared.
- All 288 cards have a picture at the source. All of them take about 6 MB on the site, and an update asks only for the ones that changed.
- 72 cards name an airport lounge. For the ones that give a number, it is most often 2 visits a year.
- For an ordinary payment, most KBank cards give the same 1 point for 25 baht.

## What failed

- KBank's website answered every request with error 403, even for `robots.txt`. We did not work around it.
- We asked a wrong address at the Bank of Thailand. It sent a maintenance notice with status 200. The first guess was a missing header, and that was wrong. The program now looks for the notice itself.
- One link held two addresses and a note in Thai between them.
- The site first said that the source had no picture of six cards. That was our mistake: the program wrote the brackets in those addresses as codes, and the source then sent a web page.
- The first way to cut white borders off the pictures stopped at a few grey dots and left the border there. Now a line goes when most of it is empty.
- After an update a browser could run the old script on the new page, and the new filter did nothing. The address of a script now changes with its content.
- The first version left the conditions in Thai on the English page, because a wrong translation of a condition is worse than none. That made the English page useless for somebody who cannot read Thai. Now every line has English, and the page says that the Thai text is the official one.
- KTC typed "1 ม.ค. 6" as a date, and our first program turned the year into -537. A year that has not two or four digits now stays as it is.
- The first check of the English only counted the numbers of each line. Two lines had all of them in the wrong places, such as "501 more points from time number 5,000". The test now also compares the unit behind each number.
- A function called `top` broke the whole page, because every browser window already has something with that name. The tests in Node passed. Only the test in a real browser found it.
- The moving wall of cards stopped whenever the mouse lay over it, and looked broken. It now stops only with its Pause button.
- A click on a card put it in a "wallet", and Mike expected its details. A click now opens the details, and "I have this card" is a button there.
- While the cards were sorted by yearly fee or lounge visits, a new amount changed nothing on them. The best card for the amount now stands right below it, and every card shows its baht in every order.
- The first update of all companies took 73 seconds. Some pictures are very large, and the program looked at every pixel. It now makes them small first.
- The first comparison with Excel showed 83 differences for KBank and 18 more for the others. All but two were text that Excel leaves out or adds.
- The first comparison showed offers for KrisFlyer World Elite and UOB Grab under UOB Reserve, because offers for new customers belong to the whole bank. Only offers that name the card are compared now.
- The first comparison printed the Thai conditions of the yearly fee under the English ones. A style for cutting long texts had switched the hidden language on again. The browser test now looks for Thai on every English comparison.
- One company typed `uob.co,th` as its address. The site shows no button for an address that cannot work.

## Not checked

- A card that a company does not report is missing here, and nobody has counted those.
- The source still lists 21 cards of Citi, whose Thai customers moved to UOB in April 2024 ([Brand Inside](https://brandinside.asia/uob-2-months-after-transfer-citi/)).
- The rates of the 12 other companies with a rules file were read by us from the official text on 30 December 2026. Nobody else has checked them.
- The 13 offers of KBank, Bangkok Bank and ttb were not read on their own pages. They were seen in web searches on 30 December 2026. The other 32 were read by us on the pages of the companies, and nobody else has checked them.
- The English of the official text is our own. The numbers are compared by a test, the wording is not.
- Mike has not read the rules in `rules/kbank.toml` against the bank's text yet.
- "25 baht = 1 point" is printed for a few cards only. For the others, and for the cards that collect no points, the source is KBank's K Point page as shown in a search result. Open the page, then set `confirmed = true`.
- The official text says that Mastercard Titanium joins K Point. The search result says that it does not. We count only its cashback.
- The Shopee card writes "KRP" for its points. We read it as K Point.
- Points are counted for one payment, rounded down to 25 baht, as if no monthly limit was used before.
- The log of changes is tested with invented changes. No real change has happened since the first pull.
- The Bank of Thailand has announced maintenance until 4 January 2027, 8:00. An update may fail before then.
