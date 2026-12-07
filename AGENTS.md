# AGENTS.md: rules for your coding agent

Your agent reads this file first. Keep it short and current.

## Project

- **What this builds:** A web app for students recruiting for internships: a contact tracker, cold email drafts that are fact-checked against the saved profile, ranking by visible rules, Apollo email lookup, and thank-you / follow-up reminders.
- **Who it's for:** see `INTENT.md`
- **Live app:** `docs/app/` (plain HTML and JavaScript, no build step), served by GitHub Pages at https://gen-ai-lab-f26.github.io/networking-assistant/app/. Data is saved in the browser (localStorage), with optional sync: Google sign-in through Supabase (`supabase/`), where each student can only read and write their own row. `index.html` holds the page, tracker and reminders; `factcheck.js` (no-AI fact check), `ai.js` (drafting), `onboarding.js` (setup), `suggest.js` (adding and ranking people). Open `/app/?test` for the built-in checks.
- **Server:** a Cloudflare Worker holds the OpenRouter and Apollo keys as secrets and handles drafts and lookups (plus the old private-link sync, kept until everyone has signed in). Its code is kept outside this repo; keys never go in the repo or the browser.
- **Earlier prototype:** `app.py`, `contacts.py`, `factcheck.py`, `ranking.py`, `drafting.py`, `static/index.html`, `tests/check.py` (Python 3 standard library, data in `data/`, never committed). Keep the fact check rules in `factcheck.py` and `docs/app/factcheck.js` the same.
- **Product Page:** `docs/index.md`, plain Markdown that GitHub Pages turns into the team's public page. Fill it only with facts from `INTENT.md` and `TEST_LOG.md`, and leave a [bracket] where the team has no answer yet.

## Commands

- **Run the live app locally:** `python3 -m http.server 8765 --bind 127.0.0.1 -d docs`, then open http://127.0.0.1:8765/app/
- **Check:** open http://127.0.0.1:8765/app/?test, and `python3 tests/check.py` for the prototype
- **Run the prototype:** `cp .env.example .env`, add your OpenRouter key, then `python3 app.py` and open http://localhost:8000

## Rules

1. **Plan first.** Before changing more than one file, propose a short plan and wait for a yes.
2. **Small changes.** One change at a time, small enough to explain in a sentence.
3. **Explain it.** Say what changed, why, what could break, and how you checked it.
4. **Check your work.** Run the checks and record the results in `TEST_LOG.md`. Never invent a result.
5. **No secrets in code.** Read keys from `.env`. Add new variable names to `.env.example`, never their values.
6. **Ask before acting on the world.** Don't send messages, spend money or publish anything without a person's OK.
7. **Stop when stuck.** If a fix fails twice, stop, say what failed, and ask before trying a third way.
