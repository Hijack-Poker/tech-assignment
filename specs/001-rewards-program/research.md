# Phase 0 Research: Rewards Program

All Technical Context unknowns are resolved below. Decisions are grounded in the cloned
skeleton (`serverless-v2/services/rewards-api`, `rewards-frontend`, `docker-compose.yml`,
`scripts/`), the challenge doc, and the constitution.

---

## D1. Backend framework & runtime

**Decision**: NestJS 10 (TypeScript strict), compiled and served as a single Lambda handler
via `serverless-http`, run locally by the existing `serverless-offline` command
(`npx serverless offline --config serverless.offline.yml`).

**Rationale**: The challenge README (Option A) and `challenge-rewards.md` Technical
Requirements both specify NestJS + React; the user confirmed this. The existing Docker command
and port wiring (host 5050 → container 5000) already work, so wrapping Nest in `serverless-http`
keeps the run/test workflow intact while delivering the required framework. NestJS modules map
cleanly onto the spec's bounded capabilities and satisfy the constitution's single-purpose /
code-quality principle.

**Alternatives considered**:
- *Keep Express + JS stub* — least churn, but fails the stated stack requirement (user rejected).
- *Express + TypeScript* — pragmatic, but still not NestJS; rejected for the same reason.
- *NestJS standalone HTTP server (not serverless)* — would require changing the Docker command
  and diverge from the platform's Lambda model; rejected to preserve the skeleton's runtime.

---

## D2. DynamoDB access & table topology

**Decision**: Use the four pre-provisioned tables as-is for keys, and keep an authoritative
per-player `monthlyPoints` counter on `rewards-players` for O(1) progress/summary reads. Write
a denormalized row to `rewards-leaderboard` (PK `monthKey`, SK `playerId`) on each award.

**Provisioned tables** (from `docker-compose.yml` `dynamodb-init`):

| Table | PK | SK | Notes |
|-------|----|----|-------|
| `rewards-players` | `playerId` (S) | — | profile + counters |
| `rewards-transactions` | `playerId` (S) | `timestamp` (N) | append-only ledger, newest-first via `ScanIndexForward:false` |
| `rewards-leaderboard` | `monthKey` (S) | `playerId` (S) | denormalized monthly standings |
| `rewards-notifications` | `playerId` (S) | `notificationId` (S) | ULID SK |

**Rationale**: The provisioned tables do **not** include the `monthKey` GSI on transactions or
a `monthlyPoints` sort GSI on the leaderboard that the challenge's illustrative data model
mentions. Rather than require schema changes to run, the plan reads monthly totals from the
player counter (no Scan, no GSI needed) and queries the leaderboard table by `monthKey`
partition, sorting the returned page in-memory for top-100 (acceptable at evaluation scale).

**Production note (documented, not built)**: At real scale, add GSI
`monthKey (PK) + monthlyPoints (SK)` on `rewards-leaderboard` to push top-N sorting into
DynamoDB. Captured in plan Complexity Tracking; out of scope for local evaluation.

**Alternatives considered**:
- *Recompute monthly totals by querying the full ledger per request* — accurate but O(n) per
  read and breaches the no-N+1 performance principle; rejected.
- *Add GSIs to the init script now* — cleaner for production but changes shared infra used by
  other profiles; deferred to keep the change surface within the rewards service.

---

## D3. Points calculation & immutability

**Decision**: Pure, side-effect-free calculation functions in `config/` + `modules/points`
that map `(tableStakes/bigBlind) → base points` via the stakes bands and apply the current
tier multiplier. Each award writes exactly one `rewards-transactions` item (append-only) and
updates player counters in a separate update; the ledger item is never mutated.

**Stakes → base points** (from spec FR-002, contiguous big-blind lower-bound bands):
`≥10.00 → 10`, `≥2.00 → 5`, `≥0.50 → 2`, `>0 → 1` (no gaps; `≤0` invalid).

**Rationale**: Pure functions are deterministic and trivially unit-testable (constitution II).
Append-only writes satisfy FR-004/SC-003. The skeleton's generic `POINT_RULES`
(HAND_WON/TOURNAMENT…) are replaced because they don't match the spec's stakes model.

**Idempotency (Could-Have)**: Dedup by `handId` via a conditional write is noted as a stretch
goal (spec "Could Have"); the award DTO carries `handId` so it can be layered in without schema
change.

---

## D4. Tier progression, monthly reset & floor protection

**Decision**: A `tiers` service exposing pure `tierForMonthlyPoints(points)` and a
`reset(player)` operation that computes the new tier as `max(Bronze, prevPeakTier − 1)` and
zeroes monthly points while preserving lifetime. Reset is invokable via an admin/maintenance
endpoint (manual trigger acceptable per spec assumption); a scheduled trigger is out of scope.

**Rationale**: Pure tier logic is deterministic and central to correctness (money path →
constitution II). Manual-trigger reset satisfies the spec's "Should Have" without a cron/Lambda
schedule (which is a "Could Have").

**Floor tracking**: `rewards-players.tierFloor` (already in the challenge data model) stores the
previous month's peak basis used at reset.

---

## D5. Authentication & player scoping

**Decision**: Reuse the skeleton's stub pattern — identity supplied via `X-Player-Id` header —
wrapped as a NestJS `AuthGuard` + a `@CurrentPlayer()` decorator. A player-scope guard ensures
players act only on their own data (FR-025). Admin endpoints sit behind a separate guard
(header/role stub).

**Rationale**: The challenge explicitly says to stub JWT verification; the skeleton already
does header-based identity. Keeping it avoids building an auth system (out of scope) while
still enforcing scoping in one reviewable place.

**Alternatives considered**: Full JWT verification — out of scope per challenge.

---

## D6. API response envelope & error model

**Decision**: A global response interceptor wraps success payloads in a consistent envelope
and a global exception filter renders errors as `{ error, message }` with appropriate status
and ISO-8601 UTC timestamps. The same DTOs serve the web BFF and the mobile (`/api/v1/...`)
endpoints to guarantee identical shapes (constitution III).

**Rationale**: One envelope + one error filter is the single source of UX consistency across
web and Unity clients (FR-016, SC-009 scoping, constitution III). Human-readable messages, no
internal leakage.

---

## D7. Frontend data layer

**Decision**: Replace the skeleton's bare `axios` client with an **RTK Query** API slice
(challenge "preferred"), typed against the contract DTOs, feeding feature components: summary
card, points-history table (paginated), tier timeline (6 months), leaderboard widget, and a
notification bell with unread count. MUI for styling (already in the scaffold).

**Rationale**: RTK Query gives caching, loading/error states, and pagination with minimal code,
directly supporting the dashboard stories and the UX-consistency principle. The existing store,
theme, and pages are reused.

---

## D8. Testing strategy

**Decision**:
- **Unit (Jest)**: points calculation, tier progression, reset/floor logic, notification
  unread-count, leaderboard ordering & tie-break — all pure where possible.
- **Integration (Jest + supertest)**: the points-award flow end-to-end (FR-001…FR-010) against
  DynamoDB Local, plus player-scope enforcement (FR-025).
- **Frontend (React Testing Library / Vitest)**: summary card, history pagination, notification
  bell.
- Every bug fix adds a regression test (constitution II).

**Rationale**: Concentrates rigor on the money/game-state paths the constitution flags as
non-negotiable, with integration coverage on the highest-value flow (award).

---

## Resolved unknowns

| Unknown (from Technical Context) | Resolution |
|----------------------------------|------------|
| Backend framework (NestJS vs Express) | D1 — NestJS confirmed |
| How NestJS runs in the skeleton | D1 — `serverless-http` under `serverless-offline` |
| Monthly/leaderboard query strategy without GSIs | D2 — player counter + denormalized leaderboard table, in-memory top-100 sort at eval scale |
| Points model mismatch (skeleton vs spec) | D3 — replace generic rules with stakes-band model |
| Reset trigger mechanism | D4 — manual/maintenance endpoint; scheduled = out of scope |
| Auth approach | D5 — header-based stub guard + player-scope guard |
| Response/error consistency | D6 — global interceptor + exception filter |
| Frontend data fetching | D7 — RTK Query slice replacing axios |

No `NEEDS CLARIFICATION` markers remain.
