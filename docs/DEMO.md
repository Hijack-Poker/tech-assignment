# Demo Walkthrough — Rewards Program + Daily Streaks

Two full features, built spec-first, with the second integrated into the first.

- **Backend**: NestJS (TypeScript strict) on serverless-offline + DynamoDB Local — one
  `rewards-api` service. API on `http://localhost:5050`.
- **Frontend**: React 18 + Vite + MUI + Redux Toolkit / RTK Query — one `rewards-frontend`
  with **Rewards** and **🔥 Streaks** tabs. UI on `http://localhost:4000`.
- Runs under one Docker profile: `docker compose --profile rewards up`.

---

## 1. What to show (10-minute demo flow)

**Setup (before the room):**
```bash
docker compose --profile rewards up -d      # API :5050, UI :4000
node scripts/seed-rewards.js                 # 50 players + streak data
```

**A. The dashboards (2 min)** — open `http://localhost:4000`, log in as `player-001`.
- **Rewards tab**: tier card (Silver/Gold…), points + progress bar, **leaderboard** with your
  own rank, **tier timeline**, **points history**, and the **notification bell** (unread count).
- **🔥 Streaks tab**: login + play streaks, **30-day heat-map calendar**, next-milestone
  progress, **freeze panel**, streak reward log, and a **Daily check-in** button.

**B. The money shot — live integration (3 min)** — run the demo simulation:
```bash
./scripts/demo.sh                            # plays a 7-day streak + 60 cash hands
```
Then log in as `demo-live` and show:
- The player climbed to **Silver tier** from gameplay…
- …and the **7-day play-streak milestone credited +300 points into the rewards ledger**
  (visible as a `bonus` row in Points History, reason `streak_play_milestone_7`).
- **Punchline:** *playing poker advanced a streak → the streak milestone paid rewards points →
  those points moved the player up a tier.* Two features, one economy.

**C. Prove it's real, not a mock (2 min)**
- Show the test counts: `108 automated tests` (64 backend unit, 35 e2e against DynamoDB Local,
  9 frontend component). The e2e `streaks-rewards.e2e-spec.ts` asserts the exact chain above.
- Show the one integration seam in code: `PointsService.creditBonus()` (below).

**D. The process (3 min)** — show `specs/001-rewards-program/` and `specs/002-daily-streaks/`:
constitution → spec → plan → tasks → analyze → implement, each an artifact in git.

---

## 2. Implementation details

### Architecture
```
React (RTK Query)  ──HTTP──>  NestJS rewards-api  ──>  DynamoDB Local
  Rewards tab                   modules/                  rewards-players / -transactions
  Streaks tab                     points  tiers           rewards-leaderboard / -notifications
                                  leaderboard             streaks-players / -activity
                                  notifications           streaks-rewards / -freeze-history
                                  dashboard (BFF)
                                  admin
                                  streaks   ────────────┐
                                                         │ in-process call
                                  points.creditBonus() <─┘  (the integration seam)
```

### Rewards engine
- **Points**: base points by big blind (contiguous bands `≥10→10, ≥2→5, ≥0.5→2, >0→1`) ×
  current tier multiplier. Written to an **append-only ledger** (`rewards-transactions`);
  player counters (`monthlyPoints`, `lifetimePoints`) updated separately.
- **Tiers**: Bronze/Silver/Gold/Platinum at 0/500/2,000/10,000 monthly points (1.0/1.25/1.5/2.0×).
  Immediate upgrade on threshold. Monthly reset drops at most one tier; computed **lazily** on
  next activity (no scheduler needed).
- **Leaderboard**: denormalized per-month projection, ranked with a deterministic tie-break;
  returns top-N + your own rank even outside it.
- **Admin**: profile, manual adjust (with reason), tier override, monthly-reset trigger.

### Streaks engine
- **Login streak** (idempotent check-in) and **play streak** (`/internal/streaks/hand-completed`),
  both on **UTC calendar days**, tracked with current + best.
- **Milestones** at 3/7/14/30/60/90 days (separate login/play point schedules), **once per
  streak cycle** (cleared on reset).
- **Freeze protection**: one free freeze granted per month; a freeze protects a single missed
  day and covers **both** streaks at once (coordinated via the freeze-history table so you never
  pay two freezes for one day); two missed days still reset.
- **Heat-map calendar**: one row per active day; missed days are backfilled (broken/freeze) and
  absent days are filled as "no activity" so every day renders.

### The integration seam (the whole point)
A streak milestone calls **one method** on the existing, tested points engine:

```ts
// modules/points/points.service.ts
async creditBonus(playerId, points, reason): Promise<CreditResult> {
  const player = await this.getOrCreate(playerId, now);
  await this.tiers.ensureCurrentMonth(player, now);              // lazy monthly rollover
  const ts = await this.transactions.append({ type: 'bonus', earnedPoints: points, reason, ... });
  return this.finalizeCredit(player, points, now);               // counters + tier re-eval + leaderboard
}
```
`finalizeCredit()` is the **shared tail** that `award()` (gameplay) also uses — so a streak
bonus behaves exactly like any other point gain, including tier upgrades. That's the only
coupling point between the two features; everything else (guards, response envelope, DynamoDB
provider, the four streak tables) was reused.

### Testing
- **Unit (Jest)**: pure rules — stakes→points, tier thresholds, streak transitions, freeze
  logic, milestone detection — deterministic, fast.
- **Integration (Jest + supertest, DynamoDB Local)**: full flows incl. the streak→rewards seam.
- **Frontend (Vitest + RTL)**: key components.

---

## 3. The workflow (Spec Kit, spec-driven development)

Each feature went through the same pipeline, every step a committed artifact:

| Command | Output | Why it mattered here |
|---------|--------|----------------------|
| `/speckit-constitution` | `constitution.md` (4 principles) | Code quality, testing, UX consistency, performance — the bar everything is checked against |
| `/speckit-specify` | `spec.md` (user stories, FRs, success criteria) | WHAT/WHY only; no tech |
| `/speckit-plan` | `plan.md` + research + data-model + contracts + quickstart | Where the **integration-seam decision** was made (modules-in-rewards-api vs separate service) |
| `/speckit-tasks` | `tasks.md` (dependency-ordered) | 69 tasks (rewards) + 39 (streaks), grouped by story, MVP-first |
| `/speckit-analyze` | read-only cross-artifact report | **Caught real gaps before coding** (see below) |
| `/speckit-implement` | the code | Built MVP-first, committed per slice |

The constitution and the analyze step are the differentiators: the constitution gave a
consistent quality bar, and analyze caught ambiguities while they were still cheap to fix.

---

## 4. What the challenges were (the honest version)

**Environment / tooling (before a line of feature code):**
- `uv` wasn't installed → installed via Homebrew.
- **Docker Desktop wouldn't start** — it had crashed earlier with *"no space left on device"* and
  was stuck in a recovery state with zombie processes. Force-killed everything and relaunched.
  (Disk has hovered ~92% full the whole time — a real constraint.)
- **Port 5000 was taken by macOS AirPlay Receiver** → remapped the API to **5050** and
  parameterized the frontend's `VITE_API_URL` off the same env var.

**Skeleton mismatches:**
- The skeleton's `rewards-api` was **Express + JavaScript**, but the challenge required
  **NestJS + TypeScript** → rebuilt it as NestJS.
- **Serverless Framework v4 requires a paid login**, but the skeleton's configs declared
  `frameworkVersion: '3'` → pinned Serverless **v3** (login-free, matches the "fully local" intent).

**NestJS-on-serverless-offline runtime gotchas (each caught by running it, not just tests):**
- `express` wasn't resolvable at the Lambda runtime → get the instance via
  `app.getHttpAdapter().getInstance()` instead of importing express directly.
- AWS SDK v3 uses a dynamic `import()` that Jest's VM rejects → run tests with
  `--experimental-vm-modules`.
- serverless-offline runs the handler with only its declared `environment`, so **DynamoDB Local
  env wasn't reaching the handler** → injected it in `serverless.offline.yml`.
- Same-millisecond ledger writes collided on the sort key → retry with a bumped timestamp.

**Design decisions (the interesting ones):**
- **Where do streaks live?** Options were: modules inside `rewards-api` (chosen — tightest
  integration, reuses the tested points engine, DRY), a separate service sharing the DB, or a
  separate service calling over HTTP. Chose modules-in-rewards-api for one method of coupling
  instead of a distributed seam.
- `/speckit-analyze` findings fixed **before** coding: non-contiguous stakes bands, lazy
  month-rollover correctness, **how the heat map represents missed days under lazy evaluation**,
  and **freeze scope** when one streak breaks but the other doesn't.

**Bugs caught by real click-through (not by tests):**
- **Stale data after re-login** — RTK Query caches by endpoint and the player id is header-only,
  so switching users showed the previous user's cached data → reset the API cache on login/logout.
- **404 for a brand-new player** — a player with no rewards yet hit a hard error screen → the
  dashboard now synthesizes a Bronze/0 onboarding state.

**Takeaway for the team:** the spec-first workflow caught the *logic* gaps early (analyze), the
tests caught the *correctness* regressions, and only hands-on use caught the *UX* bugs — all
three layers earned their keep.
