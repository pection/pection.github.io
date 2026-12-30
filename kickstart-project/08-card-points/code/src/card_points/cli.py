"""card-points: update the wiki, check the rules, and ask which card to use."""

import argparse
import datetime
import sys
import tomllib
import webbrowser
from concurrent.futures import ThreadPoolExecutor

from . import calc, english, pictures, site, store, wiki
from .fields import LABELS
from .source import Bot, SourceError

MINE = store.ROOT / "my-cards.toml"


def build():
    count = 0
    for bank in store.BANKS:
        data = store.load(bank)
        if data["cards"]:
            wiki.build(bank, data, store.changes(bank), calc.load_rules(bank)["names"])
            count += len(data["cards"])
    site.build(datetime.date.today())
    return count


def update(banks, force=False):
    """Every bank stands alone: when one gives no data, the others are still saved."""
    visit, failed = Bot(), []

    def pull(bank):
        try:
            return bank, visit.cards(store.BANKS[bank][0]), None
        except (SourceError, OSError) as error:
            return bank, None, error
    with ThreadPoolExecutor(2) as two:  # two at a time is quick and still light for the site
        for bank, pulled, error in two.map(pull, banks):
            try:
                if error:
                    raise SourceError(error)
                keep(visit, bank, pulled, force)
            except SourceError as problem:
                failed.append(bank)
                print(f"{bank}: nothing was saved. {problem}")
    build()
    for bank in banks:
        check(bank)
    if failed:
        sys.exit(f"No new data for: {', '.join(failed)}. Their old pages stay.")


def keep(visit, bank, pulled, force):
    old = store.load(bank)
    broken = store.looks_broken(old, pulled)
    if broken and not force:
        raise SourceError(f"This pull looks broken: {broken}. Nothing was saved. If it is right, use --force.")
    data, changed = store.merge(old, pulled, visit.data_date, datetime.date.today().isoformat(), bank)
    store.save(bank, data, changed)
    print(f"{store.BANKS[bank][1]}: {len(pulled)} cards, data of {visit.data_date}. {len(changed)} changes.")
    for c in changed:
        print(f"  {c['card']}, {LABELS.get(c['field'], (c['field'],))[0]}: {short(c['old'])} -> {short(c['new'])}")
    _, none = pictures.update(visit, bank, data, site.DOCS)
    if none:
        print(f"No picture at the source: {', '.join(none)}")


def short(text, size=70):
    text = " ".join(text.split())
    return text if len(text) <= size else text[:size] + "…"


def check(bank):
    data, rules = store.load(bank), calc.load_rules(bank)
    found = calc.problems(data, rules, datetime.date.today())
    print(f"Rules of {store.BANKS[bank][1]}")
    if rules["base"] and not rules["base"]["confirmed"]:
        print(f"To confirm by hand, 25 baht = 1 point: {rules['base']['proof']}")
    for line in english.missing(data):
        print(f"No English yet, add it to english.json: {short(line)}")
    today = datetime.date.today()
    for p in calc.load_promos(bank):
        if p["until"] < today:
            print(f"This offer has ended, look for a new one: {p['en']}")
        elif not p["confirmed"]:
            print(f"To confirm by hand, until {p['until']}: {p['en']}\n  {p['url']}")
    print(f"{len(found)} rules need a look." if found else "Every rule still matches the official text.")
    for kind, card, quote in found:
        print(f"  {kind}: {card}: {short(quote)}")


def which(bank, amount, place, point, everyone):
    data, rules = store.load(bank), calc.load_rules(bank)
    if not rules["rule"]:
        sys.exit(f"No rules for {store.BANKS[bank][1]} yet. Write rules/{bank}.toml first.")
    only = None
    if MINE.exists() and not everyone:
        only = set(tomllib.loads(MINE.read_text("utf-8"))["cards"])
        if unknown := only - set(data["cards"]):
            sys.exit(f"Not in the wiki: {', '.join(sorted(unknown))}. The names are in wiki/{bank}/README.md")
    names = rules["names"]
    print(f"{amount:,.0f} baht, {calc.PLACES[place][1]}, 1 point = {point} baht")
    for sure, most, cards in calc.rank(calc.rules_for(data, rules, datetime.date.today()), amount, place, point, only)[:5]:
        title = ", ".join(names.get(c, data["cards"][c]["code"]) for c in cards[:3])
        more = f" and {len(cards) - 3} more" if len(cards) > 3 else ""
        print(f"  {sure:>8.2f} baht{f' (up to {most:.2f})' if most > sure else '':<18} {title}{more}")
    if "abroad" in calc.PLACES[place][0]:
        print(f"  Paying in another currency can cost up to 2.5%, here {amount * 0.025:,.2f} baht.")


def main():
    parser = argparse.ArgumentParser(prog="card-points", description=__doc__)
    parser.add_argument("--bank", choices=store.BANKS, help="only this one. Without it: all of them")
    todo = parser.add_subparsers(dest="todo", required=True)
    up = todo.add_parser("update", help="pull the newest facts and rebuild the wiki and the pages")
    up.add_argument("--force", action="store_true", help="save even if the pull looks broken")
    todo.add_parser("check", help="list the rules that need a person")
    todo.add_parser("build", help="rebuild the wiki and the pages without the internet")
    todo.add_parser("banks", help="list the banks that the source knows")
    todo.add_parser("open", help="open the website on this computer")
    ask = todo.add_parser("which", help="which card gives the most back? Only for banks with a file in rules/")
    ask.add_argument("amount", type=float)
    ask.add_argument("--at", default="other", choices=calc.PLACES)
    ask.add_argument("--point", type=float, default=0.10, help="what one point is worth to you, in baht")
    ask.add_argument("--all", action="store_true", help="every card, not only those in my-cards.toml")
    a = parser.parse_args()
    banks = [a.bank] if a.bank else list(store.BANKS)
    try:
        if a.todo == "update":
            update(banks, a.force)
        elif a.todo == "check":
            for bank in banks:
                check(bank)
        elif a.todo == "build":
            print(f"{build()} cards written to wiki/ and docs/08-card-points/")
        elif a.todo == "banks":
            for number, name in Bot().banks().items():
                print(f"  {number:<14} {name}")
        elif a.todo == "open":
            webbrowser.open((site.DOCS / "index.html").as_uri())
        else:
            which(a.bank or "kbank", a.amount, a.at, a.point, a.all)
    except SourceError as error:
        sys.exit(f"The source did not give card data, so nothing changed.\n{error}")
