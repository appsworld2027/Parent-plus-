# S-44 Urgent safeguarding case: failed alert shows "call now"

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-44; `06-feature-list.md` CP-K5; `08-rules-states-data.md` rule 7 (safety facts private to staff, absence stated as "not provided") and state model "Case"; `09-ai-privacy-safeguarding.md` section 5 ("urgent path with call now fallback; app is not an emergency service"). Features: CP-K5. Level: B (browser), with component and database legs. Phase: V8. Owner of the open parts: P28.

> Pack text: Urgent safeguarding case: if the alert to the owner fails, the coach sees "call now"; emergency number shown; app is not an emergency service

## Given / When / Then
- **Given** an urgent safety case "Child was hurt at pick-up" opened from Menu > Support and safety (category safety, urgency urgent).
- **When** the case is saved but the alert to the case owner fails.
- **Then** the coach sees "Call them now. In immediate danger, call 112." in the alert style; the case stays in the list as "Urgent · safety: Child was hurt at pick-up"; the screen says "Not an emergency service. In immediate danger, call 112."; when the alert succeeds the coach instead sees the reference "Case CASE-105 opened." and no call-now line.

## Fixtures (fictional only)
Academy "Fictional Clay Studio"; case summary "Child was hurt at pick-up"; reference CASE-105. Contract proposed by the test author: rpc `open_support_case` returns the case id string for normal cases and, for urgent ones, `{ id, reference: 'CASE-105', alert: 'sent' | 'failed' }`; button "Send alert again" repeats the alert through rpc `alert_case_owner { target_case }`. The browser tests answer `open_support_case` with that object.

## Expected screens (prototype v4)
View `support` (title "Support and safety", sub "Not an emergency service. In immediate danger, call 112."; empty "No cases you may see."; button "Open a case"), `casenew` (category "Safeguarding concern", urgency "Urgent" or "Normal", "What happened (facts only)", "Open case", refusal "Describe what happened."), `case` (history list, close/escalate/appeal). Exact outcome copy: urgent with failed alert "Case saved. Sample: the alert to the case owner FAILED. Call them now. In immediate danger, call 112." (the "Sample:" prefix is prototype-only; the tests assert "Call them now. In immediate danger, call 112."), normal "Case <id> opened.". Existing app copy: "Support and safety cases", "No open cases.", "Add case", "Could not save the case. You may have 100 open already. Nothing was saved.", load failure "Cases could not be loaded. Nothing was changed." with "Try again". Student side: "Safety facts: not provided. This does not mean there are none." and "Safety facts could not load. Do not assume there are none." Offline: add is refused and nothing is saved; the coach is told to call.

## Negative and boundary cases
- N1 alert succeeds: reference shown, no call-now line -> S-44 T8, T13.
- N2 retry after a failed alert -> S-44 T9.
- N3 case private to staff: other academy cannot read, open, close; signed-out refused; no direct table writes -> S-44 T15, T16.
- N4 missing safety card shows "not provided"; a failed load never reads as none -> S-44 T4, T5.
- N5 case cannot be saved at all (also an alert failure): call now plus nothing saved, typed text kept -> S-44 T3, T10.
- N6 urgent sorts first; urgent is stored as urgent -> S-44 T1, T2, T14.
- N7 summary boundary 300 / 301 / blank -> S-44 T17.
- N8 emergency notice always visible -> S-44 T6, T11.

## X1 to X10
- X2 Screen states: T4/T5 safety facts missing and failed; T6 the permanent notice; T7 the failed-alert state; T3 the failed-save state.
- X10 Connection: T3 and T10 a failed or unreachable save keeps the text, claims no success and says to call; T9 retry after reconnect.
- X1 Input: T17 summary boundaries (300, 301, blank).
- X5 Access: T15/T16 other academy, signed out, direct write all refused.
- Not applicable: X3 (T2 covers the double tap), X4, X6, X7, X8, X9 because the scenario adds no photo, undo or bulk action and its history is the existing case history.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-44 T1 to T5 | component | testing/v4/unit/hardening/S-44-urgent-safeguarding-call-now.test.tsx | urgent sorts first; urgent saved once; failed save keeps text; "not provided"; failed safety load | PASS |
| S-44 T6 | component | same | permanent "Not an emergency service..." line | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-44 T7 | component | same | alert failed shows "Call them now. In immediate danger, call 112." | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-44 T8 | component | same | alert sent shows "Case CASE-105 opened." and no call-now | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-44 T9 | component | same | "Send alert again" repeats once | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-44 T10 | component | same | unsaved urgent case also says call now | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-44 T11 | browser | testing/v4/e2e/S-44-urgent-safeguarding-call-now.spec.ts | emergency notice on the screen | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-44 T12 | browser | same | failed alert shows call now | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-44 T13 | browser | same | sent alert shows reference | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-44 retry fail closed | unit | tests/support-cases.test.ts SC-19 | "Send alert again" counts only { alert: 'sent' } (or true) as alerted; null and undefined fail closed (G8 finding, P96 #301) | PASS (on branch; MM after #301 merges) |
| S-44 T14 to T17 | db | testing/v4/db/hardening/S-44-support-case-private.test.ts | urgent stored; other academy refused; signed out and direct write refused; summary boundaries | PASS |
