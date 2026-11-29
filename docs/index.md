# Networking Assistant

<!-- This file is your Product Page. Replace everything in [brackets] with your own words.
     Your page updates about a minute after you commit. Never put an API key here: this page is public. -->

For NYU students recruiting for internships: keep every networking contact in one place, write accurate personal cold emails in minutes, and never miss a thank-you or follow-up.

[See it work](#see-it-work) · [Try it]([link once the app is live]) · [Code](https://github.com/gen-ai-lab-f26/networking-assistant)

## Who it's for

**The person:** An NYU sophomore recruiting right now for summer 2027 finance or consulting internships, who has to reach out to dozens of alumni and professionals. We test with 4–5 friends and classmates who are recruiting now.

**Today:** They search LinkedIn for alumni, copy names into a spreadsheet (or don't), write each cold email from scratch or get a generic one from ChatGPT, fix the details by hand, forget who replied and when to follow up, and write thank-you notes from memory days later.

**With Networking Assistant:** They import their LinkedIn connections or paste a profile, see who to contact first, and get a short personalized draft with every fact checked against the saved profile. Sent emails and coffee chats are logged automatically, and the app shows who needs a thank-you or follow-up and when.

## See it work

![Replace demo.png with a screenshot or GIF of your product running on a real case](demo.png)

[Watch our 90-second demo video]([add the link before December 8])

## How it works

1. **In:** LinkedIn connections (the official CSV export) or a pasted profile, plus the student's own background. The student picks which fields to track per contact (for example title, hobby, how we met).
2. **The AI:** drafts a short personalized email or LinkedIn note from the saved profile, and turns coffee chat notes into suggested field values and a thank-you note.
3. **Code checks:** every name, company, role and school in a draft is checked against the saved profile; anything unsupported is flagged and blocked. Who to contact first is ranked by visible rules (NYU alum, same club, target role).
4. **A person approves:** the student edits every draft and sends it themselves; the app never sends anything. AI-suggested field values stay "suggested" until the student confirms them.
5. **Out:** a ready-to-send draft, and a tracker that updates itself when the student emails a contact or has a coffee chat on their calendar.

## Evidence

Baseline: [doing it by hand, or a plain AI chat]. The full log is in [TEST_LOG.md](https://github.com/gen-ai-lab-f26/networking-assistant/blob/main/TEST_LOG.md).

| Check | Baseline | Networking Assistant |
| --- | --- | --- |
| [Check 1] | [Pass or fail] | [Pass or fail] |
| [Check 2] | [Pass or fail] | [Pass or fail] |
| [Check 3] | [Pass or fail] | [Pass or fail] |
| [Check 4] | [Pass or fail] | [Pass or fail] |
| [Check 5, meant to break it] | [Pass or fail] | [Pass or fail] |

### Outside testers

[What two or three people outside your team did when you handed it over without coaching, and where they got stuck.]

### What broke, and what we changed

[One real failure, how you found it, and the fix.]

## What it costs

**Per run:** [$0.00], measured by generating 10 drafts and dividing the credit used by 10.

**At 50 users:** [Your estimate for a week of real use.]

## Our call

**[Ready for real users / Needs another round / Stop here]**

[Two or three sentences on why, pointing to your evidence.]

## Build log

### Ideation & build studio · November 24

We merged two ideas into one product: Maverick's networking assistant (contact tracker, cold email writer with a fact check, follow-up reminders, coffee chat notes) and Jia Xie Tang's additions (automatic logging of emails and coffee chats, and custom fields per contact). We set up this repo and wrote the first version of INTENT.md.

### Build studio · December 1

[What changed, and what your outside testers found.]

### Final demo · December 8

[What shipped, and what you would do next.]

## Who did what

[Name: what they owned. One line each.]

Models and tools used: [List them.]
# [Product name]

<!-- This file is your Product Page. Replace everything in [brackets] with your own words.
     Your page updates about a minute after you commit. Never put an API key here: this page is public. -->

[One sentence: who it's for, and the job it does for them.]

[See it work](#see-it-work) · [Try it](https://example.com) · [Code](https://github.com/gen-ai-lab-f26/your-repo)

## Who it's for

**The person:** [A real person or group you can test with before December 8.]

**Today:** [How they do this job now, and what is slow, manual or broken about it.]

**With [product name]:** [What changes for them in one sitting.]

## See it work

![Replace demo.png with a screenshot or GIF of your product running on a real case](demo.png)

[Watch our 90-second demo video](https://example.com) (add the link before December 8)

## How it works

1. [What goes in]
2. [What the AI does]
3. [What code checks, where a model on its own would slip]
4. [Where a person reviews or approves]
5. [What comes out]

## Evidence

Baseline: [doing it by hand, or a plain AI chat]. The full log is in [TEST_LOG.md](https://github.com/gen-ai-lab-f26/your-repo/blob/main/TEST_LOG.md).

| Check | Baseline | [Product name] |
| --- | --- | --- |
| [Check 1] | [Pass or fail] | [Pass or fail] |
| [Check 2] | [Pass or fail] | [Pass or fail] |
| [Check 3] | [Pass or fail] | [Pass or fail] |
| [Check 4] | [Pass or fail] | [Pass or fail] |
| [Check 5, meant to break it] | [Pass or fail] | [Pass or fail] |

### Outside testers

[What two or three people outside your team did when you handed it over without coaching, and where they got stuck.]

### What broke, and what we changed

[One real failure, how you found it, and the fix.]

## What it costs

**Per run:** [$0.00], measured by [how you measured it].

**At 50 users:** [Your estimate for a week of real use.]

## Our call

**[Ready for real users / Needs another round / Stop here]**

[Two or three sentences on why, pointing to your evidence.]

## Build log

### Ideation & build studio · November 24

[Your initial idea, repo setup, what you started building, and what you learned in class.]

### Build studio · December 1

[What changed, and what your outside testers found.]

### Final demo · December 8

[What shipped, and what you would do next.]

## Who did what

[Name: what they owned. One line each.]

Models and tools used: [List them.]
