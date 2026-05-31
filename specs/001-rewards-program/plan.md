# Implementation Plan: Rewards Program

**Branch**: `001-rewards-program` | **Date**: 2026-05-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-rewards-program/spec.md`

## Summary

Build a loyalty rewards program on the Hijack Poker skeleton: a points engine that credits
immutable ledger entries from gameplay (scaled by table stakes × tier multiplier), four-tier
progression with monthly reset and one-tier-drop floor protection, a monthly leaderboard,
in-product notifications, an authenticated player dashboard, lean mobile-facing read
endpoints, and admin operations.

Technical approach: a **NestJS (TypeScript strict)** backend running on Lambda via
`serverless-http` under the existing `serverless-offline` runtime, persisting to **DynamoDB**
(local, already provisioned by `dynamodb-init`); a **React 18 + TypeScript + Vite + MUI**
dashboard using **Redux Toolkit / RTK Query**. Stack confirmed against the challenge README
(Option A: NestJS + React + DynamoDB) and `docs/challenge-rewards.md`.

## Technical Context

**Language/Version**: TypeScript 5.4 (strict) on Node.js 22 (backend and frontend)

**Primary Dependencies**:
- Backend: NestJS 10, `serverless-http`, `serverless-offline` (existing runtime),
  `@aws-sdk/client-dynamodb` + `@aws-sdk/lib-dynamodb` (v3), `class-validator` +
  `class-transformer`, `ulid` (notification IDs)
- Frontend: React 18, Vite 5, MUI 5, Redux Toolkit 2 + RTK Query, react-router 6

**Storage**: DynamoDB Local (4 tables pre-provisioned by `dynamodb-init`): `rewards-players`,
`rewards-transactions`, `rewards-leaderboard`, `rewards-notifications`. MySQL/Redis present in
the stack but not required for the core (Redis optional for leaderboard caching — Could-Have).

**Testing**: Jest + `@nestjs/testing` (unit on services, integration on controllers via
supertest); React Testing Library + Vitest for key components.

**Target Platform**: Local Docker Compose (`--profile rewards`); API on host port 5050
(remapped from 5000 due to macOS AirPlay), frontend on 4000, DynamoDB Local on 8000.

**Project Type**: Web application (serverless backend API + React frontend).

**Performance Goals**: Player-facing reads return in < 1s under normal local conditions
(SC-005); Lambda handlers well within the 30s timeout. Per constitution: API p95 < 200ms,
no N+1 DynamoDB access patterns.

**Constraints**: Fully offline local dev (no AWS account); JWT auth is stubbed (identity via
`X-Player-Id` header, as the skeleton middleware already does); points ledger is append-only;
all month boundaries in UTC.

**Scale/Scope**: Evaluation-scale (seed = 50 players). Leaderboard top 100. 6 user stories,
26 functional requirements.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Evaluated against Hijack Poker Constitution v1.0.0:

| Principle | Gate | Status |
|-----------|------|--------|
| I. Code Quality | TS strict; ESLint+Prettier; shared logic centralized; no copy-paste of point rules | ✅ PASS — NestJS modules enforce single-purpose boundaries; tier/points constants live in one config module |
| II. Testing Standards | Tests ship with every feature; unit on points/tier logic; integration on award flow; regression tests for bugs; deterministic money-path tests | ✅ PASS — plan mandates Jest unit + integration; pure tier/points functions are deterministic |
| III. UX Consistency | Consistent API envelope (shape, error codes, ISO-8601 UTC); human-readable errors; server-authoritative player state; shared design language web/mobile | ✅ PASS — single response-envelope + exception filter; identical DTOs serve web BFF and mobile endpoints |
| IV. Performance | p95 < 200ms; no N+1; indexed access; Redis cache optional | ⚠️ WATCH — leaderboard & monthly queries need correct key/GSI design to avoid table Scans (see Complexity Tracking) |

**Security/data-integrity (constitution §Technology & Security Standards)**: monetary/state
mutations are server-authoritative and validated (`class-validator`); secrets via env; no
client trust on award ingestion (FR-026 trusted-caller assumption documented in spec).

No unjustified violations. The one WATCH item (avoiding DynamoDB Scans for monthly/leaderboard
reads) is addressed by the data-model GSI decisions in Phase 1 and tracked below.

## Project Structure

### Documentation (this feature)

```text
specs/001-rewards-program/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (REST contracts + DTO schemas)
│   ├── README.md
│   ├── player-api.md
│   ├── points-api.md
│   ├── leaderboard-api.md
│   ├── notifications-api.md
│   └── admin-api.md
└── checklists/
    └── requirements.md  # Spec quality checklist (already complete)
```

### Source Code (repository root)

The work lands in the two existing skeleton service directories. The backend's Express
JavaScript stub is replaced by a NestJS TypeScript app; the frontend builds on the existing
React/Vite/MUI scaffold.

```text
serverless-v2/services/rewards-api/        # NestJS (TypeScript strict), runs via serverless-offline
├── src/
│   ├── main.ts                            # serverless-http handler wrapping the Nest app
│   ├── app.module.ts
│   ├── common/
│   │   ├── auth/                          # JWT guard stub (reads X-Player-Id), player-scope guard
│   │   ├── dynamo/                        # DynamoDB document-client provider (TS)
│   │   ├── filters/                       # exception → consistent error envelope
│   │   ├── interceptors/                  # success → consistent response envelope
│   │   └── dto/                           # shared DTOs / pagination
│   ├── config/                            # tiers, stakes→points bands, milestones (single source)
│   ├── modules/
│   │   ├── points/                        # award ingestion, ledger writes, calculation
│   │   ├── tiers/                         # progression, monthly reset, floor protection
│   │   ├── leaderboard/                   # monthly ranking queries
│   │   ├── notifications/                 # create/list/dismiss/unread-count
│   │   ├── dashboard/                     # BFF endpoints for the web dashboard
│   │   └── admin/                         # admin operations
│   └── shared-types/                      # interfaces shared across modules
├── test/                                  # integration (supertest) + unit specs
├── serverless.offline.yml                 # existing; handler path → dist/main or ts via ts-node
└── package.json

serverless-v2/services/rewards-frontend/   # React 18 + TS + Vite + MUI + RTK Query
├── src/
│   ├── api/                               # RTK Query API slice (replaces axios client)
│   ├── features/                          # summary, history, leaderboard, notifications
│   ├── pages/                             # Dashboard, Login (existing)
│   └── store.ts                           # existing RTK store + api slice
└── package.json

scripts/seed-rewards.js                     # existing seed (extend to ledger + leaderboard + notifications)
```

**Structure Decision**: Web application using the two pre-existing rewards service
directories. Backend is restructured from the Express/JS stub into NestJS modules (one module
per bounded capability from the spec); frontend extends the existing React/MUI scaffold with
an RTK Query API slice and feature components. No new top-level projects are introduced.

## Complexity Tracking

> Only the items that need justification against the constitution's simplicity expectations.

| Decision | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| Add GSI `monthKey-earnedPoints` planning on transactions/leaderboard, or maintain a `monthlyPoints` counter on the player record | Constitution IV forbids N+1 / full-table Scans; leaderboard must sort top-100 by monthly points and monthly reset must enumerate a month's players | A `Scan` of `rewards-players` is acceptable at seed scale (50 players) but violates the no-Scan principle at real scale; plan keeps the authoritative `monthlyPoints` counter on the player record (O(1) reads) and writes a `rewards-leaderboard` row per player-month, documenting the GSI needed for production sort |
| NestJS on top of `serverless-offline` (Express stub removed) | Challenge README Option A mandates NestJS + React; constitution requires respecting the stated stack | Keeping the Express/JS stub was offered and rejected by the user in favor of the required NestJS+React stack |
| Maintain a denormalized `rewards-leaderboard` table alongside the ledger | Avoids recomputing rankings from the full ledger on every read (perf) | Computing leaderboard from a ledger Scan each read is simpler code but breaches the performance principle; denormalized table updated on award is the chosen trade-off |
