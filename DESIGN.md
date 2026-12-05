# Design system (docs/app)

The website should feel like a polished student-built product with a clear NYU identity, not an admin portal. Each screen should be scannable in 5 seconds.

## Look: modeled on nyu.edu

As of Dec 4 the site follows the look of www.nyu.edu, measured from its live styles:

- **Top bar:** solid NYU Violet `#57068C` with white text. The footer is dark violet `#330662`.
- **Page and text:** white page, near-black text `#0B0B0B`, grey text `#595959`.
- **Type:** Helvetica Neue / Helvetica / Arial. NYU's own font, Perstare, is licensed, and this stack is what nyu.edu falls back to.
  - Headlines are huge, uppercase, weight 900, with tight letter spacing.
  - Section titles are bold, 22–28px.
- **Boxes:** flat, no shadows.
  - Sections are separated by thin `#E4E4E4` rules.
  - Summary boxes use light-grey `#F7F7F7` panels.
  - Featured items get a 4px violet top bar.
- **Buttons:** square, 3px corners, 12px × 16px padding, regular weight.
  - Primary buttons are violet and turn `#330662` on hover.
  - Secondary buttons have a violet outline.
  - Text links are bold with " ›".
- **Not official:** no NYU logo or wordmark is used. The footer says this is a student project and not an official NYU website.

The tokens below still apply. The nyu.edu block at the end of the page's CSS overrides the type, corners, shadows and card frames.

## Color tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--accent-fill` | `#57068C` NYU Violet | `#8900E1` Ultra Violet | Primary buttons, avatars, "You" node |
| `--accent` | `#57068C` | `#C99BFF` | Links, active tab, points (light violet keeps AA on dark) |
| `--accent-soft` | `#F3EBFA` | `#2A1A3D` | Chips, hovers, talking points |
| `--flame` | `#F5A623` | same | Torch, "chatted" nodes, button glow |
| `--bg` / `--card` | `#FFF` / `#FFF` | `#120A1A` / `#1C1226` | Page and cards |
| `--ink` / `--muted` | `#1E1428` / `#5E5668` | `#F4EEFA` / `#B9AEC6` | Text (both pass WCAG AA on their cards) |

The page is white by default with NYU Violet card frames (`--frame`). Dark mode is opt-in with the ☾/☀ button, which remembers the choice.

## Type

- **Display:** system serif (New York on Apple devices, then Iowan Old Style, Palatino, Georgia), used for headlines, numbers and names. There are no web fonts, so nothing is loaded from other sites.
- **UI:** system sans.
- **Scale:** 12 / 13 / 14 / 16 / 20 / 24 / 28–34 / 32–52 px (the hero uses `clamp`).
- **Section labels:** 13px uppercase.

## Space, shape, elevation

- **Spacing:** 4 / 8 / 12 / 16 / 24 / 32 / 48.
- **Radius:** 10 for inputs, 16 for cards, pills for buttons, tags and the status bar.
- Cards have a soft shadow. Cards marked `.lift` rise 2px with a violet shadow on hover.

## Motion

Every animation runs under 500ms except celebrations and the ambient flame. `prefers-reduced-motion` turns all of them off, including confetti.

| What | Duration | Easing |
|---|---|---|
| Hover, press | 160ms | `cubic-bezier(.2,.8,.2,1)` |
| Panels, tabs, fact-check result | 240ms | same |
| Page switch, drawer, setup dialog | 360ms | same |
| Map node appears | 420ms | spring `cubic-bezier(.34,1.56,.64,1)` |
| Primary button torch glow | 420ms | same as hover |
| Celebration toast / confetti | 2.6s / 1.1s | celebratory |

## Characters (original drawings, not NYU's official artwork)

- **Torch:** the logo, the hero and the "Writing…" loader. Its flame grows with your torch level.
- **Bobcat:**
  - Waves on the first setup step.
  - Cheers in the toast when you send, get a reply, chat, thank or follow up.
  - Sleeps on empty states.
- **Washington Square Arch line-art:** used twice, behind the hero torch and on the empty contact panel.

## Signature moments

1. **Torch level.** Your status changes, notes and follow-ups from the last 7 days brighten the torch: Unlit → Spark → Glow → Bright → Blazing. A streak counter sits next to it.
2. **Network map.** Contacts move inward as you network: outer ring not contacted, middle emailed, inner chatted. New people pop in, and clicking a dot opens that person.
3. **The status bar.** One tap moves someone along New → Drafted → Sent → Replied → Chat set → Chatted → Thanked. Real milestones get a Bobcat cheer and confetti, and the reminders update on their own.

## Not done yet (open for the team)

- AI-written talking points. Today's "Common ground" uses plain rules so it is always true.
- Bobcat reactions in more places.
- A real NYU font, if we get permission to use the brand files.
