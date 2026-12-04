"""Networking Assistant: a small local web app.

Run:  python3 app.py   then open http://localhost:8000
Only Python's standard library is used, so there is nothing to install.
"""

import json
import os
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import contacts as store
import drafting
import ranking

ROOT = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(ROOT, "static")
EDITABLE = {"first_name", "last_name", "company", "position", "email",
            "linkedin_url", "profile_text", "custom"}


def load_env(path=os.path.join(ROOT, ".env")):
    """Read KEY=value lines from .env into the environment (keys stay off GitHub)."""
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def state():
    me = store.load_me()
    people = store.load_contacts()
    ranked = {r["id"]: r for r in ranking.rank(people, me)}
    for c in people:
        c["rank"] = ranked.get(c["id"])
        c["reminders"] = store.reminders(c)
    return {"me": me, "contacts": people, "statuses": store.STATUSES}


def find(people, contact_id):
    for c in people:
        if c["id"] == contact_id:
            return c
    raise KeyError(contact_id)


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, body, kind="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _body(self):
        length = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(length) or b"{}")

    def log_message(self, fmt, *args):  # keep the terminal quiet
        pass

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            with open(os.path.join(STATIC, "index.html"), "rb") as f:
                return self._send(200, f.read(), "text/html; charset=utf-8")
        if self.path == "/api/state":
            return self._send(200, state())
        self._send(404, {"error": "Not found"})

    def do_POST(self):
        try:
            body = self._body()
            people = store.load_contacts()

            if self.path == "/api/me":
                store.save_me(body)
                return self._send(200, state())

            if self.path == "/api/contacts":
                people.append(store.new_contact(**{k: v for k, v in body.items() if k in EDITABLE}))
                store.save_contacts(people)
                return self._send(200, state())

            if self.path == "/api/import":
                imported = store.parse_linkedin_csv(body.get("csv", ""))
                people, added = store.merge_imported(people, imported)
                store.save_contacts(people)
                return self._send(200, {**state(), "added": added, "skipped": len(imported) - added})

            m = re.fullmatch(r"/api/contacts/(\w+)(/status|/draft|/check|/note|/delete)?", self.path)
            if m:
                contact = find(people, m.group(1))
                action = m.group(2)
                if action is None:
                    for k, v in body.items():
                        if k in EDITABLE:
                            contact[k] = v
                elif action == "/status":
                    store.set_status(contact, body["status"])
                    if body.get("followed_up"):
                        contact["followed_up_at"] = store.now_iso()
                elif action == "/note":
                    contact.setdefault("notes", []).append({"at": store.now_iso(), "text": body["text"]})
                elif action == "/delete":
                    people.remove(contact)
                elif action == "/check":
                    me = store.load_me()
                    return self._send(200, drafting.check_draft(body.get("text", ""), contact, me))
                elif action == "/draft":
                    result = drafting.draft_email(contact, store.load_me())
                    if contact["status"] == "new":
                        store.set_status(contact, "drafted")
                    store.save_contacts(people)
                    return self._send(200, result)
                store.save_contacts(people)
                return self._send(200, state())

            self._send(404, {"error": "Not found"})
        except KeyError as e:
            self._send(404, {"error": f"No contact {e}"})
        except (ValueError, RuntimeError) as e:
            self._send(400, {"error": str(e)})


def main():
    load_env()
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Networking Assistant running at http://localhost:{port}  (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
