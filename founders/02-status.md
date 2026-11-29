# Where are we now? (master page, 30 Nov 2026)

Branch `MM/development`. Facts below name their source. "Built" means code and tests exist, not that a person saw it work on a device.

| Question | Answer | Source |
|---|---|---|
| What is built? | 29 of 29 backlog lines, including all Coach Plus slices (quick start and safety card, teaching path, class share, child card, coach page, trial requests, flexible fees, unwell notice, My Week) | [BACKLOG.md](../docs/product/BACKLOG.md) |
| Do the automated checks pass? | Yes on 30 Nov at commit `7e7fc3a`: 96 unit files, 1,128 tests passed (2 expected failures); 12 component files, 73 passed | [checkpoint](../docs/product/checkpoints/2026-11-30-docs-rearrangement.md) |
| Browser and export checks | Last full run 29 Nov on merged `main`: 408 passed, 1 skipped; web and Android exports succeeded. Not re-run today | [session 7 handover](../docs/product/checkpoints/2026-11-29-session7-handover.md) |
| What is installed in the database? | 29 hosted changes after update 014 on `parentplus-dev` (development, no real data) | [DATABASE_CHANGES.md](../docs/engineering/DATABASE_CHANGES.md) |
| Is quality proven? | Not fully. 454 of 2,374 scenarios (54 feature folders) are marked PASS, each naming a test or record; the rest are NOT RUN, 0 FAIL (30 Nov, after rebuilding all workbooks). Independent review exists for some Coach Plus parts only; Cezar was never run | [open issues](../docs/product/OPEN_ISSUES.md), [AGENTS.md](../AGENTS.md) |
| Not tried on a real device | WhatsApp share, phone push, parent-side screens on a phone | [open issues I-3](../docs/product/OPEN_ISSUES.md) |
| Release | `main` is behind `MM/development` by code, not only documents; release goes through a pull request | [open issues I-5](../docs/product/OPEN_ISSUES.md) |

How to test as a founder: [docs/product/FOUNDER_TEST_SCRIPT.md](../docs/product/FOUNDER_TEST_SCRIPT.md), on the Vercel preview with the fictional sample data it lists.
Newest working record: [docs/product/SESSION_STATE.md](../docs/product/SESSION_STATE.md) points to it.
