"""Fact check: every name, company, school and year in a draft must come from
the saved profile or the student's own background. Plain code, no AI.

A draft is "blocked" while it has any unsupported fact. The student fixes or
removes it before the draft can be copied.
"""

import re

# Ordinary words that are often capitalized but are never a fact about someone.
COMMON = set("""
a about after again all also am an and any are as at be because been before
being best but by can could dear did do does doing during each few for from
had has have having he hello her here hey hi him his hope hoping how i i'd
i'll i'm i've if in into is it it's its just kind kindly let let's looking
love many may me more most much my no nor not now of on once only or other
our out over own please quick really regards same she should sincerely so
some such thank thanks that the their them then there these they this those
through to too under until up very warm warmly was we we're were what when
where which while who whom why will with would yes yet you you're your
yours congrats congratulations great glad excited reaching reach wanted
recently currently especially also again
""".split())

# Words that are fine to capitalize anywhere: days, months, sign-off words.
ALWAYS_OK = set("""
monday tuesday wednesday thursday friday saturday sunday january february
march april may june july august september october november december
linkedin email subject re mr ms mrs dr
""".split())

CONNECTORS = {"of", "and", "&", "the", "de", "for"}
PRONOUN_I = {"i", "i'm", "i've", "i'd", "i'll"}

TOKEN = re.compile(r"[A-Za-z][A-Za-z0-9&'’.\-]*|\d{4}")


def _norm(word):
    w = word.lower().replace("’", "'")
    for suffix in ("'s", "'"):
        if w.endswith(suffix):
            w = w[: -len(suffix)]
    return w.strip(".-'")


def _allowed_words(sources):
    text = " ".join(s for s in sources if s)
    return {_norm(t) for t in TOKEN.findall(text)}


def _is_sentence_start(text, index):
    before = text[:index].rstrip(" \t\"'(")
    return before == "" or before[-1] in ".!?\n:,"


def find_spans(draft):
    """Return runs of capitalized words (and 4-digit years) in the draft."""
    spans, current = [], []
    tokens = list(TOKEN.finditer(draft))
    for i, m in enumerate(tokens):
        word = m.group()
        gap = draft[current[-1].end():m.start()] if current else ""
        joined = bool(current) and gap.strip() == "" and "\n" not in gap \
            and not current[-1].group().endswith((".", "!", "?"))
        if _norm(word) in PRONOUN_I:
            if current:
                spans.append(current)
                current = []
            continue
        if word[0].isupper() or word.isdigit():
            if current and not joined:
                spans.append(current)
                current = []
            current.append(m)
        elif current and joined and word.lower() in CONNECTORS:
            nxt = tokens[i + 1] if i + 1 < len(tokens) else None
            if nxt and nxt.group()[0].isupper() and draft[m.end():nxt.start()].strip() == "":
                current.append(m)
            else:
                spans.append(current)
                current = []
        elif current:
            spans.append(current)
            current = []
    if current:
        spans.append(current)
    return spans


def check(draft, profile_text="", background="", extra=()):
    """Check a draft. Returns {"ok": bool, "flags": [{"text", "unsupported"}]}.

    profile_text: everything saved about the contact.
    background: the student's own background (their school, clubs, name).
    extra: any other text the student confirmed (custom field values).
    """
    allowed = _allowed_words([profile_text, background, *extra])
    flags = []
    for span in find_spans(draft):
        words = [m.group() for m in span]
        # Drop an ordinary word at the start of a sentence ("My", "Thanks").
        while words and _is_sentence_start(draft, span[len(span) - len(words)].start()) \
                and _norm(words[0]) in COMMON:
            words = words[1:]
        content = [w for w in words if w.lower() not in CONNECTORS]
        if not content:
            continue
        # A single plain word opening a sentence is too often ordinary English.
        if len(content) == 1 and not content[0].isdigit() \
                and _is_sentence_start(draft, span[len(span) - len(words)].start()):
            continue
        unsupported = [
            w for w in content
            if _norm(w) not in allowed and _norm(w) not in ALWAYS_OK and _norm(w) != "i"
        ]
        if unsupported:
            flags.append({"text": " ".join(words), "unsupported": unsupported})
    return {"ok": not flags, "flags": flags}
