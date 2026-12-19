# ParentPlus — Coach and Parent

MM development uses the single [`MM/development`](https://github.com/appsworld2027/Parent-plus-/tree/MM/development) branch. Do not commit or automatically merge MM work into `main`. New feature work is open on `MM/development` under the rules in [AGENTS.md](AGENTS.md) (the 18 November pause was lifted on 26 November 2026). [Branch rules and cleanup evidence](docs/archive/records/MM_BRANCH_CONSOLIDATION.md).

**[Open the app](https://parent-plus-varcel.vercel.app)** — use this normal production address. Branch/PR preview links can require a separate Vercel account sign-in. [Latest hosted verification](docs/archive/records/qa/VERCEL_QA.md).

ParentPlus is a mobile-first Expo/React Native application with two workspaces:

- **Coach:** manage academies, batches, students, sessions, attendance, feedback, and consented class media.
- **Aurora Parent:** manage family and child profiles, private plans and memories, and view explicitly connected, Coach-reviewed feedback.

The destination project `parentplus-dev` (ref in `config/public-client.json`) is the development database, used by the deployed preview app. Founder decision recorded 30 Nov 2026: it is development only and holds no real family or child data. The full list of installed changes is [docs/engineering/DATABASE_CHANGES.md](docs/engineering/DATABASE_CHANGES.md); the ledger `coach_private.schema_migrations` covers updates 001-014 only, later changes are Supabase migrations.

## Start here

AI tools and engineers: read [AGENTS.md](AGENTS.md) first (the one rulebook; Claude Code loads it through [CLAUDE.md](CLAUDE.md)), then the register of every document, [docs/MASTER_INDEX.md](docs/MASTER_INDEX.md).

- [Product master: what we are building, where each subject is specified](docs/product/PRODUCT_MASTER.md)
- [QA master: how the product is tested](docs/quality/QA_MASTER.md) (instructions: [qa/ai-qa/README.md](qa/ai-qa/README.md))
- [Current project state](docs/product/SESSION_STATE.md)
- [Product requirements (Parent, Coach addendum, shared platform)](PRD.md) and [Aurora Parent requirements](founders/product/PARENT_PRD.md)
- [Prototypes](founders/prototypes/README.md)
- [Parent access design](docs/engineering/features/PARENT_MODULE.md)
- [Multi-workspace foundation](docs/engineering/architecture/MULTI_WORKSPACE_FOUNDATION.md)
- [Validation and release gates](docs/quality/MULTI_WORKSPACE_VALIDATION.md)
- [Shared development workflow](docs/engineering/development/SHARED_DEVELOPMENT_WORKFLOW.md)

History only (superseded or archived; never current requirements): [Coach Plus v3 start-here](docs/product/coach-plus/START_HERE.md), [early progress log](PROGRESS.md), [developer guide](docs/archive/engineering/DEVELOPER_GUIDE.md), [consolidation decision](docs/archive/founders/decisions/CONSOLIDATION_REVIEW.md).

## Local development

```sh
npm ci
npm run check
npm run test:e2e
npm run export:web
npm run export:android
```

Use fictional data in tests. Keep guardian verification and explicit Coach approval, academy/family isolation, reviewed Parent feedback, and consented media protections intact. Never commit secrets or personal records.

The source Next.js repository is reference material for product workflows and selected engineering practices; it is not the target application stack. Keep its migration history separate from this repository. GitLab and Vercel review is deferred from the current consolidation.
