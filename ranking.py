"""Who to contact first, by simple rules anyone can read. No AI, no black box.

Each rule adds points and a reason, and the app shows the reasons next to the
score so the student can see why someone is near the top.
"""

NYU_WORDS = ("nyu", "new york university", "stern")

# (points, reason) for each rule. Change the numbers here to change the order.
POINTS = {
    "nyu": (3, "NYU / Stern alum"),
    "club": (2, "Same club"),
    "role": (2, "Works in your target role"),
    "email": (1, "Has an email address"),
}


def _text(contact):
    parts = [contact.get("company", ""), contact.get("position", ""),
             contact.get("profile_text", "")]
    parts += [str(v) for v in contact.get("custom", {}).values()]
    return " ".join(parts).lower()


def score(contact, me):
    """Return (points, reasons) for one contact."""
    text = _text(contact)
    reasons = []
    if any(w in text for w in NYU_WORDS):
        reasons.append("nyu")
    clubs = [c.strip().lower() for c in me.get("clubs", []) if c.strip()]
    if any(c in text for c in clubs):
        reasons.append("club")
    roles = [r.strip().lower() for r in me.get("target_roles", []) if r.strip()]
    if any(r in text for r in roles):
        reasons.append("role")
    if contact.get("email"):
        reasons.append("email")
    points = sum(POINTS[r][0] for r in reasons)
    return points, [POINTS[r][1] for r in reasons]


def rank(contacts, me):
    """Contacts not yet reached out to, best first. Ties keep import order."""
    scored = []
    for i, c in enumerate(contacts):
        if c.get("status") != "new":
            continue
        points, reasons = score(c, me)
        scored.append((-points, i, c, points, reasons))
    scored.sort(key=lambda t: (t[0], t[1]))
    return [{"id": c["id"], "points": p, "reasons": r} for _, _, c, p, r in scored]
