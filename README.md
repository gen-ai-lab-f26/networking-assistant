# Warmail (formerly Networking Assistant)

> **One line:** For Stern students recruiting for internships: keep every networking contact in one place, write accurate personal cold emails in minutes, and never miss a thank-you or follow-up.

- **Team:** Maverick Fu, Jia Xie Tang
- **Product Page:** https://gen-ai-lab-f26.github.io/networking-assistant/
- **Live app:** https://gen-ai-lab-f26.github.io/networking-assistant/app/ (works in any browser with no account; sign in with Google to use it on more than one device)

## Start here

1. **Turn on your Product Page:** Settings → Pages → Deploy from a branch → main → /docs → Save. About a minute later it's live at the address above.
2. **Add your teammates:** Settings → Collaborators and teams → Add people, with the Write role.
3. **Start [`INTENT.md`](./INTENT.md) during Week 5 (November 24):** who it's for, their workflow today, and your riskiest assumption.
4. **Build the smallest version that runs on a real case,** and start testing it early.
5. **Log your checks and testers in [`TEST_LOG.md`](./TEST_LOG.md) as you go,** not the night before.
6. **Keep your Product Page current** in [`docs/index.md`](./docs/index.md). It's plain text: replace everything in [brackets].

## Make your commits count

Everyone on the team commits to this repo on at least two different days every week. It's part of your own grade. Git only knows a commit is yours if it knows who you are, so run this once in your cube or on your laptop, with your own name and the email on your GitHub account:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

If GitHub keeps your email private, use the noreply address it shows under Settings → Emails. Commits you make on GitHub's website count automatically.

## The easiest way to edit

You don't need to install anything. On GitHub, open a file, press the pencil to edit it, then press **Commit changes**. Your Product Page updates about a minute later.

To add your screenshot, open the `docs` folder, choose **Add file → Upload files**, and upload a picture named `demo.png`. It replaces the placeholder.

## Let your agent help

Clone this repo into your cube or onto your laptop, start your agent (Pi, Claude Code or Codex) inside the folder, and try:

- "Read INTENT.md and TEST_LOG.md, then fill in docs/index.md. Don't make anything up: leave a [bracket] wherever we don't have the answer yet."
- "Show me what changed, write a short commit message that says why, then commit and push."

## What's in this repo

| File | What it's for | Hand in? |
| --- | --- | --- |
| [`docs/index.md`](./docs/index.md) | Your public Product Page: pitch, demo, evidence | Its link |
| [`INTENT.md`](./INTENT.md) | Your one-page product brief | Yes |
| [`TEST_LOG.md`](./TEST_LOG.md) | Baseline, five checks, testers, fixes | Yes |
| [`AGENTS.md`](./AGENTS.md) | The rules your agent reads first | |
| [`.env.example`](./.env.example) | Where API keys go. Your real `.env` stays off GitHub. | |

The [Final Project brief](https://www.icerynk.com/c/fa26-tech-ub-41-7w2-001/content/final-project-ai-product-and-demo) in Icerynk has the rubric and the submission box.

## Working from your cube or laptop

```bash
git clone https://github.com/gen-ai-lab-f26/<your-repo>.git
cd <your-repo>
```

Pull before you start (`git pull`), commit when something works, and push when you're done (`git push`). Pushing from your cube asks for your GitHub username and a password: use a personal access token (GitHub → Settings → Developer settings → Personal access tokens), never your GitHub password. Treat the token like a password and keep it out of the repo.

## Running it

**The live app** is `docs/app/`, served by GitHub Pages at the link above. Nothing to install: open the link. To work on it, serve the folder locally (`python3 -m http.server 8765 --bind 127.0.0.1 -d docs`, then open http://127.0.0.1:8765/app/) and open `/app/?test` to run its built-in checks. AI drafts and Apollo lookups go through the team's Cloudflare Worker, which holds the keys, so students need no key. Sign-in is optional: students sign in with Google (top right), and their work is saved in Supabase, one row per student behind database access rules (setup in `supabase/SETUP.md`, table in `supabase/schema.sql`).

**The earlier local prototype** (`app.py`, `static/index.html`) still runs with Python 3's standard library and is kept for reference:

```bash
cp .env.example .env        # then paste your OpenRouter key into .env
python3 app.py              # open http://localhost:8000
python3 tests/check.py      # automated checks (no API key needed)
```

### What works now (live app)

- **Setup:** job goals, resume (read in the browser) and an "about you" summary from ChatGPT, used by drafts, the fact check and ranking.
- **Adding people:** paste one LinkedIn profile link (Apollo fills in title, company, work email and past jobs), copy and paste a whole page of LinkedIn search results, or attach the official Connections.csv.
- **Who to contact next:** ranked by visible rules: NYU/Stern alum +3, same club +2, target role +2, has an email +1.
- **Cold email drafts:** the AI writes a short draft from the saved profile only; text in the profile is treated as data, not instructions.
- **Fact check (no AI):** every name, company, school, job title and year in the draft must appear in the saved profile or your background. Anything else is flagged and copying or sending stays locked until it's fixed.
- **Find email:** Apollo looks up a work email on a click, and says when it isn't sure.
- **Sending:** opens the draft in Gmail, Outlook or the Mail app; the student sends it and clicks Mark as sent. The app never sends anything.
- **Tracker and reminders:** status for each contact (new → drafted → sent → replied → chat scheduled → chatted → thanked), notes, custom fields you choose, a thank-you reminder within 24 hours of a chat, and a follow-up reminder after 7 days with no reply.
- **Your data:** saved in the browser. Optionally, sign in with Google to keep it in your account and open it on any device, or download a backup file. See the [privacy page](https://gen-ai-lab-f26.github.io/networking-assistant/privacy/).

### Not built yet

- Turning coffee chat notes into suggested custom-field values and a thank-you draft
- Drafting a LinkedIn message (only emails for now)
- Measuring cost per draft
- Running the five checks in TEST_LOG.md with real profiles and testers
