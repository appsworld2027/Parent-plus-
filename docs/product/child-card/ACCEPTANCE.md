# Feature Contract: Coach Plus item 5 — child card

AI-drafted under founder direction of 29 Nov 2026; not separately approved. Recommended option taken: extend the existing monthly progress report (src/reports) instead of a new screen; "what the class works on next" is a line the coach types (optional), not computed, because the app cannot know which stage a class is in.
## Criteria
| ID | Then |
|---|---|
| CC-01 | up to 3 observations, each with its date (academy timezone) |
| CC-02 | dates use the academy timezone at day boundaries |
| CC-03 | at most 3, newest first; only notes written for this one child (existing rule, MR) |
| CC-04 | optional "Next in class" line, trimmed to 120 chars, shown live in the text |
| CC-05 | blank adds nothing |
| CC-06 | too little recorded (fewer than 2 facts) says "Not much was recorded this month, so this is a short update." |
| CC-07 | empty month says "Nothing was recorded this month.", no Next line, no sharing |
| CC-08 | no ranks, scores, comparisons or deadlines in the text |
| CC-09 | stageNames helper lists approved stage names (not used in UI yet; reversible) |
| CC-10 | it goes only to that child's family: shared by WhatsApp to that student's guardian phone only when the coach taps share |
Out: auto-sending, parent-app copy, AI wording.
Tests: tests/child-card.test.ts (9), tests/monthly-report.test.ts (existing), e2e/monthly-report.spec.ts (5). NOT RUN: real WhatsApp send; device.
