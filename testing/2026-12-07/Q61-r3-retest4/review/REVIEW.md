# Q61 retest4 independent review (functional re-execution lens)
Target: Vercel Preview dpl_7Z7rVwgEW6649yxNvTY7F5tZmqgq. Own fictional accounts qa-r3-q61-review-*. Read-only SQL for drafts and invoices.

Method: re-ran on the live target with a driver (scripts/), viewed 20+ lane and own screenshots, ran 4101 journeys (a),(b) twice with timings (logs/r4101-review.log), faults, voice timeout retry (55 s hold, Try again after 25 s), staff/admin/owner Today probes, invite link flows (valid, used, other guardian), Parent Home order and headings, overdue fault injection, holidays panel.

Result: no false PASS found. See REVIEW_CHECKS.csv for per-id verdicts. Not re-executed: QA-PC-005 and rows core-feedback-observations-X-002, trial-requests-X-001 (COULD NOT CHECK). Evidence nits: duplicate screenshots (SC-010 02/03, voice S-24 fail files, V4-S-20 01/02), PC-003 owner screenshot lacks the setup cards, results.csv cites a non-existent logs/RUN_LOG.md.
