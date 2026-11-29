# INTENT.md: one-page product brief

Keep it to one page. Write it first, then update it when testing changes your mind.

**Product:** Networking Assistant · **Team:** Maverick Fu, Jia Xie Tang · **Product Page:** https://gen-ai-lab-f26.github.io/networking-assistant/

## 1. Who is it for?

- **The person:** An NYU sophomore recruiting right now for summer 2027 finance or consulting internships, who has to reach out to dozens of alumni and professionals and is tracking it in a spreadsheet or in their head. First testers: 4-5 friends and classmates who are recruiting now: [names].
- **How you'll reach them to test:** We already know them. Each one uses the prototype for about 15 minutes, in person, before Dec 8, on a real person they want to contact. We watch and don't coach.

## 2. Their workflow today, and with your product

- **Today (before):** Search LinkedIn for alumni, copy names into a spreadsheet (or don't), write each cold email from scratch or ask ChatGPT for a generic one, fix the details by hand, forget who replied and when to follow up, write thank-you notes from memory days later.
- **With your product (after):** Import LinkedIn connections (CSV) or paste a profile. The app ranks who to contact first, drafts a short personalized email or LinkedIn note from the saved profile, flags any fact it can't back up, and keeps a list of who needs a follow-up or thank-you and when. The student edits and sends the email themselves. When they email a tracked contact or put a coffee chat on their calendar, the app logs it automatically (Gmail and Google Calendar, read-only), so the tracker stays current without manual entry. Each student picks the fields they want to track per contact (for example title, hobby, how we met); after a coffee chat, the app suggests values from their notes and the student confirms them.

## 3. Your core claim

A recruiting student can go from a pasted LinkedIn profile to a cold email they would send with only small edits in under 3 minutes, with zero made-up facts about the person.

## 4. Why not just use a plain AI chat?

- **No made-up facts:** code checks every name, company, role and school in the draft against the saved profile. Anything that isn't there is flagged and blocked. A plain chatbot happily invents a shared club or the wrong job title.
- **It remembers:** one tracker with every contact, status and follow-up date. A chat forgets after the conversation ends.
- **It logs itself:** sent emails and calendar coffee chats with tracked contacts update the tracker automatically. With a chatbot, every update is copy and paste.
- **Fields you choose:** each student decides what to remember about a person (hobby, title, hometown, club), and drafts use those details. A chatbot has no structured memory of the people you've met.
- **Rules you can see:** who to contact first is ranked by simple, visible rules (NYU alum, same club, target role), not a black box.

## 5. Where a person checks the AI

The student reviews and edits every draft before using it. The app only creates drafts: it never sends an email or LinkedIn message by itself. Any flagged fact must be fixed or removed by the student before the draft can be copied. Field values the AI pulls from coffee chat notes stay "suggested" until the student confirms them, and any automatic log entry can be undone.

## 6. What one run costs

- **Cost per run:** `$[measure]` (one run = one email draft from one profile)
- **How you measured it:** Generate 10 drafts in the cube, compare the "On me" credit before and after, divide by 10.

## 7. Your first 50 users

Sophomores and juniors recruiting for finance and consulting at Stern and CAS. Reach them through: our own recruiting friends (about 10), posts in Stern finance and consulting club group chats, a short demo at a club meeting, and asking every tester to share it with 2 friends who are recruiting.

## 8. Not building (yet)

- Scraping LinkedIn (against its terms; we use the official export and pasted profiles)
- Sending emails automatically
- Reading any mail or calendar events beyond those with tracked contacts
- Finding email addresses through paid data services (Apollo, Hunter)

## 9. Riskiest assumption

Students' real bottleneck is writing personalized emails and keeping track of follow-ups, and they will trust the drafts enough to send them with only small edits. If testers rewrite most of every draft, or say their real problem is finding the right people, the email writer isn't the product.
