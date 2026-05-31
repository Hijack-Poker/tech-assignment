<!--
SYNC IMPACT REPORT
Version change: [TEMPLATE/unversioned] → 1.0.0
Bump rationale: Initial ratification — template placeholders replaced with concrete,
project-grounded principles. First MAJOR baseline (1.0.0).

Modified principles (template slot → concrete principle):
  [PRINCIPLE_1] → I. Code Quality (NON-NEGOTIABLE)
  [PRINCIPLE_2] → II. Testing Standards (NON-NEGOTIABLE)
  [PRINCIPLE_3] → III. User Experience Consistency
  [PRINCIPLE_4] → IV. Performance Requirements
  [PRINCIPLE_5] → (removed; user requested four focus areas)

Added sections:
  - Technology & Security Standards (Section 2)
  - Development Workflow & Quality Gates (Section 3)

Removed sections: none (5th principle slot intentionally dropped per scope)

Templates requiring updates:
  ✅ .specify/templates/plan-template.md — "Constitution Check" gate is generic
     (derives gates from this file at runtime); no edit needed.
  ✅ .specify/templates/spec-template.md — no hardcoded principle refs; aligned.
  ✅ .specify/templates/tasks-template.md — no hardcoded principle refs; aligned.

Follow-up TODOs: none. Ratification date set to initial adoption date (2026-05-30).
-->

# Hijack Poker Constitution

## Core Principles

### I. Code Quality (NON-NEGOTIABLE)

Code quality is enforced by tooling and review, not left to discretion.

- All code MUST pass the stack's linters and formatters before merge (ESLint + Prettier
  for JS/TS, Pint/PHP-CS-Fixer for PHP/Laravel, `dotnet format` for C#/Unity).
- Functions MUST be single-purpose and small; modules MUST NOT duplicate logic (DRY) and
  MUST NOT carry dead code or commented-out blocks.
- Shared behavior MUST live in shared modules (`serverless-v2/shared/`,
  `apps/games/common/`) rather than being copy-pasted across services.
- Naming MUST be intention-revealing; non-obvious decisions MUST carry a comment that
  explains *why*, not *what*.
- No direct pushes to the default branch; every change MUST be reviewed and approved.

Rationale: A polyglot poker platform accumulates complexity quickly. Automated gates plus
mandatory review keep the codebase navigable, reviewable, and safe to change.

### II. Testing Standards (NON-NEGOTIABLE)

Tests are the contract for correctness, especially on money- and game-state paths.

- Every feature MUST ship with automated tests; the test suite (`npm test` and
  stack equivalents) MUST pass before merge.
- Unit tests MUST cover business logic (betting, rewards calculation, streak rules);
  integration tests MUST cover service contracts (API ↔ DynamoDB/MySQL, SQS → Lambda).
- Every bug fix MUST add a regression test that fails before the fix and passes after.
- Money and game-state logic MUST have deterministic tests; flaky tests MUST NOT be merged.
- Coverage of new/changed code SHOULD meet the project threshold and MUST NOT decrease.

Rationale: Real-money-adjacent game logic must be provably correct. Tests encode the rules
and prevent silent regressions across a distributed, event-driven system.

### III. User Experience Consistency

Players move between web surfaces and the game client; the experience MUST feel like one product.

- All user-facing surfaces (React rewards/streaks frontends, Unity client) MUST share a
  consistent design language: terminology, currency/number formatting, and explicit
  loading, empty, and error states.
- API responses MUST use a consistent envelope — stable shape, documented error codes, and
  timestamps in ISO-8601 UTC — so every client renders uniformly.
- User-facing errors MUST be human-readable and actionable; internal details and stack
  traces MUST NOT leak to clients.
- Player-visible state (chips, rewards, streak counters) MUST reflect server truth and
  update predictably; optimistic UI MUST reconcile to the authoritative result.

Rationale: In a money context, inconsistency erodes trust. A uniform contract and visual
language make the platform legible and dependable across clients.

### IV. Performance Requirements

Performance budgets are functional requirements, not later-stage optimizations.

- REST/API endpoints MUST meet p95 < 200ms under expected load; Lambda handlers MUST stay
  within the 30s timeout and SHOULD target < 1s end-to-end.
- Real-time engine paths MUST be non-blocking; the game client MUST sustain 60 fps.
- Database access MUST be indexed and free of N+1 query patterns; hot reads SHOULD be served
  from Redis.
- Performance-sensitive changes MUST be measured before and after, and MUST NOT regress an
  established budget without explicit, documented justification.

Rationale: Poker is real-time and latency-sensitive. Slow or janky paths are correctness
failures from the player's perspective, so budgets are enforced like any other requirement.

## Technology & Security Standards

- Stack boundaries MUST be respected: game engine (Node.js/Socket.IO), REST API
  (Laravel/PHP), serverless services (Node/TypeScript), persistence in MySQL, DynamoDB, and
  Redis. New cross-cutting concerns belong in shared modules, not service forks.
- Secrets MUST be supplied via environment/`.env` and MUST NOT be committed; `.env.example`
  MUST stay current with every new variable.
- All monetary and game-state mutations MUST be server-authoritative and input-validated;
  client input MUST NEVER be trusted.
- Local development MUST run fully offline via Docker Compose with no cloud account required,
  as described in `docs/local-development.md`.

## Development Workflow & Quality Gates

- Work proceeds on a branch per feature; merges happen through reviewed pull requests.
- Quality gates run in order and each MUST pass: format/lint → unit tests → integration
  tests → performance check (when the change touches a budgeted path) → review approval.
- CI MUST be green before merge; any failing gate blocks the merge.
- Changes to shared modules MUST document downstream service impact in the PR description.

## Governance

This constitution supersedes ad-hoc practices. When a rule here conflicts with convenience,
the rule wins until formally amended.

- Amendments MUST be proposed via pull request, documented in the Sync Impact Report at the
  top of this file, and approved by a maintainer.
- Versioning follows semantic rules: MAJOR for principle removal or redefinition, MINOR for
  a new principle or section, PATCH for clarifications and wording.
- Every PR and review MUST verify compliance with these principles; deviations MUST be
  justified in the PR description and tracked to resolution.
- Use `README.md` and `docs/` for runtime development guidance that complements—but does not
  override—this constitution.

**Version**: 1.0.0 | **Ratified**: 2026-05-30 | **Last Amended**: 2026-05-30
