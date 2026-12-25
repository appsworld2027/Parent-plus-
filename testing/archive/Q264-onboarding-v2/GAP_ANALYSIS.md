# Q264 gap analysis: own list vs docs/product/onboarding-v2/SCENARIOS.csv
Own list (58 rows, `fixtures/own_scenarios.py`) was written from BRIEF.md before opening SCENARIOS.csv (56 rows: ONB-S01..ONB-X25).
Gate scenarios S01, S02, S04-S31 are given by the brief, so both lists cover them by construction.
Compared after writing (phase 1):
- In their X-series, not in mine at first draft: X01 browser Back/Forward, X04 two tabs, X05 expired session, X13 rate-limit enumeration wording, X14 invite single use / replay, X15 invite card over existing session, X17 'Tuitions' academic-only, X22 locale phone default, X24 stored link expiry. Added to phase-2 execution list as Q264-059..067 (see below).
- In mine, not in theirs: Q264-046 double tap, 047 XSS in names, 049 console/pageerror sweep, 050 offline at save, 051 two accounts one browser, 058 FieldError app-wide, 057 before/after.
- Their gaps/risks noted: S03 retired (NOT APPLICABLE); several rows say 'Unknown' (rate limit figure, two links in one message) so assert behaviour not figures.
