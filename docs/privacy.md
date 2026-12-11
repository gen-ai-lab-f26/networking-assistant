---
title: Privacy
permalink: /privacy/
---

# Privacy

How [Networking Assistant](https://gen-ai-lab-f26.github.io/networking-assistant/app/) handles your data. Last updated December 10, 2026.

Warmail (formerly Networking Assistant) is a student project built by Jia Xie-Tang and Maverick Fu for the Generative AI Lab at NYU Stern. It helps you track networking contacts and draft cold emails.

## If you don't sign in

Everything stays in your browser: your profile, resume text, contacts and notes. We don't receive any of it, except what you send when you click an AI or lookup button (see below). Clearing your browser data deletes it, so download a backup file in Settings if you want a copy.

## If you sign in with Google

- **What we get from Google:** your name, email address and profile picture link. We use your email to show who's signed in and to keep your saved work tied to you. We don't get your Google password or access to your Gmail, Drive or Calendar.
- **What we save:** your profile, resume text, contacts and notes, as one copy, so you can open your work on any device.
- **Where it's stored:** in a database run by [Supabase](https://supabase.com/privacy), hosted in the United States. Database rules let each signed-in person read and change only their own copy. Nobody else using the app can see it.
- **Who else can see it:** only our two-person team has admin access to that database. We don't sell your data, use it for ads, or share it with anyone else.

## When you click an AI or lookup button

- **Write my email:** that contact's profile and your setup go to an AI model, through [OpenRouter](https://openrouter.ai/privacy), to write the draft.
- **Find email and add by link:** the person's name, company or LinkedIn link go to [Apollo.io](https://www.apollo.io/privacy-policy) to look up their work email, title and past jobs.
- **Lookup results:** the work email, title and past jobs found for a person are kept on our server for up to 60 days, so the same lookup doesn't have to be repeated. Nothing about who asked is kept with them.
- These go through our server on Cloudflare, which holds our keys. Nothing is sent until you click.

## Anonymous usage stats

To see what helps and what doesn't, the app counts how it's used. It's anonymous and on by default; turn it off any time in **Settings → Usage stats**. If your browser sends a "do not track" or Global Privacy Control signal, it starts off.

- **What we count:** which features are used (for example Write my email, Copy email, Mark sent), how many things the fact check flagged in each AI draft and of what kind, like a name or a job title (counts, not the words), whether the free backup AI wrote a draft, minutes the app is open and in use, which email tone you pick, and, when you copy or open a draft in mail, what share of the AI's draft you changed (a percentage) and how many times you edited it.
- **What we never collect:** your name, email address or Google account, your contacts or anything about them, your notes, your resume, or the text of any email or draft.
- **How it stays anonymous:** each browser gets a random ID that isn't linked to your account, and it changes when you sign out. The database only accepts our fixed list of event names and short labels, so it can't store free text.
- **Who sees it:** only our two-person team, as totals and averages, to improve Warmail.

## Totals for the team

To see whether Warmail works, our two-person team sees a few totals across all accounts. Only totals are shown, never anyone's contacts, notes, resume or emails, and any count of fewer than 5 students is hidden.

- **From saved work:** how many contacts there are, how many are marked sent, replied or chatted, how many follow-ups are done or missed, how contacts were added (typed in, a link, a pasted page or a file), their roles grouped from job titles (like "Analyst"), how many students sent a first email in their first week, and which tracked details (like "how we met") are picked.
- **From our server:** for each AI draft, how long it took and what it cost; for each lookup, whether an email was found and which firm was looked up. Never the person's name, the email text, or who asked.
- **Feedback:** a message you send with the Feedback button is also kept in our database, so we can read it in one place and count common themes.

## Tester waitlist

When all tester spots are taken, you can ask for a spot. We save the time you asked and, only if you type it, your email, so we can tell you when a spot opens. Email us to be removed.

## Old private-link sync

Before sign-in existed, sync saved a copy on our Cloudflare server under a private random link. Those links still work. The first time you sign in, your copy moves into your account.

## Sending email

The app never sends email for you. Open draft in Gmail, Outlook or the Mail app opens a new email with the draft filled in, and nothing goes out until you press Send there.

## Deleting your data

- **Your saved copy:** in the app, click your picture (top right) → **Account and data** → **Delete my saved copy**. It's removed from our database right away.
- **This browser's copy:** if you're signed in, click **Sign out**. Your work is saved to your account first, then removed from this browser, so the next person on this computer can't see it. If you never signed in, clear your browser data.
- **Everything, including your sign-in record:** email us and we'll delete it.

## Contact

Questions or deletion requests: Jia Xie-Tang (jx2884@stern.nyu.edu) or Maverick Fu (xf926@nyu.edu).
