<!-- SPECKIT START -->
Current plan: `specs/003-rewards-streaks-redesign/plan.md` (feature: Rewards & Streaks
Front-End Redesign — Neon direction; frontend-only re-skin of `rewards-frontend`, no
back-end changes). Prior, implemented features: Daily Streaks `specs/002-daily-streaks/plan.md`
and Rewards Program `specs/001-rewards-program/plan.md`.

Active stack: NestJS (TypeScript strict) on serverless-offline + DynamoDB Local;
React 18 + Vite + MUI + Redux Toolkit/RTK Query. API on host port 5050, frontend on 4000.
Daily Streaks is built as modules inside the existing rewards-api (a streak milestone calls
PointsService.creditBonus() to credit the rewards ledger) and a Streaks tab in rewards-frontend;
it runs under the same `rewards` Docker profile. The Neon redesign rebuilds both the Rewards
and Streaks screens in `rewards-frontend` using the design handoff in
`design_handoff_rewards_streaks_neon/`, reusing the existing RTK Query data layer; the tier
ladder renders the real 4-tier config (Bronze/Silver/Gold/Platinum), not the prototype's
5-tier fiction. Companion artifacts per feature: spec.md, research.md, data-model.md,
contracts/, quickstart.md.
<!-- SPECKIT END -->
