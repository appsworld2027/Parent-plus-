# Lane Q68: Home tutor, V4 (flag off), cells J-HT-1..5-V4

Build: MM/development 2182887143fd5542d46e2b007b7467a763a48b17, preview dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ, backend parentplus-dev. Run-scoped accounts qa-q68-* @example.test (own sign-ups; no founder seed accounts used). Browser: Playwright with system Chrome at 390x844.

## What ran
74 rows in RESULTS.csv: PASS 65, FAIL 4, BLOCKED 1, NOT RUN 4. Scripts in scripts/ (lib.js, jN*.js), screenshots in evidence/ named by row id.
- J1 (15 rows): sign-up validation, signup/sign-in/out, reload persistence, wrong password, recovery request (no account enumeration), duplicate sign-up.
- J2 (16 rows): quick start edge cases, batches, students, age validation, same-name warning, blank register scan, edit and archive batch, safety note and safety card.
- J3 (9 PASS + 3 NOT RUN): Today, attendance save, reload persistence, correction with reason, history, class note.
- J4 (15 rows): parent invitation, connection and coach approval with two parents (attacker/other-parent check), feedback review and share, voice feedback (fake transcriber), announcement, parent messages, no WhatsApp action for child content, other parent sees nothing.
- J5 (15 rows): UPI id, fee plan, invoices, manual payment, credit note, void, claim "I have paid", confirm, totals, receipts.

## FAIL (4; drafts in DEFECT_DRAFTS.csv)
J2-03 (known QA-DEF-2415), J5-02 (fee has no upper bound, same-day correction fails vaguely, S3), J5-14 (parent Receipts tab empty copy, S4), J5-15 (receipt lacks balance after, duplicate receipt button, S4). J5-15 and J5-02 were observed at least twice in different scripts; no flake seen.

## Not run / blocked
J1-14 BLOCKED: no mailbox for example.test. J3-10 (offline save), J3-11 (make-up), J3-12 (end-of-day queue), J2-17 (real register photo) NOT RUN, reasons in RESULTS.csv.

## Honest limits
Mobile viewport only; no a11y or performance pass; real push, WhatsApp and money are out of scope. Fee amounts in the data are inflated by the J5-02 absurd-value test, so totals are large but arithmetic was checked (J5-08, J5-13). A prior partial run of this lane existed in the folder; its rows were kept, J5-15 completed by re-run, and 3 script-error rows removed.
Fictional data left in place.
