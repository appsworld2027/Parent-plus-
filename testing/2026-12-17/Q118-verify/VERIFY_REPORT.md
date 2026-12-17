# Q118 independent verification of Q93, Q94, Q95, Q96 (17 Dec 2026)
Build cfd8cd03, preview dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe, backend parentplus-dev. Own accounts qa-q118-coach and qa-q118-parent were created; fictional data only.

## Headline limit (read first)
The parentplus-dev auth service (token and signup, REST) returned 504 or timed out (35 to 60 s) for almost the whole window; health returned 200 and the project reports ACTIVE_HEALTHY. UI sign-in of qa-q118-coach never completed in 8 attempts, so every signed-in row (about 130 of 163) could NOT be re-executed. Those rows are marked NOT RUN, agrees NA, in VERIFY.csv: this is no confirmation of the original claims. What I did verify: unauthenticated screens live, and source/node_modules reads for rows whose cause lives in code. 25 rows have a verifier verdict: 23 agree, 2 disagree.

## Disagreements first
1. Q93-NF05-05 / draft Q93-D04 (toasts "have no role and no aria-live"): FALSE in that form. src/ui/ActionFeedback.tsx puts the message inside role=alert (errors) or role=status (success) with an accessibility live region; my failed sign-in produced a [role=alert] node. The lane looked at the parent of the Dismiss button (the card), not the live region. Also only the sign-in toast auto-dismisses (4000 ms); others persist. Real residue: live region mounts together with its text, duplicate inline plus toast message. Draft needs rewording (Q118-D02).
2. Q93-FLOW-01 PASS: the row's own actual text says invoices created on 17 Dec are due 10 Dec and show Overdue at once (Rs 4,500). That is a money-correctness problem filed only as S4 copy (D25). Cited screenshot is viewport-only and does not show the invoice. Should not be a clean PASS; severity S3 (Q118-D03).
3. Proposed fix wrong or insufficient: Q93-D01. react-native-web 0.21.4 does not translate accessibilityState.checked to aria-checked; the repo's working radios (FeesScreen.tsx:43, StaffRolesCard.tsx:53) pass aria-checked explicitly. The suggested one-word change would leave the one critical axe item open. Also D01 says radios "expose aria-selected only"; the lane own audit shows they expose neither. The "14 sites" sweep count is 9 role=radio sites; the real sweep is every accessibilityState-only radio, tab, checkbox (SelectField, ProfileFields Chip). See Q118-D01.

## Agreed (re-run or source-confirmed)
Q96: FRS-01, FRS-02 (source), FRS-04 (source), STU-04 (source), AUTH-01 (banner "Save or close your current form..." during pending sign-in, twice), AUTH-02 PASS, AUTH-03 (dead end, no support contact), AUTH-04.
Q95: NF27-03 (no consumers of the Hindi keys), NF27-05 (lang=en only), NF28-02 (layout.ts ell root cause), NF31-03 (no accent folding in roster search; normaliser exists at classshare/plan.ts:32).
Q94: NF11-01 (2,532,612 bytes decoded; the row compares decoded size with a baseline, wire size not measured), NF11-03 (only entry bundle on sign-in route), NF14-02 (public page "could not load" after 19 s).
Q93: NF01-01 PASS, NF01-16, NF01-17, NF04-01 PASS, NF04-09, NF05-03, NF04-08 (source: PressResponder accepts Space only for button elements/role), NF06-01 PASS.

## False positives / evidence weaknesses
- Q93-D04 (above). Q93-FLOW-01 evidence weak (above).
- Q94-NF17-01 cites evidence/NF17.json which does not exist (data is in NF17.log); its worst-contrast values are identical for dark and light (4.72 on "Thoughtful teaching start"), which suggests the app ignores prefers-color-scheme; the PASS expected result should state that.
- Q93 and Q94 backend-dependent FAILs (load times, blank loads) are inflated by the same shared-backend degradation I saw; Q93-D15 "sign-in hangs over 60 s" is reproduced but is partly infrastructure, the missing progress/retry UI is the real defect.
- Q96-FEE-01 is NOT RUN honestly; Q96 six BLOCKED rows were caused by the same outage.
- 13 sampled PASS rows (seed 118: Q93-NF02-07, FLOW-02, NF02-02, NF05-01, FLOW-01, NF01-04, NF08-02, NF02-06; Q94-NF12-01; Q95-NF31-04; Q96-STU-03): evidence files exist, none re-executed except FLOW-01 which I judged above. Seven theme PASS rows (NF07-*) rest on screenshots only.

## Proposed fixes judged
Sound and minimal: Q93-D02 (Space handler, root cause confirmed in RNW), D10 (aria-labelledby on the parent sheet), D16, D09, D28, Q95 NF31 search (reuse plan.ts normaliser). Needs care: D03 (put Reject after Approve and confirm is fine); D06 (use Modal pattern: ok but test focus return); Q94-D2 "fail CI over 1 MB raw" is unrealistic as a first budget; set a budget just under today (2.5 MB) and ratchet. Wrong: D01 (above). Reword: D04.

## Missed issues
None found by me beyond the above; I could not explore signed-in flows. Backend auth reliability itself (token endpoint 35 to 60 s, 504) is a finding for the build/platform team: the app turns it into a 20 s generic "check your connection" message with no retry guidance.

## Verdicts
- Q93: ACCEPT WITH CHANGES (fix D01 proposal, drop or reword D04, reclassify FLOW-01, re-verify signed-in rows when backend recovers).
- Q94: ACCEPT WITH CHANGES (bundle claims confirmed; fix NF17 evidence path; timing rows need re-run on a healthy backend, treated as unverified).
- Q95: ACCEPT WITH CHANGES (source-verifiable rows confirmed; Hindi runtime rows unverified).
- Q96: ACCEPT (all re-checkable rows confirmed; blocked rows honest).
These verdicts rest on a partial re-execution; a second Q118 pass on a healthy backend is recommended for the 125 NOT RUN rows.
