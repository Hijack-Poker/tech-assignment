# Handoff: Hijack Poker — Rewards & Streaks (Neon direction)

## Overview
Two player-facing dashboard screens for **Hijack Poker**:

1. **Rewards Dashboard** — the player's loyalty/tier home: current tier + monthly points, a season leaderboard, a tier-progression ladder, and a paginated points-history ledger.
2. **Streaks** — daily engagement: login & play streak counters, next milestones, a monthly activity heatmap, streak-freeze tokens, a rewards ledger, and a Daily Check-in action.

This package documents the **Neon competitive** accent direction (electric cyan → violet, with magenta heat). Both screens share one layout system; only the accent palette / glow / surface temperature differ from the other directions.

---

## About the Design Files
The files in this bundle are **design references created in HTML/React-via-Babel** — prototypes that show the intended look, layout, and behavior. **They are not production code to copy directly.**

The task is to **recreate these designs in the target codebase's existing environment** (React, Vue, Svelte, SwiftUI, etc.), using its established component library, styling system, routing, and data layer. If no front-end environment exists yet, choose an appropriate framework and implement there. Treat the HTML as the source of truth for *appearance and interaction*, not for file structure.

The prototype renders as inline React (Babel standalone in the browser). In a real app you would build these as normal components — the inline approach is only so the prototype runs from a single file.

## Fidelity
**High-fidelity.** Final colors, typography, spacing, radii, shadows, and interactions are all specified below and present in the files. Recreate the UI pixel-faithfully using the codebase's own primitives. Exact hex/measurement values are given in **Design Tokens**.

---

## Screens / Views

### Screen 1 — Rewards Dashboard
**Purpose:** The player sees their standing (tier, points, rank), how they compare on the leaderboard, what the next tier requires, and a detailed history of points earned.

**Page layout**
- Centered column, `max-width: 1240px`, horizontal padding `28px`, top padding `30px`, bottom `80px`.
- App bar (full width) → then a vertical stack with `22px` gaps:
  1. **Row A** — CSS grid `1.32fr / 1fr`, gap `22px`: Tier hero (left) + Leaderboard (right). `align-items: start`.
  2. **Tier Ladder** (full width).
  3. **Points History** (full width).
- Below `900px`: all multi-column rows collapse to a single column; `bignum` drops 80→64px.

**App bar** (shared by both screens)
- Flex row, space-between. Left: brand. Right cluster (`gap: 12px`): theme-swatch picker*, nav segmented control, notification bell, primary/secondary action.
- *The swatch picker is a prototype affordance for comparing directions — **omit it in production** (this Neon build already does).*
- **Brand:** 52×52 rounded-15px mark (gradient surface, gold-violet inner glow) holding a spade glyph; title `Rewards Dashboard` (Space Grotesk 700, 25px); subtitle `Hijack Poker · signed in as **demo-player**` (12.5px, muted; the username is accent-colored, weight 600).
- **Nav segmented control:** pill container (`bg: --surface`, `1px --line`, radius 12, padding 4). Two tabs (`Rewards`, `Streaks`), each `9px 16px`, radius 9, 13px/600 with a 15px leading icon. Active tab = accent gradient fill, text `--bg-0`, soft glow. Inactive = muted text, hover lightens.
- **Notification bell:** 44×44 icon button (`--surface`, `1px --line`, radius 12). Red badge top-right (`--crimson`, count `3`). Click toggles a 320px popover (3 items: tier-up, login reward, play-streak), each with a tinted icon chip. A full-viewport transparent scrim closes it.
- **Action (right-most):** on Rewards = `Log out` ghost button (icon + label); on Streaks = `Daily check-in` solid accent button.

**Component: Tier hero** (card)
- Card: `bg --surface` + faint top sheen, `1px --line`, radius `20px`, `--shadow-card`, padding `30px`. A large radial accent glow bleeds from top-right (decorative, `opacity .55`).
- Header row: 64×64 tier badge (rounded-18, conic accent ring) with a trophy icon + `Silver Tier` (Space Grotesk 700, 22px) and sub `Season standing · 1.25× points`. Right: pill `⚡ 1.25× points` (accent-tinted).
- **Big number:** monthly points, Space Grotesk 700, **80px**, `letter-spacing: -0.04em`, filled with a white→light vertical gradient (via `background-clip: text`). Label beneath: `monthly points earned` (13.5px muted).
- **Next-tier row:** left `Next: **Gold**`, right `<n> pts to go` (both nowrap). Then a 12px progress bar (accent gradient fill + glow), filled to `(points − tierMin) / (nextMin − tierMin)`.
- **Stat tiles:** 3-col grid, gap 14. Each tile `bg --surface-2`, `1px --line`, radius 14, padding 16: uppercase 11.5px key + 24px Space Grotesk value. Values: `Global Rank #49`, `This Month +1,125`, `Multiplier 1.25×`.

**Component: Leaderboard** (card)
- Header: title `★ Leaderboard` + pill `SEASON`.
- 10 ranked rows, grid `34px / 1fr / auto`, gap 14, padding `11px 10px`, radius 12, hover = `--surface-2`.
  - Rank 1–3 show a **medal chip** (30×30, rounded-9, gold/silver/bronze gradient, dark numeral). Ranks 4+ show a plain numeral (Space Grotesk 700, muted).
  - Name cell: 30×30 initials avatar (`--surface-3`, `1px --line`, rounded-9) + name (14.5px/600).
  - Points: pill, `--felt-dim` bg, `--felt-bright` text, Space Grotesk 700, tabular.
- A `1px --line` divider, then a pinned **"You"** row (rank `49`, avatar `YOU`, points `1,125`) highlighted: accent-tinted bg, `1px` accent border, accent rank/name, accent-gradient points pill with dark text.

**Component: Tier Ladder** (card) — *replaces the old empty "Tier Timeline"*
- Header: title `◎ Tier Ladder` + pill `SILVER · 1,125 PTS`.
- 5-column grid (Bronze, Silver, Gold, Platinum, Diamond). A horizontal track sits behind the row (`left/right: 8%`, top 40px, 3px, `--surface-3`), with an accent-gradient fill to `min(100, points / maxTierMin)`.
- Each **rung:** 66×66 rounded-18 node + name + `min pts` + `mult×`.
  - Completed rungs: subtle accent border, tier-colored initial.
  - Current rung (Silver): accent-gradient fill, dark initial, lifted `-2px`, ring glow, a small `YOU` badge (felt-bright) at top-right.
  - Locked rungs: `opacity .55`, muted name.
- Thresholds: Bronze 0 (1.0×), Silver 750 (1.25×), Gold 2,000 (1.5×), Platinum 4,000 (1.75×), Diamond 7,500 (2.0×).

**Component: Points History** (card)
- Header: title `🕘 Points History` + pill `62 ENTRIES`.
- Table columns: **Date, Type, Stakes, Base (right), Mult (right), Earned (right)**.
  - Header cells: 11.5px/700 uppercase, `letter-spacing .08em`, `--ink-faint`, bottom `1px --line`.
  - Body cells: `15px 16px` padding, 14px, bottom `1px --line`, row hover = `--surface-2`.
  - **Type** = tag chip (`--surface-3`, `1px --line`, radius 8) with a colored 6px dot keyed to type: gameplay → felt-bright, bonus → gold/accent, tourney → frost, streak → flame.
  - Numbers tabular. `Mult` muted, shown as `1.25×`. `Earned` accent-bright, weight 700, prefixed `+`.
- **Pager** (flex, right-aligned, `gap 22`): `Rows per page:` select (10 / 25 / 50) · `1–10 of 62` info · prev/next 36×36 buttons (disabled at ends).

---

### Screen 2 — Streaks
**Purpose:** Drive daily return visits. Show current login/play streaks, what's next, a calendar of activity, freeze protections, and recent streak rewards. Primary action: **Daily check-in**.

**Page layout** (same shell)
1. **Row A** — grid `0.9fr / 1.4fr`, gap 22: Streak heroes (left) + Next Milestones (right).
2. **Activity heatmap** (full width).
3. **Row B** — grid `1fr / 1.5fr`, gap 22: Streak Freezes (left) + Streak Rewards (right).
- App bar title becomes `Streaks`; brand mark uses a flame glyph context; right action becomes the solid **Daily check-in** button.

**Component: Streak heroes** (card, 2 cells split by a `1px --line`)
- Each cell: centered column, padding `30px 24px`. 56×56 tinted icon chip (login = flame/orange tint; play = indigo tint), big number (Space Grotesk 700, **52px**, color-coded), label (`Login streak` / `Play streak`, 14px/600, nowrap), sub `personal best N` (12px faint).
- Values: Login `3` (best 3), Play `7` (best 7).

**Component: Next Milestones** (card)
- Header: `◎ Next Milestones`.
- Two milestone rows, each: label line `<icon chip> Login → 7-day · 150 pts` (nowrap) with right-aligned `4 days to go`; then a 12px progress bar filled to `current/target`.
  - Login milestone bar = flame gradient; Play milestone bar = indigo gradient.
  - Data: Login → 7-day (150 pts), current 3, 4 days to go. Play → 14-day (800 pts), current 7, 7 days to go.

**Component: Activity heatmap** (card)
- Header: `⚡ Activity — June 2026` + pill `4 ACTIVE DAYS`.
- `max-width: 600px` block. Day-of-week header row (M T W T F S S, 10.5px/700 uppercase faint) over a 7-col grid (`gap 8`) of day cells.
- **Cell:** aspect-ratio 1, radius 9, `--surface-3` base, `1px --line`, day number top-right (11px/700 faint, tabular). Leading blanks before the 1st are empty/transparent. Hover scales `1.08`. Today (the 4th) gets a 2px accent ring.
- **Level colors** (`data-lvl`): 1 Logged-in = `rgba(70,201,142,.32)`; 2 Played = `--felt` solid; 3 Freeze-used = `rgba(90,176,255,.4)`; 4 Streak-broken = `rgba(255,92,108,.35)`. June seed: day1 Played, day2 Played, day3 Logged, day4 Logged (today).
- **Legend** below: None / Logged in / Played / Freeze used / Streak broken, each a 13px swatch + label.

**Component: Streak Freezes** (card)
- Header: `❄ Streak Freezes` (frost-colored icon) + pill `3 AVAILABLE` (frost-tinted).
- Row of **freeze tokens**: 52×52 rounded-14 chips with a snowflake. Available = frost tint + frost border; used = muted. Total shown = available + used (here 3 + 0).
- Note copy: `**0 used** this month. A freeze automatically protects your streak on a missed day — you're covered for 3 more.`

**Component: Streak Rewards** (card)
- Header: `★ Streak Rewards`.
- Table: **Date, Type, Milestone, Points (right)**.
  - Type = tag chip with a dot (Login → flame, Play → indigo).
  - Points = `--felt-bright`, weight 700, `+`.
- Rows: 6/4/2026 Login 3-day +50 · 6/2/2026 Play 7-day +300 · 5/29/2026 Play 3-day +100 · 5/26/2026 Login 3-day +50.

---

## Interactions & Behavior
- **Tab navigation:** Rewards ↔ Streaks swap the main view in-place (client state, no reload). App-bar title and right-most action update with the active tab.
- **Notification bell:** toggles a popover; an invisible full-screen scrim dismisses on outside click.
- **Pagination (Points History):** `Rows per page` (10/25/50) resets to page 0; prev/next clamp at bounds and disable at the ends; the `x–y of total` label updates.
- **Daily check-in (Streaks):**
  - First click: login streak `+1` (and best = max(best, new)); marks **today** in the heatmap as at-least "Logged in"; fires a **confetti** burst; shows a **toast** `Checked in! Login streak N` / `+50 points · 3-day milestone secured`; button label switches to `Checked in`.
  - Subsequent clicks: toast `Already checked in today` / `Come back tomorrow to extend your streak` (no double count).
  - Toast auto-dismisses after ~3.8s (bottom-left, slide-up).
- **Entrance animation:** cards fade-up + translateY(14px)→0 over 0.6s (staggered ~0.06–0.24s); progress bars grow from 0 to target; tier numbers and leaderboard points **count up** (~1.2–1.4s, cubic ease-out).
  - **Important pattern:** the *final* state is the CSS base (fully visible, final widths/numbers). Motion is opt-in — applied only via a `body.ready` class added on mount, gated behind `@media (prefers-reduced-motion: no-preference)`, and count-ups are skipped when `document.hidden` or reduced-motion. This guarantees correct rendering with no JS/animation (SSR, print, paused tabs).
- **Hover states:** rows tint to `--surface-2`; buttons lighten / lift 1px; heat cells scale; swatch/icon buttons lift.
- **Responsive:** single column under ~900px (Rewards) / ~1160px where noted; tables get horizontal scroll on overflow.

## State Management
Minimal client state (lift to the app's store/hooks as appropriate):
- `view`: `'rewards' | 'streaks'` (active tab; can be route-driven instead).
- `streak`: `{ login, loginBest, play, playBest, freezesAvailable, freezesUsed, milestones[], rewards[] }`.
- `activity`: `{ year, month, daysInMonth, firstWeekday, today, days[] }` where `days[i]` ∈ 0–4 (none/logged/played/freeze/broken).
- `checkedIn`: boolean guard for the daily action.
- `notifOpen`: boolean for the popover.
- `toast`: `{ id, title, sub } | null`.
- Points history is a list of `{ date, type, stakes, base, x, earned }`; pager keeps `rows` + `page`.

**Data fetching (real app):** tier/points/rank, leaderboard (season), tier thresholds, paginated points history, streak summary, monthly activity, freeze balance, streak-reward ledger. The check-in action should be a POST that returns the updated streak + reward and the client optimistically updates + toasts.

## Design Tokens — Neon direction

**Accent (primary)**
| Token | Value | Use |
|---|---|---|
| accent | `#38e6ff` | primary accent (icons, active text base) |
| accent-bright | `#8df4ff` | hover/bright |
| accent-deep | `#7b5cff` | gradient end (violet) |
| accent-gradient | `linear-gradient(135deg, #6ef0ff, #7b5cff)` | active tab, primary button, current rung, progress fills |
| accent-glow | `rgba(78,200,255,0.40)` | shadows/rings/bar glow |

**Secondary / semantic**
| Token | Value | Use |
|---|---|---|
| felt | `#19c7ac` / bright `#46f0d2` | leaderboard points, "played", positive |
| felt-dim | `rgba(70,240,210,0.14)` | felt pill bg |
| flame | `#ff48c4` / bright `#ff7ad8` | login streak / heat / streak dot |
| frost | `#4cb4ff` | freezes |
| crimson | `#ff4d6d` | badge / broken |

**Surfaces & lines**
| Token | Value |
|---|---|
| bg-0 (page) | `#06060f` |
| bg-1 | `#0a0b18` |
| surface (card) | `#10121f` |
| surface-2 (raised/hover) | `#171a2c` |
| surface-3 (chip/input) | `#1e2340` |
| line | `rgba(120,150,255,0.12)` |
| line-strong | `rgba(120,150,255,0.26)` |
| page background | `radial-gradient(1100px 720px at 80% -8%, rgba(123,92,255,0.18), transparent 60%), radial-gradient(900px 620px at 8% 2%, rgba(56,230,255,0.12), transparent 55%), #06060f` |

**Text**
| Token | Value |
|---|---|
| ink | `#eef1ff` |
| ink-soft | `#c3c8e0` |
| ink-mute | `#818aae` |
| ink-faint | `#59618a` |

**Typography**
- Display / numbers: **Space Grotesk** (400/500/600/700).
- Body / UI: **Plus Jakarta Sans** (400/500/600/700/800).
- Global `letter-spacing: -0.01em`; numbers use tabular figures (`font-variant-numeric: tabular-nums`).
- Scale: bignum 80px/700 (-0.04em) · streak number 52px/700 · tier name 22px/700 · brand 25px/700 · card title 18px/600 · stat value 24px/700 · body 14px · pill/tag 12px/700 · table head 11.5px/700 uppercase (.08em).

**Radius:** sm 10 · md 14 · lg 20 (cards) · xl 28 · pills/bars 999.
**Shadows:** card `0 1px 0 rgba(255,255,255,.02) inset, 0 18px 40px -24px rgba(0,0,0,.9)` · pop `0 24px 60px -20px rgba(0,0,0,.85)`.
**Spacing rhythm:** shell padding 30/28; card padding 26 (hero 30); section gap 22; tile/inner gaps 14–16.
**Progress bars:** 12px tall, radius 999, `--surface-3` track, accent/flame/indigo/felt gradient fills.

> The structural tokens (type, radius, shadow, spacing, layout) are **shared across all three directions**. To produce the other directions, only the color/surface/line/glow tokens change — see the theme override blocks in `source/styles.css` (`.theme-neon`, `.theme-fintech`; gold is the `:root` default).

## Assets
- **Fonts:** Google Fonts — Space Grotesk + Plus Jakarta Sans (swap for your bundled equivalents).
- **Icons:** simple inline SVG (Lucide-style stroke icons) defined in `source/components.jsx` → the `I` map: trophy, flame, cards, snowflake, bell, logout, arrows/chevrons, bolt, target, star, spade, clock. Replace with your icon library; the spade is the only brand-specific mark (gold→ in Neon, recolor to taste).
- **Confetti:** hand-rolled canvas burst in `fireConfetti()` (no dependency). Swap for your motion lib if preferred.
- No raster images; everything is CSS/SVG. No third-party UI kit.

## Files
In this bundle:
- **`Hijack Poker - Neon.html`** — self-contained, runnable reference of the Neon direction (both screens, switcher removed, theme locked to neon). Open in any browser.
- **`source/`** — the modular source the prototype is built from:
  - `styles.css` — design tokens + base/app-bar/card/table/button styles **+ the `.theme-neon` / `.theme-fintech` override blocks**.
  - `views.css` — component styles (tier hero, leaderboard, ladder, streaks, heatmap, freezes, pager, toast, notifications).
  - `data.js` — mock data (`window.HP`): leaderboard, tiers, 62-row history, streak + activity.
  - `components.jsx` — icons, `useCountUp`/`CountUp`, `ProgressBar`, `fireConfetti`, `Toast`, brand mark.
  - `rewards.jsx` — `RewardsView` (tier hero, leaderboard, tier ladder, points history).
  - `streaks.jsx` — `StreaksView` (heroes, milestones, heatmap, freezes, rewards).
  - `app.jsx` — shell, app bar, tab + theme state, check-in logic.

> Note: the source uses inline React via Babel and shares a single global scope across `<script type="text/babel">` blocks (hooks are destructured once in `components.jsx`). This is a prototype convenience — in a real build, use normal modules/imports.
