<!-- SPECKIT START -->
Current plan: `specs/002-daily-streaks/plan.md` (feature: Daily Streaks, Option C —
integrated into the Rewards Program). Prior, implemented feature: Rewards Program,
`specs/001-rewards-program/plan.md`.

Active stack: NestJS (TypeScript strict) on serverless-offline + DynamoDB Local;
React 18 + Vite + MUI + Redux Toolkit/RTK Query. API on host port 5050, frontend on 4000.
Daily Streaks is built as modules inside the existing rewards-api (a streak milestone calls
PointsService.creditBonus() to credit the rewards ledger) and a Streaks tab in rewards-frontend;
it runs under the same `rewards` Docker profile. Companion artifacts per feature: spec.md,
research.md, data-model.md, contracts/, quickstart.md.
<!-- SPECKIT END -->
