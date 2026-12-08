# Warmail

<!-- This file is your Product Page. Replace everything in [brackets] with your own words.
     Your page updates about a minute after you commit. Never put an API key here: this page is public. -->

For NYU students recruiting for internships: keep every networking contact in one place, write accurate personal cold emails in minutes, and never miss a thank-you or follow-up.

[See it work](#see-it-work) · [Try it](https://gen-ai-lab-f26.github.io/networking-assistant/app/) · [Code](https://github.com/gen-ai-lab-f26/networking-assistant)

## Who it's for

**The person:** An NYU sophomore recruiting right now for summer 2027 banking, consulting or tech internships, who has to reach out to dozens of alumni and professionals. We test with 4–5 friends and classmates who are recruiting now.

**Today:** They search LinkedIn for alumni, copy names into a spreadsheet (or don't), write each cold email from scratch or get a generic one from ChatGPT, fix the details by hand, forget who replied and when to follow up, and write thank-you notes from memory days later.

**With Warmail:** They import their LinkedIn connections or paste a profile, see who to contact first, and get a short personalized draft with every fact checked against the saved profile. After sending, one click marks the email as sent, coffee chats are logged in the same tracker, and the app shows who needs a thank-you or follow-up and when.

## See it work

![Replace demo.png with a screenshot or GIF of your product running on a real case](demo.png)

[Watch our 90-second demo video]([add the link before December 8])

## How it works

1. **In:** a LinkedIn profile link, a copied page of LinkedIn search results, or the official connections CSV, plus the student's own background (job goals, resume and an AI-written summary). The student picks which fields to track per contact (for example title, hobby, how we met).
2. **The AI:** drafts a short personalized cold email from the saved profile. Apollo.io looks up a work email, title and past jobs when the student clicks.
3. **Code checks:** every name, company, role and school in a draft is checked against the saved profile; anything unsupported is flagged and blocked. Who to contact first is ranked by visible rules (NYU alum, same club, target role).
4. **A person approves:** the student edits every draft and sends it themselves; the app never sends anything. The student decides whether to trust an Apollo.io email (we say when Apollo.io isn't sure).
5. **Out:** a ready-to-send draft that opens in Gmail, Outlook or the Mail app, and a tracker where the student marks each email sent and logs each chat, with thank-you and follow-up reminders. Nothing is logged from Gmail or a calendar automatically.

## Your data

- **Saved in your browser.** Contacts, notes and your resume text live in this browser. You can use the app without an account.
- **Sign in with Google (optional).** Click Sign in (top right) to save your work to your account and open it on any device. It's stored with Supabase, and database rules let only you read or change it. Delete it any time: click your picture → Account and data.
- **AI drafts.** When you click Write my email, that contact's profile and your setup go to an AI model (through OpenRouter) to write the draft. Nothing is sent until you click.
- **Find email and add by link.** These send the person's name, company or LinkedIn link to Apollo.io to look up their work email, title and past jobs. Only when you click.
- **Sending.** The app never sends email for you. Open draft in Gmail, Outlook or Mail app opens a new email with the draft filled in, and nothing goes out until you press Send there.

Full details: [Privacy](privacy/).

## Evidence

Baseline: [doing it by hand, or a plain AI chat]. The full log is in [TEST_LOG.md](https://github.com/gen-ai-lab-f26/networking-assistant/blob/main/TEST_LOG.md).

| Check | Baseline | Warmail |
| --- | --- | --- |
| [Check 1] | [Pass or fail] | [Pass or fail] |
| [Check 2] | [Pass or fail] | [Pass or fail] |
| [Check 3] | [Pass or fail] | [Pass or fail] |
| [Check 4] | [Pass or fail] | [Pass or fail] |
| [Check 5, meant to break it] | [Pass or fail] | [Pass or fail] |

### Outside testers

Three NYU students who are recruiting now (two juniors and a senior) tried it on Dec 6, in person and on their own, with us asking questions only afterward.

- **Investment banking (our first tester).** Got lost after adding people ("didn't know where they went"), thought she had really sent the email, and asked "do I actually have to send this?" That evening we put Find people next to Who to contact next, replaced the status bar with a Tracker page, and made every send button say it only opens a draft.
- **Consulting, product and data science.** Tested the fixed version. The fact check blocked true words ("oh wow, I couldn't even put if I am CAS"), and he opened the draft before finding the email ("where is the email?"). We numbered the drafting steps with Find email first, said Apollo.io instead of Apollo, and let everyday words like "Fellow" pass. "CAS" is still blocked unless it's in your profile.
- **Private equity and real estate.** Liked how concise the email was, but couldn't tell what made up the match % for anyone past the top 6, and asked which address it sends from. Now anyone's match % breakdown can be opened.

### What broke, and what we changed

[One real failure, how you found it, and the fix.]

## What it costs

**Per run:** about $0.00013 per email draft, measured: we generated 10 drafts through our server, which reports OpenRouter's cost for each one ($0.0013 for all 10). Drafts use DeepSeek V4.1 Flash through OpenRouter. Our test drafts used short made-up profiles; a student with a full resume and "about me" sends more text, so expect up to about $0.0003.

**At 50 users:** 50 students × about 80 drafts a month (20 a week) = 4,000 drafts, so about $0.50 a month for the AI, or up to about $1.20 with full setups. Hosting is $0 (GitHub Pages, Cloudflare Workers and Supabase free plans). The real limit is Apollo.io: its free plan gives the whole team about 95 lookups a month, so 50 users would need a paid plan.

## Our call

**[Ready for real users / Needs another round / Stop here]**

[Two or three sentences on why, pointing to your evidence.]

## Build log

### Ideation & build studio · November 24

We merged two ideas into one product: Maverick's networking assistant (contact tracker, cold email writer with a fact check, follow-up reminders, coffee chat notes) and Jia Xie Tang's additions (automatic logging of emails and coffee chats, and custom fields per contact). We set up this repo and wrote the first version of INTENT.md.

### Build studio · December 1

Over Nov 24–30 we turned the idea into a plan. We merged our two proposals in INTENT.md: Apollo.io looks up a person's work email, title and past jobs; each student picks custom fields to track per contact; and emails and coffee chats are logged by hand for now, with automatic Gmail and Calendar logging set aside. We filled in this Product Page from INTENT.md and planned the baseline and five checks in TEST_LOG.md, including one meant to break the fact check with a profile that tries to give the AI orders. No outside testers yet: there was no app to hand over until it went online on Dec 4.

### Final demo · December 8

[What shipped, and what you would do next.]

## Who did what

[Name: what they owned. One line each.]

Models and tools used: DeepSeek V4.1 Flash through OpenRouter (email drafts); Chrome's built-in AI (Gemini Nano) and Qwen2.5 1.5B running in the browser with WebLLM (free backups when our server can't answer); Apollo.io (work emails, titles and past jobs); Cloudflare Workers (our server, which holds the keys); Supabase with Google sign-in (saved work); GitHub Pages (hosting); Google Forms (feedback); Claude Code (coding agent).
