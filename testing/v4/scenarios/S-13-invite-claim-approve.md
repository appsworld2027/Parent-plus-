# S-13 Invite claim, approve, wrong-child rejected

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-13; PRD R-G1, R-G3 (`07-prd.md` section 5: "The invite text contains coach name, class name and a link only... claim asks for child first name and age; the coach approves after checking"); acceptance line "a parent connected to child A cannot read child B". Features: CP-G1 CP-G2. Level: D B (database and browser, plus unit). Phase: V3. Owner: P43.

> Pack text: Invite link sent; parent claims; coach approves; a wrong-child claim is rejected and nothing becomes visible

## Given / When / Then
- **Given** coach Meera invites parent@creative.test for student Ria; a second parent other@creative.test also has a child named Ria in their own family.
- **When** parent@creative.test claims (child Ria) and Meera approves; other@creative.test tries the same invite; parent@creative.test also tries a wrong child (Dev, or the other family's Ria).
- **Then** after approval the parent sees exactly one connection (Ria) and the waiting update; the second parent's claim is refused and creates nothing; a wrong-child claim is refused or, if made, rejected by the coach, and nothing becomes visible; before approval nothing is visible.

## Fixtures (fictional only)
- coach meera@creative.test (academy "The Creative Room"), parent@creative.test (family "Sneha family", children Ria and Dev), other@creative.test (own child Ria), rohan@creative.test (academy "Rival Studio").
- Students Ria, Kabir in batch "Weekend Makers"; one approved class note "Approved learning update" for Ria.
- Invite: issued for parent@creative.test, single use, life 48 hours.

## Expected screens (prototype v4)
Views `families`, `invite`, `claim`. Exact copy: "Families connected"; "Updates are only visible inside Parent Plus."; "N of M families connected"; "Not connected yet"; invite heading "Invite <Name>'s family" with "Status: Not invited / Invited / Pending approval / Approved"; message "Hi! <coach> invites you to join <class> on Parent Plus. Open this link to connect: <link>"; "The invite never contains any child content. Updates stay in the app."; "Open WhatsApp to send (simulated)"; "Claim waiting for you", "Claimed: Ria, age 6.", buttons "Approve" and "Wrong child: reject"; after approve "Connected."; "Parent access ends at once. Held updates are not delivered." Empty: "Everyone is connected."

## Negative and boundary cases
- N1 invite text contains no child content -> S-13 T12, T13, T14.
- N2 expired invite -> S-13 T5.
- N3 re-used link -> S-13 T6, T10.
- N4 claim with unverified email denied -> S-13 T7.
- N5 direct API read of another child denied (row security) -> S-13 T8, T9.
- N6 forwarded invite to another verified parent -> S-13 T2.
- N7 wrong child (foreign child, or wrong child in the family) -> S-13 T3, T4.
- N8 child details changed after the claim need a fresh review -> S-13 T11.
- Main path -> S-13 T1; browser -> S-13 T15.

## X1 to X10
- X1 Input: T3, T4, T12 and T13 refuse a wrong child and keep child names out of the invite text; T5 and T7 refuse bad invite and email states.
- X5 Access: T2, T3, T8 and T9 prove other families, anonymous clients and other academies read nothing and approve nothing.
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 because this scenario adds no free text, upload, undo, history view or connection-state of its own beyond what T10 (double tap) and T1 cover.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-13 T1 | db | testing/v4/db/families/S-13-invite-claim.test.ts | happy path claim, approve, parent sees Ria only | PASS |
| S-13 T2 | db | same | other@ cannot use parent@'s invite | PASS |
| S-13 T3 | db | same | claim of a child outside the family refused | PASS |
| S-13 T4 | db | same | wrong child in the family rejected, nothing visible | PASS |
| S-13 T5 | db | same | invite expiry boundary and 48 hour life | PASS |
| S-13 T6 | db | same | used link cannot be reused | PASS |
| S-13 T7 | db | same | unverified email refused | PASS |
| S-13 T8 | db | same | direct reads blocked by row security | PASS |
| S-13 T9 | db | same | anonymous client refused | PASS |
| S-13 T10 | db | same | double claim is one request | PASS |
| S-13 T11 | db | same | changed child details need fresh review | PASS |
| S-13 T12 | unit | testing/v4/unit/families/S-13-invite-text.test.ts | invite builder has the v4 wording | BLOCKED-BY P43 |
| S-13 T13 | unit | same | invite names no child | BLOCKED-BY P43 |
| S-13 T14 | unit | same | WhatsApp link needs a real number and a message | PASS |
| S-13 T15 | browser | testing/v4/e2e/S-13-invite-claim-approve.spec.ts | Families connected screen | BLOCKED-BY P43 (strict run red by expect; default run NOT RUN, see notes) |
