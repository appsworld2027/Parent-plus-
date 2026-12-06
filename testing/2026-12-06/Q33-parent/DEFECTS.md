# Q33 Parent app defect retest notes

## Confirmed wording issue on b92bfa8f

**DEBT-21 signup copy** · S4 wording improvement already observed by Q16. Open Parent sign-in and choose Create an account. The signup copy says, “Create your account, verify your email, then set up your family.” The founder decision keeps email confirmation off in Dev until launch. The copy should describe the current next step and show the verification step when confirmation is enabled. Suspected file `src/auth/AuthGate.tsx`. The existing expert remark is carried forward with [exact-tip signup screenshot](screenshots/QA-ENTRY-PARENT-002--parent-signup-ready-1.png). This wording observation does not certify or disprove functional signup.

## Open historical defects requiring exact-preview retest

| Defect | Severity | Steps and expected | Actual on 4ad87d4e | Suspected location | Q33 retest |
|---|---|---|---|---|---|
| QA-DEF-502 | S2 | At 1280×800 create a family, open Add my first child, enter a name and reach Save child by scrolling if needed. | The button was below the viewport and mouse wheel/PageDown did not reach it. | `src/parent/ParentApp.tsx` and shared sheet layout | Hosted NOT RUN. Local supplemental QA-PAR-008 is recorded separately. |
| QA-DEF-503 | S2 | Open Parent Home or Explore with a child. Child tabs must contain the corresponding tab controls. | axe found critical aria-required-children when the Add a child button sat within the tablist. | `src/parent/ParentApp.tsx` child selector | Hosted NOT RUN. Canonical axe coverage is owned by Q34. |
| QA-DEF-601 | S3 | Submit Add child with a blank name. Expect a child-name validation message and no misleading connection retry. | The app also offered Retry family connection. | `src/parent/service.ts` and form error state in `src/parent/ParentApp.tsx` | Hosted NOT RUN. Local supplemental QA-PAR-007 is recorded separately. |
| QA-DEF-1601 | S3 | Add a family plan with 17:00 start and 16:00 end. Expect a clear time-order message and nothing saved. | Generic failure copy and Retry family connection despite no server request. | `src/parent/service.ts`, `src/parent/ParentApp.tsx` | Hosted NOT RUN. |
| QA-DEF-1602 | S3 | Create a 09:45 IST class in a linked child's batch, open Parent Home. Expect 09:45 local time. | 04:15 UTC rendered. | `src/parent/ParentAttendance.tsx` | Hosted NOT RUN. |
| QA-DEF-1603 | S3 | At 390×844 complete the Parent sign-in fields and press Enter on password. Expect sign-in to initiate. | Enter did nothing; pressing Enter on Sign in worked. | `src/auth/AuthGate.tsx` | Hosted NOT RUN. Canonical keyboard coverage is owned by Q34. |
| QA-DEF-1604 | S3 | Approve a parent, reload and open student profile. Expect the active connection and Disconnect Parent access. | Approved and Connected appeared with no disconnect on the profile; Families workaround worked. | `src/roster/ParentLinkCard.tsx` | Hosted NOT RUN. |
| QA-DEF-1605 | S3 | Review and share one child's feedback as Coach, open Parent Home. Expect coach identity, class/session, date, intended recipient and visibility scope. | The card omitted coach identity, class/session and scope. | `src/parent/ParentInbox.tsx`, `src/parent/ChildFeedbackList.tsx` | Hosted NOT RUN. |

Original screenshots and repro details remain in the [Q16 defect register](https://github.com/appsworld2027/Parent-plus-/blob/qa/run-20261206-parent/testing/2026-12-06/Q16-parent/DEFECTS.md). Historical fix state is unchanged pending a fresh hosted retest.

## Coverage crosswalk correction

The QA-PAR spec's comments refer to the PRD trace but some do not match the current canonical assertion. Examples: QA-PAR-013 covers fixture sign-out while X-009 asks for OTP expiry, cooldown and throttling; QA-PAR-012 sees a reviewed snapshot while X-141 asks for coach identity, class/session, date, child and visibility scope. Keep these fixture checks under their own IDs. For X-141, preserve historical Q16 FAIL evidence and retest the whole current requirement.
