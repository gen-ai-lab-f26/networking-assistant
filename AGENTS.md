# AGENTS.md: rules for your coding agent

Your agent reads this file first. Keep it short and current.

## Project

- **What this builds:** A local web app for students recruiting for internships: a contact tracker, cold email drafts that are fact-checked against the saved profile, ranking by visible rules, and thank-you / follow-up reminders.
- **Who it's for:** see `INTENT.md`
- **Stack:** Python 3 standard library only (no installs), one HTML page (`static/index.html`), the OpenRouter API. Data is saved as JSON in `data/`, which is never committed.
- **Files:** `app.py` (server and API), `contacts.py` (tracker, LinkedIn CSV import, reminders), `factcheck.py` (no-AI fact check), `ranking.py` (who to contact first), `drafting.py` (AI prompt and call), `tests/check.py` (automated checks).
- **Product Page:** `docs/index.md`, plain Markdown that GitHub Pages turns into the team's public page. Fill it only with facts from `INTENT.md` and `TEST_LOG.md`, and leave a [bracket] where the team has no answer yet.

## Commands

- **Install:** nothing to install. `cp .env.example .env` and add your OpenRouter key (only needed for AI drafts).
- **Run:** `python3 app.py`, then open http://localhost:8000
- **Check:** `python3 tests/check.py`

## Rules

1. **Plan first.** Before changing more than one file, propose a short plan and wait for a yes.
2. **Small changes.** One change at a time, small enough to explain in a sentence.
3. **Explain it.** Say what changed, why, what could break, and how you checked it.
4. **Check your work.** Run the checks and record the results in `TEST_LOG.md`. Never invent a result.
5. **No secrets in code.** Read keys from `.env`. Add new variable names to `.env.example`, never their values.
6. **Ask before acting on the world.** Don't send messages, spend money or publish anything without a person's OK.
7. **Stop when stuck.** If a fix fails twice, stop, say what failed, and ask before trying a third way.
