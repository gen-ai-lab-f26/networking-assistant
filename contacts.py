"""The contact tracker: saved contacts, the LinkedIn CSV import, and reminders.

Everything is stored in data/ as JSON on the student's own computer. data/ is
in .gitignore so nobody's contacts end up on GitHub.
"""

import csv
import io
import json
import os
import uuid
from datetime import datetime, timedelta

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
CONTACTS_FILE = os.path.join(DATA_DIR, "contacts.json")
ME_FILE = os.path.join(DATA_DIR, "me.json")

# The steps a contact moves through, in order.
STATUSES = ["new", "drafted", "sent", "replied", "chat_scheduled", "chatted", "thanked"]

THANK_YOU_WITHIN = timedelta(hours=24)
FOLLOW_UP_AFTER = timedelta(days=7)

DEFAULT_ME = {
    "name": "",
    "background": "",
    "clubs": [],
    "target_roles": [],
    "custom_fields": ["title", "how we met", "hobby"],
}


def now_iso():
    return datetime.now().replace(microsecond=0).isoformat()


def _read(path, default):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _write(path, value):
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(value, f, indent=2, ensure_ascii=False)
    os.replace(tmp, path)


def load_me():
    me = dict(DEFAULT_ME)
    me.update(_read(ME_FILE, {}))
    return me


def save_me(me):
    current = load_me()
    for key in DEFAULT_ME:
        if key in me:
            current[key] = me[key]
    _write(ME_FILE, current)
    return current


def load_contacts():
    return _read(CONTACTS_FILE, [])


def save_contacts(contacts):
    _write(CONTACTS_FILE, contacts)


def new_contact(**fields):
    contact = {
        "id": uuid.uuid4().hex[:10],
        "first_name": "",
        "last_name": "",
        "company": "",
        "position": "",
        "email": "",
        "linkedin_url": "",
        "profile_text": "",
        "status": "new",
        "custom": {},
        "suggested": {},
        "notes": [],
        "history": [],
        "created_at": now_iso(),
    }
    for key, value in fields.items():
        if key in contact and value is not None:
            contact[key] = value.strip() if isinstance(value, str) else value
    return contact


def full_name(contact):
    return f"{contact.get('first_name', '')} {contact.get('last_name', '')}".strip()


def profile_for_check(contact):
    """All text we know about a contact. Drafts may only use facts from here."""
    parts = [
        full_name(contact),
        contact.get("company", ""),
        contact.get("position", ""),
        contact.get("profile_text", ""),
    ]
    parts += [str(v) for v in contact.get("custom", {}).values()]
    return "\n".join(p for p in parts if p)


def set_status(contact, status, when=None):
    if status not in STATUSES:
        raise ValueError(f"Unknown status: {status}")
    when = when or now_iso()
    contact["status"] = status
    contact.setdefault("history", []).append({"status": status, "at": when})
    stamp = {"sent": "sent_at", "replied": "replied_at", "chatted": "chat_at",
             "thanked": "thanked_at"}.get(status)
    if stamp:
        contact[stamp] = when
    return contact


def parse_linkedin_csv(text):
    """Parse LinkedIn's official Connections.csv export.

    The file starts with a few "Notes:" lines before the real header, so we
    look for the line that starts with "First Name".
    """
    lines = text.lstrip("﻿").splitlines()
    start = next((i for i, line in enumerate(lines) if line.startswith("First Name")), None)
    if start is None:
        raise ValueError("This doesn't look like LinkedIn's Connections.csv (no 'First Name' header).")
    rows = csv.DictReader(io.StringIO("\n".join(lines[start:])))
    contacts = []
    for row in rows:
        first = (row.get("First Name") or "").strip()
        last = (row.get("Last Name") or "").strip()
        if not first and not last:
            continue
        contacts.append(new_contact(
            first_name=first,
            last_name=last,
            linkedin_url=row.get("URL") or "",
            email=row.get("Email Address") or "",
            company=row.get("Company") or "",
            position=row.get("Position") or "",
        ))
    return contacts


def merge_imported(existing, imported):
    """Add imported contacts, skipping anyone already saved (same LinkedIn URL or name+company)."""
    def key(c):
        return c.get("linkedin_url") or f"{full_name(c).lower()}|{c.get('company', '').lower()}"
    seen = {key(c) for c in existing}
    added = [c for c in imported if key(c) not in seen]
    return existing + added, len(added)


def _parse(when):
    return datetime.fromisoformat(when) if when else None


def reminders(contact, now=None):
    """What the student owes this contact, if anything.

    - Thank-you: due within 24 hours of a coffee chat.
    - Follow-up: after about 7 days with no reply to a sent email.
    """
    now = now or datetime.now()
    out = []
    status = contact.get("status")
    chat_at = _parse(contact.get("chat_at"))
    sent_at = _parse(contact.get("sent_at"))
    if status == "chatted" and chat_at:
        due = chat_at + THANK_YOU_WITHIN
        out.append({"kind": "thank-you", "due": due.isoformat(), "overdue": now > due})
    if status == "sent" and sent_at and not contact.get("followed_up_at"):
        due = sent_at + FOLLOW_UP_AFTER
        if now >= due:
            out.append({"kind": "follow-up", "due": due.isoformat(), "overdue": True})
    return out
