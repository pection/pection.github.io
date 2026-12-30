from pathlib import Path

import pytest

from card_points.source import SourceError, parse_table, thai_date, tidy

PAGE = (Path(__file__).parent / "fixtures" / "compare.html").read_text("utf-8")  # cut from a real answer, 30 December 2026


def test_each_card_gets_its_own_column():
    cards = parse_table(PAGE)
    assert list(cards) == ["11217", "11249", "11234"]
    assert "ปีถัดไป: 1,250 บาท" in " ".join(cards["11217"]["primaryHolderAnnualFee"].split())
    assert "THE PREMIER ADVISORY" in cards["11249"]["productBenefitMain"]
    assert "the-wisdom" in cards["11234"]["url"]


def test_two_addresses_in_one_link_become_two_lines():
    assert parse_table(PAGE)["11217"]["url"].split("\n")[-1].endswith("plusinum.aspx")


def test_a_missing_column_is_an_error_and_not_a_shift():
    broken = PAGE.replace('<td class="cmpr-col col2">', "<td>", 1)
    with pytest.raises(SourceError):
        parse_table(broken)


def test_a_page_without_cards_is_an_error():
    with pytest.raises(SourceError):
        parse_table("<html>Website Maintenance Notice</html>")


def test_tidy_keeps_lines_and_drops_tags():
    assert tidy("<b>a</b>&nbsp; b<br/>\n\n c &amp; d ") == "a b\nc & d"


def test_thai_date():
    assert thai_date("<p>ข้อมูล ณ วันที่ 5 ก.พ. 2570</p>") == "2027-02-05"
    with pytest.raises(SourceError):
        thai_date("<p>no date</p>")
