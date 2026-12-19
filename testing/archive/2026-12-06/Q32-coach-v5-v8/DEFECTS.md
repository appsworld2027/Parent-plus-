# Q32 Coach V5–V8 defect retest handoff

Target `b92bfa8fbfdbcd7546d090139a5d98556232e2e6`. The historical issues below remain open pending an exact-tip hosted retest. Their original defect records include steps, expected and actual behavior, suspected files and screenshot names. Application source changes can prioritize a retest but do not establish a fix.

- [Q15 original defect evidence, seen on `4ad87d4e8995c72cd610d97208bcf52c0425ecf9`](https://github.com/appsworld2027/Parent-plus-/blob/a96d3cfc4ce0c90d4b11083586d699c0302ad199/testing/2026-12-06/Q15-coach-v5v8/DEFECTS.md)
- [Q20 original defect evidence, seen on `605aba0f8dd605a63aef99edbc566c8ca751b9f1`](https://github.com/appsworld2027/Parent-plus-/blob/839154f920ac328f2cd3430170b9a65fc59c097f/testing/2026-12-06/Q18-B/DEFECTS.md)

| Severity | Existing defect | Exact-tip hosted retest needed |
|---|---|---|
| S2 | QA-DEF-301 QA fixture cleanup | Verify the cleanup contract covers run-owned payment settings and fee plan versions and reports residual rows. Requires the trusted Dev cleanup route. |
| S2 | QA-DEF-902 / QA-DEF-302 dedicated menu destinations | Open Teaching Path, Child Cards, My Class Page and Packs from the same Coach account at two sizes. The Packs route changed since Q20. |
| S2 | QA-DEF-1504 / QA-DEF-2001 missing Parent UPI screen | Connect a fictional family, create an invoice, open the Parent pay screen, and verify that a synthetic claim waits for Coach confirmation. Use only synthetic ledger state. |
| S2 | QA-DEF-1507 staff Coach scope and data | With an owner and a fictional Coach staff account, assign one batch and verify attendance access, batch scope and lack of owner/fees controls in the staff UI. |
| S2 | QA-DEF-1512 camp cancellation notice | Enrol one connected child, cancel with a reason, then verify one in-app notice for that family, none for a second unrelated family, and no automatic refund. |
| S3 | QA-DEF-507 month chips | Historical false-positive candidate. The canonical fees-v3-SC-001 expects previous, current and next month. The Q15 December screenshot shows Nov, Dec and Jan, which matches that ordering. Recheck selection and loading separately. |
| S3 | QA-DEF-904 historical QA fixtures remained | Verify residual rows only through the trusted Dev cleanup route. Q32 owns none of the earlier records. |
| S3 | QA-DEF-1502 fee-plan version errors | Save a future fee version and try the same start date twice. Verify the existing version remains visible and the refusal message explains the duplicate. |
| S3 | QA-DEF-1503 receipts raw UTC / internal identifiers | Open a receipt and reversal and check dates, time zone and internal reference presentation. |
| S3 | QA-DEF-1505 workshop validation | Submit ordinary invalid date, amount and title boundary values. Check field messages and the absence of raw database errors. |
| S3 | QA-DEF-1506 workshop roster reload | Reload before opening Workshops and verify the roster appears without passing through Today. |
| S3 | QA-DEF-1508 class page prerequisite | Start without a provider profile, save a Class Page draft, and verify any prerequisite is explained. |
| S3 | QA-DEF-1511 Reports missing enrolment, fees and communication | Open Reports and compare feature tabs and export preview with prototype V.reports. |
| S3 | QA-DEF-1514 invitation UX | Current provisional P43 decision retains single-use codes bound to a verified email and keeps the join-link leg blocked. Keep the 64-character copy/paste usability remark and retest the stale status line through QA-DEF-2002. |
| S3 | QA-DEF-1516 missing waitlist screen | Check the waitlist surface and oldest-first offer flow. Existing database tests do not cover browser reachability. |
| S3 | QA-DEF-2002 stale family invite and approval header | Create then claim and approve a fictional invitation. Verify detail and list status agree after each transition. |
| S3 | QA-DEF-2005 no duplicate-child warning | Enter the same name as an active fictional child. Check the warning and confirm no merge. |
| S3 | QA-DEF-2007 future leave date and Undo | Record future leave date, reopen the enrolment, check date and Undo, then confirm no charge after the end date. |
| S3 | QA-DEF-2008 stale UPI amount after credit | Apply a synthetic credit note and verify the displayed amount and UPI link agree with the new balance without a reload. |
| S4 | QA-DEF-1501 test harness drift | Rerun exact-SHA write coverage through the existing guarded workflow. If the allow-list rejects current legitimate calls, report the affected tests to the harness owner. |
| S4 | QA-DEF-1509 trial phone and empty-proposal feedback | Use an invalid short fictional phone number and submit a blank proposal. Check refusal and field guidance. |
| S4 | QA-DEF-1513 disabled invite action lacks reason | Enter blank or invalid guardian values and inspect form guidance. |
| S4 | QA-DEF-1515 boundary guidance | Check max About length, profile experience bounds, and maximum fee refusal messages. |
| S4 | QA-DEF-2003 raw UTC receipts | Repeat the receipt and reversal check from QA-DEF-1503; group the overlapping finding in P28 hand-off. |
| S4 | QA-DEF-2004 false empty while batch list loads | Open Fee plan with an existing batch under throttling. Verify loading precedes the list without a false empty message. |
| S4 | QA-DEF-2006 Pause modal carries across children | Open Pause on one fictional child, go back, and open a second child. Check the action modal starts closed. |

QA-DEF-1510 and QA-DEF-1102 belong to the cross-cutting lane. QA-DEF-201/506 and QA-DEF-508 belong to the Today and Post lane.

## Exact-tip fixture retests

| Defect | Local fixture observation | Evidence |
|---|---|---|
| QA-DEF-902 / QA-DEF-302 | Reproduces for Teaching Path and Child cards at both sizes. Each route opens Students. My Class Page and Packs, terms and camps reach their own headings at both sizes. This is a partial route repair. The class-page fixture still shows a read error, and the Camps screen explicitly says class packs and terms are unavailable. | [Teaching Path](screenshots/Q32-MENU-01--mobile-390--after.png), [Child cards](screenshots/Q32-MENU-02--desktop-1280--after.png), [My Class Page](screenshots/Q32-MENU-03--mobile-390--after.png), [Packs, terms and camps](screenshots/Q32-MENU-04--desktop-1280--after.png) |
| QA-DEF-1511 | Reports opens successfully but reaches the attendance-only surface at both tested sizes. Enrolment, collection, communication and Preview export were absent. | [Reports](screenshots/Q32-MENU-05--desktop-1280--after.png) |
| QA-DEF-1516 | Waitlist and seats opens a Not built yet placeholder rather than queue controls. This says nothing about the database queue rules. | [Waitlist](screenshots/Q32-MENU-07--mobile-390--after.png) |
