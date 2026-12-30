"""Our English for the official text, which the source gives in Thai only.

english.json holds one translation for each line of that text, with # in place of every number. So one translation serves many cards,
and the numbers always come from the official line itself. A line that is new and not translated yet stays in Thai.
In the English, # is the next number of the line, {2} is its second number, and {2b} is its second number as a Thai year, 543 ahead.
"""

import functools
import json
import re
from pathlib import Path

NUMBER = r"\d[\d,.]*\d|\d"
MARKS = re.compile(r"(?:[\s'‘’\"\-–?•*\x9f]|o\s)*")  # what the companies type in front of a line


@functools.cache
def table():
    return json.loads(Path(__file__).with_name("english.json").read_text("utf-8"))


def key(line):
    """The line without its numbers, and without the marks around it."""
    return re.sub(NUMBER, "#", re.sub(r"\s+", " ", line[MARKS.match(line).end():])).strip(' "')


def year(number):
    """69 and 2569 are 2026. KTC once typed "1 ม.ค. 6", and that stays as it is."""
    return str(int(number) + (2500 if len(number) == 2 else 0) - 543) if len(number) in (2, 4) else number


THINGS = "point|mile|time|year|month|day|night|card|coin|kind|guest|seat|hour|place|flight|branch"


def count(text):
    """One translation serves "1 point" and "3 points", so the ending follows the number. "The 1" is a name."""
    text = re.sub(rf"(?<![\w.,])(?<!The )1 ((?:(?!Any)[A-Z][\w']* )*(?:{THINGS}))(?:e?s)\b", r"1 \1", text)
    return re.sub(rf"(?<![\w.,/])((?!1 )\d[\d,.]* (?:(?!Any)[A-Z][\w']* )*(?:{THINGS}))\b(?!-)", lambda m: m[1] + ("es" if m[1].endswith("branch") else "s"), text)


def one(line):
    if not re.search("[ก-๙]", line):
        return line
    en, marks = table().get(key(line)), MARKS.match(line)[0]
    if en is None:
        return None
    numbers = re.findall(NUMBER, line[len(marks):])
    if "{" in en:
        en = re.sub(r"\{(\d+)(b?)\}", lambda m: (year if m[2] else str)(numbers[int(m[1]) - 1]), en)
    else:
        left = iter(numbers)
        en = re.sub("#", lambda _: next(left), en)
    return re.sub(r"['‘’\"\x9f]", "", marks).replace("?", "•") + count(en)


def translate(text):
    """The text in English, or None when one of its lines has no translation yet."""
    lines = [one(line) for line in text.split("\n")]
    return None if None in lines else "\n".join(lines)


def plain(text):
    """The text in English without the mark in front, for a sentence that stands alone."""
    en = translate(text)
    return en and en[MARKS.match(en).end():]


def around(text, part):
    """The whole lines in English, without the dash in front, that hold a part of the text, because half a sentence cannot be put into English safely."""
    lines = [" ".join(line.split()) for line in text.split("\n")]
    start = " ".join(lines).find(" ".join(part.split()))
    if start < 0:
        return None
    end, at, hit = start + len(" ".join(part.split())), 0, []
    for line in lines:
        if at < end and at + len(line) > start:
            hit.append(line)
        at += len(line) + 1
    return plain("\n".join(hit))


def missing(data):
    """The official lines of one company that have no English yet, each one once."""
    return list(dict.fromkeys(line for info in data["cards"].values() for fact in info["facts"].values()
                              for line in fact["text"].split("\n") if one(line) is None))
