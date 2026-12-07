# S-07 Unapproved profile: Class Page preview only

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-07; `08-rules-states-data.md` Provider profile states (Draft, Submitted, Under review, Approved, Rejected, Expired, Suspended); REQUIREMENTS 1.3-F2. Features: CP-B4. Level: D B (unit and database here). Phase: V6. Owner of open gaps: P41.

> Pack text: Given an unapproved profile, when sharing the Class Page, then only preview works and sharing is blocked

## Given / When / Then
- **Given** a coach whose provider profile is Draft, Pending (submitted or under review) or Rejected.
- **When** they open My Class Page, save wording, preview, and try to share.
- **Then** saving and preview work; sharing (link, QR, publish) is blocked with the reason "Get verified first, then you can share a page."; after the profile is approved the same coach can publish and gets a 64 character link.

## Fixtures (fictional only)
- Coaches: approved `…0001` (status verified), draft `…0002`, pending `…0003`, rejected `…0004`, other academy coach `…0005`.
- Page: activity "Clay modelling", about "Pinch pots and clay play for ages 4 to 7, taught slowly with care.", age group "4 to 7", area "Baner, Pune", price note "Fictional 1500 per month".

## Expected screens (prototype v4)
The scenario row names `pview` and `sharekit`; the actual prototype screens are `classpage` (My Class Page) and `visitor` (Parent's view of your page).
- `classpage`: "My Class Page", "Your own page for WhatsApp. It is not a public directory.", field "About your classes", "Show open seats", "Save wording", "Preview as a parent". Unapproved: "Sharing needs a checked profile (requirement 1.3-F2). You can preview now. Whether a coach-shared page should need this is an open question." plus "Complete my profile". Approved: "Share link on WhatsApp (simulated)", "Show QR poster", "Turn page off".
- `visitor` for unapproved: "Preview only. Requests open after the profile is checked."; refused share: "This page cannot be shared now."
- Built card: "Get verified first" with "Go to Profile", "Preview what parents see". The built profile has four states (draft, pending, verified, rejected); Expired and Suspended do not exist yet (open product question, covered at the rule level in T2).

## Negative and boundary cases
- N1 Draft, Pending, Rejected, Expired, Suspended, unknown status all blocked: T1, T2, D1.
- N2 direct API call to publish is denied (42501), signed out too: D1, D3.
- N3 preview never exposes child data: the public view is a fixed whitelist of six fields and ignores extra properties: T4, D4.
- N4 approval changes enable sharing: D4 (after approval publish works); losing approval switches the page off and the old link serves nothing: D5.
- N5 unsaved edits block even for an approved coach ("save your changes"): T3.
- N6 the blocked message should say preview still works: T6 (BLOCKED).

## X1 to X10
- X2 Screen states: the blocked state names its reason and offers the next step (T5, T6).
- X5 Access: another academy and signed-out callers cannot publish or read the owner view (D1 to D3); only the approved coach gets a link (D4).
- Not applicable: X1 (no new input here, text screening is S-08), X3, X4, X6, X7, X8, X9, X10 because this scenario only gates a publish action.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-07-T1 | unit | testing/v4/unit/classpage/S-07-unapproved-profile-preview-only.test.ts | draft, pending, rejected blocked | PASS |
| S-07-T2 | unit | same | expired, suspended, unknown blocked | PASS |
| S-07-T3 | unit | same | approved and saved has no blockers | PASS |
| S-07-T4 | unit | same | public view whitelist | PASS |
| S-07-T5 | unit | same | card checks blockers before publish | PASS |
| S-07-T6 | unit | same | message says preview still works | BLOCKED-BY P41 |
| S-07-D1 | db | testing/v4/db/coach-page/S-07-S-08-class-page.test.ts | unapproved cannot publish | PASS |
| S-07-D2 | db | same | unapproved can save and preview privately | PASS |
| S-07-D3 | db | same | signed out refused | PASS |
| S-07-D4 | db | same | approved publishes, whitelist read | PASS |
| S-07-D5 | db | same | losing approval switches page off | PASS |
