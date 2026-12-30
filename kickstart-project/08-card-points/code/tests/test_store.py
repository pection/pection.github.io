import pytest

from card_points import store, wiki


def card(code, fee="1,050", text="points"):
    return {"code": code, "name": code, "network": "VISA", "audience": "all",
            "facts": {"primaryHolderAnnualFee": f"ปีแรก: 0 ปีถัดไป: {fee} บาท เงื่อนไข: x", "productBenefitMain": text}}


START, _ = store.merge({"cards": {}}, [card("Visa Gold"), card("Visa Classic")], "2026-12-30", "2026-12-30")


def test_the_first_pull_is_a_start_and_not_a_change():
    data, changed = store.merge({"cards": {}}, [card("Visa Gold")], "2026-12-30", "2026-12-30")
    assert changed == [] and list(data["cards"]) == ["visa-gold"]


def test_the_same_pull_twice_changes_nothing():
    data, changed = store.merge(START, [card("Visa Gold"), card("Visa Classic")], "2027-01-30", "2027-01-30")
    assert changed == []
    assert data["cards"]["visa-gold"]["facts"]["productBenefitMain"]["since"] == "2026-12-30"


def test_a_new_fee_is_logged_with_the_old_one():
    data, changed = store.merge(START, [card("Visa Gold", "1,250"), card("Visa Classic")], "2027-01-30", "2027-01-30")
    assert [(c["card"], c["field"]) for c in changed] == [("visa-gold", "primaryHolderAnnualFee")]
    assert "1,050" in changed[0]["old"] and "1,250" in changed[0]["new"]
    facts = data["cards"]["visa-gold"]["facts"]
    assert facts["primaryHolderAnnualFee"]["since"] == "2027-01-30"
    assert facts["productBenefitMain"]["since"] == "2026-12-30"


def test_a_card_that_disappears_keeps_its_page_and_can_come_back():
    data, changed = store.merge(START, [card("Visa Gold")], "2027-01-30", "2027-01-30")
    assert data["cards"]["visa-classic"]["gone"] == "2027-01-30" and changed[0]["new"] == "gone"
    data, changed = store.merge(data, [card("Visa Gold")], "2027-02-28", "2027-02-28")
    assert changed == [] and data["cards"]["visa-classic"]["gone"] == "2027-01-30"
    data, changed = store.merge(data, [card("Visa Gold"), card("Visa Classic")], "2027-03-30", "2027-03-30")
    assert "gone" not in data["cards"]["visa-classic"] and changed[0]["new"] == "listed"


def test_a_half_empty_pull_is_refused():
    assert "only 1 cards" in store.looks_broken(START, [card("Visa Gold")])
    less = [{**card(c), "facts": {"productBenefitMain": "x"}} for c in ("Visa Gold", "Visa Classic")]
    assert "primaryHolderAnnualFee" in store.looks_broken(START, less)
    assert store.looks_broken(START, [card("Visa Gold"), card("Visa Classic")]) is None


def test_two_cards_with_one_key_are_an_error():
    with pytest.raises(ValueError):
        store.merge({"cards": {}}, [card("Visa Gold"), card("Visa-Gold")], "2026-12-30", "2026-12-30")


def test_my_notes_survive_an_update(tmp_path):
    wiki.build("kbank", START, [], {}, tmp_path)
    file = tmp_path / "wiki" / "kbank" / "visa-gold.md"
    file.write_text(file.read_text("utf-8") + "Called the bank: fee waived.\n", "utf-8")
    data, changed = store.merge(START, [card("Visa Gold", "1,250"), card("Visa Classic")], "2027-01-30", "2027-01-30")
    wiki.build("kbank", data, changed, {}, tmp_path)
    text = file.read_text("utf-8")
    assert text.count("Called the bank: fee waived.") == 1 and text.count("## Notes") == 1
    assert "1,250" in text and "1,050" in text  # the new fee in the table, the old one in the changes
    assert wiki.own_words(file) == "Called the bank: fee waived."


def test_a_page_that_lost_its_line_is_not_overwritten(tmp_path):
    wiki.build("kbank", START, [], {}, tmp_path)
    file = tmp_path / "wiki" / "kbank" / "visa-gold.md"
    file.write_text("only my words", "utf-8")
    with pytest.raises(ValueError):
        wiki.build("kbank", START, [], {}, tmp_path)
    assert file.read_text("utf-8") == "only my words"


def test_saving_adds_to_the_log(tmp_path):
    store.save("kbank", START, [{"a": 1}], tmp_path)
    store.save("kbank", START, [{"a": 2}], tmp_path)
    assert store.changes("kbank", tmp_path) == [{"a": 1}, {"a": 2}]
    assert store.load("kbank", tmp_path) == START
