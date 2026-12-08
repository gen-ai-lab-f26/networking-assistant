# INTENT.md: one-page product brief

Keep it to one page. Write it first, then update it when testing changes your mind.

**Product:** Warmail (formerly Networking Assistant) · **Team:** Maverick Fu, Jia Xie Tang · **Product Page:** https://gen-ai-lab-f26.github.io/networking-assistant/

## 1. Who is it for?

- **The person:** A Stern student recruiting right now for a banking or consulting internship, who networks their way in. They send 10-30 cold emails a week, have several coffee chats, and track it all in a messy spreadsheet or in their head. First testers: three NYU students who are recruiting now (two Stern juniors and a senior), on Dec 6; see TEST_LOG section 3.
- **How you'll reach them to test:** We already know them. Each one uses the prototype for about 15 minutes, in person, on a real person they want to contact. We watch and don't coach.

## 2. Their workflow today, and with your product

- **Today (before):** Scroll LinkedIn and copy people into a sheet. Guess email formats or pay for a tool. Ask ChatGPT for a generic email, then fix wrong details by hand. Update the sheet after every email or chat, and often forget. Thank-yous and follow-ups go out late, or never.
- **With your product (after):** A 3-step setup first: job goals, resume, and a short "about me" written by the AI chat they already use. Then add people by pasting a LinkedIn profile link (Apollo fills in title, company and past jobs), pasting a page of LinkedIn search results, or attaching LinkedIn's export. "Who to contact next" always shows the top 3, each with a one-line description and tags (NYU Stern alum, same club, target role), and Draft, Save or Skip. Find email asks Apollo for a work email. The draft is fact-checked against the saved profile, then opens in Gmail, Outlook or Mail for the student to send. One tracker holds status, dates and notes, with reminders for thank-yous and follow-ups, and fields each student chooses to track per contact (for example title, hobby, how we met).

## 3. Your core claim

A recruiting student can go from a pasted LinkedIn profile to an accurate, personal cold email they would send with only small edits in under 5 minutes, and never lose track of a thank-you or follow-up. We test this against a spreadsheet + ChatGPT baseline.

## 4. Why not just use a plain AI chat?

- **No made-up facts:** code checks every name, firm, role and school in the draft against the saved profile and blocks the draft on a mismatch. A plain chatbot can invent a title, a firm or a shared club.
- **It remembers:** one tracker with every contact, status and past chat notes. A chat forgets.
- **Fields you choose:** each student decides what to remember about a person (hobby, title, hometown, club), and drafts use those details. A chatbot has no structured memory of the people you've met.
- **Finds people and emails:** from a LinkedIn link, Apollo fills in title, company, past jobs and a work email; a chatbot can't look these up.
- **Follow-ups:** built-in reminders: thank-you within 24 hours of a chat, follow-up after about 7 days with no reply.
- **Rules you can see:** who to contact first is ranked by simple, visible rules (NYU alum +3, same club +2, target role +2, has email +1), and each suggestion shows why, not a black box.

## 5. Where a person checks the AI

The AI only drafts. The student reviews and edits every draft, and fixes or removes any flagged fact before copying or sending. Profile text that tries to give the AI orders is ignored and shown as a warning. The student decides whether to trust Apollo: we say when Apollo isn't sure of an email and label its info as possibly out of date. The app never sends anything: it opens the draft in the student's own email app, and the student sends it.

## 6. What one run costs

- **Cost per run:** about $0.00013 (one run = one email draft from one profile), measured. Drafts go through our Cloudflare Worker to OpenRouter (model: DeepSeek V4.1 Flash, with its "thinking" turned off, since a short email doesn't need it and it was using up the reply budget). Our 10 test drafts used short made-up profiles; a student with a full resume and "about me" sends more text, so expect up to about $0.0003.
- **How you measured it:** On Dec 7 we generated 10 drafts through our server, which returns OpenRouter's reported cost for each one. They averaged 372 tokens in and 152 out, and cost $0.00008 to $0.00019 each, $0.0013 for all 10 (about 2 seconds each, none empty).
- **Per month for 50 users:** 50 users × about 80 drafts each (20 a week, from section 1) = 4,000 drafts × about $0.00013 = about $0.50 a month, or up to about $1.20 if every student has a full resume and "about me" set up. Hosting is $0: GitHub Pages, Cloudflare's free Workers plan, and Supabase's free plan for Google sign-in and saved work. Apollo's free plan is $0 but gives the whole team only 75 credits a month (our server also caps lookups at 40 a day), far short of 50 users. If each lookup uses about 1 credit and each student looks up about as many people as they email (80 a month), 50 users need about 4,000 lookups a month: Apollo's Professional plan has 4,000 credits a month for $99 a month, or $79 a month billed yearly (Basic: 2,500 credits for $65, or $49 yearly). Prices from apollo.io/pricing on Dec 7, 2026. Apollo is the real cost and limit: about $79–99 a month, versus about $0.50 for the AI.

## 7. Your first 50 users

1. Our 3 uncoached outside testers (Dec 6), all NYU students recruiting now.
2. Stern finance and consulting club group chats.
3. A short demo post in Stern recruiting group chats.
4. Each tester invites 3 friends who are recruiting.

## 8. Not building (yet)

- Sending emails automatically
- Turning coffee chat notes into suggested field values and a thank-you draft
- Drafting LinkedIn messages (emails only for now)
- Scraping LinkedIn or connecting a LinkedIn account. LinkedIn's API doesn't allow it, and its terms forbid scraping. We use profile links with Apollo, pasted pages, and LinkedIn's export, which since Dec 2026 has only names and profile links.

## 9. Riskiest assumption

Students' real bottleneck is writing accurate, personal emails and keeping track of follow-ups, and they will trust our drafts enough to send them with only small edits. If testers rewrite most of every draft, or say their real problem is finding the right people, the email writer isn't the product. A second risk: finding people depends on Apollo's coverage. In our first test (Dec 4) it matched 1 of 2 NYU student profiles and returned no email for either; working alumni may be covered better, which we still need to check.
