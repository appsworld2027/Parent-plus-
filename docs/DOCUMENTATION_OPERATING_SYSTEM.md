# Documentation operating system

**Status:** Active

Use this flow for every task:

```text
Discover → Read → Plan → Build → Validate → Close → Move ahead
```

- Start at [`START-HERE.md`](../START-HERE.md).
- Read the repository rules in [`AGENTS.md`](../AGENTS.md) when present.
- Find the relevant requirement, plan, and validation record.
- Record evidence and the next action when the task closes.

Moved documents live in the folder that owns their purpose:
`docs/engineering/` (architecture, database, development, setup), `docs/quality/` (testing rules, coverage, issues, release gates), `docs/records/` (dated QA reports, plans, evidence), `docs/archive/` (replaced or historical, original path kept), `docs/product/` (feature folders, backlog, checkpoints) and `founders/` (short pages for the founders). Changed 30 Nov 2026: old-path pointer files are no longer kept. When you move a document, repoint every link to it (run `node scripts/check-doc-links.mjs`) and record the move in `docs/records/`.
