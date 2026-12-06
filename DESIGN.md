# Design system (docs/app)

The website should feel like a polished student-built product with a clear NYU identity, not an admin portal. Each screen should be scannable in 5 seconds.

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
- **Mono:** system mono (SF Mono, Menlo), only for small `// labels`, chips and stat labels.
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

## The mark (dot-matrix flame)

There is one small mark: a pixel flame on a 7×14 grid. It uses the same LED dots as the stage, with NYU Violet edges and a flame-orange core. It replaced the Bobcat and the in-app torch drawings. The logo keeps the original torch.

- **Logo:** the original torch drawing (unchanged).
- **Torch-level stat:** taller and brighter as your level rises (Unlit → Blazing). Grey when unlit.
- **"Writing…" loader, celebration toast and setup guide:** a lit flame whose tip flickers.
- **Empty contact list:** a grey flame.
- **Washington Square Arch line-art:** still used on the empty contact panel.

## Signature moments

1. **Torch level.** Your status changes, notes and follow-ups from the last 7 days brighten the torch: Unlit → Spark → Glow → Bright → Blazing. A streak counter sits next to it.
2. **Network map.** Contacts move inward as you network: outer ring not contacted, middle emailed, inner chatted. New people pop in, and clicking a dot opens that person.
3. **The status bar.** One tap moves someone along New → Drafted → Sent → Replied → Chat set → Chatted → Thanked. Real milestones get a flame toast and confetti, and the reminders update on their own.

## The stage (dark dot-matrix panels)

Used in two places only: the landing hero and the dashboard greeting. Everything else stays white so content is easy to read.

- **What it shows:** violet light threads converge on a flickering torch flame, meaning your network meeting at a coffee chat. They're drawn on a coarse 5px grid with thin dark gaps, so it reads as an LED or ASCII dot-matrix.
- **On top:** white text, a white primary button, frosted-glass secondary buttons and chips, and small mono `// labels`.
- **Readability:** the side with the text is darkened. On phones the darkening is stronger and the flame moves to the right edge.
- **Cost:** it's canvas only, with no libraries. It runs at 30 fps, pauses off-screen or in a background tab, and shows one still frame with reduced motion.
- **Tokens:**
  - `--stage:#0C0612` is the panel color.
  - `--font-mono` is used for labels and chips.
  - Stat labels are 11px mono uppercase.

## Not done yet (open for the team)

- AI-written talking points. Today's "Common ground" uses plain rules so it is always true.
- A real NYU font, if we get permission to use the brand files.
