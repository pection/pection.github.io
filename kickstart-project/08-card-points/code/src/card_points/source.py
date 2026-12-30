"""Ask the Bank of Thailand for credit cards. The banks report this data to it themselves.

The page behind it: https://app.bot.or.th/1213/MCPD/ProductApp/Credit
This sends the same three requests as that page: open it, list the cards, compare them.
"""

import html
import http.cookiejar
import json
import re
import time
import urllib.parse
import urllib.request

PAGE = "https://app.bot.or.th/1213/MCPD/ProductApp/Credit"
AGENT = "card-points/0.1 (personal study project)"
BATCH = 15  # cards in one request
PAUSE = 2  # seconds between requests, to stay a light visitor

# Every search box on the page, left empty. Only the bank is filled in.
EMPTY = dict.fromkeys(
    ["BenefitTypeList", "FICodeList", "ProductName", "SpecificList", "CardTypeList", "MinIncomePerMonthList",
     "InterestFreePeriodList", "EntranceFeeFirstYearList", "AnnualFeeList"], "")

MONTHS = "ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.".split()


class SourceError(Exception):
    """The source did not answer with card data. Nothing may be saved."""


class Bot:
    """One visit to the page. The page hands every visitor a token, which goes back with each request."""

    def __init__(self):
        self.web = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.web.addheaders = [("User-Agent", AGENT)]
        page = self._read(PAGE)
        token = re.search(r'id="forgeryToken" value="([^"]+)"', page)
        if not token:
            raise SourceError("The page has no token. Is the site closed for maintenance?")
        self.token = token[1]
        self.data_date = thai_date(page)

    def _read(self, url, body=None):
        headers = {"Content-Type": "application/json; charset=utf-8", "X-Requested-With": "XMLHttpRequest"}
        if body is not None:
            headers["VerificationToken"] = self.token
        request = urllib.request.Request(url, json.dumps(body).encode() if body is not None else None, headers)
        try:
            with self.web.open(request, timeout=90) as answer:
                text = answer.read().decode("utf-8")
        except OSError as error:
            raise SourceError(f"{url}: {error}") from error
        if "Website Maintenance Notice" in text:  # sent with status 200, so the status alone proves nothing
            raise SourceError(f"{url}: the site shows its maintenance notice")
        return text

    def banks(self):
        request = urllib.request.Request(PAGE + "/GetFIInformationList", headers={
            "VerificationToken": self.token, "X-Requested-With": "XMLHttpRequest"})
        with self.web.open(request, timeout=90) as answer:
            return {b["FICode"]: b["FIName"].strip() for b in json.loads(answer.read())}

    def cards(self, bank):
        """Every card of one bank, with all its facts."""
        listed = json.loads(self._read(PAGE + "/SearchProductInformationALL",
                                       EMPTY | {"FICodeList": bank, "Page": 1, "DisplayOrder": "5"}))
        if not listed:
            raise SourceError(f"No cards for bank {bank}")
        cards = []
        for start in range(0, len(listed), BATCH):
            time.sleep(PAUSE)
            part = listed[start:start + BATCH]
            ids = [c["ID"] for c in part]
            page = self._read(PAGE + "/CompareProductList", {"ProductIdList": ",".join(ids), "Page": 1, "Limit": BATCH})
            table, pictures = parse_table(page), parse_pictures(page)
            if set(table) != set(ids):
                raise SourceError(f"Asked for {len(ids)} cards and got {len(table)}")
            for c in part:
                cards.append({"id": c["ID"], "code": c["ProductCode"].strip(), "name": tidy(c["ProductName"]),
                              "network": c["CardTypeName"].strip(), "audience": c["AMName"].strip(),
                              "picture": pictures.get(c["ID"], ""), "facts": table[c["ID"]]})
        return cards


    def picture(self, address):
        """The bytes of one card picture, or None when the source has none (it then sends a page instead)."""
        with self.web.open(address, timeout=60) as answer:
            return answer.read() if answer.headers.get("Content-Type", "").startswith("image/") else None

    def excel(self, ids):
        """The page's own Excel button. Used only to check our reading of the table."""
        body = urllib.parse.urlencode({"forgeryToken": self.token, "ids": ",".join(ids), "Product": "MCCCD"}).encode()
        with self.web.open(PAGE + "/ExportExcel", body, timeout=120) as answer:
            return answer.read()


def parse_table(page):
    """The comparison table as {card id: {field: text}}. One column is one card, one row is one field."""
    ids = re.findall(r'data-id="(\d+)" data-handler-for="col\d+"', page)
    if not ids:
        raise SourceError("The table has no cards")
    cards = {i: {} for i in ids}
    for field, row in re.findall(r'(?s)<tr class="attr-header attr-(\w+) trbox-shadow">(.*?)</tr>', page):
        cells = dict(re.findall(r'(?s)<td class="cmpr-col col(\d+)[^"]*">(.*?)</td>', row))
        if len(cells) != len(ids):  # a shifted column would give a card the fees of another card
            raise SourceError(f"Field {field} has {len(cells)} cells for {len(ids)} cards")
        for number, card in enumerate(ids, 1):
            cards[card][field] = links(cells[str(number)]) if field in ("url", "feeurl") else tidy(cells[str(number)])
    return cards


def parse_pictures(page):
    """{card id: address of its picture}. The page writes these addresses with a backslash and with spaces.

    Brackets stay as they are: for %28 the site sends a web page in place of the picture."""
    found = re.findall(r'(?s)<img class="prod-img" src="([^"]+)"(?:(?!<img class="prod-img").)*?data-id="(\d+)"', page)
    return {card: urllib.parse.quote(html.unescape(address).replace("\\", "/"), safe=":/()") for address, card in found}


def tidy(text):
    text = re.sub(r"<br\s*/?>", "\n", text)
    text = html.unescape(re.sub(r"<[^>]+>", " ", text)).replace("\xa0", " ").replace("\u200b", "")
    lines = (re.sub(r"\s+", " ", line).strip() for line in text.splitlines())
    return "\n".join(line for line in lines if line)


def links(cell):
    """Some banks type a note between two addresses, so take only the addresses. The last one is the newest."""
    href = re.search(r'(?s)href="([^"]*)"', cell)
    return "\n".join(re.findall(r"https?://[^\s\"<>]+", html.unescape(href[1]))) if href else ""


def thai_date(page):
    """'ข้อมูล ณ วันที่ 30 ธ.ค. 2569' as 2026-12-30. The Thai year is 543 ahead."""
    found = re.search(r"ข้อมูล ณ วันที่ (\d+) (\S+) (\d{4})", page)
    if not found or found[2] not in MONTHS:
        raise SourceError("The page does not say how old its data is")
    return f"{int(found[3]) - 543}-{MONTHS.index(found[2]) + 1:02}-{int(found[1]):02}"
