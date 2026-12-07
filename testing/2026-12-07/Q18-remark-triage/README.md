# Remark triage (Q18, 7 Dec 2026)

Founder decision (QA chat, 7 Dec): "go ahead with recommended options", meaning option 1 for remarks. The 102 High-impact items in the 6 Dec round 2 report's improvement list were triaged into `PROPOSED_CHANGES.csv`:

- **Covered (90):** the remark already has a defect in the register in `testing/QA_SESSION_STATE.md`. Either the remark cites it, or triage matched it (`linked_defect`). These are fixed through the defect track; nothing new is raised.
- **New defects (0):** every High-impact trust, privacy or accessibility remark was already a defect (2005, 2405, 2410, 2001, 3706, 2601).
- **Provisional proposed changes (12, QA-PC-001 to 012):** sent to P28 on 7 Dec under AGENTS.md C11. P28 builds the suggestion as PROVISIONAL and logs it; the founder may veto any row. QA retests each one like a defect and records the result in this file's `status` column.

Medium and Low items (1,432, plus 166 with no impact rating) stay in the report's improvement list. Each later round triages its own High-impact items the same way.
