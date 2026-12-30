# Design note

## The question

Card benefits change often and are written in long sentences. How can one person know which card to use today, and notice when the bank changes the deal?

## Choices

| Choice | Why | What it costs |
|---|---|---|
| Facts from the Bank of Thailand | KBank reports them itself, all cards share 41 fields, and the terms allow copying. KBank's own site refuses programs. | No monthly offers, and no list of payments that earn nothing. |
| Offers in their own file, with a last day and a link | They come from a weaker source, so they must not mix with the official facts. | Someone has to look for new ones. |
| Benefits are sorted by kind, never rewritten | Long official text becomes easy to scan. A test checks that no word gets lost. | The text stays in Thai on the English page. |
| The page takes its colour from the picture of the card | Each card feels like itself, with one style sheet. | A grey card gives a grey page. |
| The product code is the key of a card | The number that the source gives a card may change. Nothing promises that it stays. | If KBank renames a code, it looks like one card gone and one new. |
| Facts are copied word for word, rules are a separate file | A wrong answer can be traced to the bank's text or to our reading of it. | Someone has to write the rules. |
| Every rule carries a quote | When the sentence changes, the rule switches off by itself instead of giving an old answer. | A corrected typing mistake also switches it off. |
| "Up to" is never counted as sure | The conditions are not in the text. | PLUSTINUM and LINE POINTS may be better than they look. |
| No model | The first version needs to be checkable. | New text must be read by a person. Step 7 tests if a model can help. |
| Plain files: JSON, a log and Markdown | Readable in Git, no database. | Fine for a few hundred cards, not for millions. |

## Results

Measured on 30 December 2026.

- 41 KBank cards with 41 fields each: 1,681 facts. Some of them are empty at the source.
- The same facts in the official Excel file, saved in [results/2026-12-30-excel-check.json](results/2026-12-30-excel-check.json): 1,598 are the same, 83 say the same but leave out conditions or a note, 0 disagree. Both come from one database, so this checks our reading and not the bank's typing.
- The browser and the terminal give the same answer in all 15,990 cases that were compared.
- 39 of the 41 cards have a picture at the source. All 39 take 0.7 MB on the site, and an update asks only for the ones that changed.
- For an ordinary payment, most cards give the same 1 point for 25 baht.

## What failed

- KBank's website answered every request with error 403, even for `robots.txt`. We did not work around it.
- We asked a wrong address at the Bank of Thailand. It sent a maintenance notice with status 200. The first guess was a missing header, and that was wrong. The program now looks for the notice itself.
- One link held two addresses and a note in Thai between them.
- The source sends a web page in place of a picture for the two WISDOM Private Banking cards. The site shows a plain card that says so.
- The first way to cut white borders off the pictures stopped at a few grey dots and left the border there. Now a line goes when most of it is empty.
- The first comparison with Excel showed 83 differences. All of them were text that Excel leaves out.

## Not checked

- None of the eight offers in `promos/kbank.toml` was read on KBank's own page. They were seen in web searches on 30 December 2026.
- Mike has not read the rules in `rules/kbank.toml` against the bank's text yet.
- "25 baht = 1 point" is printed for a few cards only. For the others, and for the cards that collect no points, the source is KBank's K Point page as shown in a search result. Open the page, then set `confirmed = true`.
- The official text says that Mastercard Titanium joins K Point. The search result says that it does not. We count only its cashback.
- The Shopee card writes "KRP" for its points. We read it as K Point.
- Points are counted for one payment, rounded down to 25 baht, as if no monthly limit was used before.
- The log of changes is tested with invented changes. No real change has happened since the first pull.
- The Bank of Thailand has announced maintenance until 4 January 2027, 8:00. An update may fail before then.
