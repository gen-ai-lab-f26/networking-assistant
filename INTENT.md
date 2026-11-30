# INTENT.md: one-page product brief

Keep it to one page. Write it first, then update it when testing changes your mind.

**Product:** Networking Assistant · **Team:** Maverick Fu, Jia Xie Tang · **Product Page:** https://gen-ai-lab-f26.github.io/networking-assistant/

## 1. Who is it for?

- **The person:** A Stern sophomore recruiting right now for a summer 2027 internship in banking, consulting or tech. They send 10-30 cold emails a week, have several coffee chats, and track it all in a messy spreadsheet or in their head. First testers: 4-5 friends and classmates who are recruiting now: [names].
- **How you'll reach them to test:** We already know them. Each one uses the prototype for about 15 minutes, in person, on a real person they want to contact. We watch and don't coach.

## 2. Their workflow today, and with your product

- **Today (before):** Scroll LinkedIn and copy people into a sheet. Guess email formats or pay for a tool. Ask ChatGPT for a generic email, then fix wrong details by hand. Update the sheet after every email or chat, and often forget. Thank-yous and follow-ups go out late, or never.
- **With your product (after):** Import the LinkedIn connections CSV or paste a profile. Look up the work email (Apollo) or paste one. Get a short, personalized draft that is fact-checked against the saved profile. Copy it, send it yourself, and the contact's status, dates and notes live in one tracker, with reminders for thank-yous and follow-ups. Each student picks the fields they want to track per contact (for example title, hobby, how we met); after a coffee chat, the app suggests values from their notes and the student confirms them.

## 3. Your core claim

A recruiting student can go from a pasted LinkedIn profile to an accurate, personal cold email they would send with only small edits in under 5 minutes, and never lose track of a thank-you or follow-up. We test this against a spreadsheet + ChatGPT baseline.

## 4. Why not just use a plain AI chat?

- **No made-up facts:** code checks every name, firm, role and school in the draft against the saved profile and blocks the draft on a mismatch. A plain chatbot can invent a title, a firm or a shared club.
- **It remembers:** one tracker with every contact, status and past chat notes. A chat forgets.
- **Fields you choose:** each student decides what to remember about a person (hobby, title, hometown, club), and drafts use those details. A chatbot has no structured memory of the people you've met.
- **Finds emails:** Apollo lookup fills in a work email; a chatbot can't look it up.
- **Follow-ups:** built-in reminders: thank-you within 24 hours of a chat, follow-up after about 7 days with no reply.
- **Rules you can see:** who to contact first is ranked by simple, visible rules (NYU alum, same club, target role), not a black box.

## 5. Where a person checks the AI

The AI only drafts and suggests. The student reviews and edits every draft, fixes or removes any flagged fact before copying, confirms AI-suggested custom fields from chat notes, and decides whether to trust an Apollo email (we show Apollo's confidence). The app never sends anything: the student sends every email themselves.

## 6. What one run costs

- **Cost per run:** `$[measure]` (one run = one email draft from one profile). Our estimate is about 1 cent or less; not measured yet. Supabase and Apollo's free plan are $0 at class scale; Apollo's free credit limit is the real constraint.
- **How you measured it:** Generate 10 drafts, compare API credit before and after, divide by 10.

## 7. Your first 50 users

1. 4-5 recruiting friends and classmates as uncoached testers (week of Dec 1).
2. Stern finance, consulting and tech club group chats.
3. A short demo post in Stern sophomore recruiting chats.
4. Each tester invites 3 friends who are recruiting.

## 8. Not building (yet)

- Automatic Gmail and Google Calendar logging. For now the student copies the draft into Gmail, marks it "sent" in our tracker, and logs chats there; our own reminders replace the calendar. We add Gmail/Calendar only if the core loop works early.
- Sending emails automatically
- Scraping LinkedIn or connecting a LinkedIn account (LinkedIn's API doesn't allow it; we use the CSV export and pasted profiles)

## 9. Riskiest assumption

Students' real bottleneck is writing accurate, personal emails and keeping track of follow-ups, and they will trust our drafts enough to send them with only small edits. If testers rewrite most of every draft, or say their real problem is finding the right people, the email writer isn't the product.
