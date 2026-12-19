# Q95 i18n-resilience-w2 lane report
Build cfd8cd03 (V4+ on by default), preview parent-plus-varcel-o2jl6n2bj, parentplus-dev. Accounts: qa-q95-coach@example.test, qa-q95-parent@example.test (own, fictional). 390px main, 320 spot check, 1280 for downloads.

Ran: NF-27 (7 rows), NF-28 (3), NF-29 (2), NF-31 (5), plus 2 experience rows. 22 rows: PASS 5, FAIL 14, NOT RUN 2 (NF31-05, NF26-01). Not BLOCKED.
Not run: NF-26 (push permission states, service-worker offline) in full; names in PDF and in the parent app (no linked child); 1280 Hindi layout spot check; real Devanagari-less device fonts; Hindi at 320 for page editor/studios (audit covered Today, persona, share only, viewport height). A tall-viewport audit rendered blank and was discarded.
Facts from code reading: 6 Hindi keys unused (grep src); QR caption cut in src/creative/layout.ts ell().
Known/duplicates: Hindi scope accepted as P4-later (G4-VERDICT C-1); PDF refusal is a documented G2 residual; neither is in DEFECTS.csv, so drafted. QA-DEF-6332/6333 (zero-width, RTL) not retested.
Honest limits: single runs except the roster order (stable on reload); D12 not re-runnable; no native Hindi review (founder-owned).
